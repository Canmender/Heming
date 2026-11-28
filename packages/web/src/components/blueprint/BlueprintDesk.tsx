/**
 * 蓝图共创桌：一张可平移缩放的纸，上面摆五类卡、四类线。
 *
 * 职责边界：
 * - 视口（缩放/平移）只复用 `components/graphViewport.ts` 的换算，不自己写坐标数学；
 * - 卡与引脚、连线、菜单、卷宗各自独立组件，本文件只做编排与指针手势状态机；
 * - 手势状态放在 ref 里（平移/拖卡/拉线），指针每帧只动 store 里那一处坐标，
 *   不引起整棵树重渲染。
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import {
  isDragBeyondThreshold,
  resetViewport,
  screenToWorld,
  wheelViewport,
} from "../graphViewport.js";
import type { GraphViewport, ViewportPoint, ViewportSize } from "../graphViewport.js";
import { PIN_SLOTS, type BlueprintNodeDTO } from "../../lib/v2Contract.js";
import { DEFAULT_NODE_TITLE } from "../../lib/v2Api.js";
import {
  createStickyNoteItem,
  getStickyCardColor,
  isStickyCard,
  parseStickyNotes,
  serializeStickyNotes,
  type StickyNote,
} from "../../lib/blueprint/stickyNotes.js";
import type { BlueprintPoint } from "../../lib/blueprint/derive.js";
import {
  conflictNodeIds,
  firstInPinFor,
  repoCollisionWires,
  spotlightSplit,
} from "../../lib/blueprint/derive.js";
import { useBlueprintStore } from "../../store/blueprint.js";
import { sendTeamPresence } from "../../lib/v2Api.js";
import { clearFrameMeta, framesFromNodes, type BlueprintFrame } from "../../lib/blueprint/frames.js";
import { playHemingSound } from "../../lib/audio/hemingSound.js";
import { BlueprintNodeCard } from "./BlueprintNodeCard.js";
import { BlueprintWireLayer } from "./BlueprintWireLayer.js";
import { DiveInDossier } from "./DiveInDossier.js";
import {
  CARD_W,
  DROP_OFFSET,
  cardHeight,
  cardRect,
  gridBackground,
  hitTestCard,
  nearestCompatibleInPin,
  nearestCompatibleOutPin,
  nearestEdgePort,
  oppositeSide,
  resetViewportToContent,
  viewportCssTransform,
} from "./geometry.js";
import "../../styles/v2-blueprint.css";

/** jsdom / 首次挂载还没有布局时的兜底视口尺寸。 */
const FALLBACK_SIZE: ViewportSize = { w: 1280, h: 800 };
const EMPTY_PINS: ReadonlySet<string> = new Set();
const EMPTY_WIRES: readonly never[] = [];

interface PointerSample {
  x: number;
  y: number;
}

type DragState =
  | { kind: "pan"; button: number; startX: number; startY: number; panX: number; panY: number; moved: boolean }
  | { kind: "card"; nodeId: string; startX: number; startY: number; origins: Array<{ id: string; x: number; y: number }>; moved: boolean }
  | { kind: "frame"; frameId: string; startX: number; startY: number; originX: number; originY: number; moved: boolean }
  | { kind: "wire"; startX: number; startY: number; fromNode: string; fromPin: string; moved: boolean }
  | { kind: "marquee"; startX: number; startY: number; currentX: number; currentY: number; additive: boolean; moved: boolean }
  | null;

interface InlineError {
  nodeId: string;
  message: string;
}

interface AlignmentGuides {
  vertical?: number;
  horizontal?: number;
}

interface AlignmentSnap extends AlignmentGuides {
  dx: number;
  dy: number;
}

const SNAP_DISTANCE = 6;

function alignmentSnap(
  moving: { x: number; y: number; w: number; h: number },
  others: readonly { x: number; y: number; w: number; h: number }[],
): AlignmentSnap | null {
  const movingX = [moving.x, moving.x + moving.w / 2, moving.x + moving.w];
  const movingY = [moving.y, moving.y + moving.h / 2, moving.y + moving.h];
  let bestX = SNAP_DISTANCE + 1;
  let bestY = SNAP_DISTANCE + 1;
  let snapDx = 0;
  let snapDy = 0;
  let vertical: number | undefined;
  let horizontal: number | undefined;
  for (const other of others) {
    const otherX = [other.x, other.x + other.w / 2, other.x + other.w];
    const otherY = [other.y, other.y + other.h / 2, other.y + other.h];
    for (const source of movingX) {
      for (const target of otherX) {
        const delta = target - source;
        if (Math.abs(delta) <= SNAP_DISTANCE && Math.abs(delta) < Math.abs(bestX)) {
          bestX = delta;
          snapDx = delta;
          vertical = target;
        }
      }
    }
    for (const source of movingY) {
      for (const target of otherY) {
        const delta = target - source;
        if (Math.abs(delta) <= SNAP_DISTANCE && Math.abs(delta) < Math.abs(bestY)) {
          bestY = delta;
          snapDy = delta;
          horizontal = target;
        }
      }
    }
  }
  if (vertical === undefined && horizontal === undefined) return null;
  return { dx: snapDx, dy: snapDy, ...(vertical !== undefined ? { vertical } : {}), ...(horizontal !== undefined ? { horizontal } : {}) };
}

export interface BlueprintDeskProps {
  className?: string;
}

function classNames(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

function isEditableTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  return typeof element?.closest === "function"
    && Boolean(element.closest("input, textarea, select, button, a, [role='button'], [contenteditable='true']"));
}

