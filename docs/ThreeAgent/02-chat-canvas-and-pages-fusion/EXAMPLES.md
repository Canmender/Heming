# Agent 2 示例代码：锚定 d.415.4.198.14 最新源码的可直接抄写示范

> **使用说明**：以下全部示例均基于今日真实文件结构、`designScales.test.ts` 尺度守卫与 `HybridHit` / `IslandActivity` / `RouteStrategy` 真实类型编写，严禁出现 `text-[Npx]`、`duration-100..500`、手写 `<kbd>` 或过时字段名（如 `HybridHit.source`）。

---

## 示例 1：主画布顶栏 `OrchestrationBar` 隐去 0 值胶囊 + 单工作台开关

**锚点**：`packages/web/src/components/chat/OrchestrationBar.tsx:53-110` & `packages/web/src/components/chat/ChatPageRuntime.tsx:6548-6695`

```tsx
// packages/web/src/components/chat/OrchestrationBar.tsx
export function OrchestrationBar({
  title,
  toolsCount,
  tasksCount,
  view,
  onViewChange,
  right,
  leading,
}: OrchestrationBarProps) {
  const { listRef, style: indicatorStyle } = useTabIndicator(view);
  const hasFacts = toolsCount > 0 || tasksCount > 0;

  return (
    <div data-testid="chat-orchestration" className="shrink-0 border-b border-line-soft px-chat-gutter">
      <div className="flex min-h-11 flex-wrap items-center gap-2 py-1.5">
        {leading}
        <h2 className="ui-section-title min-w-0 truncate">{title}</h2>
        {hasFacts ? (
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {toolsCount > 0 ? (
              <span data-chip="tools" className="ui-chip">
                {toolsCount} 个工具调用
              </span>
            ) : null}
            {tasksCount > 0 ? (
              <span data-chip="tasks" className="ui-chip ui-chip--accent ui-chip--live">
                {tasksCount} 个后台任务
              </span>
            ) : null}
          </div>
        ) : null}
        {right ? <div className="ml-auto flex items-center gap-2">{right}</div> : null}
      </div>
      <div ref={listRef} role="tablist" aria-label="会话视图" className={`${PAGE_TABLIST} relative`}>
        <TabIndicator style={indicatorStyle} />
        {VIEW_TABS.map((tab) => {
          const active = tab.id === view;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`chat-view-tab-${tab.id}`}
              data-view={tab.id}
              aria-selected={active}
              aria-controls={`chat-view-panel-${tab.id}`}
              onClick={() => onViewChange(tab.id)}
              className={pageTabClass(active)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
```

```tsx
// packages/web/src/components/chat/ChatPageRuntime.tsx (L6562-6694 收口示范)
right={
  <>
    {/* 仅异常断线/重连中才显露胶囊；open 态彻底静默 */}
    {connState !== "open" ? (
      <span className={`ui-chip ${connState === "closed" ? "ui-chip--warn" : "ui-chip--live"}`}>
        {connState === "closed" ? "通道断开" : "通道连接中…"}
      </span>
    ) : null}
    {/* Worktree 平时隐身，仅沙箱真实激活时露轻量胶囊 */}
    {hasWorktreeBridge() && worktreeSession ? (
      <span
        className="ui-chip ui-chip--live"
        title={`Worktree 路径：${worktreeSession.path}\n基于分支：${worktreeSession.baseBranch}`}
      >
        沙箱 · {worktreeSession.branch}
      </span>
    ) : null}
    {/* 合并原「会话进度」与「产物预览」双开关为单一工作台抽屉开关 */}
    <span className="relative inline-flex">
      <IconButton
        label="工作台与进度"
        className={progressOpen ? "bg-subtle-3 text-ink" : ""}
        aria-expanded={progressOpen}
        icon={<WorkflowIcon width={18} height={18} />}
        onClick={() => {
          if (progressOpen) {
            panelManualClosedAtRef.current = Date.now();
            setPanelAgentReason(null);
            setProgressOpen(false);
          } else {
            if (artifacts.length > 0) setRightTab("artifacts");
            setProgressOpen(true);
          }
        }}
      />
      {!progressOpen && artifacts.length > 0 ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-accent"
        />
      ) : null}
    </span>
    <IconButton
      label="搜索会话"
      title="搜索会话（Ctrl+F）"
      className={searchOpen ? "bg-subtle-3" : ""}
      aria-pressed={searchOpen}
      icon={<SearchIcon width={18} height={18} />}
      onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
    />
  </>
}
```

