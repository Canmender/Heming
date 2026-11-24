# Agent 1 文件边界与跨 Agent 接口契约（FILE-BOUNDARY）

> **并行协作铁律**：本仓后续将由 Agent 1 / Agent 2 / Agent 3 三个并行智能体同时施工。**任何文件只能由一个 Agent 拥有写权限**，跨区需求一律通过本文档第 3 节定义的稳定接口契约对接。

---

## 一、Agent 1 独占可改文件白名单

Agent 1 **只能**新建或修改以下路径（含对应同目录单元测试 `.test.ts` / `.test.tsx`）：

### 1.1 Step 0（修红灯）与灵动岛状态/视图
- `packages/web/src/lib/island/adapters.ts`（含新增 `adapters.test.ts`）
- `packages/web/src/lib/island/types.ts`（只允许向后兼容扩展，不可破坏既有字段）
- `packages/web/src/lib/island/scheduler.ts`
- `packages/web/src/lib/island/labels.ts`
- `packages/web/src/store/island.ts`（含新增 `island.test.ts`）
- `packages/web/src/components/island/**`（`DynamicIslandHost.tsx`、`DynamicIslandPill.tsx`、`IslandCompactView.tsx`、`IslandExpandedView.tsx`、`cards/*`）

### 1.2 Editorial Ink 3.0 Token 与 Motion 3.0 底座
- `packages/web/src/index.css`
- `packages/web/src/lib/tokens.ts`
- `packages/web/src/lib/tokens.test.ts`
- `packages/web/src/lib/motion/useFlipMorph.ts`（新增，含 `useFlipMorph.test.ts`）
- `packages/web/src/components/ui/RollingNumber.tsx`（新增，含 `RollingNumber.test.tsx`）
- `packages/web/src/components/ui/Dialog.tsx`
- `packages/web/src/components/ui/MenuPopover.tsx`
- `packages/web/src/components/ui/TabIndicator.tsx`（仅做 3.0 曲线/FLIP 兼容微调，不改外部 Props）

### 1.3 全局外壳与安全弹窗质感升级
- `packages/web/src/components/TopBar.tsx`（含 `TopBar.test.tsx`）
- `packages/web/src/components/assistant/ConversationRail.tsx`（仅做「新对话」去重色降噪与工作区折叠过渡）
- `packages/web/src/components/AccountMenu.tsx`
- `packages/web/src/components/NotificationCenter.tsx`（含 `NotificationCenter.test.tsx`）
- `packages/web/src/components/BootWave.tsx`（含 `BootWave.test.tsx`）
- `packages/web/src/components/ToolApprovalModal.tsx`（含 `ToolApprovalModal.test.tsx`）
- `packages/web/src/components/CommandPalette.tsx`（**仅限**视觉壳与样式升级：`.ui-dialog-panel`、`border-line-soft`、`border-l-2 border-l-accent`，不改路由与 `runAction` 逻辑）

---

## 二、严禁触碰文件黑名单（越界红线）

### 2.1 属于 Agent 2（主画布 × 页面融合 × 团队/设置/模型瘦身）—— **严禁修改**
- `packages/web/src/App.tsx`、`packages/web/src/components/SidebarNav.tsx`、`packages/web/src/components/Sidebar.tsx`
- `packages/web/src/components/HomePage.tsx`、`packages/web/src/components/AssistantPage.tsx`
- `packages/web/src/components/ChatPage.tsx`、`packages/web/src/components/chat/**`（含 `ChatPageRuntime.tsx`、`OrchestrationBar.tsx`、`ComposerBanner.tsx`、`MessageRow.tsx` 等）
- `packages/web/src/components/AgentStreamBubble.tsx`、`packages/web/src/components/MarkdownMessage.tsx`、`packages/web/src/components/ui/Stat.tsx`
- `packages/web/src/components/team/**`、`packages/web/src/components/model/**`、`packages/web/src/components/settings/**`、`packages/web/src/components/plugins/**`
- `packages/web/src/components/SettingsPage.tsx`、`ModelPage.tsx`、`PluginsPage.tsx`、`KnowledgePage.tsx`、`TeamPage.tsx`
- `packages/web/src/lib/palette/actions.ts`、`packages/web/src/lib/palette/pages.ts`
- `packages/web/src/lib/team/teamSignals.test.ts`（Agent 2 负责修复该文件红灯）

### 2.2 属于 Agent 3（后台静默引擎 × Auto-Pilot × 安全事务 × 核心下沉）—— **严禁修改**
- `packages/agent-core/**`
- `packages/cli/**`
- `packages/desktop/**`
- `packages/server/**`
- `packages/web/src/lib/agentStream.ts`
- `packages/web/src/lib/agentRuntime/**`（**尤其禁止修改 `turnProgress.ts`**）
- `packages/web/src/lib/llm*`、`packages/web/src/lib/swapAccount.ts`
- `packages/web/src/lib/hitl/**`、`packages/web/src/lib/fileEdit/**`、`packages/web/src/lib/worktree/**`
- `packages/web/src/lib/memory/**`、`packages/web/src/lib/mcp/**`、`packages/web/src/lib/team/**`
- `packages/web/src/lib/designScales.test.ts`（只读遵守，不得通过删减守卫来“凑绿”）