export function BlueprintDesk({ className }: BlueprintDeskProps = {}) {
  const deskRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState<GraphViewport>(() => resetViewport());
  const [size, setSize] = useState<ViewportSize>(FALLBACK_SIZE);
  const [panning, setPanning] = useState(false);
  const [inlineError, setInlineError] = useState<InlineError | null>(null);
  const [marquee, setMarquee] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [spacePressed, setSpacePressed] = useState(false);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [autoEditNodeId, setAutoEditNodeId] = useState<string | null>(null);
  const [renamingFrameId, setRenamingFrameId] = useState<string | null>(null);
  const [frameTitleDraft, setFrameTitleDraft] = useState("");
  const [alignmentGuides, setAlignmentGuides] = useState<AlignmentGuides | null>(null);
  const [wireMenu, setWireMenu] = useState<{ wireId: string; x: number; y: number } | null>(null);
  const [deskMenu, setDeskMenu] = useState<{ x: number; y: number; worldX: number; worldY: number } | null>(null);
  const [stickyDockTargetId, setStickyDockTargetId] = useState<string | null>(null);
  const stickyDockTargetIdRef = useRef<string | null>(null);
  stickyDockTargetIdRef.current = stickyDockTargetId;
  const [nodeHeights, setNodeHeights] = useState<Map<string, number>>(() => new Map());
  const nodeHeightsRef = useRef<Map<string, number>>(nodeHeights);
  nodeHeightsRef.current = nodeHeights;
  const lastGuidesRef = useRef<AlignmentGuides | null>(null);
  const nearIslandRef = useRef(false);

  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const dragRef = useRef<DragState>(null);
  const lastPointerDownRef = useRef<PointerSample | null>(null);
  const measuredRef = useRef(false);
  const autoFitRef = useRef(false);
  const handledFocusTokenRef = useRef<number | null>(null);
  const lastPresenceAtRef = useRef(0);
  const spacePressedRef = useRef(false);
  const suppressContextMenuRef = useRef(false);
  const suppressContextMenuTimerRef = useRef<number | null>(null);

  const nodes = useBlueprintStore((state) => state.nodes);
  const wires = useBlueprintStore((state) => state.wires);
  const conflicts = useBlueprintStore((state) => state.conflicts);
  const members = useBlueprintStore((state) => state.members);

  const selectedNodeId = useBlueprintStore((state) => state.selectedNodeId);
  const selectedNodeIds = useBlueprintStore((state) => state.selectedNodeIds);
  const spotlightUserId = useBlueprintStore((state) => state.spotlightUserId);
  const collaborators = useBlueprintStore((state) => state.collaborators);
  const teamId = useBlueprintStore((state) => state.teamId);
  const localOnly = useBlueprintStore((state) => state.localOnly);
  const sealMoment = useBlueprintStore((state) => state.sealMoment);
  const followedUserId = useBlueprintStore((state) => state.followedUserId);
  const pending = useBlueprintStore((state) => state.pending);
  const dossierNodeId = useBlueprintStore((state) => state.dossierNodeId);
  const createCardRequest = useBlueprintStore((state) => state.createCardRequest);
  const focusNodeRequest = useBlueprintStore((state) => state.focusNodeRequest);

  const nodeMap = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);
  const frames = useMemo(() => framesFromNodes(nodes), [nodes]);

  const rectForNode = useCallback(
    (node: Pick<import("../../lib/v2Contract.js").BlueprintNodeDTO, "id" | "kind" | "x" | "y">) => {
      const measured = nodeHeightsRef.current.get(node.id);
      if (measured && measured > 0) return { x: node.x, y: node.y, w: CARD_W, h: measured };
      return cardRect(node);
    },
    [],
  );

  useLayoutEffect(() => {
    const desk = deskRef.current;
    if (!desk) return;
    const measure = () => {
      const elements = desk.querySelectorAll<HTMLElement>("[data-node-id]");
      let changed = false;
      const next = new Map<string, number>();
      elements.forEach((el) => {
        const id = el.dataset.nodeId;
        const h = el.offsetHeight;
        if (!id || h <= 0) return;
        next.set(id, h);
        if (nodeHeightsRef.current.get(id) !== h) changed = true;
      });
      if (!changed && next.size === nodeHeightsRef.current.size) return;
      setNodeHeights(next);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    desk.querySelectorAll<HTMLElement>("[data-node-id]").forEach((el) => ro.observe(el));

  return () => ro.disconnect();
  }, [nodes]);

  const collisionWires = useMemo(() => repoCollisionWires(nodes, wires), [nodes, wires]);
  const conflictSet = useMemo(() => conflictNodeIds(nodes, conflicts), [nodes, conflicts]);
  const collaboratorByNode = useMemo(() => {
    const map = new Map<string, { displayName: string; mode: "browse" | "drag" | "wire" }>();
    for (const cursor of Object.values(collaborators)) {
      if (cursor.nodeId) map.set(cursor.nodeId, { displayName: cursor.displayName, mode: cursor.mode });
    }
    return map;
  }, [collaborators]);
  const spotlight = useMemo(() => spotlightSplit(nodes, spotlightUserId), [nodes, spotlightUserId]);
  const connectedPins = useMemo(() => {
    const map = new Map<string, Set<string>>();
    const add = (nodeId: string, pinId: string) => {
      const slots = map.get(nodeId) ?? new Set<string>();
      slots.add(pinId);
      map.set(nodeId, slots);
    };
    for (const wire of wires) {
      add(wire.fromNode, wire.fromPin);
      add(wire.toNode, wire.toPin);
    }
    return map;
  }, [wires]);

  const dossierNode = dossierNodeId ? nodeMap.get(dossierNodeId) ?? null : null;

  const toLocalPoint = useCallback((clientX: number, clientY: number): ViewportPoint => {
    const rect = deskRef.current?.getBoundingClientRect();
    return { x: clientX - (rect?.left ?? 0), y: clientY - (rect?.top ?? 0) };
  }, []);

  const toWorldPoint = useCallback(
    (clientX: number, clientY: number): BlueprintPoint => {
      const point = toLocalPoint(clientX, clientY);
      return screenToWorld(point, viewportRef.current, sizeRef.current);
    },
    [toLocalPoint],
  );

  const showInlineError = useCallback((nodeId: string, message: string) => {
    setInlineError({ nodeId, message });
  }, []);

  // 画桌自己保证有数据：没有团队上下文时落到干净的个人桌面。
  // 已经是 ready 时 init 直接返回，重复挂载也不会重拉。
  useEffect(() => {
    void useBlueprintStore.getState().init();
  }, []);

  // Space 是临时抓手：按下时左键拖空白改为平移，松开立即回到默认框选。
  useEffect(() => {
    const sync = (pressed: boolean) => {
      spacePressedRef.current = pressed;
      setSpacePressed(pressed);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space" || isEditableTarget(event.target)) return;
      event.preventDefault();
      if (!event.repeat) sync(true);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === "Space") sync(false);
    };
    const onBlur = () => sync(false);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

  return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  // 首次真正量到尺寸时，把卡片归位进视野；jsdom 没有布局，跳过即可。
  useEffect(() => {
    const element = deskRef.current;
    if (!element) return;
    const apply = () => {
      const rect = element.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      measuredRef.current = true;
      setSize({ w: rect.width, h: rect.height });
    };
    apply();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", apply);

  return () => window.removeEventListener("resize", apply);
    }
    const observer = new ResizeObserver(apply);
    observer.observe(element);

  return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (autoFitRef.current || !measuredRef.current) return;
    if (nodes.length === 0) return;
    autoFitRef.current = true;
    setViewport(resetViewportToContent(nodes, sizeRef.current));
  }, [nodes, size]);

  // 滚轮缩放：React 的 onWheel 是被动监听，拦不住页面滚动，所以挂原生监听。
  useEffect(() => {
    const element = deskRef.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      const rect = element.getBoundingClientRect();
      const anchor = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      setViewport((current) =>
        wheelViewport(current, { deltaY: event.deltaY, deltaMode: event.deltaMode }, anchor, sizeRef.current),
      );
      event.preventDefault();
    };
    element.addEventListener("wheel", onWheel, { passive: false });

  return () => element.removeEventListener("wheel", onWheel);
  }, []);

  // 卡片把 pointerdown 抛上来后，桌面才知道该拖卡还是该认作点击。
  const handleCardPointerDown = useCallback((event: ReactPointerEvent<HTMLElement>, nodeId: string) => {
    if (event.button !== 0) return;
    const state = useBlueprintStore.getState();
    const node = state.nodes.find((entry) => entry.id === nodeId);
    if (!node) return;
    if (state.pending) state.cancelWire();
    if (event.shiftKey) state.select(nodeId, { additive: true });
    else if (!state.selectedNodeIds.includes(nodeId)) state.select(nodeId);
    const selection = useBlueprintStore.getState().selectedNodeIds;
    const dragIds = selection.includes(nodeId) ? selection : [nodeId];
    const origins = dragIds
      .map((id) => useBlueprintStore.getState().nodes.find((entry) => entry.id === id))
      .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
      .map((entry) => ({ id: entry.id, x: entry.x, y: entry.y }));
    dragRef.current = {
      kind: "card",
      nodeId,
      startX: event.clientX,
      startY: event.clientY,
      origins: origins.length > 0 ? origins : [{ id: nodeId, x: node.x, y: node.y }],
      moved: false,
    };
  }, []);

  const handleCardContextMenu = useCallback((event: ReactMouseEvent<HTMLElement>, _nodeId: string) => {
    event.preventDefault();
    event.stopPropagation();
  }, []);

  const handleDeskPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (wireMenu && !(event.target as HTMLElement).closest(".bp-wire-menu")) {
      setWireMenu(null);
    }
    if (deskMenu && !(event.target as HTMLElement).closest(".bp-wire-menu")) {
      setDeskMenu(null);
    }
    if (event.button !== 0 && event.button !== 1 && event.button !== 2) return;
    const target = event.target as HTMLElement;
    if (target.closest("[data-node-id], button, .bp-wire-layer, .bp-wire-menu, .bp-selection-popover, .bp-dossier-backdrop")) {
      return;
    }
    const state = useBlueprintStore.getState();
    if (state.pending) state.cancelWire();
    const wantsPan = event.button !== 0 || spacePressedRef.current;
    if (wantsPan) {
      dragRef.current = {
        kind: "pan",
        button: event.button,
        startX: event.clientX,
        startY: event.clientY,
        panX: viewportRef.current.pan.x,
        panY: viewportRef.current.pan.y,
        moved: false,
      };
      setPanning(true);
      return;
    }
    dragRef.current = {
      kind: "marquee",
      startX: event.clientX,
      startY: event.clientY,
      currentX: event.clientX,
      currentY: event.clientY,
      additive: event.shiftKey,
      moved: false,
    };
    if (!event.shiftKey && state.selectedNodeId) state.select(null);
  };

  const handleFramePointerDown = (event: ReactPointerEvent<HTMLElement>, frame: BlueprintFrame) => {
    if (event.button !== 0) return;
    if ((event.target as HTMLElement).closest("button, input")) return;
    event.preventDefault();
    event.stopPropagation();
    const state = useBlueprintStore.getState();
    state.selectMany(frame.nodeIds);
    dragRef.current = {
      kind: "frame",
      frameId: frame.id,
      startX: event.clientX,
      startY: event.clientY,
      originX: frame.x,
      originY: frame.y,
      moved: false,
    };
  };

  const startFrameRename = (frame: BlueprintFrame) => {
    setRenamingFrameId(frame.id);
    setFrameTitleDraft(frame.title);
  };

  const commitFrameRename = async () => {
    if (!renamingFrameId) return;
    const frameId = renamingFrameId;
    setRenamingFrameId(null);
    await useBlueprintStore.getState().renameFrame(frameId, frameTitleDraft);
  };

  const handleDeskContextMenu = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (suppressContextMenuRef.current) {
      suppressContextMenuRef.current = false;
      event.preventDefault();
      return;
    }
    const target = event.target as HTMLElement;
    if (target.closest("[data-node-id], .bp-dossier-backdrop, .bp-wire-layer")) return;
    event.preventDefault();
    setWireMenu(null);
    const state = useBlueprintStore.getState();
    if (state.pending) {
      state.cancelWire();
    }
    const local = toLocalPoint(event.clientX, event.clientY);
    const world = toWorldPoint(event.clientX, event.clientY);
    setDeskMenu({
      x: Math.max(12, Math.min(sizeRef.current.w - 176, local.x)),
      y: Math.max(12, Math.min(sizeRef.current.h - 104, local.y)),
      worldX: world.x,
      worldY: world.y,
    });
  };

  const handleDeskKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const state = useBlueprintStore.getState();
    if (event.key === "Escape") {
      if (wireMenu) setWireMenu(null);
      if (deskMenu) setDeskMenu(null);
      if (state.pending) state.cancelWire();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "g") {
      event.preventDefault();
      void useBlueprintStore.getState().groupSelectedNodes();
      return;
    }
    if (isEditableTarget(event.target)) return;
    if ((event.key === "Delete" || event.key === "Backspace") && state.selectedNodeIds.length > 0) {
      event.preventDefault();
      void useBlueprintStore.getState().deleteSelectedNodes();
      return;
    }
    if ((event.key === "Tab" || event.key === "Enter") && state.selectedNodeId) {
      event.preventDefault();
      void createRelatedCard(event.key === "Tab" ? "right" : "down");
    }
  };

  const handleDeskDoubleClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest("[data-node-id], button, .bp-tools, .bp-palette, .bp-menu, .bp-wire-layer, .bp-dossier-backdrop")) return;
    event.preventDefault();
    void createWorkAt(toWorldPoint(event.clientX, event.clientY));
  };

  // 全局指针状态机：平移 / 拖卡 / 拉线。
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (!drag.moved && !isDragBeyondThreshold(dx, dy)) return;
      drag.moved = true;

      if (drag.kind === "pan") {
        setViewport((current) => ({
          zoom: current.zoom,
          pan: { x: drag.panX + dx, y: drag.panY + dy },
        }));
        return;
      }

      if (drag.kind === "marquee") {
        drag.currentX = event.clientX;
        drag.currentY = event.clientY;
        const rect = deskRef.current?.getBoundingClientRect();
        if (!rect) return;
        const x1 = Math.min(drag.startX, event.clientX) - rect.left;
        const y1 = Math.min(drag.startY, event.clientY) - rect.top;
        const x2 = Math.max(drag.startX, event.clientX) - rect.left;
        const y2 = Math.max(drag.startY, event.clientY) - rect.top;
        setMarquee({ x: x1, y: y1, w: x2 - x1, h: y2 - y1 });
        return;
      }

      if (drag.kind === "card") {
        const zoom = viewportRef.current.zoom;
        const state = useBlueprintStore.getState();
        const primary = state.nodes.find((node) => node.id === drag.nodeId);
        const movingIds = new Set(drag.origins.map((origin) => origin.id));
        const primaryOrigin = drag.origins.find((origin) => origin.id === drag.nodeId);
        let adjustX = 0;
        let adjustY = 0;
        if (primary && primaryOrigin) {
          const proposed = {
            ...rectForNode(primary),
            x: primaryOrigin.x + dx / zoom,
            y: primaryOrigin.y + dy / zoom,
          };
          const snap = alignmentSnap(
            proposed,
            state.nodes
              .filter((node) => !movingIds.has(node.id))
              .map((node) => rectForNode(node)),
          );
          if (snap) {
            adjustX = snap.dx;
            adjustY = snap.dy;
            const nextV = snap.vertical;
            const nextH = snap.horizontal;
            if (lastGuidesRef.current?.vertical !== nextV || lastGuidesRef.current?.horizontal !== nextH) {
              const guides: AlignmentGuides = {
                ...(nextV !== undefined ? { vertical: nextV } : {}),
                ...(nextH !== undefined ? { horizontal: nextH } : {}),
              };
              lastGuidesRef.current = guides;
              setAlignmentGuides(guides);
            }
          } else if (lastGuidesRef.current !== null) {
            lastGuidesRef.current = null;
            setAlignmentGuides(null);
          }
        }
        setDraggingNodeId((cur) => (cur === drag.nodeId ? cur : drag.nodeId));
        for (const origin of drag.origins) {
          useBlueprintStore.getState().moveNodeTo(origin.id, origin.x + dx / zoom + adjustX, origin.y + dy / zoom + adjustY);
        }
        if (drag.origins.length === 1 && primary && primaryOrigin && isStickyCard(primary)) {
          const sx = primaryOrigin.x + dx / zoom + adjustX + 108;
          const sy = primaryOrigin.y + dy / zoom + adjustY + 70;
          const worldPt = toWorldPoint(event.clientX, event.clientY);
          const target = state.nodes.find((candidate) => {
            if (candidate.id === primary.id || isStickyCard(candidate)) return false;
            const rect = rectForNode(candidate);
            const centerHit = sx >= rect.x && sx <= rect.x + rect.w && sy >= rect.y && sy <= rect.y + rect.h;
            const pointerHit = worldPt.x >= rect.x && worldPt.x <= rect.x + rect.w && worldPt.y >= rect.y && worldPt.y <= rect.y + rect.h;
            return centerHit || pointerHit;
          });
          const nextId = target?.id ?? null;
          if (stickyDockTargetIdRef.current !== nextId) {
            stickyDockTargetIdRef.current = nextId;
            setStickyDockTargetId(nextId);
          }
        } else if (stickyDockTargetIdRef.current !== null) {
          stickyDockTargetIdRef.current = null;
          setStickyDockTargetId(null);
        }
        const isNearIsland = event.clientY < 130;
        if (isNearIsland && !nearIslandRef.current) {
          nearIslandRef.current = true;
          window.dispatchEvent(new CustomEvent("heming:card-drag-near-island", {
            detail: { nodeId: drag.nodeId, shiftKey: event.shiftKey },
          }));
        } else if (!isNearIsland && nearIslandRef.current) {
          nearIslandRef.current = false;
          window.dispatchEvent(new CustomEvent("heming:card-drag-leave-island"));
        }
        return;
      }

      if (drag.kind === "frame") {
        const zoom = viewportRef.current.zoom;
        useBlueprintStore.getState().moveFrameTo(drag.frameId, drag.originX + dx / zoom, drag.originY + dy / zoom);
        return;
      }

      const world = toWorldPoint(event.clientX, event.clientY);
      const state = useBlueprintStore.getState();
      const portHit = state.pending
        ? nearestEdgePort(state.nodes, rectForNode, world, state.pending.fromNode, 34)
        : null;
      state.moveWire(world, portHit?.nodeId ?? null, portHit?.side ?? null, portHit?.point ?? null);
    };

    const finishWire = async (drag: Extract<DragState, { kind: "wire" }>, event: PointerEvent) => {
      const state = useBlueprintStore.getState();
      const active = state.pending;
      if (!drag.moved) {
        state.cancelWire();
        return;
      }
      if (!active) return;
      const source = state.nodes.find((node) => node.id === active.fromNode);
      if (!source) return;
      const sourceSpec = PIN_SLOTS[source.kind].find((spec) => spec.id === active.fromPin);
      if (!sourceSpec) return;
      const world = toWorldPoint(event.clientX, event.clientY);
      const portHit = nearestEdgePort(state.nodes, rectForNode, world, active.fromNode, 34);
      const hitNode = portHit ? state.nodes.find((n) => n.id === portHit.nodeId) : undefined;
      const createConnectedWork = async () => {
        const node = await state.createNode({
          kind: "work",
          title: DEFAULT_NODE_TITLE.work,
          x: world.x + DROP_OFFSET,
          y: world.y + DROP_OFFSET,
        });
        if (!node) {
          if (useBlueprintStore.getState().pending) useBlueprintStore.getState().cancelWire();
          return;
        }
        const newPin = sourceSpec.dir === "in"
          ? PIN_SLOTS.work.find((spec) => spec.dir === "out" && spec.type === active.type)?.id ?? null
          : firstInPinFor("work", active.type);
        if (newPin) {
          const toSide = oppositeSide(active.fromSide);
          const result = sourceSpec.dir === "in"
            ? await useBlueprintStore.getState().connect({
                fromNode: node.id,
                fromPin: newPin,
                toNode: active.fromNode,
                toPin: active.fromPin,
                type: active.type,
                meta: { fromSide: toSide, toSide: active.fromSide },
              })
            : await useBlueprintStore.getState().connect({
                fromNode: active.fromNode,
                fromPin: active.fromPin,
                toNode: node.id,
                toPin: newPin,
                type: active.type,
                meta: { fromSide: active.fromSide, toSide },
              });
          if (!result.ok) showInlineError(node.id, result.message);
        }
        if (useBlueprintStore.getState().pending) useBlueprintStore.getState().cancelWire();
        setAutoEditNodeId(node.id);
      };

      if (sourceSpec.dir === "out") {
        let target = nearestCompatibleInPin(state.nodes, state.wires, active.fromNode, active.fromPin, world);
        if (!target && hitNode) {
          const fallbackPin = PIN_SLOTS[hitNode.kind].find((spec) => spec.dir === "in" && spec.type === active.type);
          if (fallbackPin) target = { nodeId: hitNode.id, pinId: fallbackPin.id, type: active.type };
        }
        if (target) {
          const toSide = portHit && portHit.nodeId === target.nodeId
            ? portHit.side
            : oppositeSide(active.fromSide);
          const result = await state.connect({
            fromNode: active.fromNode,
            fromPin: active.fromPin,
            toNode: target.nodeId,
            toPin: target.pinId,
            type: active.type,
            meta: { fromSide: active.fromSide, toSide },
          });
          if (!result.ok) {
            showInlineError(active.fromNode, result.message);
            useBlueprintStore.getState().cancelWire();
          }
          return;
        }
        await createConnectedWork();
        return;
      }
      let target = nearestCompatibleOutPin(state.nodes, state.wires, active.fromNode, active.fromPin, world);
      if (!target && hitNode) {
        const fallbackPin = PIN_SLOTS[hitNode.kind].find((spec) => spec.dir === "out" && spec.type === active.type);
        if (fallbackPin) target = { nodeId: hitNode.id, pinId: fallbackPin.id, type: active.type };
      }
      if (target) {
        const fromSide = portHit && portHit.nodeId === target.nodeId
          ? portHit.side
          : oppositeSide(active.fromSide);
        const result = await state.connect({
          fromNode: target.nodeId,
          fromPin: target.pinId,
          toNode: active.fromNode,
          toPin: active.fromPin,
          type: active.type,
          meta: { fromSide, toSide: active.fromSide },
        });
        if (!result.ok) {
          showInlineError(active.fromNode, result.message);
          useBlueprintStore.getState().cancelWire();
        }
        return;
      }
      await createConnectedWork();
    };

    const onUp = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      dragRef.current = null;

      if (drag.kind === "pan") {
        setPanning(false);
        if (drag.moved && drag.button !== 0) {
          suppressContextMenuRef.current = true;
          if (suppressContextMenuTimerRef.current !== null) window.clearTimeout(suppressContextMenuTimerRef.current);
          suppressContextMenuTimerRef.current = window.setTimeout(() => {
            suppressContextMenuRef.current = false;
            suppressContextMenuTimerRef.current = null;
          }, 250);
        }
        return;
      }

      if (drag.kind === "marquee") {
        setMarquee(null);
        if (!drag.moved) return;
        const topLeft = toWorldPoint(Math.min(drag.startX, drag.currentX), Math.min(drag.startY, drag.currentY));
        const bottomRight = toWorldPoint(Math.max(drag.startX, drag.currentX), Math.max(drag.startY, drag.currentY));
        const hits = useBlueprintStore.getState().nodes
          .filter((node) => {
            const rect = rectForNode(node);
            return rect.x < bottomRight.x
              && rect.x + rect.w > topLeft.x
              && rect.y < bottomRight.y
              && rect.y + rect.h > topLeft.y;
          })
          .map((node) => node.id);
        const base = drag.additive ? useBlueprintStore.getState().selectedNodeIds : [];
        useBlueprintStore.getState().selectMany([...base, ...hits]);
        return;
      }

      if (drag.kind === "card") {
        setDraggingNodeId(null);
        lastGuidesRef.current = null;
        setAlignmentGuides(null);
        const dockTargetId = stickyDockTargetIdRef.current;
        stickyDockTargetIdRef.current = null;
        setStickyDockTargetId(null);
        if (nearIslandRef.current) {
          nearIslandRef.current = false;
          window.dispatchEvent(new CustomEvent("heming:card-drag-leave-island"));
        }
        const overBoardDrop = Boolean(
          document.elementFromPoint?.(event.clientX, event.clientY)?.closest("[data-board-drop-id]"),
        );
        if (drag.moved && dockTargetId) {
          const state = useBlueprintStore.getState();
          const stickyNode = state.nodes.find((n) => n.id === drag.nodeId);
          const targetNode = state.nodes.find((n) => n.id === dockTargetId);
          if (stickyNode && targetNode && isStickyCard(stickyNode) && !isStickyCard(targetNode)) {
            const text = (stickyNode.summary || stickyNode.title || "").trim() || "便签";
            const note = createStickyNoteItem(text, getStickyCardColor(stickyNode));
            const existing = parseStickyNotes(targetNode.meta);
            void state
              .updateNode(targetNode.id, {
                meta: { ...(targetNode.meta ?? {}), stickyNotesJson: serializeStickyNotes([note, ...existing]) },
              })
              .then((ok) => {
                if (ok) {
                  void state.deleteNode(stickyNode.id);
                  playHemingSound("done");
                }
              });
            window.dispatchEvent(new CustomEvent("heming:card-drag-leave-island"));
            return;
          }
        }
        if (drag.moved && overBoardDrop) {
          for (const origin of drag.origins) {
            useBlueprintStore.getState().moveNodeTo(origin.id, origin.x, origin.y);
          }
        } else if (drag.moved) {
          for (const origin of drag.origins) {
            void useBlueprintStore.getState().commitNodePosition(origin.id);
          }
          const state = useBlueprintStore.getState();
          const currentFrames = framesFromNodes(state.nodes);
          for (const origin of drag.origins) {
            const node = state.nodes.find((item) => item.id === origin.id);
            const frameId = node?.meta?.frameId;
            if (!node || typeof frameId !== "string") continue;
            const frame = currentFrames.find((item) => item.id === frameId);
            if (!frame) continue;
            const rect = cardRect(node);
            const inside = rect.x >= frame.x
              && rect.y >= frame.y
              && rect.x + rect.w <= frame.x + frame.w
              && rect.y + rect.h <= frame.y + frame.h;
            if (!inside) void useBlueprintStore.getState().updateNode(node.id, { meta: clearFrameMeta(node.meta) });
          }
        }
        window.dispatchEvent(new CustomEvent("heming:card-drag-leave-island"));
        return;
      }

      if (drag.kind === "frame") {
        if (drag.moved) void useBlueprintStore.getState().commitFramePosition(drag.frameId);
        return;
      }

      void finishWire(drag, event);
    };

    const onCancel = () => {
      const drag = dragRef.current;
      if (!drag) return;
      dragRef.current = null;
      if (drag.kind === "card") {
        for (const origin of drag.origins) {
          useBlueprintStore.getState().moveNodeTo(origin.id, origin.x, origin.y);
        }
      }
      if (drag.kind === "frame") {
        useBlueprintStore.getState().moveFrameTo(drag.frameId, drag.originX, drag.originY);
      }
      if (nearIslandRef.current) {
        nearIslandRef.current = false;
        window.dispatchEvent(new CustomEvent("heming:card-drag-leave-island"));
      }
      lastGuidesRef.current = null;
      setAlignmentGuides(null);
      setDraggingNodeId(null);
      setMarquee(null);
      setPanning(false);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);

  return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
    };
  }, [showInlineError, toWorldPoint]);

  // 引脚上的 pointerdown 先被桌面捕获（记录起点），松手时用它区分「点引脚」与「拉线」。
  useEffect(() => {
    if (!pending) {
      if (dragRef.current?.kind === "wire") dragRef.current = null;
      return;
    }
    if (dragRef.current?.kind === "wire") return;
    const start = lastPointerDownRef.current;
    if (!start) return;
    dragRef.current = {
      kind: "wire",
      startX: start.x,
      startY: start.y,
      fromNode: pending.fromNode,
      fromPin: pending.fromPin,
      moved: false,
    };
  }, [pending]);

  // 出错提示 4 秒后自己退场，不挡着继续拖第二根线。
  useEffect(() => {
    if (!inlineError) return;
    const timer = window.setTimeout(() => setInlineError(null), 4000);

  return () => window.clearTimeout(timer);
  }, [inlineError]);

  const createWorkAt = async (world: BlueprintPoint) => {
    const store = useBlueprintStore.getState();
    const node = await store.createNode({
      kind: "work",
      title: DEFAULT_NODE_TITLE.work,
      x: world.x - CARD_W / 2,
      y: world.y - 24,
    });
    if (!node) return null;
    store.select(node.id);
    setAutoEditNodeId(node.id);
    return node;
  };

  const createRelatedCard = async (direction: "right" | "down") => {
    const store = useBlueprintStore.getState();
    const source = store.selectedNodeId
      ? store.nodes.find((node) => node.id === store.selectedNodeId)
      : undefined;
    if (!source) return null;
    const outPin = PIN_SLOTS[source.kind].find((spec) => spec.dir === "out");
    const node = await store.createNode({
      kind: "work",
      title: DEFAULT_NODE_TITLE.work,
      x: direction === "right" ? source.x + 320 : source.x,
      y: direction === "right" ? source.y : source.y + cardHeight(source.kind) + 28,
    });
    if (!node) return null;
    if (direction === "right" && outPin) {
      const toPin = PIN_SLOTS.work.find((spec) => spec.dir === "in" && spec.type === outPin.type);
      if (toPin) {
        const result = await useBlueprintStore.getState().connect({
          fromNode: source.id,
          fromPin: outPin.id,
          toNode: node.id,
          toPin: toPin.id,
          type: outPin.type,
        });
        if (!result.ok) showInlineError(node.id, result.message);
      }
    }
    store.select(node.id);
    setAutoEditNodeId(node.id);
    return node;
  };

  const createCardAtCenter = async () => {
    const store = useBlueprintStore.getState();
    const world = screenToWorld(
      { x: sizeRef.current.w / 2, y: sizeRef.current.h / 2 },
      viewportRef.current,
      sizeRef.current,
    );
    const node = await store.createNode({
      kind: "work",
      title: DEFAULT_NODE_TITLE.work,
      x: world.x + DROP_OFFSET,
      y: world.y + DROP_OFFSET,
    });
    if (!node) return;
    store.select(node.id);
    setAutoEditNodeId(node.id);
  };

  useEffect(() => {
    if (createCardRequest === 0) return;
    void createCardAtCenter();
  }, [createCardRequest]);

  useEffect(() => {
    if (!focusNodeRequest || handledFocusTokenRef.current === focusNodeRequest.token) return;
    handledFocusTokenRef.current = focusNodeRequest.token;
    const node = nodeMap.get(focusNodeRequest.nodeId);
    if (!node) return;
    const center = { x: sizeRef.current.w / 2, y: sizeRef.current.h / 2 };
    const zoom = viewportRef.current.zoom;
    setViewport((current) => ({
      zoom: current.zoom,
      pan: {
        x: -(node.x + 134 - center.x) * zoom,
        y: -(node.y + cardHeight(node.kind) / 2 - center.y) * zoom,
      },
    }));
  }, [focusNodeRequest, nodeMap]);

  useEffect(() => {
    if (!followedUserId) return;
    const cursor = collaborators[followedUserId];
    if (!cursor) return;
    const center = { x: sizeRef.current.w / 2, y: sizeRef.current.h / 2 };
    setViewport((current) => ({
      zoom: current.zoom,
      pan: { x: -(cursor.x - center.x) * current.zoom, y: -(cursor.y - center.y) * current.zoom },
    }));
  }, [collaborators, followedUserId]);

  const handleDeskPointerMove = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (!teamId || localOnly) return;
    const now = performance.now();
    if (now - lastPresenceAtRef.current < 80) return;
    lastPresenceAtRef.current = now;
    const world = toWorldPoint(event.clientX, event.clientY);
    const hovered = hitTestCard(useBlueprintStore.getState().nodes, world);
    const mode = dragRef.current?.kind === "card" ? "drag" : dragRef.current?.kind === "wire" ? "wire" : "browse";
    void sendTeamPresence(teamId, { x: world.x, y: world.y, mode, ...(hovered ? { nodeId: hovered } : {}) }).catch(() => undefined);
  }, [localOnly, teamId, toWorldPoint]);
  const grid = gridBackground(viewport, size);
  const errorNode = inlineError ? nodeMap.get(inlineError.nodeId) : undefined;
  const activeWireMenuWire = wireMenu ? wires.find((w) => w.id === wireMenu.wireId) ?? null : null;

  const selectionBounds = useMemo(() => {
    if (selectedNodeIds.length < 2 || marquee || draggingNodeId) return null;
    const selected = nodes.filter((n) => selectedNodeIds.includes(n.id));
    if (selected.length < 2) return null;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const node of selected) {
      const r = rectForNode(node);
      minX = Math.min(minX, r.x);
      minY = Math.min(minY, r.y);
      maxX = Math.max(maxX, r.x + r.w);
      maxY = Math.max(maxY, r.y + r.h);
    }
    return { x: minX - 10, y: minY - 10, w: maxX - minX + 20, h: maxY - minY + 20 };
  }, [draggingNodeId, marquee, nodes, rectForNode, selectedNodeIds]);

  const selectionPopoverPos = useMemo(() => {
    if (!selectionBounds) return null;
    const center = { x: size.w / 2, y: size.h / 2 };
    const worldX = selectionBounds.x + selectionBounds.w / 2;
    const worldY = selectionBounds.y;
    const screen = {
      x: center.x + viewport.pan.x + viewport.zoom * (worldX - center.x),
      y: center.y + viewport.pan.y + viewport.zoom * (worldY - center.y),
    };
    return {
      x: Math.max(120, Math.min(size.w - 120, screen.x)),
      y: Math.max(68, Math.min(size.h - 60, screen.y - 12)),
    };
  }, [selectionBounds, size, viewport]);

  const handlePeelSticky = useCallback(async (parentNode: BlueprintNodeDTO, note: StickyNote) => {
    const state = useBlueprintStore.getState();
    const remaining = parseStickyNotes(parentNode.meta).filter((item) => item.id !== note.id);
    const ok = await state.updateNode(parentNode.id, {
      meta: { ...(parentNode.meta ?? {}), stickyNotesJson: serializeStickyNotes(remaining) },
    });
    if (!ok) return;
    await state.createNode({
      kind: "work",
      title: note.text.split(/\r?\n/)[0]!.slice(0, 48) || "便签",
      summary: note.text,
      x: Math.round(parentNode.x + CARD_W + 28),
      y: Math.round(parentNode.y + 24),
      meta: { cardType: "sticky", stickyColor: note.color },
    });
  }, []);

  const createFromDeskMenu = async (type: "universal" | "sticky") => {
    if (!deskMenu) return;
    const { worldX, worldY } = deskMenu;
    setDeskMenu(null);
    const state = useBlueprintStore.getState();
    const created = await state.createNode(
      type === "sticky"
        ? {
            kind: "work",
            title: "便签",
            summary: "",
            x: Math.round(worldX - 108),
            y: Math.round(worldY - 36),
            meta: { cardType: "sticky", stickyColor: "butter" },
          }
        : {
            kind: "work",
            title: DEFAULT_NODE_TITLE.work,
            x: Math.round(worldX - CARD_W / 2),
            y: Math.round(worldY - 36),
          },
    );
    if (created) {
      state.select(created.id);
      setAutoEditNodeId(created.id);
    }
  };

  return (
    <div
      ref={deskRef}
      className={classNames("bp-desk", "v2-desk", panning && "bp-desk--panning", spacePressed && "bp-desk--grab", pending && "bp-desk--wiring", className)}
      role="application"
      aria-label="蓝图共创桌"
      data-testid="blueprint-desk"
      onPointerDown={handleDeskPointerDown}
      onPointerMove={handleDeskPointerMove}
      onPointerDownCapture={(event) => {
        lastPointerDownRef.current = { x: event.clientX, y: event.clientY };
      }}
      onContextMenu={handleDeskContextMenu}
      onDoubleClick={handleDeskDoubleClick}
      onKeyDown={handleDeskKeyDown}
    >
      <div className="bp-grid" aria-hidden="true" style={grid} />
      {/* 一级标题只给读屏与文档大纲：共创桌是页面主体，卡片标题是它的二级。 */}
      <h1 className="bp-sr-only">共创桌</h1>

      <div
        className="bp-world"
        data-testid="blueprint-canvas"
        style={{ transform: viewportCssTransform(viewport, size) }}
      >
        {frames.map((frame) => (
          <section
            key={frame.id}
            className="bp-frame"
            data-frame-id={frame.id}
            style={{ left: frame.x, top: frame.y, width: frame.w, height: frame.h }}
            aria-label={`分组框 ${frame.title}`}
          >
            <header className="bp-frame-head" onPointerDown={(event) => handleFramePointerDown(event, frame)}>
              <div
                className="bp-frame-title"
                onDoubleClick={() => startFrameRename(frame)}
                title="双击重命名；拖动标题栏整体移动"
              >
                {renamingFrameId === frame.id ? (
                  <input
                    className="bp-frame-title-input"
                    value={frameTitleDraft}
                    autoFocus
                    onChange={(event) => setFrameTitleDraft(event.target.value)}
                    onBlur={() => void commitFrameRename()}
                    onKeyDown={(event) => {
                      event.stopPropagation();
                      if (event.key === "Enter") void commitFrameRename();
                      if (event.key === "Escape") setRenamingFrameId(null);
                    }}
                  />
                ) : (
                  <span>{frame.title}</span>
                )}
              </div>
              <span className="bp-frame-count">{frame.nodeIds.length} 卡</span>
              <button
                type="button"
                className="bp-frame-dissolve"
                aria-label={`解散分组框 ${frame.title}`}
                title="只解散框，不删除卡片与连线"
                onClick={(event) => {
                  event.stopPropagation();
                  void useBlueprintStore.getState().dissolveFrame(frame.id);
                }}
              >
                ×
              </button>
            </header>
          </section>
        ))}
        {alignmentGuides?.vertical !== undefined ? (
          <div className="bp-align-guide bp-align-guide--v" style={{ left: alignmentGuides.vertical }} aria-hidden="true" />
        ) : null}
        {alignmentGuides?.horizontal !== undefined ? (
          <div className="bp-align-guide bp-align-guide--h" style={{ top: alignmentGuides.horizontal }} aria-hidden="true" />
        ) : null}
        {selectionBounds ? (
          <div
            className="bp-selection-box"
            aria-hidden="true"
            style={{
              left: selectionBounds.x,
              top: selectionBounds.y,
              width: selectionBounds.w,
              height: selectionBounds.h,
            }}
          />
        ) : null}
        <BlueprintWireLayer
          nodes={nodes}
          wires={wires}
          pending={pending}
          nodeHeights={nodeHeights}
          onWireContextMenu={(event, wireId) => {
            const local = toLocalPoint(event.clientX, event.clientY);
            setWireMenu({
              wireId,
              x: Math.max(12, Math.min(sizeRef.current.w - 168, local.x)),
              y: Math.max(12, Math.min(sizeRef.current.h - 96, local.y)),
            });
          }}
        />
        {Object.values(collaborators).map((cursor) => (
          <div
            key={cursor.userId}
            className="bp-collab-cursor"
            data-mode={cursor.mode}
            style={{ left: cursor.x, top: cursor.y }}
            aria-label={`${cursor.displayName} 的光标`}
          >
            <span className="bp-collab-dot" aria-hidden="true" />
            <span className="bp-collab-name">{cursor.displayName}</span>
          </div>
        ))}
        {sealMoment && nodeMap.get(sealMoment.nodeId) ? (
          <div
            className="bp-seal-stamp"
            style={{ left: nodeMap.get(sealMoment.nodeId)!.x + 226, top: nodeMap.get(sealMoment.nodeId)!.y - 9 }}
            aria-label="落印完成"
          >
            印
          </div>
        ) : null}
        {nodes.map((node) => (
          <BlueprintNodeCard
            key={node.id}
            node={node}
            selected={selectedNodeIds.includes(node.id)}
            dragging={draggingNodeId === node.id}
            autoEditTitle={autoEditNodeId === node.id}
            onFinishAutoEdit={() => setAutoEditNodeId((cur) => (cur === node.id ? null : cur))}
            lit={spotlight.lit.has(node.id)}
            dimmed={spotlight.dimmed.has(node.id)}
            conflicted={conflictSet.has(node.id) || collisionWires.has(node.id)}
            connectedPins={connectedPins.get(node.id) ?? EMPTY_PINS}
            collisionWires={collisionWires.get(node.id) ?? EMPTY_WIRES}
            collaborator={collaboratorByNode.get(node.id) ?? null}
            isWireSource={pending?.fromNode === node.id}
            wireTargetSide={pending?.hoverNodeId === node.id ? pending.hoverSide : null}
            stickyDockHover={stickyDockTargetId === node.id}
            onPeelSticky={(parent, note) => void handlePeelSticky(parent, note)}
            onCardPointerDown={handleCardPointerDown}
            onCardContextMenu={handleCardContextMenu}
          />
        ))}

      {inlineError && errorNode ? (
          <p
            className="bp-inline-error"
            role="status"
            style={{ left: errorNode.x, top: errorNode.y + rectForNode(errorNode).h + 6 }}
          >
            {inlineError.message}
          </p>
        ) : null}
      </div>

      {marquee ? (
        <div
          className="bp-marquee"
          aria-hidden="true"
          style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h }}
        />
      ) : null}

      {selectionPopoverPos ? (
        <div
          className="bp-selection-popover"
          role="toolbar"
          aria-label="框选建组操作"
          style={{ left: selectionPopoverPos.x, top: selectionPopoverPos.y }}
          onPointerDown={(event) => event.stopPropagation()}
        >
          <span className="bp-selection-count">已选 {selectedNodeIds.length} 卡</span>
          <button
            type="button"
            className="bp-selection-primary"
            onClick={() => void useBlueprintStore.getState().groupSelectedNodes(undefined, nodeHeightsRef.current)}
          >
            建组
          </button>
          <button type="button" onClick={() => void useBlueprintStore.getState().alignSelectedNodes()}>
            水平对齐
          </button>
          <button type="button" className="bp-selection-danger" onClick={() => void useBlueprintStore.getState().deleteSelectedNodes()}>
            删除
          </button>
        </div>
      ) : null}

      {wireMenu && activeWireMenuWire ? (
        <div
          className="bp-wire-menu"
          role="menu"
          aria-label="连线操作"
          style={{ left: wireMenu.x, top: wireMenu.y }}
          onPointerDown={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const id = wireMenu.wireId;
              setWireMenu(null);
              void useBlueprintStore.getState().toggleWireBold(id);
            }}
          >
            {activeWireMenuWire.meta?.bold ? "取消加粗" : "加粗连线"}
          </button>
          <button
            type="button"
            role="menuitem"
            className="bp-wire-menu-danger"
            onClick={() => {
              const id = wireMenu.wireId;
              setWireMenu(null);
              void useBlueprintStore.getState().disconnect(id);
            }}
          >
            断开连线
          </button>
        </div>
      ) : null}

      {deskMenu ? (
        <div
          className="bp-wire-menu bp-desk-menu"
          data-testid="desk-context-menu"
          role="menu"
          aria-label="新建画桌卡片"
          style={{ left: deskMenu.x, top: deskMenu.y }}
          onPointerDown={(event) => event.stopPropagation()}
        >
          <button type="button" role="menuitem" onClick={() => void createFromDeskMenu("universal")}>
            新建万能卡
          </button>
          <button type="button" role="menuitem" onClick={() => void createFromDeskMenu("sticky")}>
            新建便签
          </button>
        </div>
      ) : null}

      {nodes.length === 0 ? (
        <div className="bp-empty-mark" aria-live="polite">
          <span className="bp-empty-seal" aria-hidden="true">空</span>
          <p>双击空白处新建卡片 · 左键拖框多选 · Ctrl+G 成组</p>
        </div>
      ) : null}

      {dossierNode ? <DiveInDossier node={dossierNode} /> : null}
    </div>
  );
}
