# Agent 2 文件边界与跨组接口契约

> **核心原则**：三路并行施工（Agent 1 / Agent 2 / Agent 3）必须做到 **文件写入零重叠、跨包依赖单向清晰、公共契约稳定可控**。改动超出白名单前，必须停止并回报协调者。

---

## 一、Agent 2 独占可改文件白名单

以下文件路径均已核验存在于 `D:\Heming`，归属 **Agent 2** 独占修改（含对应同目录单元测试文件）：

### 1.1 Step 0 修复与构建配置
- `packages/web/src/lib/team/teamSignals.test.ts` & `packages/web/src/lib/team/teamIslandAdapter.ts`
- `packages/web/src/lib/palette/actions.ts` & `packages/web/src/lib/palette/palette.test.ts`
- `packages/web/src/lib/palette/pages.ts`
- `packages/web/src/store/ui.ts` & `packages/web/src/store/ui.test.ts`
- `packages/web/vite.config.ts`（仅限第 7 行 JSON import `with { type: "json" }` 告警修复）
- `scripts/design-audit.mjs`（仅限第 89 行清理废弃 `["协作", "collab"]` 重复路由，不改审计逻辑）

### 1.2 主对话工作区（一问一答主画布）
- `packages/web/src/components/ChatPage.tsx` & `packages/web/src/components/ChatPage.test.tsx`
- `packages/web/src/components/chat/ChatPageRuntime.tsx`
- `packages/web/src/components/chat/OrchestrationBar.tsx` & `packages/web/src/components/chat/OrchestrationBar.test.tsx`
- `packages/web/src/components/chat/MessageRow.tsx` & `packages/web/src/components/chat/MessageRow.test.tsx`
- `packages/web/src/components/chat/ComposerBanner.tsx`
- `packages/web/src/components/chat/ProgressPanel.tsx` & `packages/web/src/components/chat/ArtifactPreviewPanel.tsx`（含 `.test.tsx`）
- `packages/web/src/components/chat/ContextView.tsx` & `packages/web/src/components/chat/TrajectoryView.tsx`（含 `.test.tsx`）
- `packages/web/src/components/AgentStreamBubble.tsx` & `packages/web/src/components/AgentStreamBubble.test.tsx`
- `packages/web/src/components/ModelSwitcher.tsx` & `packages/web/src/components/ModelSwitcher.test.tsx`
- `packages/web/src/components/ux/UnboundModelNotice.tsx`
- `packages/web/src/components/ResumeBar.tsx`、`TurnUndoBar.tsx`、`JobReadyBar.tsx`、`PlanReadyBar.tsx`、`GoalBar.tsx`、`RoundLimitHint.tsx`、`SubagentRuns.tsx`、`JobPanel.tsx`、`TodoPanel.tsx`
- `packages/web/src/lib/agentRuntime/slashCommands.ts` & `slashCommands.test.ts`
- `packages/web/src/components/SlashCommandMenu.test.tsx`、`packages/web/src/lib/agentRuntime/statusReport.ts` & `statusReport.test.ts`、`packages/web/src/lib/agentRuntime/inputHistory.ts`

### 1.3 页面大融合（7+N → 3 核心面）与首屏去重
- `packages/web/src/App.tsx`（含 `7+N → 3` 核心面路由分流、`QUICK_ASK_TRANSFER_EVENT` 消费、清理 `collab` 路由，并按 Agent 1 契约为主视图容器挂 `key={currentPage}` + `.ui-page-enter`，严禁 `<ViewTransition>`）
- `packages/web/src/components/Sidebar.tsx` & `packages/web/src/components/Sidebar.test.tsx`
- `packages/web/src/components/SidebarNav.tsx`
- `packages/web/src/components/AssistantPage.tsx` & `packages/web/src/components/AssistantPage.test.tsx`
- `packages/web/src/components/HomePage.tsx` & `packages/web/src/components/HomePage.test.tsx`（含 `components/home/*`、`components/ux/OnboardingCard.tsx`）
- `packages/web/src/components/MyTasksDialog.tsx` & `packages/web/src/components/MyTasksDialog.test.tsx`
- `packages/web/src/components/plugins/PluginHomeCards.tsx` & `.test.tsx`
- `packages/web/src/lib/api.ts`（仅新增 GET 500ms 去重 / 写操作失效逻辑与单测，不改鉴权协议）
- `packages/web/src/store/chat.ts`（仅补充 `loadWorkspace`/`loadWorkspaces` 并发合并与 `QuickAsk` 续聊建话调用）

### 1.4 团队大盘瘦身与纯 WS 同步
- `packages/web/src/components/TeamPage.tsx` & `packages/web/src/components/TeamPage.test.tsx`
- `packages/web/src/components/TeamBoardPage.tsx` & `packages/web/src/components/TeamBoardPage.test.tsx`
- `packages/web/src/components/team/TeamWorkspace.tsx` & `.test.tsx`
- `packages/web/src/components/team/TeamTaskBoard.tsx` & `.test.tsx`
- `packages/web/src/components/team/TeamTaskPanel.tsx`、`TeamActivityPanel.tsx`、`TeamPlanPanel.tsx`、`TeamSchedulePanel.tsx`
- `packages/web/src/lib/teamSwr.ts` & `packages/web/src/lib/team/teamSignals.ts` & `packages/web/src/lib/team/taskSessionMap.ts`

