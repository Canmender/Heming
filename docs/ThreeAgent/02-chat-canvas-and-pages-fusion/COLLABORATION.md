# Agent 2 协作文档：文件边界、跨组契约与合流顺序（d.415.4.198.14）

> **并行施工铁律**：四路并行开发（Agent 1 / Agent 2 / Agent 3 / Agent 4）必须做到 **文件写入零重叠、跨包契约单向稳定、合流可逐层编译**。如需改动超出白名单的文件，必须先在群聊向 `@coordinator` 申请协调。

---

## 一、Agent 2 独占可改文件白名单

以下路径已基于 `d.415.4.198.14` 真实仓库目录核验，归属 **Agent 2** 独占修改（含同目录对应单元测试 `.test.ts` / `.test.tsx`）：

### 1.1 Step 0 死链与配置清理
- `packages/web/src/lib/palette/actions.ts` & `packages/web/src/lib/palette/palette.test.ts`
- `packages/web/src/lib/palette/pages.ts`
- `packages/web/src/store/ui.ts` & `packages/web/src/store/ui.test.ts`
- `packages/web/vite.config.ts`（仅限第 7 行 JSON import 增加 `with { type: "json" }`）
- `scripts/design-audit.mjs`（仅限第 103 行移除已废弃的 `["协作", "collab"]` 路由）

> 注：`packages/web/src/lib/team/teamSignals.test.ts` 与 `teamIslandAdapter.ts` 在最新基线已全绿，仍归属 Agent 2 维护，按需增补不破坏现有契约。

### 1.2 核心面 ①：一问一答主画布
- `packages/web/src/components/ChatPage.tsx` & `ChatPage.test.tsx`
- `packages/web/src/components/chat/ChatPageRuntime.tsx`（8,052 行，含顶栏装配、消息行外框、横幅仲裁、`+` 菜单、QuickAsk 消费）
- `packages/web/src/components/chat/OrchestrationBar.tsx` & `OrchestrationBar.test.tsx`
- `packages/web/src/components/chat/MessageRow.tsx` & `MessageRow.test.tsx`
- `packages/web/src/components/chat/ComposerBanner.tsx`
- `packages/web/src/components/chat/ProgressPanel.tsx` & `ArtifactPreviewPanel.tsx`（含 `.test.tsx`）
- `packages/web/src/components/chat/ContextView.tsx` & `TrajectoryView.tsx`（含 `.test.tsx`）
- `packages/web/src/components/AgentStreamBubble.tsx` & `AgentStreamBubble.test.tsx`
- `packages/web/src/components/MarkdownMessage.tsx` & `.test.tsx`（仅负责 `[来源]` 角标渲染）
- `packages/web/src/components/ModelSwitcher.tsx` & `.test.tsx`
- `packages/web/src/components/ux/UnboundModelNotice.tsx`
- `packages/web/src/components/ResumeBar.tsx`、`TurnUndoBar.tsx`、`JobReadyBar.tsx`、`PlanReadyBar.tsx`、`GoalBar.tsx`、`RoundLimitHint.tsx`、`SubagentRuns.tsx`、`JobPanel.tsx`、`TodoPanel.tsx`
- `packages/web/src/lib/agentRuntime/slashCommands.ts` & `slashCommands.test.ts`
- `packages/web/src/components/SlashCommandMenu.test.tsx`、`packages/web/src/lib/agentRuntime/statusReport.ts` & `statusReport.test.ts`、`packages/web/src/lib/agentRuntime/inputHistory.ts`

### 1.3 页面融合（7+N → 3 核心面）与请求去重
- `packages/web/src/App.tsx` & `App.test.tsx`（3 核心面路由分流、`QUICK_ASK_TRANSFER_EVENT` 消费、单机隐藏团队、主内容区 `key={currentPage}` + `.ui-page-enter`，**严禁 `<ViewTransition>`**）
- `packages/web/src/components/Sidebar.tsx` & `Sidebar.test.tsx`
- `packages/web/src/components/SidebarNav.tsx`（按单机状态条件隐藏 `"team"`，收敛顶部导航）
- `packages/web/src/components/AssistantPage.tsx` & `AssistantPage.test.tsx`
- `packages/web/src/components/HomePage.tsx` & `HomePage.test.tsx`（含 `components/home/*`、`components/ux/OnboardingCard.tsx`）
- `packages/web/src/components/MyTasksDialog.tsx` & `MyTasksDialog.test.tsx`
- `packages/web/src/components/plugins/PluginHomeCards.tsx` & `.test.tsx`
- `packages/web/src/lib/api.ts`（仅新增 GET 500ms 去重 / in-flight 合并 / 写操作失效逻辑与单测，不改鉴权协议）
- `packages/web/src/store/chat.ts`（仅增加 `loadWorkspace`/`loadWorkspaces` 并发合并与 QuickAsk 建话续聊方法）

