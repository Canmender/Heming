/**
 * 灵动岛宿主：顶部中央唯一黑曜石悬浮胶囊（top: 12px）。
 *
 * - 静息态：极简 36px 胶囊（空间状态 + 成员/AI 头像叠层），点击展开活动或切换面板；
 * - 实时活动态：`DynamicIslandPill`（P0 抢占时右侧出 `IslandSecondaryPill`），点击展开活动卡片；
 * - 跨看板传递：拖卡靠近顶部（clientY < 130）或点卡片 ↗ 时原地弹出看板投放槽。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { WorkspaceTeam } from "@heming/shared";
import { fetchWorkspaceTeams } from "../../lib/api.js";
import { CANVAS_FILE_DRAG_MIME, parseCanvasFileDrag, type CanvasFileDragPayload } from "../../lib/blueprint/fileDrag.js";
import { startIslandAdapters } from "../../lib/island/adapters.js";
import {
  islandActivityConversationId,
  islandAnnouncement,
} from "../../lib/island/labels.js";
import type { IslandActivity, IslandRemoteAction } from "../../lib/island/types.js";
import { useBlueprintStore } from "../../store/blueprint.js";
import {
  useIslandPreferences,
  useIslandSnapshot,
  useIslandStore,
} from "../../store/island.js";
import {
  DynamicIslandPill,
  IslandSecondaryPill,
  type IslandPresence,
} from "./DynamicIslandPill.js";
import { STAMP_DRAG_MIME, type BlueprintStamp } from "../blueprint/BlueprintNodeCard.js";
import { IslandExpandedView } from "./IslandExpandedView.js";
import "../../styles/v2-island.css";

function BoardIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <rect x="2" y="2.5" width="5" height="4.5" rx="1" />
      <rect x="9" y="2.5" width="5" height="6.5" rx="1" />
      <rect x="2" y="9" width="5" height="4.5" rx="1" />
      <rect x="9" y="11" width="5" height="2.5" rx="1" />
    </svg>
  );
}

function GridSparkIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <rect x="2.5" y="2.5" width="4.2" height="4.2" rx="1" />
      <rect x="9.3" y="2.5" width="4.2" height="4.2" rx="1" />
      <rect x="2.5" y="9.3" width="4.2" height="4.2" rx="1" />
      <rect x="9.3" y="9.3" width="4.2" height="4.2" rx="1" />
    </svg>
  );
}

function startStampDrag(event: React.DragEvent<HTMLElement>, stamp: BlueprintStamp) {
  event.stopPropagation();
  event.dataTransfer.setData(STAMP_DRAG_MIME, JSON.stringify(stamp));
  event.dataTransfer.effectAllowed = "copy";
}

const HOVER_HINT_DELAY_MS = 280;
const CARD_NEAR_ISLAND_EVENT = "heming:card-drag-near-island";
const CARD_LEAVE_ISLAND_EVENT = "heming:card-drag-leave-island";

const FOCUSABLE_SELECTOR =
  "button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

type TransferDragState =
  | { kind: "card"; nodeId: string; shiftKey: boolean }
  | { kind: "frame"; frameId: string; title: string; cardCount: number; shiftKey: boolean };

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    target.isContentEditable
  );
}

export function DynamicIslandHost() {
  const snapshot = useIslandSnapshot();
  const preferences = useIslandPreferences();
  const now = useIslandStore((state) => state.now);
  const notices = useBlueprintStore((state) => state.notices);
  const dismissNotice = useBlueprintStore((state) => state.dismissNotice);
  const teamName = useBlueprintStore((state) => state.teamName);
  const localOnly = useBlueprintStore((state) => state.localOnly);
  const personalBoards = useBlueprintStore((state) => state.personalBoards);
  const activeBoardId = useBlueprintStore((state) => state.activeBoardId);
  const activeBoardScope = useBlueprintStore((state) => state.activeBoardScope);
  const members = useBlueprintStore((state) => state.members);
  const nodes = useBlueprintStore((state) => state.nodes);
  const wires = useBlueprintStore((state) => state.wires);
  const spotlightUserId = useBlueprintStore((state) => state.spotlightUserId);
  const topMenuRequest = useBlueprintStore((state) => state.topMenuRequest);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const clusterRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const focusAfterExpandRef = useRef(false);
  const announcedIdRef = useRef<string | null>(null);
  const handledTopMenuTokenRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const [hoverHint, setHoverHint] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [teams, setTeams] = useState<WorkspaceTeam[]>([]);
  const [transferDrag, setTransferDrag] = useState<TransferDragState | null>(null);
  const [fileTransferDrag, setFileTransferDrag] = useState<CanvasFileDragPayload | null>(null);
  const [closing, setClosing] = useState(false);
  const [menuMode, setMenuMode] = useState<"closed" | "team" | "boards" | "integrations">("closed");
  const [newBoardName, setNewBoardName] = useState("");

  const loadTeams = useCallback(() => {
    void fetchWorkspaceTeams()
      .then((res) => setTeams(res.teams))
      .catch(() => undefined);
  }, []);

  const presence = useMemo<IslandPresence>(() => {
    const onlineCount = members.filter((member) => member.online).length;
    const personalName =
      personalBoards.find((board) => board.id === activeBoardId)?.name ?? "个人看板（默认）";
    return {
      kind: localOnly ? "personal" : "team",
      spaceName: localOnly ? personalName : teamName,
      onlineCount,
      memberCount: members.length,
      pendingSeals: nodes.filter((node) => node.status === "in_review").length,
      cardCount: nodes.length,
      members: members.map((member) => ({
        userId: member.userId,
        displayName: member.displayName,
        online: member.online,
      })),
    };
  }, [activeBoardId, localOnly, members, nodes, personalBoards, teamName]);

  const expanded = snapshot.presentation === "expanded" && snapshot.primary !== null;

  useEffect(() => {
    if (!preferences.enabledInApp) return;
    return startIslandAdapters();
  }, [preferences.enabledInApp]);

  useEffect(() => {
    const primary = snapshot.primary;
    if (primary === null) {
      announcedIdRef.current = null;
      setAnnouncement("");
      return;
    }
    if (announcedIdRef.current === primary.id) return;
    announcedIdRef.current = primary.id;
    const text = islandAnnouncement(primary);
    if (text !== null) setAnnouncement(text);
  }, [snapshot.primary]);

  // 监听拖卡靠近顶部灵动岛：自动弹开跨看板投放槽
  useEffect(() => {
    const onNear = (event: Event) => {
      const detail = (event as CustomEvent<{ nodeId?: string; frameId?: string; title?: string; cardCount?: number; shiftKey?: boolean }>).detail;
      if (!detail?.nodeId && !detail?.frameId) return;
      setTransferDrag((prev) => {
        const shiftKey = Boolean(detail.shiftKey);
        if (detail.frameId) {
          return prev?.kind === "frame"
            && prev.frameId === detail.frameId
            && prev.title === (detail.title ?? "分组")
            && prev.cardCount === (detail.cardCount ?? 0)
            && prev.shiftKey === shiftKey
            ? prev
            : { kind: "frame", frameId: detail.frameId, title: detail.title ?? "分组", cardCount: detail.cardCount ?? 0, shiftKey };
        }
        return prev?.kind === "card" && prev.nodeId === detail.nodeId && prev.shiftKey === shiftKey
          ? prev
          : { kind: "card", nodeId: detail.nodeId!, shiftKey };
      });
      loadTeams();
    };
    const onLeave = () => setTransferDrag(null);
    window.addEventListener(CARD_NEAR_ISLAND_EVENT, onNear);
    window.addEventListener(CARD_LEAVE_ISLAND_EVENT, onLeave);
    return () => {
      window.removeEventListener(CARD_NEAR_ISLAND_EVENT, onNear);
      window.removeEventListener(CARD_LEAVE_ISLAND_EVENT, onLeave);
    };
  }, [loadTeams]);

  // 文件从任务资料袋拖到顶部时，同样展开跨看板投放槽。
  useEffect(() => {
    const onDragOver = (event: DragEvent) => {
      const types = Array.from(event.dataTransfer?.types ?? []);
      if (!types.includes(CANVAS_FILE_DRAG_MIME)) return;
      if (event.clientY >= 150) {
        setFileTransferDrag(null);
        return;
      }
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
      const payload = parseCanvasFileDrag(event.dataTransfer?.getData(CANVAS_FILE_DRAG_MIME) ?? "");
      if (payload) {
        setFileTransferDrag((current) => current?.fileId === payload.fileId ? current : payload);
        loadTeams();
      }
    };
    const clear = () => setFileTransferDrag(null);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", clear);
    window.addEventListener("dragend", clear);
    return () => {
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", clear);
      window.removeEventListener("dragend", clear);
    };
  }, [loadTeams]);

  // 跨看板松手投放处理
  useEffect(() => {
    if (!transferDrag) return;
    const onMove = (event: PointerEvent) => {
      setTransferDrag((prev) => (prev && prev.shiftKey !== event.shiftKey ? { ...prev, shiftKey: event.shiftKey } : prev));
    };
    const onUp = (event: PointerEvent) => {
      const target = document
        .elementFromPoint?.(event.clientX, event.clientY)
        ?.closest<HTMLElement>("[data-board-drop-id]");
      if (target) {
        const scope: "team" | "personal" = target.dataset.boardDropScope === "team" ? "team" : "personal";
        const id = target.dataset.boardDropId;
        if (id) {
          const destination = { scope, id, name: target.dataset.boardDropName };
          if (transferDrag.kind === "frame") {
            void useBlueprintStore
              .getState()
              .transferFrameToBoard(transferDrag.frameId, destination, transferDrag.shiftKey ? "move" : "copy");
          } else {
            void useBlueprintStore
              .getState()
              .transferNodeToBoard(transferDrag.nodeId, destination, transferDrag.shiftKey ? "move" : "copy");
          }
        }
      }
      setTransferDrag(null);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp, true);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp, true);
    };
  }, [transferDrag]);

  const transferCurrentToBoard = (destination: { scope: "personal" | "team"; id: string; name: string }) => {
    const current = transferDrag;
    if (!current) return;
    if (current.kind === "frame") {
      void useBlueprintStore
        .getState()
        .transferFrameToBoard(current.frameId, destination, current.shiftKey ? "move" : "copy");
    } else {
      void useBlueprintStore
        .getState()
        .transferNodeToBoard(current.nodeId, destination, current.shiftKey ? "move" : "copy");
    }
    setTransferDrag(null);
  };

  const restoreFocusToPill = useCallback(() => {
    window.requestAnimationFrame(() => {
      containerRef.current
        ?.querySelector<HTMLElement>("[data-testid='island-compact'], [data-testid='island-minimal'], [data-testid='island-dormant']")
        ?.focus();
    });
  }, []);

  const close = useCallback(
    (restoreFocus: boolean) => {
      if (closeTimerRef.current !== null) return;
      const finish = () => {
        closeTimerRef.current = null;
        setClosing(false);
        useIslandStore.getState().setExpanded(false);
        if (restoreFocus) restoreFocusToPill();
      };
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        finish();
        return;
      }
      setClosing(true);
      closeTimerRef.current = window.setTimeout(finish, 180);
    },
    [restoreFocusToPill],
  );

  const open = useCallback(() => {
    const state = useIslandStore.getState();
    if (state.snapshot.primary === null) return;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
      setClosing(false);
    }
    focusAfterExpandRef.current = true;
    state.setExpanded(true);
  }, []);

  useEffect(() => {
    if (!expanded || !focusAfterExpandRef.current) return;
    focusAfterExpandRef.current = false;
    const frame = window.requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (panel === null) return;
      if (panel.contains(document.activeElement)) return;
      const first = panel.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ?? panel;
      first.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [expanded]);

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const container = containerRef.current;
      if (container === null) return;
      if (!(event.target instanceof Node) || !container.contains(event.target)) return;
      event.preventDefault();
      close(true);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [expanded, close]);

  useEffect(() => {
    if (!expanded && menuMode === "closed") return;
    const onPointerDown = (event: PointerEvent) => {
      const container = containerRef.current;
      if (container === null) return;
      if (event.target instanceof Node && container.contains(event.target)) return;
      if (expanded) close(false);
      if (menuMode !== "closed") setMenuMode("closed");
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [expanded, menuMode, close]);

  const latestNotice = notices.at(-1) ?? null;
  useEffect(() => {
    if (!latestNotice) return;
    const timer = window.setTimeout(() => dismissNotice(latestNotice.id), 4500);
    return () => window.clearTimeout(timer);
  }, [latestNotice, dismissNotice]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && menuMode !== "closed" && !isTypingTarget(event.target)) {
        event.preventDefault();
        setMenuMode("closed");
        return;
      }
      if (!(event.ctrlKey || event.metaKey) || !event.shiftKey || event.altKey) return;
      if (event.key.toLowerCase() !== "i") return;
      if (isTypingTarget(event.target)) return;
      const state = useIslandStore.getState();
      if (state.snapshot.primary === null) return;
      event.preventDefault();
      if (state.snapshot.presentation === "expanded") close(true);
      else open();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [close, menuMode, open]);

  const handlePointerEnter = useCallback(() => {
    if (hoverTimerRef.current !== null) window.clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = window.setTimeout(() => {
      hoverTimerRef.current = null;
      setHoverHint(true);
    }, HOVER_HINT_DELAY_MS);
  }, []);

  const handlePointerLeave = useCallback(() => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setHoverHint(false);
  }, []);

  useEffect(
    () => () => {
      if (hoverTimerRef.current !== null) window.clearTimeout(hoverTimerRef.current);
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    },
    [],
  );

  const handleAction = useCallback(
    (action: IslandRemoteAction) => {
      useIslandStore.getState().handleRemoteAction(action);
      close(false);
    },
    [close],
  );

  const handleSecondaryOpen = useCallback(
    (activity: IslandActivity) => {
      const conversationId = islandActivityConversationId(activity);
      if (conversationId !== null) {
        handleAction({ type: "nav:open-conversation", conversationId });
        return;
      }
      open();
    },
    [handleAction, open],
  );

  const toggleMenu = useCallback(
    (next: "team" | "boards" | "integrations") => {
      useIslandStore.getState().setExpanded(false);
      setMenuMode((cur) => {
        const resolved = cur === next ? "closed" : next;
        if (resolved === "boards" || resolved === "team") loadTeams();
        return resolved;
      });
    },
    [loadTeams],
  );

  useEffect(() => {
    if (!topMenuRequest || handledTopMenuTokenRef.current === topMenuRequest.token) return;
    handledTopMenuTokenRef.current = topMenuRequest.token;
    useIslandStore.getState().setExpanded(false);
    if (topMenuRequest.mode === "boards" || topMenuRequest.mode === "team") loadTeams();
    setMenuMode(topMenuRequest.mode);
  }, [loadTeams, topMenuRequest]);

  const createPersonalBoard = () => {
    const trimmed = newBoardName.trim();
    if (!trimmed) return;
    useBlueprintStore.getState().createPersonalBoard(trimmed);
    setNewBoardName("");
    setMenuMode("closed");
  };

  if (!preferences.enabledInApp) return null;

  const primary = snapshot.primary;

  return (
    <div
      ref={containerRef}
      className="island-slot"
      data-testid="dynamic-island"
      data-presentation={snapshot.presentation}
      data-closing={closing ? "true" : undefined}
      data-theme={snapshot.theme}
      data-motion={preferences.motionStyle}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      <div ref={clusterRef} className="island-cluster">
        {primary === null ? (
          <div className="island-tri-group" data-testid="island-tri">
            <button
              type="button"
              className={`island island-tri-pill${hoverHint ? " is-hover-hint" : ""}`}
              data-testid="island-seg-team"
              aria-expanded={menuMode === "team"}
              aria-label="团队与协作者"
              onClick={() => toggleMenu("team")}
            >
              <span
                className={`island-dot island-dot--${presence.kind === "team" ? "ok" : "muted"}`}
                aria-hidden="true"
              />
              <span>团队</span>
              <span className="island-pill-badge">
                {presence.kind === "team" ? `${presence.onlineCount} 在线` : "个人"}
              </span>
            </button>

            <button
              type="button"
              className={`island island-tri-pill island-tri-pill--board${hoverHint ? " is-hover-hint" : ""}`}
              data-testid="island-dormant"
              style={{ width: `${Math.min(280, Math.max(170, presence.spaceName.length * 14 + 112))}px` }}
              aria-expanded={menuMode === "boards"}
              aria-label={`看板 ${presence.spaceName}，${presence.cardCount} 张卡，点击切换或新建`}
              onClick={() => toggleMenu("boards")}
            >
              <BoardIcon />
              <span className="island-tri-board-name">{presence.spaceName}</span>
              <span className="island-pill-badge">{presence.cardCount} 卡</span>
            </button>

            <button
              type="button"
              className={`island island-tri-pill${hoverHint ? " is-hover-hint" : ""}`}
              data-testid="island-seg-integrations"
              aria-expanded={menuMode === "integrations"}
              aria-label="集成与更多功能"
              onClick={() => toggleMenu("integrations")}
            >
              <GridSparkIcon />
              <span>集成</span>
            </button>
          </div>
        ) : expanded ? (
          <IslandExpandedView
            snapshot={snapshot}
            now={now}
            panelRef={panelRef}
            onClose={() => close(true)}
            onAction={handleAction}
          />
        ) : (
          <>
            <DynamicIslandPill
              snapshot={snapshot}
              now={now}
              presence={presence}
              hoverHint={hoverHint}
              onOpen={open}
              expanded={expanded}
            />
            {snapshot.secondary !== null ? (
              <IslandSecondaryPill
                activity={snapshot.secondary}
                onOpen={() => handleSecondaryOpen(snapshot.secondary as IslandActivity)}
              />
            ) : null}
          </>
        )}
      </div>

      {/* 跨看板传递投放槽（拖卡靠近顶部或点击卡片 ↗ 时弹出） */}
      {transferDrag ? (
        <div className="island-panel island-transfer-panel" role="region" aria-label="跨看板传递">
          <div className="island-panel-head">
            <span>
              {transferDrag.shiftKey ? "松手移动到…" : "松手复制到…"}
              {transferDrag.kind === "frame" ? ` · ${transferDrag.title}（${transferDrag.cardCount} 卡）` : ""}
            </span>
            <small>默认保留本面板 · 按住 Shift 改为移动</small>
          </div>
          <div className="island-drop-grid">
            {personalBoards.map((board) => {
              const disabled = activeBoardScope === "personal" && activeBoardId === board.id;
              return (
                <button
                  key={board.id}
                  type="button"
                  className="island-drop-slot"
                  data-board-drop-id={board.id}
                  data-board-drop-scope="personal"
                  data-board-drop-name={board.name}
                  disabled={disabled}
                  onClick={() => transferCurrentToBoard({ scope: "personal", id: board.id, name: board.name })}
                >
                  <span>{board.name}</span>
                  <small>{disabled ? "当前" : "个人"}</small>
                </button>
              );
            })}
            {teams.map((team) => {
              const disabled = activeBoardScope === "team" && activeBoardId === team.id;
              return (
                <button
                  key={team.id}
                  type="button"
                  className="island-drop-slot"
                  data-board-drop-id={team.id}
                  data-board-drop-scope="team"
                  data-board-drop-name={team.name}
                  disabled={disabled}
                  onClick={() => transferCurrentToBoard({ scope: "team", id: team.id, name: team.name })}
                >
                  <span>{team.name}</span>
                  <small>{disabled ? "当前" : "团队"}</small>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {fileTransferDrag ? (
        <div className="island-panel island-transfer-panel" role="region" aria-label="文件跨看板传递">
          <div className="island-panel-head">
            <span>把「{fileTransferDrag.name}」复制到…</span>
            <small>文件保存在云端，原资料袋会保留</small>
          </div>
          <div className="island-drop-grid">
            {personalBoards.map((board) => {
              const disabled = activeBoardScope === "personal" && activeBoardId === board.id;
              return (
                <button
                  key={`file-${board.id}`}
                  type="button"
                  className="island-drop-slot"
                  disabled={disabled}
                  onDragOver={(event) => {
                    event.preventDefault();
                    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    void useBlueprintStore.getState().createFileCardOnBoard(fileTransferDrag, { scope: "personal", id: board.id, name: board.name });
                    setFileTransferDrag(null);
                  }}
                >
                  <span>{board.name}</span>
                  <small>{disabled ? "当前" : "个人"}</small>
                </button>
              );
            })}
            {teams.map((team) => {
              const disabled = activeBoardScope === "team" && activeBoardId === team.id;
              return (
                <button
                  key={`file-${team.id}`}
                  type="button"
                  className="island-drop-slot"
                  disabled={disabled}
                  onDragOver={(event) => {
                    event.preventDefault();
                    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    void useBlueprintStore.getState().createFileCardOnBoard(fileTransferDrag, { scope: "team", id: team.id, name: team.name });
                    setFileTransferDrag(null);
                  }}
                >
                  <span>{team.name}</span>
                  <small>{disabled ? "当前" : "团队"}</small>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* 团队面板：在线成员聚光/印章、切换与管理团队 */}
      {!expanded && !transferDrag && menuMode === "team" ? (
        <div className="island-panel island-panel--rich" role="dialog" aria-label="团队与协作者">
          <div className="island-panel-hero">
            <div>
              <div className="island-panel-eyebrow">{presence.kind === "team" ? "团队协作空间" : "个人私密空间"}</div>
              <div className="island-panel-heading">
                {presence.kind === "team" ? `${teamName} · ${presence.onlineCount}/${presence.memberCount} 在线` : "尚未切换到团队"}
              </div>
            </div>
            <button
              type="button"
              className="island-hero-action"
              data-island-entry="团队与好友"
              onClick={() => {
                setMenuMode("closed");
                useBlueprintStore.getState().openModal("team");
              }}
            >
              管理团队与好友
            </button>
          </div>

          {presence.kind === "team" ? (
            <div className="island-panel-section">
              <div className="island-panel-title">
                <span>协作成员（单击聚光 · 拖头像到卡片贴印章）</span>
              </div>
              <div className="island-member-grid">
                {members.map((member) => {
                  const lit = spotlightUserId === member.userId;
                  const activeCount = nodes.filter((n) => n.ownerId === member.userId && n.status !== "accepted").length;
                  return (
                    <button
                      key={member.userId}
                      type="button"
                      className={`island-member-card${lit ? " is-lit" : ""}`}
                      draggable
                      onDragStart={(event) =>
                        startStampDrag(event, {
                          id: member.userId,
                          name: member.displayName,
                          kind: "human",
                          avatarText: member.displayName.trim().slice(0, 1) || "人",
                        })
                      }
                      onClick={() =>
                        useBlueprintStore.getState().setSpotlight(lit ? null : member.userId)
                      }
                    >
                      <span className="island-member-avatar" data-online={member.online ? "true" : "false"}>
                        {member.displayName.trim().slice(0, 1) || "人"}
                      </span>
                      <span className="island-member-info">
                        <strong>{member.displayName}</strong>
                        <small>{member.online ? "在线" : "离线"} · {activeCount} 张进行中</small>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="island-panel-section">
            <div className="island-panel-title">
              <span>切换团队</span>
            </div>
            {teams.length === 0 ? (
              <div className="island-empty-box">
                <p className="island-panel-empty">还没有加入团队，创建一个团队即可邀请协作者同桌画图。</p>
                <button
                  type="button"
                  className="island-empty-cta"
                  onClick={() => {
                    setMenuMode("closed");
                    useBlueprintStore.getState().openModal("team");
                  }}
                >
                  创建或加入团队
                </button>
              </div>
            ) : (
              <div className="island-board-list">
                {teams.map((team) => {
                  const active = activeBoardScope === "team" && activeBoardId === team.id;
                  return (
                    <button
                      key={team.id}
                      type="button"
                      className={`island-board-item${active ? " is-active" : ""}`}
                      onClick={() => {
                        void useBlueprintStore.getState().switchTeam(team.id);
                        setMenuMode("closed");
                      }}
                    >
                      <span>{team.name}</span>
                      <small>{active ? "当前团队" : "切换"}</small>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* 看板面板：个人看板 / 团队看板切换与新建 */}
      {!expanded && !transferDrag && menuMode === "boards" ? (
        <div className="island-panel island-panel--rich" data-testid="island-board-panel" role="dialog" aria-label="切换看板">
          <div className="island-panel-hero">
            <div>
              <div className="island-panel-eyebrow">{activeBoardScope === "personal" ? "个人看板" : "团队看板"}</div>
              <div className="island-panel-heading">{presence.spaceName}</div>
            </div>
            <span className="island-hero-stat">{nodes.length} 张卡 · {wires.length} 条线</span>
          </div>

          <div className="island-panel-section">
            <div className="island-panel-title">个人看板</div>
            <div className="island-board-list">
              {personalBoards.map((board) => {
                const active = activeBoardScope === "personal" && activeBoardId === board.id;
                return (
                  <div key={board.id} className={`island-board-row${active ? " is-active" : ""}`}>
                    <button
                      type="button"
                      className={`island-board-item${active ? " is-active" : ""}`}
                      onClick={() => {
                        void useBlueprintStore.getState().switchPersonalBoard(board.id);
                        setMenuMode("closed");
                      }}
                    >
                      <span>{board.name}</span>
                      {active ? <small>当前</small> : null}
                    </button>
                    {!board.isDefault ? (
                      <button
                        type="button"
                        className="island-board-del"
                        aria-label={`删除个人看板 ${board.name}`}
                        title="删除看板"
                        onClick={() => void useBlueprintStore.getState().deletePersonalBoard(board.id)}
                      >
                        ×
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <div className="island-new-board">
              <input
                type="text"
                value={newBoardName}
                placeholder="新建个人看板名称…"
                onChange={(event) => setNewBoardName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    createPersonalBoard();
                  }
                }}
              />
              <button type="button" onClick={createPersonalBoard}>
                创建
              </button>
            </div>
          </div>

          <div className="island-panel-section">
            <div className="island-panel-title">
              <span>团队看板</span>
              <button
                type="button"
                className="island-link-btn"
                data-island-entry="团队与好友"
                onClick={() => {
                  setMenuMode("closed");
                  useBlueprintStore.getState().openModal("team");
                }}
              >
                管理团队
              </button>
            </div>
            {teams.length === 0 ? (
              <p className="island-panel-empty">暂无团队，点左侧「团队」创建或加入</p>
            ) : (
              <div className="island-board-list">
                {teams.map((team) => {
                  const active = activeBoardScope === "team" && activeBoardId === team.id;
                  return (
                    <button
                      key={team.id}
                      type="button"
                      className={`island-board-item${active ? " is-active" : ""}`}
                      onClick={() => {
                        void useBlueprintStore.getState().switchTeam(team.id);
                        setMenuMode("closed");
                      }}
                    >
                      <span>{team.name}</span>
                      {active ? <small>当前</small> : null}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* 集成面板：工作流辅助工具与配置 */}
      {!expanded && !transferDrag && menuMode === "integrations" ? (
        <div className="island-panel island-panel--rich" role="dialog" aria-label="集成与功能">
          <div className="island-panel-hero">
            <div>
              <div className="island-panel-eyebrow">工作流集成</div>
              <div className="island-panel-heading">知识、模型与外部连接</div>
            </div>
          </div>
          <div className="island-int-grid">
            <button
              type="button"
              className="island-int-btn"
              data-island-entry="脉络知识库"
              onClick={() => {
                setMenuMode("closed");
                useBlueprintStore.getState().openOverlay("knowledge");
              }}
            >
              <strong>脉络知识库</strong>
              <small>团队活记忆与工艺库</small>
            </button>
            <button
              type="button"
              className="island-int-btn"
              data-island-entry="API 设置"
              onClick={() => {
                setMenuMode("closed");
                useBlueprintStore.getState().openModal("model");
              }}
            >
              <strong>API 设置</strong>
              <small>本地与云端模型配置</small>
            </button>
            <button
              type="button"
              className="island-int-btn"
              data-island-entry="开放平台"
              onClick={() => {
                setMenuMode("closed");
                useBlueprintStore.getState().openModal("openPlatform");
              }}
            >
              <strong>开放平台</strong>
              <small>API 令牌与外部交付</small>
            </button>
            <button
              type="button"
              className="island-int-btn"
              data-island-entry="设置"
              onClick={() => {
                setMenuMode("closed");
                useBlueprintStore.getState().openModal("settings");
              }}
            >
              <strong>设置</strong>
              <small>主题、外观与偏好</small>
            </button>
          </div>
        </div>
      ) : null}

      {latestNotice && !transferDrag && menuMode === "closed" ? (
        <div className="island-notice" data-tone={latestNotice.tone} role="status" aria-live="polite">
          <span className="island-notice-text">{latestNotice.text}</span>
          <button
            type="button"
            className="island-notice-close"
            aria-label="关闭提示"
            onClick={() => dismissNotice(latestNotice.id)}
          >
            关闭
          </button>
        </div>
      ) : null}

      <div role="status" aria-live="polite" className="sr-only" data-testid="island-live">
        {announcement}
      </div>
    </div>
  );
}
