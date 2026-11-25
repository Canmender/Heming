# Agent 2 可执行规格书：一问一答主画布 × 页面大融合 × 团队与设置瘦身（d.415.4.198.14 最新校准版）

> **文档定位**：本规格书为 `D:\Heming\docs\ThreeAgent\02-chat-canvas-and-pages-fusion\` 的唯一权威工程施工指南，已基于 `d.415.4.198.14`（提交 `26096611` / `f0c7231d` / `4612ed22` / `85f2264f` / `219f8bc2`）真实源码逐行核验刷新。  
> **北极星原则**：**「减少用户配置操作，减少用户功能性操作，回归于一问一答，要尽可能的简单。」**

---

## 目录

- [一、最新代码现状三类盘点与旧版冲突/作废声明](#一最新代码现状三类盘点与旧版冲突作废声明)
- [二、Step 0：真实剩余死链与构建告警清理](#二step-0真实剩余死链与构建告警清理)
- [三、核心面 ①：主对话画布高级化与极简化](#三核心面-主对话画布高级化与极简化)
- [四、7+N → 3 核心面大融合与 QuickAsk 续聊闭环](#四7n--3-核心面大融合与-quickask-续聊闭环)
- [五、核心面 ②：团队大盘纯 WS 去轮询与 500ms 请求去重](#五核心面-团队大盘纯-ws-去轮询与-500ms-请求去重)
- [六、核心面 ③：脑库与系统（设置/模型/能力）极端瘦身](#六核心面-脑库与系统设置模型能力极端瘦身)
- [七、减法自检 5 问门禁与安全底线](#七减法自检-5-问门禁与安全底线)

---

## 一、最新代码现状三类盘点与旧版冲突/作废声明

### 1.1 ① 已落地的最新成果（必须保留兼容，禁止破坏或重复造轮子）

| 模块 / 轮次 | 已落库真实实现与源码锚点 | 本次施工必须守住的兼容约束 |
| :--- | :--- | :--- |
| **全仓编译与单测基线** | `pnpm typecheck`（8 个工程全部 `EXIT 0`）；`teamSignals.test.ts`（5 例）、`OrchestrationBar.test.tsx`（6 例）、`designScales.test.ts`（346 例）、`palette.test.ts`（31 例）、`ui.test.ts`（42 例）、`slashCommands.test.ts`（8 例）、`registry.test.ts`（12 例）、`ModelPage.test.tsx`（133 例）、`TeamPage.test.tsx`、`TeamTaskBoard.test.tsx`（14 例）、`SettingsPage.test.tsx`、`AssistantPage.test.tsx`（8 例）、`HomePage.test.tsx`、`MyTasksDialog.test.tsx`（10 例）全部全绿。 | 重构前基线已是全绿，严禁引入新 TS 错误；改动契约时同步更新对应测试断言，不得静默删测试。 |
| **第 119 轮模型页收敛<br>(`UPG-MODEL-DESIGN-003`)** | `packages/web/src/components/model/providerFormSetters.ts`（函数式状态更新修复陈旧闭包）与 `modelPanelProps.test.ts`（守卫 8 个面板不得解构未使用字段、`ModelTracePanel`/`RunPanel` 零解构、`ProviderList` 保持 `providerForm` 等）。 | 瘦身 `ModelPage` / `model/*` 时严禁回退函数式更新，并保证 `modelPanelProps.test.ts` 与 `providerFormSetters.test.ts` 持续通过（若折叠或拆面板，同步维护守卫口径）。 |
| **第 120 轮团队骨架与空态<br>(`UPG-TEAM-DESIGN-004`)** | `TeamTaskBoard.tsx:425-439,562-568`、`TeamWorkspace.tsx`、`TeamActivityPanel.tsx`、`TeamPlanPanel.tsx`、`TeamTaskPanel.tsx` 落地 `SkeletonCard`/`SkeletonLine`、`.ui-empty` 与虚线空列（「暂无任务 / 拖到这里」），由 `designScales.test.ts:4293-4843` 全量锁定。 | 团队看板去噪时**严禁删除**空列虚线投放区、`w-64 bg-subtle` 侧栏、`.ui-empty` 与骨架结构；严禁使用 `/40` `/50` `/60` `/70` 半透明洗色。 |
| **第 118 轮 & 并行线底座** | - `lib/vault/quickAskBridge.ts`（`UPG-DESK-SELECT-001` 范围筛选、`QUICK_ASK_TRANSFER_EVENT`、`QUICK_ASK_PENDING_KEY`）<br>- `lib/team/taskSessionMap.ts`（已接入 `MyTasksDialog.tsx:9,128` 与 `ChatPageRuntime.tsx:247,7422`）<br>- `lib/team/reviewPrecheck.ts`（已接入 `TeamTaskBoard.tsx:11,758` 与 `TeamTaskPanel.tsx:47,1401`）<br>- `lib/team/triageSuggest.ts`（已接入 `lib/capability/teamTools.ts:43,1422`）<br>- `TopBar.tsx:93` 已挂载 `<DynamicIslandHost />`；`appPresence.ts:34-36` 已接入 `handleTeamSignal` 的 `publishIsland`。 | 严禁重复造 `taskSessionMap` / `precheckReview` / `triageSuggest` / 岛信号推送；应在 `TeamTaskBoard` / `TeamWorkspace` 直接复用 `taskSessionMap` 做任务直达主画布跳转。 |
| **已有 UI 3.0 局部基元** | `index.css:1180` 已落地 `.ui-composer-shell`（且已挂载到 `ChatPageRuntime.tsx:7234` 与 `AssistantPage.tsx:136`）；`index.css:2365-2398` 已落地 `.ui-reveal` / `.ui-reveal-soft`（`MessageRow.tsx:206,218` 已使用）。 | 复用既有 `.ui-composer-shell` 与 `.ui-reveal`，不再重复定义。 |

### 1.2 ② 旧版 `ThreeAgent/02` 调研与现网冲突 / 已过时条目（正式作废）

| 旧版错误/过时假设 | 今日真实源码事实 | 修正结论 |
| :--- | :--- | :--- |
| 「`teamSignals.test.ts` 与 `island/adapters.ts` 存在 TS2339 编译红灯，需放 Step 0 修复」 | `TurnProgress.conversationId` 已为必填 `string`（`turnProgress.ts:18`），`toIslandActivity` 返回 `IslandActivity`，`teamSignals.test.ts:97` 已做类型窄化且 5 例全过。 | **作废**：从 Step 0 移出，不再列为现网红灯。 |
| 「`TopBar.tsx` 未挂载灵动岛、`teamSignals.ts` 的 `publishIsland` 未接入」 | `TopBar.tsx:93` 已挂载 `<DynamicIslandHost />`（调用 `startIslandAdapters()`）；`appPresence.ts:34-36` 已接入 `publishIsland`。 | **作废**：仅保留把 `ChatPageRuntime` 横幅/后台任务向 `useIslandStore` 投影的增量任务。 |
| 「`taskSessionMap` / `reviewPrecheck` / `triageSuggest` 仅建库未接线」 | 三者分别已接入 `MyTasksDialog` + `ChatPageRuntime:7422`、`TeamTaskBoard:758` + `TeamTaskPanel:1401`、`teamTools:1422`。 | **作废**：Agent 2 只需补齐团队看板卡片经 `taskSessionMap` 直达对话主画布的快捷流转。 |
| 「`HybridHit` 使用 `h.source` 字段」 | `lib/vault/searchVector.ts:74-87` 定义 `HybridHit` 为 `{ id, rel, line?, page?, heading?, snippet, ... }`，无 `source` 字段。 | **作废**：`EXAMPLES.md` 必须使用 `h.rel`（及可选 `h.line` / `h.page`）。 |
| 「`WorkspacePickerMenu` 在 `AssistantPage.tsx` 且由 Agent 2 删除」 | `AssistantPage.tsx:63` 已直接落入默认工作区；`WorkspacePickerMenu` 实际位于 `assistant/ConversationRail.tsx:63,804,873`（属 **Agent 1** 白名单）。 | **作废**：Agent 2 严禁触碰 `ConversationRail.tsx`，由协调者/Agent 1 协同收敛。 |
| 「`ChatPageRuntime.tsx` 为 7,888 行（旧行号）、`design-audit.mjs` 第 89 行为 `collab`」 | `ChatPageRuntime.tsx` 现为 **8,052 行**；`scripts/design-audit.mjs` 中 `["协作", "collab"]` 在 **第 103 行**。 | **作废**：全文档锚点刷新为今日实测行号。 |
| 「`.ui-chat-scroll-fade` / `.ui-tool-timeline` / `.ui-collapsible` / `.ui-page-enter` 与 `AutoPilotPreset` 已存在」 | 上述 CSS 类（Agent 1）与 `modelAutoPilot.ts` / `SafeEditTransaction` / `onAttribution`（Agent 3）在当前主分支尚未落盘。 | **明确标记为上游待合入契约**：按 `Agent 3 → Agent 1 → Agent 2` 顺序合流；并行开发时留出薄适配/降级兜底，严禁越界修改 `index.css` 或 `lib/agentStream.ts`。 |

### 1.3 ③ 真正尚未完成、由 Agent 2 本次执行的增量改进总览

1. **Step 0**：删 `"new-task"` 死链接（`actions.ts` / `CommandPalette.tsx:400-403` / `palette.test.ts`）；删 `"collab"` 重复路由（`scripts/design-audit.mjs:103` / `store/ui.ts:454` / `ui.test.ts`）；补 `vite.config.ts:7` `with { type: "json" }`。
2. **Phase 1（主对话画布）**：`OrchestrationBar` 12+ → 4 项与零值/正常连接隐身；8+ 类横幅统一收拢至 `.ui-composer-shell` 外单槽位（常态 0、有事 ≤1）并推非阻塞状态入岛；消费 `QUICK_ASK_TRANSFER_EVENT`；`message-list` 挂 `.ui-chat-scroll-fade`；拆除 `composer-actions:7612` 的 `rounded-b-[24px] border-t border-line-soft/70 bg-subtle/40`；安全范围 `"auto"` 收起文字；`conversation-meter` 与 `TurnProgressLine` 单行合并；`ToolTraceList` 改 `.ui-tool-timeline` + `ReasoningBlock`/`ToolTraceGroup` 接 `.ui-collapsible`；`edit-resend` 改 `ui-reveal`；`MessageRow` 去除用户顶部时间条、助手操作条底部水平 `ui-reveal`；`+` 菜单 7 → 3 项（删 `EmojiPicker` 与 `exportConversation`）；`/` 命令 10 → 3–4 个。
3. **Phase 2（3 核心面 + 团队 + 设置/模型）**：7+N → 3 核心面（`App.tsx` `.ui-page-enter`、默认入口迁 `"chat"`、`HomePage` 退居轻胶囊、`SidebarNav`/`Sidebar` 单机隐藏 `"team"`）；团队大盘删 4 个 `setInterval` + 暴力 `window.focus` 重拉，改纯 WS + `visibilitychange` 轻校验 + 重连补偿 + `api.ts`/`store/chat.ts` 500ms GET 去重；`TeamTaskBoard` 去常驻提示与列副标题并接入 `taskSessionMap`；核心面 ③ `KnowledgePage` 阅读态 + 右上角 3 组收口抽屉（能力单开关列表、模型 4 动作 + 3 档 `AutoPilotPreset` + 折叠高级、设置 15 卡 → 4–5 核心项并保持 `registry.ts` 一一对应）。

---

## 二、Step 0：真实剩余死链与构建告警清理

| 编号 | 真实源码锚点 | 具体修法 | 校验命令与同步测试 |
| :--- | :--- | :--- | :--- |
| **S0-1** | `packages/web/src/lib/palette/actions.ts:11,36-40`<br>`packages/web/src/components/CommandPalette.tsx:400-403` | 从 `PaletteActionId` 与 `PALETTE_ACTIONS` 移除 `"new-task"`；在 `CommandPalette.tsx` 唯一接缝区仅删 `case "new-task":` 4 行死分支（不改该文件 JSX 样式）。 | 同步更新 `palette.test.ts:94,104,148,150,190,197`；`pnpm --filter @heming/web test src/lib/palette/palette.test.ts` |
| **S0-2** | `scripts/design-audit.mjs:103`<br>`packages/web/src/store/ui.ts:37,454` | 从 `scripts/design-audit.mjs` `PAGES` 移除 `["协作", "collab"]`；从 `store/ui.ts` `SESSION_PAGE_IDS` 移除 `"collab"`（保留 `Page` 联合类型字面量 `"collab"` 并在 `resolvePage` 折叠至 `"chat"` / `"plugins"`，保证旧存档不白屏）。 | 同步更新 `store/ui.test.ts:120-122`；`pnpm --filter @heming/web test src/store/ui.test.ts` |
| **S0-3** | `packages/web/vite.config.ts:7` | 将 `import appPkg from "../desktop/package.json";` 改为 `import appPkg from "../desktop/package.json" with { type: "json" };`，消除每次测试/构建输出的 Vite JSON import attribute 告警。 | `pnpm --filter @heming/web test src/lib/tokens.test.ts`（无 `configLoader: 'native'` JSON 告警） |

---

## 三、核心面 ①：主对话画布高级化与极简化

### 3.1 会话顶栏瘦身：`OrchestrationBar` 12+ 控件 → 4 项核心控件
- **真实锚点**：`packages/web/src/components/chat/OrchestrationBar.tsx:70-85`、`ChatPageRuntime.tsx:6548-6695`。
- **具体改造**：
  1. **右栏双开关二合一（M01）**：合并 `ChatPageRuntime.tsx:6654-6671`（会话进度）与 `L6673-6682`（产物预览）为单一「工作台 / 进度」开关（有新产物且面板关闭时按钮右上角显露 6px 指示点，点击默认打开 `artifacts` Tab）。
  2. **隐去正常态与 0 值噪音**：
     - `ChatPageRuntime.tsx:6569-6584`：仅在 `connState === "closed"` 或 `"connecting"` 时渲染连接告警胶囊，`connState === "open"` 时**不渲染**「通道已连接」与「通道已恢复」（同步更新 `ChatPage.test.tsx:850,861,911,5762`）。
     - `OrchestrationBar.tsx:73-83`：`toolsCount === 0` 不渲染 `[data-chip="tools"]`；`tasksCount === 0` 不渲染 `[data-chip="tasks"]`；均为空时跳过整块 chips 容器（同步更新 `OrchestrationBar.test.tsx:44-48`）。
  3. **Worktree 退隐顶栏**：`ChatPageRuntime.tsx:6588-6625` 隐藏常态 `Worktree 沙箱` 按钮（由 Agent 3 后台自动拉起隐形沙箱）；仅当 `worktreeSession !== null` 时显示轻量分支胶囊（展开「合入 / 丢弃」）。
  4. **常驻顶栏收口 4 项**：`[← 返回]` + `[会话标题]` + `[工作台/进度开关]` + `[搜索 Ctrl+F]`（`MyTasksDialog` 入口 `L6632-6652` 仅在非单机且存在未读待办时轻露，或随 §4.1 退入输入上方轻胶囊/团队大盘）。保留 `OrchestrationBar` `对话 / 轨迹 / 上下文` 页签与 `data-view` / `aria-controls` 契约。

### 3.2 横幅收敛（8+ 类 → 常态 0 / 有事 ≤1）+ 灵动岛分流
- **真实锚点**：`packages/web/src/components/chat/ChatPageRuntime.tsx:7088-7502`、`ComposerBanner.tsx`。
- **现网关键问题**：目前 `JobReadyBar`（L7435）、`PlanReadyBar`（L7447）、`GoalBar`（L7451）、`RoundLimitHint`（L7462）、`SubagentRuns`（L7477）、`JobPanel`（L7486）竟被渲染在 `.ui-composer-shell`（L7234）**内部**，既违反「壳内只留输入」规范又导致输入岛变形！
- **具体改造**：
  1. **全部移出 `.ui-composer-shell`**，并接入单槽位优先级裁决器（复用 `ComposerBanner`）：`PlanReadyBar` > `TurnUndoBar` > `RoundLimitHint` > `ResumeBar(reason === "interrupted")` > `GoalBar` / `TodoPanel`。同屏最多显示 **1 条**，第 2 条及以上折为右侧 `+N 项待处理` 轻胶囊（常态为 `0` 条）。
  2. **合并后台任务横幅（M02）**：`SubagentRuns` + `JobPanel` + `JobReadyBar` 合并为单一紧凑后台任务胶囊，并将运行/完成态通过 `useIslandStore.getState().upsertActivity(...)` 推入灵动岛。
  3. **取消冗余打断**：`ResumeBar` 仅在 `reason === "interrupted"`（崩溃中断）时渲染，取消用户主动点停止后的打断；移除 `.ui-composer-shell` 内的 `<ContextMeter />`（`L7278`）。

### 3.3 `36px` 渐隐遮罩 + `20px` 一体化悬浮输入岛 + 静默安全/底注
- **真实锚点**：`ChatPageRuntime.tsx:6822-6829, 7612, 7727-7762, 7898-7925`。
- **具体改造**：
  1. `data-testid="message-list"`（`L6824`）class 增加 `.ui-chat-scroll-fade`（`ui-chat-scroll-fade flex-1 overflow-y-auto px-chat-gutter pb-6 pt-7`）。
  2. `data-testid="composer-actions"`（`L7612`）删除 `rounded-b-[24px] border-t border-line-soft/70 bg-subtle/40`，改为 `flex flex-wrap items-center gap-2 px-3 pb-2.5 pt-1`，消除与外框 `.ui-composer-shell`（20px）的 4px 圆角错位及腰斩线。
  3. 安全范围按钮（`L7727-7762`）：`safetyScope === "auto"` 默认收起 `<span data-testid="safety-scope-label">`（或仅保留 `sr-only` / `aria-label`），仅保留图标；切换至 `"manual"` 或 `"full"` 时展开文字提示。
  4. 将 `TurnProgressLine`（`L7898`）与 `data-testid="conversation-meter"`（`L7904`）合并为输入岛下方居中的单行极简 `tabular-nums` 元信息（保留 `aria-label="查看上下文用量"` 入口）。

### 3.4 `ToolTraceList` `1.5px` 时间轴 + 消息行 `ui-reveal` 降噪
- **真实锚点**：`AgentStreamBubble.tsx:261-364, 367-530`、`ChatPageRuntime.tsx:6922-6970`、`MessageRow.tsx:149-225`。
- **具体改造**：
  1. `ToolTraceList`（`AgentStreamBubble.tsx:393-481`）：外层改用 `.ui-tool-timeline`；`<details>` 移除 `rounded-md border border-line-soft bg-surface`，改用 `.ui-tool-node group/tool px-2 py-1` + `<span className="ui-tool-node__dot" data-status={t.status} aria-hidden="true" />`；耗时加 `tabular-nums`；保留全部 `data-testid`、`foldToolTraces`、`parseToolFailure`、`argDiff`。
  2. `ReasoningBlock`（`L298`）与 `ToolTraceGroup`（`L357`）展开容器接入 `.ui-collapsible` + `data-open={open}`。
  3. `ChatPageRuntime.tsx:6919-6970`：消息包装 `<div key={m.id} className="group/msg">`；`data-testid="edit-resend"`（`L6962`）挂 `ui-reveal`（保持 `opacity` 以保 Tab 序），仅 `branchList.length > 1` 时常驻 `branch-switcher`（`L6925`）。
  4. `MessageRow.tsx`：用户气泡移除顶部独立时间行（`L154-158`，改入 hover/focus 或省略冗余占用）；助手消息将「重答 / 复制」（`L189-225`）从右侧竖列收拢到消息底部左对齐的水平 `ui-reveal` 微操作条。

### 3.5 `+` 菜单（7 → 3 项）与内置 `/` 命令（10 → 3–4 个）瘦身
- **真实锚点**：`ChatPageRuntime.tsx:195, 4285, 5366-5640, 7538-7550, 7631-7720`、`lib/agentRuntime/slashCommands.ts`、`statusReport.ts`。
- **具体改造**：
  1. **`+` 菜单 7 → 3 项**：合并「图片（≤6MB）」与「文件（≤6MB）」为单一「上传图片或文件（≤6MB）」；保留「工作区文件（引用内容，不上传）」与「语音输入」；删除 `EmojiPicker`（`L195, 7538-7550, 7638-7649`）及已下线导出的 `exportConversation`（`L4285`）与导出菜单项（`L7702-7719`），同步更新 `ChatPage.test.tsx:1831-1907`。
  2. **内置 `/` 命令 10 → 3–4 个**：`slashCommands.ts` 保留 `/plan`、`/goal`、`/rewind` 与 `/init`（+ 自定义 `.heming/commands/*.md`）；移除 `/compact`、`/subagent`、`/hooks`、`/status`、`/notify`、`/help`（同步清理 `ChatPageRuntime.tsx:5366-5640` 对应分支与 `ContextView` `onCompact` 引用，同步更新 `slashCommands.test.ts`、`SlashCommandMenu.test.tsx`、`statusReport.ts/.test.ts`）。

---

## 四、7+N → 3 核心面大融合与 QuickAsk 续聊闭环

### 4.1 三核心面信息架构（`App.tsx` + `SidebarNav.tsx` + `Sidebar.tsx` + `store/ui.ts`）

| 核心面 | 吞并旧页面 / 组件 | 界面与路由行为 |
| :--- | :--- | :--- |
| **① 对话主画布**<br>*(默认首屏)* | `HomePage.tsx`、`AssistantPage.tsx`、`ChatPage.tsx`、`MyTasksDialog.tsx`、`PluginHomeCards.tsx` | 1. 打开应用默认进入 `"chat"`（`HomePage` 从默认入口退役；`store/ui.ts` `resolvePage("home")` 向后兼容折叠至 `"chat"`）；<br>2. `App.tsx` 主视图容器挂 `key={currentPage}` + `.ui-page-enter`（**严禁用 `<ViewTransition>`**）；<br>3. `AssistantPage.tsx` 吸收原 `HomePage` 有效价值（首跑引导、待办摘要、最近可续聊）为输入框上方 **≤1 条按需轻胶囊**，无事彻底隐身，退役 4 张大统计卡；<br>4. 领活与汇报回归对话自然语言触发（或从团队大盘经 `taskSessionMap` 带上下文切入）。 |
| **② 团队大盘**<br>*(仅登录团队可见)* | `TeamPage.tsx`、`TeamWorkspace.tsx`、`TeamTaskBoard.tsx`、`TeamTaskPanel.tsx`、`TeamActivityPanel.tsx` | 1. **单机模式隐藏**：`SidebarNav.tsx`、`Sidebar.tsx`（`CollapsedNav`）与 `lib/palette/pages.ts` 在 `isLocalGuest(authUser)` 时不渲染「团队」导航；<br>2. 退居只读状态流 + 一键轻验收，点击任何任务卡可通过 `taskSessionMap` 带任务上下文跳转核心面 ① 对话推进。 |
| **③ 脑库与系统**<br>*(阅读态 + 右上角 3 组抽屉)* | `KnowledgePage.tsx`、`PluginsPage.tsx`、`SkillsPage.tsx`、`InterfacesPage.tsx`、`PluginPageHost.tsx`、`ModelPage.tsx`、`SettingsPage.tsx` | 1. 默认进入极净阅读态 `KnowledgePage.tsx`，编辑按需展开；`StandardCheckDialog` 与 `VaultSettingsDialog` 日记正则后台默认应用；<br>2. 右上角「能力与系统」收口 3 组抽屉：**我的能力**（插件/技能/MCP 单一开关列表 + 按需浮层承载动态插件页）、**模型驾舱**（来源 4 动作 + 3 档 `AutoPilotPreset`）、**本机偏好**（4–5 项极简设置）；<br>3. `store/ui.ts` `resolvePage` 兼容 `"home"`/`"skills"`/`"interfaces"`/`"plugins"`/`"model"`/`"settings"`/`"collab"`，保证 `Alt+数字`、通知中心与命令面板历史记录不白屏。 |

### 4.2 消费 `QUICK_ASK_TRANSFER_EVENT`（打通 `QuickAsk` → 主画布）
- **真实契约**：`packages/web/src/lib/vault/quickAskBridge.ts:49,51,206-207` 派发 `QUICK_ASK_TRANSFER_EVENT` 并写 `localStorage` `QUICK_ASK_PENDING_KEY`；载荷类型为 `{ question: string; hits: HybridHit[] }`，其中 `HybridHit`（`lib/vault/searchVector.ts:74-87`）字段为 `id`, `rel`, `line?`, `page?`, `heading?`, `snippet`（**没有 `source` 字段**）。
- **施工要求**：
  1. 在 `App.tsx`（或顶层桥接 Hook）挂载时读取并立即移除 `localStorage.getItem(QUICK_ASK_PENDING_KEY)`，并订阅 `window.addEventListener(QUICK_ASK_TRANSFER_EVENT, ...)`。
  2. 收到非空 `{ question, hits }` 时：切入 `"chat"` 核心面，若无活跃会话则在当前/默认工作区新建会话（`startNewConversationIn`），将格式化后的问题与最多 3 条引用片段（`[h.rel#L/P]`）写入草稿并聚焦输入框（`composerRef.current?.focus()`）。

---

## 五、核心面 ②：团队大盘纯 WS 去轮询与 500ms 请求去重

### 5.1 废除 4 个冗余 `setInterval` + 暴力 `window.focus` 重拉
- **定位的 4 处冗余轮询**（实测仍存在于最新代码）：
  1. `TeamPage.tsx:47,266`（`ROSTER_POLL_MS = 60_000`）
  2. `TeamPage.tsx:48,272`（`FEED_POLL_MS = 180_000`）
  3. `TeamPage.tsx:50,344`（`SYNC_POLL_MS = 60_000`）
  4. `TeamWorkspace.tsx:67,286-300`（`WORKSPACE_POLL_MS = 120_000`）
- **改造方案**：
  1. 删除上述 4 个 `window.setInterval` 及对应 `*_POLL_MS` 常量；保留并强化既有 `subscribeTeamSignals`（`TeamPage.tsx:304`、`TeamWorkspace.tsx:306`）。
  2. 将 `TeamPage.tsx:345-350` 暴力 `window.focus` 三连拉改为 **`document.visibilitychange` 节流轻校验**（距上次刷新 `> 30_000ms` 且 `document.visibilityState === "visible"` 时静默校准一次）。
  3. 补充 WS 重连同步补偿钩子（当全局在场 WS 断线重连后刷新快照）。

### 5.2 500ms GET 请求去重 / in-flight 合并（`lib/api.ts` + `store/chat.ts`）
- 在 `packages/web/src/lib/api.ts:149` `api<T>(path, init, options)` 中：对无自定义 `signal` / 自定义 `headers` 的纯 `GET` 请求增加 `inflightGet` 并发复用与 `500ms` TTL 短缓存（缓存键 `${t ?? ""}::${path}`）；任意非 `GET` 写请求立即清空短缓存保证写后读强一致；导出 `clearApiGetCacheForTests()` 供单测隔离。
- 在 `packages/web/src/store/chat.ts:870,901` 对 `loadWorkspace()` 与 `loadWorkspaces()` 增加并发 Promise 合并，彻底根治首页 5ms 并发双请求。

### 5.3 团队看板协同降噪（严格守卫 `UPG-TEAM-*`）
- `TeamTaskBoard.tsx:411-413` 移除常驻整行「`拖动卡片即可改状态 · 交活拖到「待验收」...`」，改在拖起任务时轻量提示；`L486` 移除每列常驻副标题 `col.hint`，列头收敛为单行；卡片底部统一 `tabular-nums`。
- 详情弹框（`L579-741`）增加「在对话中推进」入口：读取 `getTaskSession(detailTask.id)` 复用原会话或新建并 `bindTaskSession`，携带任务上下文切回核心面 ①。
- **硬性守卫**：保留 `TeamTaskBoard.tsx:562-568` 虚线空列（`暂无任务 / 拖到这里`）、`SkeletonCard`、`w-64 bg-subtle` 侧栏，严禁出现 `/40` `/50` `/60` `/70` 半透明洗色，保证 `designScales.test.ts:4293-4843` 全绿。

---

## 六、核心面 ③：脑库与系统（设置/模型/能力）极端瘦身

### 6.1 模型驾舱瘦身（守住第 119 轮 `UPG-MODEL-DESIGN-003` 成果）
- **涉及文件**：`ModelPage.tsx`、`model/ProviderList.tsx`、`MorePanel.tsx`、`RoutingPanel.tsx`、`RunPanel.tsx`、`SourceSetupPanel.tsx`、`AgentPanel.tsx`、`GlobalModelSettings.tsx`、`SearchProviderSettings.tsx`、`ImageModelSettings.tsx`、`BackupPanel.tsx`、`useModelPage.ts`、`providerFormSetters.ts`、`modelPanelProps.test.ts`。
- **瘦身规格**：
  1. `ProviderList.tsx`：主卡片仅保留 4 常规动作（`测试` / `停用` / `更新 Key` / `删除`）；将「高级」展开后的 5 子 Tab（20+ 调流/请求头/清单正则/端开关参数）折入按需开启的「开发者高级抽屉」（内部仍复用 `providerFormSetters.ts` 函数式更新，防陈旧闭包回潮）。
  2. `RoutingPanel.tsx` & `RunPanel.tsx`：主界面砍掉 6 字段手工规则表（`tokens`/`folders`/`time`）与复杂配置，呈现 **3 张一键路由模板卡**（`frugal` 省钱优先 / `balanced` 难易均衡[默认] / `resilient` 稳健兜底），绑定 Agent 3 `AutoPilotPreset`（若并行期 Agent 3 尚未合入，先以类型等价预设映射现有 `RouteStrategy`）；将 `MorePanel` 5 子 Tab、`GlobalModelSettings`、`SearchProviderSettings`、`AgentPanel`、`ImageModelSettings`、`BackupPanel` 折叠进「故障排查 / 开发者高级抽屉」。
  3. 同步维护 `modelPanelProps.test.ts` 与 `ModelPage.test.tsx`，严禁面板解构未使用字段。

### 6.2 本机偏好瘦身（`SettingsPage.tsx` 15 张卡 → 核心 4–5 项）
- **涉及文件**：`SettingsPage.tsx`、`lib/settings/registry.ts`（+ `registry.test.ts`）、`StorageUsageCard.tsx`、`KeyStorageCard.tsx`、`MemorySettingsPanel.tsx`、`HitlPolicyCard.tsx`、`PersonaCard.tsx`、`FileEditCard.tsx`、`ContextSettingsCard.tsx`、`BackgroundModelCard.tsx`、`NetworkPolicyCard.tsx`。
- **瘦身规格**：
  1. 合并 `StorageUsageCard.tsx` + `KeyStorageCard.tsx` 为「本机空间与安全」（绿点摘要 + 一键清理 + 保留明文降级安全告警；9 类明细折入「高级诊断」）；
  2. 合并 `MemorySettingsPanel.tsx` 3 个学术分类 Tab 为单一可搜索「和鸣记住的偏好」清单；
  3. 合并 `HitlPolicyCard.tsx` 为单一 2–3 档安全分段控件（**严守 `HitlPolicy.floor <= write` 夹紧红线**，默认折叠审计日志）；
  4. `PersonaCard.tsx` 移除主界面的「完全替代内置人设」危险项，改为「补充个人偏好」（全文替换折入高级诊断）；`FileEditCard.tsx` 保留可写目录白名单与 `RollbackList`；
  5. `ContextSettingsCard.tsx`、`BackgroundModelCard.tsx`、`NetworkPolicyCard.tsx` 多行表单默认折叠进「高级诊断」；
  6. **强制同步**：`SETTINGS_CARDS`（`lib/settings/registry.ts`）与页面 `[data-settings-id]` 必须严格一一对应，改完必过 `registry.test.ts`。

### 6.3 能力开关收口（`PluginsPage.tsx` / `SkillsPage.tsx` / `InterfacesPage.tsx`）
- 合并插件、技能、MCP 工具表与 `PluginToolPanel` 为单一「我的能力」开关列表，取消让用户在表格逐个勾选「交给模型」（只读能力默认静默可用，有副作用工具交由 HITL 门禁）。

---

## 七、减法自检 5 问门禁与安全底线

### 7.1 减法自检 5 问门禁（每次改动前必核）
1. 用户能不能直接“用一句话说出来”代替这个操作？
2. 和鸣后台能不能“自己猜对 90% 的情况”而不用问用户？
3. 这个界面是不是在“展示内部零件”自我感动？
4. 不加这个独立页面/弹窗，能不能就在当前回复流或灵动岛里解决？
5. 如果 90% 的普通用户一辈子都不点它，它凭什么常驻在屏幕上？

### 7.2 绝不可破的 4 条安全与质量底线
1. **回滚网与未保存保护**：严禁删除 `TurnUndoBar.tsx`、`RollbackList` 一键撤销及 `KnowledgePage.tsx` 的 `beforeunload` / `PendingAction` 未保存拦截。
2. **策略夹紧与确认门禁**：`HitlPolicyCard.tsx` 严守 `floor <= write`；删除团队/成员、卸载插件、退出登录等不可逆操作保留 `ConfirmDialog` 二次确认。
3. **无障碍与键盘可达性**：hover 显隐必须使用 `ui-reveal`（`opacity`），严禁用 `hidden` / `display: none` 移出 Tab 序；保留 `data-testid`、`aria-label`、`aria-expanded`、`role="status"`。
4. **静态尺度守卫（`designScales.test.ts`）**：严禁 `text-[Npx]`、`duration-100..500`、`duration-[NNNms]`、新增 `font-bold`、手写 `<kbd>`（用 `ui/Kbd.tsx`）、团队页 `/40` `/50` `/60` `/70` 半透明洗色。