### 1.4 核心面 ②：团队大盘瘦身与纯 WS 同步
- `packages/web/src/components/TeamPage.tsx` & `TeamPage.test.tsx`
- `packages/web/src/components/TeamBoardPage.tsx` & `TeamBoardPage.test.tsx`
- `packages/web/src/components/team/TeamWorkspace.tsx` & `.test.tsx`
- `packages/web/src/components/team/TeamTaskBoard.tsx` & `.test.tsx`
- `packages/web/src/components/team/TeamTaskPanel.tsx`、`TeamActivityPanel.tsx`、`TeamPlanPanel.tsx`、`TeamSchedulePanel.tsx`
- `packages/web/src/lib/teamSwr.ts` & `lib/team/teamSignals.ts` & `lib/team/teamSignals.test.ts` & `lib/team/teamIslandAdapter.ts` & `lib/team/taskSessionMap.ts`

### 1.5 核心面 ③：脑库、能力、模型与设置瘦身
- `packages/web/src/components/knowledge/KnowledgePage.tsx`、`StandardCheckDialog.tsx`、`VaultSettingsDialog.tsx`（含相关 `.test.tsx`）
- `packages/web/src/components/PluginsPage.tsx`、`SkillsPage.tsx`、`InterfacesPage.tsx`（含 `components/plugins/*` 与 `.test.tsx`）
- `packages/web/src/components/ModelPage.tsx`、`packages/web/src/components/model/*`（含 `useModelPage.ts`、`providerFormSetters.ts`、`modelPageBits.tsx`、`ProviderList.tsx`、`MorePanel.tsx`、`RoutingPanel.tsx`、`SourceSetupPanel.tsx`、`RunPanel.tsx`、`AgentPanel.tsx`、`GlobalModelSettings.tsx`、`SearchProviderSettings.tsx`、`ImageModelSettings.tsx`、`BackupPanel.tsx`、`modelPanelProps.test.ts` 等）
- `packages/web/src/components/SettingsPage.tsx` & `SettingsPage.test.tsx`
- `packages/web/src/lib/settings/registry.ts` & `registry.test.ts`
- `packages/web/src/components/HitlPolicyCard.tsx`、`StorageUsageCard.tsx`、`KeyStorageCard.tsx`、`FileEditCard.tsx`、`ContextSettingsCard.tsx`、`NetworkPolicyCard.tsx`、`PersonaCard.tsx`、`BackgroundModelCard.tsx`
- `packages/web/src/components/settings/MemorySettingsPanel.tsx`、`ThemeModeCard.tsx`、`IslandSettingsCard.tsx`、`WidgetSettingsCard.tsx`（含 `.test.tsx`）

---

## 二、严禁触碰文件黑名单（绝对红线）

### 2.1 属于 Agent 1（视觉底座、灵动岛与外壳）
- `packages/web/src/index.css`
- `packages/web/src/lib/tokens.ts` & `tokens.test.ts`
- `packages/web/src/lib/designScales.test.ts`（**只读守卫，严禁修改或放宽任何断言**）
- `packages/web/src/components/TopBar.tsx` & `TopBar.test.tsx`
- `packages/web/src/components/island/**`
- `packages/web/src/store/island.ts` & `island.test.ts`
- `packages/web/src/lib/island/**`（`adapters.ts`、`scheduler.ts`、`types.ts`、`labels.ts`）
- `packages/web/src/lib/motion/**`（`useFlipMorph.ts`）
- `packages/web/src/components/ui/Dialog.tsx`、`MenuPopover.tsx`、`RollingNumber.tsx`、`TabIndicator.tsx`
- `packages/web/src/components/assistant/ConversationRail.tsx` & `.test.tsx`（**重要发现**：`WorkspacePickerMenu` 位于该文件 `L63/L804/L873`，归 Agent 1 管理！Agent 2 不得直接改 `ConversationRail.tsx`，由协调者或 Agent 1 按 M03 同步移除新建会话时的弹窗阻断）
- `packages/web/src/components/AccountMenu.tsx`
- `packages/web/src/components/NotificationCenter.tsx` & `.test.tsx`
- `packages/web/src/components/ToolApprovalModal.tsx` & `.test.tsx`