### 1.5 脑库、能力、模型与设置瘦身（核心面 ③）
- `packages/web/src/components/knowledge/KnowledgePage.tsx`、`StandardCheckDialog.tsx`、`VaultSettingsDialog.tsx`（含相关 `.test.tsx`）
- `packages/web/src/components/PluginsPage.tsx`、`SkillsPage.tsx`、`InterfacesPage.tsx`（含 `components/plugins/*` 与 `.test.tsx`）
- `packages/web/src/components/ModelPage.tsx`、`packages/web/src/components/model/*`（含 `useModelPage.ts`、`ProviderList.tsx`、`MorePanel.tsx`、`RoutingPanel.tsx`、`GlobalModelSettings.tsx`、`SearchProviderSettings.tsx`、`AgentPanel.tsx`、`ImageModelSettings.tsx`、`BackupPanel.tsx`、`SourceSetupPanel.tsx`、`RunPanel.tsx` 等及对应 `.test.tsx`）
- `packages/web/src/components/SettingsPage.tsx` & `SettingsPage.test.tsx`
- `packages/web/src/lib/settings/registry.ts` & `registry.test.ts`
- `packages/web/src/components/HitlPolicyCard.tsx`、`StorageUsageCard.tsx`、`KeyStorageCard.tsx`、`FileEditCard.tsx`、`ContextSettingsCard.tsx`、`NetworkPolicyCard.tsx`、`PersonaCard.tsx`、`BackgroundModelCard.tsx`
- `packages/web/src/components/settings/MemorySettingsPanel.tsx`、`ThemeModeCard.tsx`、`WidgetSettingsCard.tsx`（含对应 `.test.tsx`）

---

## 二、严禁触碰文件黑名单（绝对禁止越界）

### 2.1 属于 Agent 1（视觉底座、灵动岛与全局外壳）
- `packages/web/src/index.css`
- `packages/web/src/lib/tokens.ts` & `packages/web/src/lib/tokens.test.ts`
- `packages/web/src/lib/designScales.test.ts`（**只读守卫，严禁修改或放宽任何断言**）
- `packages/web/src/components/TopBar.tsx` & `TopBar.test.tsx`
- `packages/web/src/components/island/**`
- `packages/web/src/store/island.ts` & `island.test.ts`
- `packages/web/src/lib/island/**`（含 `adapters.ts`、`scheduler.ts`、`types.ts`、`labels.ts`）
- `packages/web/src/lib/motion/**`（含 `useFlipMorph.ts`）
- `packages/web/src/components/ui/Dialog.tsx`、`MenuPopover.tsx`、`RollingNumber.tsx`
- `packages/web/src/components/assistant/ConversationRail.tsx` & `.test.tsx`
- `packages/web/src/components/AccountMenu.tsx`
- `packages/web/src/components/NotificationCenter.tsx` & `.test.tsx`
- `packages/web/src/components/BootWave.tsx` & `.test.tsx`
- `packages/web/src/components/ToolApprovalModal.tsx` & `.test.tsx`

### 2.2 属于 Agent 3（后台静默引擎、Auto-Pilot、安全事务与底层包）
- `packages/agent-core/**`
- `packages/cli/**`
- `packages/desktop/**`
- `packages/server/**`
- `packages/shared/**`
- `packages/web/src/lib/agentStream.ts`
- `packages/web/src/lib/llmRoute.ts` & `packages/web/src/lib/llmMask.ts`
- `packages/web/src/lib/agentRuntime/turnProgress.ts`、`upstreamRetry.ts`、`cacheSafeContext.ts`、`manualCompact.ts`
- `packages/web/src/lib/hitl/**`（含 `gate.ts`、`guardian.ts`、`execPolicy.ts`、`safetyScope.ts`）
- `packages/web/src/lib/fileEdit/**`（含 `rewindCheckpoints.ts`、`tools.ts`）
- `packages/web/src/lib/memory/**`（含 `attribution.ts`、`recall.ts`、`memoryWriteBack.ts`）
- `packages/web/src/lib/worktree/**`
- `packages/web/src/lib/mcp/**`
- `packages/web/src/lib/vault/quickAskBridge.ts`（Agent 2 只做事件消费，不改桥接派发端）

### 2.3 唯一协调接缝区（严格限行/限职能）
| 接缝文件 | 归属与协作方式 | 合并冲突预防约定 |
| :--- | :--- | :--- |
| `packages/web/src/components/CommandPalette.tsx` | 视觉升级归 Agent 1；删除 `runAction` 内死分支 `case "new-task":`（L400–403）归 Agent 2 清理（因 `lib/palette/actions.ts` 移除 `"new-task"` 后若不删该 `case` 会触发 TS2678） | 行段完全隔离（Agent 1 只改 JSX/样式，Agent 2 只删 `switch (id)` 中 `case "new-task"` 4 行，互不触碰对方行区）。 |