---

## 示例 2：`ChatPageRuntime.tsx` 36px 遮罩 + 20px 一体化输入岛 + Hover「编辑重发」

**锚点**：`ChatPageRuntime.tsx:6822-6829, 6919-6970, 7205-7615`

```tsx
{/* A. 用户消息上方（L6919-6970）：group/msg 包裹，平时隐藏「编辑重发」，仅多分支常驻切换器 */}
<div key={m.id} className="group/msg">
  {mine ? (
    <div
      className={`flex items-center justify-end gap-2 px-chat-gutter text-ui-sm text-muted ${
        branchList.length > 1 ? "pb-1" : "h-0 overflow-visible"
      }`}
    >
      {branchList.length > 1 ? (
        <span className="flex items-center gap-2" data-testid="branch-switcher">
          {/* 上一/下一分支按钮与 branch-label 保持原样 */}
        </span>
      ) : null}
      <button
        type="button"
        data-testid="edit-resend"
        className={`ui-hit ui-reveal inline-flex min-h-7 items-center rounded-md px-2.5 text-ui-sm transition-opacity duration-fast hover:bg-subtle-2 hover:text-ink ${FOCUS_RING_TIGHT}`}
        title="把这条提问放回输入框，修改后作为新分支重发（原分支保留）"
        onClick={() => startBranchEdit(m)}
      >
        编辑重发
      </button>
    </div>
  ) : null}
  <MessageRow {...rowProps} />
</div>

{/* B. 消息滚动区（L6822-6828）：挂载 Agent 1 契约类 .ui-chat-scroll-fade */}
<div
  ref={scrollRef}
  data-testid="message-list"
  onScroll={onMessageScroll}
  onDragOver={onMessagesDragOver}
  onDrop={onMessagesDrop}
  className="ui-chat-scroll-fade flex-1 overflow-y-auto px-chat-gutter pb-6 pt-7"
>
  <div className="ui-chat-col">{/* 消息与流式气泡 */}</div>
</div>

{/* C. 输入区（L7205-7615）：单槽位横幅放 .ui-composer-shell 之外，内部动作行拆掉错位横线 */}
<div className="ui-chat-col space-y-1.5">
  {/* 单槽位仲裁器：PlanReadyBar > TurnUndoBar > RoundLimitHint > ResumeBar(interrupted) > GoalBar/TodoPanel */}
  {activeBanner}
  <div className="ui-composer-shell">
    {/* 待发附件、引用文件、textarea（内部不再放 JobReadyBar / PlanReadyBar / GoalBar / ContextMeter） */}
    <div
      data-testid="composer-actions"
      className="flex flex-wrap items-center gap-2 px-3 pb-2.5 pt-1"
    >
      {/* 「+」3 项菜单（上传图片或文件 / 引用工作区文件 / 语音输入） + 图标化安全范围 + 模型 + 发送 */}
    </div>
  </div>
</div>
```

---

## 示例 3：`AgentStreamBubble.tsx` `ToolTraceList` `1.5px` 极简时间轴 + 平滑折叠

**锚点**：`packages/web/src/components/AgentStreamBubble.tsx:298, 357, 390-482`

