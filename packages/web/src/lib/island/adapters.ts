/**
 * 灵动岛数据适配器：把既有数据源（HITL / 轮次进度 / 子代理 / 主题 / 弹窗）翻译成活动。
 *
 * 设计原则：
 * 1. 只订阅、不改造数据源——`turnProgress` 仍是唯一轮次真源，岛只是它的一个视图；
 * 2. 所有克制规则（何时自动展开）在这里拿到 page/会话上下文后交给 store 判断；
 * 3. 幂等：同一事实重复到达只 upsert 同 id 活动，由 store 合并成原地刷新。
 */
import { hasOpenModal, subscribeModalState } from "../../components/useModalA11y.js";
import { useChatStore } from "../../store/chat.js";
import { useHitlStore } from "../../store/hitl.js";
import { useIslandStore } from "../../store/island.js";
import { useUiStore } from "../../store/ui.js";
import { listTurnProgress, subscribeTurnProgress } from "../agentRuntime/turnProgress.js";
import { activeSubagentRuns, subscribeSubagentRuns } from "../agentRuntime/subagentRuns.js";
import {
  queuedSubagentJobCount,
  subscribeSubagentJobs,
} from "../agentRuntime/subagentJobs.js";
import { buildChangePreview, type ChangePreview } from "../hitl/preview.js";
import { hitlActivityId, turnProgressActivityId } from "./types.js";

function conversationLabel(conversationId: string, fallback = "当前会话"): string {
  const conversations = useChatStore.getState().conversations;
  const conversation = conversations.find((item) => item.id === conversationId);
  const title = conversation?.title?.trim();
  if (title) return title;
  const agentName = conversation?.agent?.name?.trim();
  return agentName || fallback;
}

function safePreview(toolName: string, argsJson: string): ChangePreview | null {
  try {
    return buildChangePreview(toolName, argsJson);
  } catch {
    // 预览只是锦上添花：参数是脏数据时宁可没有 diff，也不能让审批卡整体崩掉。
    return null;
  }
}

