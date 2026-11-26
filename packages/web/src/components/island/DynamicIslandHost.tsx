/**
 * 灵动岛宿主：接在 TopBar 正中槽位里的唯一入口（形态 A）。
 *
 * 它只做「容器 + 交互收口」：活动账本与四态在 store/scheduler，文案在 labels，
 * 数据接入在 adapters。这样 DOM 结构不会随数据源膨胀，也方便单独测键盘与焦点。
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { startIslandAdapters } from "../../lib/island/adapters.js";
import { useFlipMorph } from "../../lib/motion/useFlipMorph.js";
import {
  islandActivityConversationId,
  islandAnnouncement,
} from "../../lib/island/labels.js";
import type { IslandActivity, IslandRemoteAction } from "../../lib/island/types.js";
import {
  useIslandPreferences,
  useIslandSnapshot,
  useIslandStore,
} from "../../store/island.js";
import {
  DynamicIslandPill,
  IslandDormantPill,
  IslandSecondaryPill,
} from "./DynamicIslandPill.js";
import { IslandExpandedView } from "./IslandExpandedView.js";
import { IslandCabin } from "./IslandCabin.js";
import { useBlueprintStore } from "../../store/blueprint.js";

/** hover 去抖：280ms 内不响应，超过才点亮 1px 描边（§8.1 第 5 条）。 */
const HOVER_HINT_DELAY_MS = 280;

const FOCUSABLE_SELECTOR =
  "button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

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
  const cabinOpen = useBlueprintStore((state) => state.cabinOpen);
  const notices = useBlueprintStore((state) => state.notices);
  const dismissNotice = useBlueprintStore((state) => state.dismissNotice);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const clusterRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const focusAfterExpandRef = useRef(false);
  const announcedIdRef = useRef<string | null>(null);

  const [hoverHint, setHoverHint] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const expanded = snapshot.presentation === "expanded" && snapshot.primary !== null;

  /* 形态切换的几何补间：dormant → compact → expanded 每次换 DOM 尺寸，
     FLIP 从上一帧的真实矩形出发，280ms 临界阻尼收尾；暂停动画时直接跳过。 */
  useFlipMorph(
    clusterRef,
    `${snapshot.presentation}:${snapshot.primary?.id ?? "dormant"}`,
    {
      durationMs: 280,
      morphRadius: true,
      disabled: snapshot.animationsPaused,
    },
  );

  useEffect(() => {
    if (!preferences.enabledInApp) return;
    return startIslandAdapters();
  }, [preferences.enabledInApp]);

  // 读屏播报只在新活动占主槽时发生一次（§8.2），P2+ 由 islandAnnouncement 返回 null。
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

  const restoreFocusToPill = useCallback(() => {
    window.requestAnimationFrame(() => {
      containerRef.current
        ?.querySelector<HTMLElement>("[data-testid='island-compact'], [data-testid='island-minimal'], [data-testid='island-dormant']")
        ?.focus();
    });
  }, []);

  const close = useCallback(
    (restoreFocus: boolean) => {
      useIslandStore.getState().setExpanded(false);
      if (restoreFocus) restoreFocusToPill();
    },
    [restoreFocusToPill],
  );

  const open = useCallback(() => {
    const state = useIslandStore.getState();
    if (state.snapshot.primary === null) return;
    focusAfterExpandRef.current = true;
    state.setExpanded(true);
  }, []);

  // 展开后把焦点送进卡片，避免键盘用户还要多按一次 Tab。
  useEffect(() => {
    if (!expanded || !focusAfterExpandRef.current) return;
    focusAfterExpandRef.current = false;
    const frame = window.requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (panel === null) return;
      // 卡片自己已经把焦点落在安全键上（HITL 的「全部拒绝」）时不再抢回来。
      if (panel.contains(document.activeElement)) return;
      const first = panel.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ?? panel;
      first.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [expanded]);

  // Esc：只在焦点位于岛内时收起，避免和会话弹窗抢同一个按键。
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

  // 点外部收起（不抢焦点，用户点的位置优先）。活动卡与指挥舱共用同一个容器边界。
  useEffect(() => {
    if (!expanded && !cabinOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const container = containerRef.current;
      if (container === null) return;
      if (event.target instanceof Node && container.contains(event.target)) return;
      if (expanded) close(false);
      if (cabinOpen) useBlueprintStore.getState().setCabinOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [expanded, cabinOpen, close]);

  // 蓝图提示只展示最新一条，4.5 秒后自动收起，避免提示堆叠遮住画桌。
  const latestNotice = notices.at(-1) ?? null;
  useEffect(() => {
    if (!latestNotice) return;
    const timer = window.setTimeout(() => dismissNotice(latestNotice.id), 4500);
    return () => window.clearTimeout(timer);
  }, [latestNotice, dismissNotice]);

  // Ctrl/⌘+Shift+I：聚焦并切换展开（避开 Ctrl+B / Ctrl+K / Alt+1..0）。
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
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
  }, [close, open]);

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

  const closeCabin = useCallback(() => {
    useBlueprintStore.getState().setCabinOpen(false);
  }, []);

  const toggleCabin = useCallback(() => {
    const state = useBlueprintStore.getState();
    // 舱与「活动卡片展开」互斥：舱要的是整块桌面，卡片要的是一条消息。
    if (!state.cabinOpen) useIslandStore.getState().setExpanded(false);
    state.setCabinOpen(!state.cabinOpen);
    if (state.cabinOpen) requestAnimationFrame(restoreFocusToPill);
  }, [restoreFocusToPill]);

  // 指挥舱开着时 Esc 先收舱；输入框里的 Esc 让给输入法/浮层。
  useEffect(() => {
    if (!cabinOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || isTypingTarget(event.target)) return;
      event.preventDefault();
      closeCabin();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [cabinOpen, closeCabin]);

  if (!preferences.enabledInApp) return null;

  const primary = snapshot.primary;

  return (
    <div
      ref={containerRef}
      className="island-slot"
      data-testid="dynamic-island"
      data-presentation={snapshot.presentation}
      data-theme={snapshot.theme}
      data-motion={preferences.motionStyle}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      <div ref={clusterRef} className="island-cluster">
        {primary === null ? (
          <IslandDormantPill onOpen={toggleCabin} expanded={cabinOpen} />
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
              hoverHint={hoverHint}
              onOpen={toggleCabin}
              expanded={cabinOpen}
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
      {expanded ? null : cabinOpen ? (
        <div className="island-cabin-layer" data-open="true">
          <IslandCabin onClose={closeCabin} />
        </div>
      ) : null}
      {latestNotice && !cabinOpen ? (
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