---

## 三、跨 Agent 的 3 个稳定接口契约

### 契约 1：`useIslandStore` 状态投递与快照订阅（Agent 1 提供 → Agent 2 / Agent 3 消费）
定义于 `packages/web/src/store/island.ts`（**禁止破坏性改名或删除方法**）：

```ts
// 供 Agent 2（如 ComposerBanner 收敛、TeamSignals 接入）与适配器投递事件：
upsertActivity: (activity: IslandActivity, now?: number) => void;
dismissActivity: (id: string) => void;

// 供 UI 订阅与远程动作：
useIslandSnapshot: () => IslandSnapshot;
useIslandPreferences: () => IslandPreferences;
handleRemoteAction: (action: IslandRemoteAction) => void;
```

- **使用约定**：Agent 2 将非阻塞横幅（如 `job-ready`、`turn-undo`、`context-warn`）或团队信号投影至灵动岛时，统一调用 `useIslandStore.getState().upsertActivity(...)` 与 `dismissActivity(id)`，不得直接绕过 `scheduler.ts` 修改 `snapshot`。

### 契约 2：`IslandActivity` 联合类型与 `TurnProgress.conversationId` 契约（双向对齐）
1. **Agent 1 维护 `packages/web/src/lib/island/types.ts`**：
   保持既有的 7 成员可辨识联合类型不删减、不改必填字段名：
   - `"hitl"`（`priority: 0`, `ttlMs: null`, `requestId`, `agentName`, `conversationId`, `conversationLabel`, `calls`, `previews`）
   - `"team"`（`priority: 1`, `ttlMs: number`, `eventType`, `taskId`, `title`, `actorName?`, `summary?`）
   - `"model-alert"`（`priority: 1`, `ttlMs: null`, `reason`, `currentModelLabel`, `message`）
   - `"turn-progress"`（`priority: 2`, `ttlMs: null`, `conversationId`, `conversationLabel`, `round`, `phase`, `toolName`, `startedAt`, `subagentRunningCount`, `subagentQueuedCount`）
   - `"turn-undo"`（`priority: 3`, `ttlMs: number`, `conversationId`, `paths`）
   - `"context-warn"`（`priority: 3`, `ttlMs: number`, `conversationId`, `level`, `used`, `budget`, `ratio`）
   - `"job-ready"`（`priority: 3`, `ttlMs: number`, `conversationId`, `conversationLabel`, `readyCount`）
2. **Agent 3 维护 `packages/web/src/lib/agentRuntime/turnProgress.ts` → Agent 1 `adapters.ts` 消费**：
   - `TurnProgress` 补充可选字段 `conversationId?: string`，且 `recordTurnProgress` / `hydrateTurnSummaries` 在构造快照时写入 `conversationId`；
   - Agent 1 的 `adapters.ts` 对 `progress.conversationId` 做 `typeof progress.conversationId === "string" && progress.conversationId.length > 0` 守卫，保证在 `conversationId` 可选口径下 0 TS 错误。

### 契约 3：Editorial Ink 3.0 CSS Token、类名与微交互原语契约（Agent 1 提供 → Agent 2 消费）
Agent 1 在 `packages/web/src/index.css`、`packages/web/src/lib/tokens.ts` 与组件库中保证以下命名稳定可用，供 Agent 2 在主画布与融合页面直接挂载：

| 类别 | 稳定导出 / 类名 / 变量 | 消费方（Agent 2）用法 |
| :--- | :--- | :--- |
| **CSS 变量** | `--subtle-2/3/4`（OKLCH 暖/暗校准）、`--shell-top-hi`、`--ease-spring-snappy/smooth/gentle`、`--dur-page-enter/stream-fade/popover-in/popover-out/collapse/island-morph` | 直接使用，无需在组件内硬编码毫秒或 `linear()` |
| **切页 & 流式** | `.ui-page-enter`、`.markdown-body.is-streaming` | Agent 2 在 `App.tsx` 主视图容器挂 `.ui-page-enter`（严禁用 `<ViewTransition>`） |
| **主对话区** | `.ui-chat-scroll-fade`、`.ui-composer-shell`、`.ui-tool-timeline`、`.ui-tool-node`、`.ui-tool-node__dot` | Agent 2 在 `ChatPageRuntime.tsx` 与 `AgentStreamBubble.tsx` 直接复用 |
| **折叠 & 卡片** | `.ui-collapsible`（配合 `data-open="true\|false"`）、`.ui-specular-card`、`.ui-specular-rim`、`.ui-scroll-hairline` | 供 `ReasoningBlock`、`ToolTraceGroup`、`Stat`、`HomePage` 卡片与滚动页头复用 |
| **TS/TSX 原语** | `SUBTLE_TONES_3`、`MOTION_3`（`lib/tokens.ts`）；`useFlipMorph`（`lib/motion/useFlipMorph.ts`）；`<RollingNumber />`（`components/ui/RollingNumber.tsx`） | 供数字计数、页签滑块与状态切换复用 |