function currentTheme(): "light" | "dark" {
  try {
    return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function mediaMatches(query: string): boolean {
  try {
    return typeof window.matchMedia === "function" && window.matchMedia(query).matches;
  } catch {
    return false;
  }
}

/**
 * 启动适配器。返回幂等的清理函数（React StrictMode 下会立即 start→cleanup→start）。
 */
export function startIslandAdapters(): () => void {
  const cleanups: Array<() => void> = [];
  const store = () => useIslandStore.getState();

  // ---- 环境事实：主题 / 窄屏 / 减弱动效 / 主窗模态 ----
  store().setEnvironment({
    theme: currentTheme(),
    viewportNarrow: mediaMatches("(max-width: 560px)"),
    animationsPaused: mediaMatches("(prefers-reduced-motion: reduce)"),
    mainModalBlocking: hasOpenModal(),
  });

  if (typeof MutationObserver !== "undefined") {
    const themeObserver = new MutationObserver(() => {
      store().setEnvironment({ theme: currentTheme() });
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    cleanups.push(() => themeObserver.disconnect());
  }

  const narrowQuery = "(max-width: 560px)";
  if (typeof window.matchMedia === "function") {
    const narrow = window.matchMedia(narrowQuery);
    const onNarrow = () => store().setEnvironment({ viewportNarrow: narrow.matches });
    narrow.addEventListener?.("change", onNarrow);
    cleanups.push(() => narrow.removeEventListener?.("change", onNarrow));

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => store().setEnvironment({ animationsPaused: motion.matches });
    motion.addEventListener?.("change", onMotion);
    cleanups.push(() => motion.removeEventListener?.("change", onMotion));
  }

  const unsubscribeModal = subscribeModalState(() => {
    store().setEnvironment({ mainModalBlocking: hasOpenModal() });
  });
  cleanups.push(unsubscribeModal);

  // ---- P0：HITL 待审批 ----
  let hitlSignature: string | null = null;
  const syncHitl = (): void => {
    const pending = useHitlStore.getState().pending;
    if (!pending) {
      hitlSignature = null;
      for (const activity of store().activities) {
        if (activity.kind === "hitl") store().dismissActivity(activity.id);
      }
      return;
    }
    const signature = `${pending.requestId}:${pending.calls.map((call) => call.id).join(",")}`;
    if (signature === hitlSignature) return;
    hitlSignature = signature;
    const previews: Record<string, ChangePreview | null> = {};
    for (const call of pending.calls) {
      previews[call.id] = safePreview(call.name, call.argsJson);
    }
    store().upsertActivity({
      kind: "hitl",
      id: hitlActivityId(pending.requestId),
      priority: 0,
      ttlMs: null,
      createdAt: Date.now(),
      requestId: pending.requestId,
      agentName: pending.agentName,
      conversationId: pending.conversationId,
      conversationLabel: conversationLabel(pending.conversationId, pending.agentName),
      calls: pending.calls,
      previews,
    });
    const ui = useUiStore.getState();
    store().autoExpandForHitl({ page: ui.page, activeConversationId: ui.activeConversationId });
  };
  cleanups.push(useHitlStore.subscribe(syncHitl));

  // ---- P2：主对话轮次 + 子代理事实播报 ----
  const syncTurnProgress = (): void => {
    const running = listTurnProgress().filter((progress) => !progress.done);
    const runningIds = new Set(running.map((progress) => progress.conversationId));
    const subagentRunning = activeSubagentRuns().filter((run) => run.status === "running").length;
    const subagentQueued = queuedSubagentJobCount();

    for (const progress of running) {
      const startedAt = progress.startedAt || progress.at || Date.now();
      store().upsertActivity({
        kind: "turn-progress",
        id: turnProgressActivityId(progress.conversationId),
        priority: 2,
        ttlMs: null,
        createdAt: startedAt,
        conversationId: progress.conversationId,
        conversationLabel: conversationLabel(progress.conversationId),
        round: Math.max(1, Math.floor(progress.round)),
        phase: progress.phase,
        toolName: progress.tool,
        startedAt,
        subagentRunningCount: Math.max(0, subagentRunning),
        subagentQueuedCount: Math.max(0, subagentQueued),
      });
    }
    // 收口/停止/清空后活动要跟着消失，不能让「正在执行」永久留在顶栏。
    for (const activity of store().activities) {
      if (activity.kind === "turn-progress" && !runningIds.has(activity.conversationId)) {
        store().dismissActivity(activity.id);
      }
    }
  };
  cleanups.push(subscribeTurnProgress(syncTurnProgress));
  cleanups.push(subscribeSubagentRuns(syncTurnProgress));
  cleanups.push(subscribeSubagentJobs(syncTurnProgress));

  // ---- 会话改名 / 标题加载后，岛上的「来自会话」要跟着更新 ----
  cleanups.push(
    useChatStore.subscribe(() => {
      for (const activity of store().activities) {
        if (activity.kind !== "hitl" && activity.kind !== "turn-progress") continue;
        const next = conversationLabel(
          activity.conversationId,
          activity.kind === "hitl" ? activity.agentName : "当前会话",
        );
        if (next !== activity.conversationLabel) {
          store().upsertActivity({ ...activity, conversationLabel: next });
        }
      }
    }),
  );

  // ---- 跨页自动展开：P0 待审批时用户切走页面，岛应浮出来（克制规则仍由 store 判定）----
  cleanups.push(
    useUiStore.subscribe((state, previous) => {
      if (state.page === previous.page && state.activeConversationId === previous.activeConversationId) {
        return;
      }
      const current = store().snapshot.primary;
      if (current?.kind !== "hitl") return;
      store().autoExpandForHitl({
        page: state.page,
        activeConversationId: state.activeConversationId,
      });
    }),
  );

  // ---- TTL 过期与「已跑 N 秒」的时钟 ----
  const timer = window.setInterval(() => store().tick(), 1000);
  cleanups.push(() => window.clearInterval(timer));

  syncHitl();
  syncTurnProgress();

  return () => {
    for (const cleanup of cleanups.splice(0)) cleanup();
  };
}
