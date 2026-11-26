/**
 * 蓝图共创桌：一张可平移缩放的纸，上面摆五类卡、四类线。
 *
 * 职责边界：
 * - 视口（缩放/平移）只复用 `components/graphViewport.ts` 的换算，不自己写坐标数学；
 * - 卡与引脚、连线、菜单、卷宗各自独立组件，本文件只做编排与指针手势状态机；
 * - 手势状态放在 ref 里（平移/拖卡/拉线），指针每帧只动 store 里那一处坐标，
 *   不引起整棵树重渲染。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import {
  ZOOM_BUTTON_STEP,
  clampZoom,
  isDragBeyondThreshold,
  resetViewport,
  screenToWorld,
  stepZoom,
  wheelViewport,
} from "../graphViewport.js";
import type { GraphViewport, ViewportPoint, ViewportSize } from "../graphViewport.js";
import type { BlueprintNodeKind, BlueprintPinType } from "../../lib/v2Contract.js";
import { DEFAULT_NODE_TITLE } from "../../lib/v2Api.js";
import type { BlueprintPoint } from "../../lib/blueprint/derive.js";
import {
  conflictNodeIds,
  creatableKindsForPin,
  firstInPinFor,
  repoCollisionWires,
  spotlightSplit,
} from "../../lib/blueprint/derive.js";
import { useBlueprintStore } from "../../store/blueprint.js";
import { BlueprintNodeCard } from "./BlueprintNodeCard.js";
import { BlueprintWireLayer } from "./BlueprintWireLayer.js";
import { CreateNodePalette } from "./CreateNodePalette.js";
import { DiveInDossier } from "./DiveInDossier.js";
import { NodeContextMenu } from "./NodeContextMenu.js";
import {
  DROP_OFFSET,
  cardHeight,
  gridBackground,
  hitTestCard,
  nearestCompatibleInPin,
  resetViewportToContent,
  viewportCssTransform,
} from "./geometry.js";
import "../../styles/v2-blueprint.css";

/** jsdom / 首次挂载还没有布局时的兜底视口尺寸。 */
const FALLBACK_SIZE: ViewportSize = { w: 1280, h: 800 };
const EMPTY_PINS: ReadonlySet<string> = new Set();
const EMPTY_WIRES: readonly never[] = [];
const ALL_NODE_KINDS: readonly BlueprintNodeKind[] = ["work", "review", "repo", "rule", "handoff"];

interface PointerSample {
  x: number;
  y: number;
}

type DragState =
  | { kind: "pan"; startX: number; startY: number; panX: number; panY: number; moved: boolean }
  | { kind: "card"; nodeId: string; startX: number; startY: number; originX: number; originY: number; moved: boolean }
  | { kind: "wire"; startX: number; startY: number; fromNode: string; fromPin: string; moved: boolean }
  | null;

interface PaletteState {
  screen: PointerSample;
  world: BlueprintPoint;
  kinds: readonly BlueprintNodeKind[];
  pinType: BlueprintPinType | null;
}

interface MenuState {
  screen: PointerSample;
  nodeId: string;
}

interface InlineError {
  nodeId: string;
  message: string;
}

export interface BlueprintDeskProps {
  className?: string;
}