### 2.2 属于 Agent 3（后台静默引擎、Auto-Pilot、安全事务与底层包）
- `packages/agent-core/**`
- `packages/cli/**`
- `packages/desktop/**`（除 `splash*` 归 Agent 4 外）
- `packages/server/**`
- `packages/shared/**`
- `packages/web/src/lib/agentStream.ts`
- `packages/web/src/lib/llmRoute.ts` & `llmMask.ts` & `modelAutoPilot.ts`
- `packages/web/src/lib/agentRuntime/turnProgress.ts`、`upstreamRetry.ts`、`cacheSafeContext.ts`、`manualCompact.ts`
- `packages/web/src/lib/hitl/**`（`gate.ts`、`guardian.ts`、`execPolicy.ts`、`policy.ts`、`safetyScope.ts`）
- `packages/web/src/lib/fileEdit/**`（`rewindCheckpoints.ts`、`tools.ts`）
- `packages/web/src/lib/memory/**`（`attribution.ts`、`recall.ts`、`memoryWriteBack.ts`）
- `packages/web/src/lib/worktree/**`
- `packages/web/src/lib/mcp/**`
- `packages/web/src/lib/vault/quickAskBridge.ts`（Agent 2 只做事件消费，不改派发与检索逻辑）

### 2.3 属于 Agent 4（开屏动画工作台 × 桌面闪屏 × Web 开屏衔接）
- `splash-pipa-workbench/**`
- `packages/desktop/splash*`（`splash-config.js`、`splash-lifecycle.js`、`splash-lifecycle.test.js`、`splash.html`、`splash.test.js`）
- `packages/web/src/components/BootWave.{tsx,test.tsx}`（已从 Agent 1 移交给 Agent 4 独占）
- `packages/web/src/components/WordmarkWrite.{tsx,test.tsx}`

### 2.4 四智能体黑名单总表与唯一行段隔离接缝区
| 归属智能体 | 独占目录 / 文件（Agent 2 严禁修改） | 协同说明 |
| :--- | :--- | :--- |
| **Agent 1** | `index.css`、`lib/tokens.ts`、`TopBar.tsx`、`components/island/**`、`store/island.ts`、`lib/island/**`、`lib/motion/**`、`ConversationRail.tsx`、`AccountMenu.tsx`、`NotificationCenter.tsx`、`ToolApprovalModal.tsx` | 提供 `.ui-*` 与 `useIslandStore` 契约 |
| **Agent 3** | `packages/{agent-core,cli,server,shared}/**`、`packages/desktop/**`（除 `splash*`）、`lib/agentStream.ts`、`lib/agentRuntime/**`、`lib/hitl/**`、`lib/fileEdit/**`、`lib/worktree/**`、`lib/memory/**`、`lib/modelAutoPilot.ts` | 提供 `SafeEditTransaction`、`AutoPilotPreset`、`TurnAttributionSource` |
| **Agent 4** | `splash-pipa-workbench/**`、`packages/desktop/splash*`、`packages/web/src/components/BootWave.{tsx,test.tsx}`、`packages/web/src/components/WordmarkWrite.{tsx,test.tsx}` | 100% 物理互斥，开屏全链路独立闭环 |

| 接缝文件 | 归属与分工 | 合并零冲突约定 |
| :--- | :--- | :--- |
| `packages/web/src/components/CommandPalette.tsx` | 视觉壳归 Agent 1；`runAction` 内死分支 `case "new-task":`（`L400-403`）归 Agent 2 清理 | Agent 1 仅改 JSX/样式，Agent 2 仅删 `case "new-task":` 4 行（`lib/palette/actions.ts` 移除 `"new-task"` 后必需清理），行段物理隔离。 |

---

## 三、跨 Agent 契约消费说明（明确「已就绪」vs「待上游落盘」）

### 3.1 消费 Agent 1 的灵动岛与 CSS 契约
1. **已存在于 `index.css` 的类名（可直接复用）**：
   - `.ui-composer-shell`（`index.css:1180`、`--r-lg` 20px 外壳，已挂在 `ChatPageRuntime.tsx:7234` 与 `AssistantPage.tsx:136`）
   - `.ui-reveal` / `.ui-reveal-soft`（`index.css:2365-2398`，`opacity` 悬停/聚焦显隐，保留键盘 Tab 序）
   - `.ui-empty` / `.ui-disclosure` / `.ui-chip` / `.ui-chip--plain` / `.ui-chip--accent` / `.ui-chip--live` / `.ui-chip--warn`
2. **由 Agent 1 负责新增进 `index.css` 的类名（当前基线尚未落盘，按契约挂载，严禁 Agent 2 自改 `index.css`）**：
   - `.ui-page-enter`：`App.tsx` 主视图容器切页过渡（110ms 可打断轻切，替代 `<ViewTransition>`）
   - `.ui-chat-scroll-fade`：`ChatPageRuntime.tsx:6824` `data-testid="message-list"` 的 36px 顶部渐变遮罩
   - `.ui-tool-timeline` / `.ui-tool-node` / `.ui-tool-node__dot[data-status]`：`AgentStreamBubble.tsx` `ToolTraceList` 的 `1.5px` 左侧极简时间轴
   - `.ui-collapsible[data-open="true"]`：`ReasoningBlock` 与 `ToolTraceGroup` 的 `interpolate-size` 平滑折叠
   - `.ui-specular-card` / `.ui-specular-rim` / `.ui-scroll-hairline`：卡片顶光与滚动发丝线