```tsx
// 1.5px 左侧时间轴替代独立白色边框方框，保留所有 data-testid 与解析函数
<div className="ui-tool-timeline mt-1.5 max-h-[60vh] overflow-y-auto pr-1">
  {folded !== null && folded.hidden.length > 0 ? (
    <button
      type="button"
      className="ui-hit inline-flex shrink-0 items-center gap-1 self-start rounded-md px-2 py-1 text-left text-ui-sm text-muted transition-colors duration-fast hover:bg-subtle-2 hover:text-ink"
      data-testid="tool-trace-hidden"
      onClick={() => setShowAllTraces(true)}
    >
      还有 {folded.hidden.length} 次工具调用已收起
      {folded.hiddenFailed > 0 ? `（其中 ${folded.hiddenFailed} 次出错）` : ""} · 展开
    </button>
  ) : null}

  {shown.map((t) => {
    const failure =
      t.status === "error" || t.status === "denied" ? parseToolFailure(t.result) : null;
    const summaryText = failure ? failure.headline : summarizeToolArgs(t.name, t.args);
    return (
      <details key={t.id} className="ui-tool-node group/tool px-2 py-1">
        <span className="ui-tool-node__dot" data-status={t.status} aria-hidden="true" />
        <summary className="flex cursor-pointer items-center gap-1.5 rounded-sm py-0.5 text-ui-sm">
          <ChevronIcon
            width={12}
            height={12}
            aria-hidden="true"
            className="shrink-0 text-muted transition-transform duration-fast group-open/tool:rotate-90 motion-reduce:transition-none"
          />
          <span className="shrink-0 font-mono text-ui-sm text-ink" title={t.name}>
            {toolNameLabel(t.name)}
          </span>
          {summaryText ? (
            <span
              className={`min-w-0 flex-1 truncate text-ui-sm ${failure ? "text-danger" : "text-muted"}`}
              data-testid={failure ? "tool-failure-headline" : "tool-arg-summary"}
              title={failure ? t.result || undefined : t.args || "{}"}
            >
              {summaryText}
            </span>
          ) : (
            <span className="flex-1" />
          )}
          <span className={`shrink-0 text-ui-xs tabular-nums ${statusColor(t.status)}`}>
            {statusLabel(t.status)}
          </span>
          {t.endedAt ? (
            <span className="shrink-0 text-ui-xs tabular-nums text-muted">
              {formatDuration(t.endedAt - t.startedAt)}
            </span>
          ) : null}
        </summary>
        {/* 原展开区（inlineDiff / 参数 / ToolResultText / nextStep）保持不变 */}
      </details>
    );
  })}
</div>
```

---

## 示例 4：`QUICK_ASK_TRANSFER_EVENT` 消费与无摩擦续聊（对齐真实 `HybridHit`）

**锚点**：`packages/web/src/lib/vault/quickAskBridge.ts:49,51` & `packages/web/src/lib/vault/searchVector.ts:74-87` & `packages/web/src/App.tsx`

```ts
import {
  QUICK_ASK_PENDING_KEY,
  QUICK_ASK_TRANSFER_EVENT,
} from "../lib/vault/quickAskBridge.js";
import type { HybridHit } from "../lib/vault/searchVector.js";

export interface QuickAskTransferPayload {
  question: string;
  hits: HybridHit[];
}

export function formatQuickAskTransferDraft(payload: QuickAskTransferPayload): string {
  const q = payload.question.trim();
  if (!payload.hits.length) return q;
  const refs = payload.hits
    .slice(0, 3)
    .map((h) => {
      const loc = h.page ? `P.${h.page}` : h.line ? `L.${h.line}` : "";
      const tag = loc ? `${h.rel}#${loc}` : h.rel;
      return `- [${tag}] ${h.snippet.replace(/\s+/g, " ").slice(0, 120)}`;
    })
    .join("\n");
  return q ? `${q}\n\n参考本地笔记：\n${refs}` : `参考本地笔记：\n${refs}`;
}
```

```tsx
// 在 AppShell 或主画布顶层效应中挂载消费：
useEffect(() => {
  const consumePayload = async (raw: QuickAskTransferPayload | null) => {
    if (!raw || (!raw.question?.trim() && !raw.hits?.length)) return;
    const draft = formatQuickAskTransferDraft(raw);
    const ui = useUiStore.getState();
    ui.setPage("chat");
    let targetConvId = ui.activeConversationId;
    if (!targetConvId) {
      const chat = useChatStore.getState();
      const workspace = chat.workspaces[0]?.path ?? null;
      await startNewConversationIn(workspace);
      targetConvId = useUiStore.getState().activeConversationId;
    }
    if (targetConvId) {
      setDraft(targetConvId, draft);
      window.dispatchEvent(new CustomEvent("heming:composer-focus", { detail: { convId: targetConvId } }));
    }
  };

  try {
    const pendingRaw = localStorage.getItem(QUICK_ASK_PENDING_KEY);
    if (pendingRaw) {
      localStorage.removeItem(QUICK_ASK_PENDING_KEY);
      void consumePayload(JSON.parse(pendingRaw) as QuickAskTransferPayload);
    }
  } catch {
    // 忽略损坏缓存或隐私存储受限
  }

  const onTransfer = (event: Event) => {
    const detail = (event as CustomEvent<QuickAskTransferPayload>).detail;
    try {
      localStorage.removeItem(QUICK_ASK_PENDING_KEY);
    } catch {
      /* ignore */
    }
    void consumePayload(detail);
  };
  window.addEventListener(QUICK_ASK_TRANSFER_EVENT, onTransfer);
  return () => window.removeEventListener(QUICK_ASK_TRANSFER_EVENT, onTransfer);
}, []);
```

---

## 示例 5：500ms GET 请求去重 + 团队去轮询 `visibilitychange` 轻校验

**锚点**：`packages/web/src/lib/api.ts:149-198` & `packages/web/src/components/TeamPage.tsx:264-355`

```ts
// packages/web/src/lib/api.ts
const GET_DEDUPE_TTL_MS = 500;
const inflightGet = new Map<string, Promise<unknown>>();
const recentGet = new Map<string, { expiresAt: number; value: unknown }>();