---

## 三、跨 Agent 稳定接口契约

### 3.1 Agent 2 调用 Agent 1 的灵动岛与 CSS Token 契约

1. **只读依赖 CSS 类名（定义在 Agent 1 负责的 `index.css` 中，Agent 2 直接使用类名，禁止修改 `index.css`）**：
   - `.ui-chat-scroll-fade`：消息列表 `36px` 顶部渐隐遮罩（挂在 `data-testid="message-list"`）。
   - `.ui-composer-shell`：`--r-lg`（`20px`）一体化悬浮输入岛外框。
   - `.ui-tool-timeline` / `.ui-tool-node` / `.ui-tool-node__dot[data-status]`：`1.5px` 左侧极简工具时间轴。
   - `.ui-collapsible[data-open="true"]`：基于 `interpolate-size: allow-keywords` 的零跳动平滑折叠容器。
   - `.ui-reveal`、`ui-specular-card`、`ui-scroll-hairline`（如 Agent 1 已落地则直接复用；若并行施工时某新类尚未合入，不得自改 `index.css`，保持语义类名清晰且不影响现有布局可用性）。
2. **灵动岛投影总线（`packages/web/src/store/island.ts` + `packages/web/src/lib/island/types.ts`）**：
   - **写入**：Agent 2（在 `ChatPageRuntime.tsx` / `teamSignals.ts`）通过 `useIslandStore.getState().upsertActivity(activity)` 与 `dismissActivity(id)` 推送：
     - `IslandTeamActivity`（`priority: 1`, `ttlMs: 6000`, `kind: "team"`, `eventType`, `taskId`, `title`, `summary?`）
     - `IslandTurnProgressActivity`（`priority: 2`, `ttlMs: null`, `kind: "turn-progress"`）
     - `IslandTurnUndoActivity` / `IslandContextWarnActivity` / `IslandJobReadyActivity`（`priority: 3`）
   - **约束**：Agent 2 绝不允许在主画布用普通提示条压制或抢占 P0 HITL 审批；绝不自行另建第二套通知状态机。

### 3.2 Agent 2 调用 Agent 3 的后台静默引擎契约

1. **进度与路由契约**：
   - `TurnProgress`（`packages/web/src/lib/agentRuntime/turnProgress.ts`）：Agent 3 负责补充可选字段 `conversationId?: string`，供主画布与灵动岛按会话精确对齐。
   - `AutoPilotPreset` & `AUTO_PILOT_STRATEGY_MAP`（`packages/web/src/lib/modelAutoPilot.ts` / `llmRoute.ts`）：Agent 3 暴露 `export type AutoPilotPreset = "balanced" | "frugal" | "resilient"` 与 `AUTO_PILOT_STRATEGY_MAP: Record<AutoPilotPreset, RouteStrategy>`；前端 `ModelPage.tsx` / `RoutingPanel.tsx` 只需 3 张模板卡映射该预设，不再暴露 20+ 细粒度手调旋钮；故障切换通知经 `TriggerDeps.onAutoFailover?: (info: AutoFailoverNotice) => void` 轻推灵动岛。
2. **安全事务与上下文契约**：
   - `SafeEditTransaction`（`@heming/agent-core` 导出，Web 重导出）：提供 `mode: "none" | "worktree" | "checkpoint"`、`effectiveCwd()`、`ensureIsolated()`、`commit()`、`rollback()`、`summary()`；前端不再暴露手动开启沙箱或 `/subagent` `/hooks` `/compact` 命令，仅在存在待结算改动时呈现二元决策：**「合入」**（`commit()`）与 **「撤回」**（`rollback()` / `TurnUndoBar`）。
   - `HitlPolicy.floor`（`packages/web/src/lib/hitl/policy.ts`）：Agent 3 维持 `FLOORS: RiskLevel[] = ["read", "write"]` 夹紧逻辑，Agent 2 在 `HitlPolicyCard.tsx` 合并出的单一安全分段控件必须严格受其约束。
   - `TurnAttributionSource`（`packages/web/src/lib/memory/attribution.ts` / `agentStream.ts`）：经 `TriggerDeps.onAttribution?: (streamId: string, sources: TurnAttributionSource[]) => void` 零模型调用输出结构化 `[来源]` 数据，前端（`MessageRow.tsx` / `MarkdownMessage.tsx`）仅负责极简可点击角标渲染与原文侧滑预览。
   - `QUICK_ASK_TRANSFER_EVENT`（`packages/web/src/lib/vault/quickAskBridge.ts`）：事件结构 `{ question: string; hits: HybridHit[] }` 与 `QUICK_ASK_PENDING_KEY` 保持不变，Agent 2 只做前端消费端。