function classNames(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

export function BlueprintDesk({ className }: BlueprintDeskProps = {}) {
  const deskRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState<GraphViewport>(() => resetViewport());
  const [size, setSize] = useState<ViewportSize>(FALLBACK_SIZE);
  const [panning, setPanning] = useState(false);
  const [palette, setPalette] = useState<PaletteState | null>(null);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [inlineError, setInlineError] = useState<InlineError | null>(null);

  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const dragRef = useRef<DragState>(null);
  const lastPointerDownRef = useRef<PointerSample | null>(null);
  const measuredRef = useRef(false);
  const autoFitRef = useRef(false);
  const paletteRef = useRef<PaletteState | null>(null);
  paletteRef.current = palette;
  const lastContextNodeRef = useRef<string | null>(null);

  const nodes = useBlueprintStore((state) => state.nodes);
  const wires = useBlueprintStore((state) => state.wires);
  const conflicts = useBlueprintStore((state) => state.conflicts);
  const members = useBlueprintStore((state) => state.members);
  const teamName = useBlueprintStore((state) => state.teamName);
  const localOnly = useBlueprintStore((state) => state.localOnly);
  const selectedNodeId = useBlueprintStore((state) => state.selectedNodeId);
  const spotlightUserId = useBlueprintStore((state) => state.spotlightUserId);
  const pending = useBlueprintStore((state) => state.pending);
  const dossierNodeId = useBlueprintStore((state) => state.dossierNodeId);

  const nodeMap = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);

  const collisionWires = useMemo(() => repoCollisionWires(nodes, wires), [nodes, wires]);
  const conflictSet = useMemo(() => conflictNodeIds(nodes, conflicts), [nodes, conflicts]);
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
  const menuNode = menu ? nodeMap.get(menu.nodeId) ?? null : null;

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

  const closePalette = useCallback(() => {
    setPalette(null);
    if (useBlueprintStore.getState().pending) useBlueprintStore.getState().cancelWire();
  }, []);

  const closeMenu = useCallback((focusCard = true) => {
    setMenu(null);
    if (!focusCard) return;
    const nodeId = lastContextNodeRef.current;
    if (!nodeId) return;
    const element = deskRef.current?.querySelector<HTMLElement>(`[data-node-id="${nodeId}"]`);
    element?.focus();
  }, []);

  const showInlineError = useCallback((nodeId: string, message: string) => {
    setInlineError({ nodeId, message });
  }, []);

  // 画桌自己保证有数据：没有团队上下文时落到干净的个人桌面。
  // 已经是 ready 时 init 直接返回，重复挂载也不会重拉。
  useEffect(() => {
    void useBlueprintStore.getState().init();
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
    const node = useBlueprintStore.getState().nodes.find((entry) => entry.id === nodeId);
    if (!node) return;
    const state = useBlueprintStore.getState();
    if (state.pending) state.cancelWire();
    state.select(nodeId);
    setMenu(null);
    setPalette(null);
    dragRef.current = {
      kind: "card",
      nodeId,
      startX: event.clientX,
      startY: event.clientY,
      originX: node.x,
      originY: node.y,
      moved: false,
    };
  }, []);

  const handleCardContextMenu = useCallback((event: ReactMouseEvent<HTMLElement>, nodeId: string) => {
    event.preventDefault();
    event.stopPropagation();
    const state = useBlueprintStore.getState();
    if (state.pending) state.cancelWire();
    state.select(nodeId);
    setPalette(null);
    lastContextNodeRef.current = nodeId;
    setMenu({ screen: { x: event.clientX, y: event.clientY }, nodeId });
  }, []);

  const handleDeskPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("[data-node-id], button, .bp-titlebar, .bp-palette, .bp-menu, .bp-wire-layer, .bp-dossier-backdrop")) {
      return;
    }
    const state = useBlueprintStore.getState();
    if (state.pending) state.cancelWire();
    if (state.selectedNodeId) state.select(null);
    setPalette(null);
    setMenu(null);
    dragRef.current = {
      kind: "pan",
      startX: event.clientX,
      startY: event.clientY,
      panX: viewportRef.current.pan.x,
      panY: viewportRef.current.pan.y,
      moved: false,
    };
    setPanning(true);
  };

  const handleDeskContextMenu = (event: ReactMouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest("[data-node-id], .bp-palette, .bp-menu, .bp-dossier-backdrop, .bp-wire-layer")) return;
    event.preventDefault();
    const state = useBlueprintStore.getState();
    if (state.pending) {
      state.cancelWire();
      setPalette(null);
      return;
    }
    setMenu(null);
    setPalette({
      screen: { x: event.clientX, y: event.clientY },
      world: toWorldPoint(event.clientX, event.clientY),
      kinds: ["work", "review", "repo", "rule", "handoff"],
      pinType: null,
    });
  };

  const handleDeskKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape") return;
    const state = useBlueprintStore.getState();
    if (palette) {
      closePalette();
      return;
    }
    if (menu) {
      closeMenu();
      return;
    }
    if (state.pending) state.cancelWire();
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

      if (drag.kind === "card") {
        const zoom = viewportRef.current.zoom;
        useBlueprintStore.getState().moveNodeTo(drag.nodeId, drag.originX + dx / zoom, drag.originY + dy / zoom);
        return;
      }

      const world = toWorldPoint(event.clientX, event.clientY);
      const hover = hitTestCard(useBlueprintStore.getState().nodes, world);
      useBlueprintStore.getState().moveWire(world, hover);
    };

    const finishWire = async (drag: Extract<DragState, { kind: "wire" }>, event: PointerEvent) => {
      const state = useBlueprintStore.getState();
      const active = state.pending;
      if (!drag.moved) {
        state.cancelWire();
        return;
      }
      if (!active) return;
      const world = toWorldPoint(event.clientX, event.clientY);
      const target = nearestCompatibleInPin(state.nodes, state.wires, active.fromNode, active.fromPin, world);
      if (target) {
        const result = await state.connect({
          fromNode: active.fromNode,
          fromPin: active.fromPin,
          toNode: target.nodeId,
          toPin: target.pinId,
          type: active.type,
        });
        if (!result.ok) {
          showInlineError(active.fromNode, result.message);
          useBlueprintStore.getState().cancelWire();
        }
        return;
      }
      setPalette({
        screen: { x: event.clientX, y: event.clientY },
        world,
        kinds: creatableKindsForPin(active.type),
        pinType: active.type,
      });
    };

    const onUp = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      dragRef.current = null;

      if (drag.kind === "pan") {
        setPanning(false);
        return;
      }

      if (drag.kind === "card") {
        if (drag.moved) {
          useBlueprintStore.getState().commitNodePosition(drag.nodeId);
        }
        return;
      }

      void finishWire(drag, event);
    };

    const onCancel = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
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

  // 点外面收起浮层与菜单。
  useEffect(() => {
    if (!palette) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest(".bp-palette")) return;
      closePalette();
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [palette, closePalette]);

  useEffect(() => {
    if (!menu) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest(".bp-menu")) return;
      closeMenu(false);
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [menu, closeMenu]);

  const createFromPalette = (kind: BlueprintNodeKind) => {
    const request = paletteRef.current;
    if (!request) return;
    setPalette(null);
    void (async () => {
      const store = useBlueprintStore.getState();
      const node = await store.createNode({
        kind,
        title: DEFAULT_NODE_TITLE[kind],
        x: request.world.x + DROP_OFFSET,
        y: request.world.y + DROP_OFFSET,
      });
      if (!node) {
        if (useBlueprintStore.getState().pending) useBlueprintStore.getState().cancelWire();
        return;
      }
      const active = useBlueprintStore.getState().pending;
      if (active) {
        const toPin = firstInPinFor(kind, active.type);
        if (toPin) {
          const result = await useBlueprintStore.getState().connect({
            fromNode: active.fromNode,
            fromPin: active.fromPin,
            toNode: node.id,
            toPin,
            type: active.type,
          });
          if (!result.ok) showInlineError(node.id, result.message);
        }
        if (useBlueprintStore.getState().pending) useBlueprintStore.getState().cancelWire();
      }
      // 建卡后立即进入编辑态：标题输入框自动聚焦，用户不会留下半截占位标题。
      store.openDossier(node.id);
    })();
  };

  const openCreateAtCenter = () => {
    const world = screenToWorld({ x: sizeRef.current.w / 2, y: sizeRef.current.h / 2 }, viewportRef.current, sizeRef.current);
    setPalette({
      screen: { x: Math.max(24, sizeRef.current.w / 2 - 160), y: Math.max(72, sizeRef.current.h / 2 - 130) },
      world,
      kinds: ALL_NODE_KINDS,
      pinType: null,
    });
  };

  const zoomBy = (delta: number) => setViewport((current) => stepZoom(current, delta, sizeRef.current));
  const fitContent = () => setViewport(resetViewportToContent(nodes, sizeRef.current));

  const grid = gridBackground(viewport, size);
  const errorNode = inlineError ? nodeMap.get(inlineError.nodeId) : undefined;

  return (
    <div
      ref={deskRef}
      className={classNames("bp-desk", "v2-desk", panning && "bp-desk--panning", pending && "bp-desk--wiring", className)}
      role="application"
      aria-label="蓝图共创桌"
      data-testid="blueprint-desk"
      onPointerDown={handleDeskPointerDown}
      onPointerDownCapture={(event) => {
        lastPointerDownRef.current = { x: event.clientX, y: event.clientY };
      }}
      onContextMenu={handleDeskContextMenu}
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
        <BlueprintWireLayer nodes={nodes} wires={wires} pending={pending} />
        {nodes.map((node) => (
          <BlueprintNodeCard
            key={node.id}
            node={node}
            selected={selectedNodeId === node.id}
            lit={spotlight.lit.has(node.id)}
            dimmed={spotlight.dimmed.has(node.id)}
            conflicted={conflictSet.has(node.id) || collisionWires.has(node.id)}
            connectedPins={connectedPins.get(node.id) ?? EMPTY_PINS}
            collisionWires={collisionWires.get(node.id) ?? EMPTY_WIRES}
            onCardPointerDown={handleCardPointerDown}
            onCardContextMenu={handleCardContextMenu}
          />
        ))}
        {inlineError && errorNode ? (
          <p
            className="bp-inline-error"
            role="status"
            style={{ left: errorNode.x, top: errorNode.y + cardHeight(errorNode.kind) + 6 }}
          >
            {inlineError.message}
          </p>
        ) : null}
      </div>

      <header className="bp-titlebar">
        <span className="bp-titlebar-team">{teamName}</span>
        {localOnly ? <span className="bp-titlebar-tag">本机</span> : null}
        <span className="bp-titlebar-count">
          {nodes.length} 张卡 · {wires.length} 条线
        </span>
        <button type="button" className="bp-new-card" onClick={openCreateAtCenter}>
          + 新建卡片
        </button>
        <span className="bp-titlebar-sep" aria-hidden="true" />
        <div className="bp-zoom-group" role="group" aria-label="画桌缩放与归位">
          <button
            type="button"
            className="bp-zoom-btn"
            aria-label="缩小画桌"
            onClick={() => zoomBy(-ZOOM_BUTTON_STEP)}
          >
            －
          </button>
          <span className="bp-zoom-readout" aria-label={`当前缩放 ${Math.round(clampZoom(viewport.zoom) * 100)}%`}>
            {Math.round(clampZoom(viewport.zoom) * 100)}%
          </span>
          <button
            type="button"
            className="bp-zoom-btn"
            aria-label="放大画桌"
            onClick={() => zoomBy(ZOOM_BUTTON_STEP)}
          >
            ＋
          </button>
          <button type="button" className="bp-zoom-btn" aria-label="把卡片归位到视野中央" onClick={fitContent}>
            归位
          </button>
        </div>
      </header>

      {nodes.length === 0 ? <p className="bp-desk-empty">点「+ 新建卡片」开始</p> : null}

      {palette ? (
        <CreateNodePalette
          position={palette.screen}
          kinds={palette.kinds}
          pinType={palette.pinType}
          onCreate={createFromPalette}
          onClose={closePalette}
        />
      ) : null}

      {menu && menuNode ? (
        <NodeContextMenu position={menu.screen} node={menuNode} onClose={() => closeMenu()} />
      ) : null}

      {dossierNode ? <DiveInDossier node={dossierNode} /> : null}
    </div>
  );
}