3. **灵动岛投影总线（已就绪：`store/island.ts` + `lib/island/types.ts`）**：
   - `TopBar.tsx:93` 已挂载 `<DynamicIslandHost />` 并启动 `startIslandAdapters()`；`appPresence.ts:34-36` 已接入 `handleTeamSignal` 的 `publishIsland`。
   - Agent 2 在 `ChatPageRuntime.tsx` 中把非阻塞后台作业、子代理跑动或可撤回轻提示通过 `useIslandStore.getState().upsertActivity(activity)` 与 `dismissActivity(id)` 推入岛内（严格遵守优先级：P0 HITL > P1 Team/Model > P2 TurnProgress > P3 Undo/ContextWarn/JobReady，严禁在主画布用普通提示条压制 P0 HITL）。

### 3.2 消费 Agent 3 的后台静默引擎契约
1. **已就绪的底座契约**：
   - `TurnProgress`（`lib/agentRuntime/turnProgress.ts:18`）：已包含必填 `conversationId: string`。
   - `HitlPolicy.floor`（`lib/hitl/policy.ts`）：保持 `["read", "write"]` 夹紧，Agent 2 在 `HitlPolicyCard.tsx` 合并出单一安全分段控件时不得越过此上限。
   - `matchUsage`（`lib/memory/attribution.ts:41`）：零模型调用字符串匹配，供消息流溯源复用。
   - `QUICK_ASK_TRANSFER_EVENT` / `QUICK_ASK_PENDING_KEY`（`lib/vault/quickAskBridge.ts:49,51`）：载荷 `{ question: string; hits: HybridHit[] }`（注意 `HybridHit` 字段为 `rel`/`line?`/`page?`/`heading?`/`snippet`，无 `source`）。
2. **待 Agent 3 落盘的契约（并行开发需留好类型适配/降级兜底，合流顺序 `Agent 3 → Agent 1 → Agent 2`）**：
   - `AutoPilotPreset` & `AUTO_PILOT_STRATEGY_MAP`（当前仓库尚未创建 `lib/modelAutoPilot.ts`）：在 Agent 3 合入前，Agent 2 的 `RoutingPanel.tsx` 可先以本地 3 档预设映射到既有 `RouteStrategy`（`"smart"` / `"usage"` / `"order"`）或由 Agent 3 先合入后再接 `AUTO_PILOT_STRATEGY_MAP`。
   - `SafeEditTransaction`（当前尚未在 `@heming/agent-core` 导出）：Agent 2 先保留既有 `worktreeBridge` + `TurnUndoBar` 的「合入 / 撤回」交互结构，合入 Agent 3 后直接切换消费 `SafeEditTransaction`。
   - `TriggerDeps.onAttribution?: (streamId: string, sources: TurnAttributionSource[]) => void`（当前 `agentStream.ts` 尚未新增该回调）：`MessageRow.tsx` 可先预留可选 `sources` 渲染位。

---

## 四、三路合流顺序与验证门禁

1. **推荐合流顺序**：**`Agent 3` → `Agent 1` → `Agent 2`**。
   - Agent 3 先落下 `AutoPilotPreset`、`SafeEditTransaction`、`onAttribution` 与后台静默压缩接线；
   - Agent 1 再落下 `index.css` 新增 `.ui-*` 类名与外壳/灵动岛 3.0；
   - Agent 2 最后基于 3.0 CSS 类名与 Agent 3 稳定契约完成 3 核心面融合验收，并在 `CommandPalette.tsx` 清理 `case "new-task"` 4 行死分支。
2. **关于 `ConversationRail.tsx` 的 `WorkspacePickerMenu` 协同**：
   - `AssistantPage.tsx` 已实现直接落入最近/当前工作区（M03 一半已落地）；剩余在侧栏点击「+ 新对话」时仍弹 `WorkspacePickerMenu` 的逻辑位于 `ConversationRail.tsx`（Agent 1 独占）。合流时由协调者或 Agent 1 在 `ConversationRail.tsx` 移除弹窗阻断，使两处「新对话」行为彻底统一。
3. **最终联合门禁（在 `D:\Heming` 根目录全部跑绿）**：
   ```powershell
   pnpm typecheck
   pnpm --filter @heming/web test
   pnpm design:audit
   ```