export function clearApiGetCacheForTests(): void {
  inflightGet.clear();
  recentGet.clear();
}

// 在 api<T>(path, init, options) 内：
const method = (init.method ?? "GET").toUpperCase();
const canDedupeGet =
  method === "GET" && !options.signal && !init.signal && !init.headers;
const cacheKey = canDedupeGet ? `${t ?? ""}::${path}` : "";

if (canDedupeGet) {
  const cached = recentGet.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.value as T;
  const inflight = inflightGet.get(cacheKey);
  if (inflight) return (await inflight) as T;
} else if (method !== "GET") {
  // 任意写请求立即清空短读缓存，保证写后读强一致
  recentGet.clear();
}
```

```tsx
// packages/web/src/components/TeamPage.tsx（替换 ROSTER_POLL_MS / FEED_POLL_MS / SYNC_POLL_MS 与 window.focus）
const VISIBILITY_REFRESH_MS = 30_000;
const lastSyncAtRef = useRef(0);

useEffect(() => {
  void loadRoster();
  void loadFeed(true);
  void sync().then(() => {
    lastSyncAtRef.current = Date.now();
  });

  const onVisibilityChange = () => {
    if (document.visibilityState !== "visible") return;
    const now = Date.now();
    if (now - lastSyncAtRef.current < VISIBILITY_REFRESH_MS) return;
    lastSyncAtRef.current = now;
    void loadRoster();
    void loadFeed(true);
    void sync();
  };
  document.addEventListener("visibilitychange", onVisibilityChange);
  return () => document.removeEventListener("visibilitychange", onVisibilityChange);
}, [loadRoster, loadFeed, sync]);
```

---

## 示例 6：`AutoPilotPreset` 三档模型驾舱卡（兼容 `UPG-MODEL-DESIGN-003`）

**锚点**：`packages/web/src/components/model/RoutingPanel.tsx` & `packages/web/src/lib/llmRoute.ts`

```tsx
export type AutoPilotPreset = "frugal" | "balanced" | "resilient";

const AUTO_PILOT_CARDS: ReadonlyArray<{
  id: AutoPilotPreset;
  title: string;
  desc: string;
  badge?: string;
}> = [
  { id: "frugal", title: "省钱优先", desc: "日常问答与背景摘要优先使用轻量高速模型" },
  { id: "balanced", title: "难易均衡", desc: "按任务复杂度自动在轻量与主力模型间分流", badge: "推荐" },
  { id: "resilient", title: "稳健兜底", desc: "关键重构优先主力模型，限流自动切同系备用" },
];

// RoutingPanel 主视图：只呈现 3 张模板卡，原 6 字段规则表与分组全量表单折叠进 <details className="ui-disclosure">「开发者高级路由」
export function AutoPilotPresetSelector({
  value,
  onChange,
}: {
  value: AutoPilotPreset;
  onChange: (preset: AutoPilotPreset) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="智能选路偏好">
      {AUTO_PILOT_CARDS.map((card) => {
        const active = value === card.id;
        return (
          <button
            key={card.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(card.id)}
            className={`ui-card-interactive flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors duration-fast ${
              active ? "border-ink bg-subtle-2" : "border-line-soft bg-surface hover:bg-subtle"
            }`}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="ui-section-title">{card.title}</span>
              {card.badge ? <span className="ui-chip ui-chip--accent">{card.badge}</span> : null}
            </div>
            <p className="ui-body-sm text-muted">{card.desc}</p>
          </button>
        );
      })}
    </div>
  );
}
```
