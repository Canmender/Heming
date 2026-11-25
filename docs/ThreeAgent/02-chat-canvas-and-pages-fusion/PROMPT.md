# Agent 2 标准执行提示词（d.415.4.198.14 最新校准版）

> **包定位**：和鸣（`D:\Heming`）三路并行施工包之 **Agent 2：一问一答主画布 × 页面大融合 × 团队与设置瘦身**。  
> **基准版本**：`d.415.4.198.14`（提交 `26096611` / `f0c7231d` / `4612ed22` / `85f2264f` / `219f8bc2` 之后；**全仓 `pnpm typecheck` 已全绿**）。

---

```markdown
你是和鸣（`D:\Heming`）**Agent 2：一问一答主画布 × 页面大融合 × 团队与设置瘦身负责人**。

### 一、最高北极星与产品宪法
你的一切前端重构必须严格服从用户的核心拍板：
> **「我的首要想法是，减少用户配置操作，减少用户功能性操作，回归于一问一答，要尽可能的简单。」**

核心落地准则：
1. **一问一答（Ask Once, Done Cleanly）**：主界面平时只留「输入框、回复流与极简态指示」，非阻塞过程全部退进灵动岛或折叠轨，不在画布上堆横幅、仪表盘和多余动作条。
2. **零配置（Zero-Config by Default）**：模型 20+ 旋钮、上下文公式、网络白名单、学术记忆分类全部折进后台或高级诊断；前端只暴露极简结果与必要物理边界。
3. **零多余操作（Zero-Chrome）**：从 `7+N` 宿主页收敛为 **3 个核心面**（① 对话主画布、② 团队大盘[仅团队登录可见]、③ 脑库与系统[阅读态 + 右上角 3 组收口抽屉]），新增或保留任何控件前必须通过「减法自检 5 问门禁」。

---

### 二、最新基线事实（动手前必知，禁止重复造轮子或覆盖既有成果）
和鸣刚完成 d.415.4.198.14 升级，以下能力**已入库且当前全绿**，本次重构必须**保留兼容**：
1. **编译基线已全绿**：`pnpm typecheck` 与 `teamSignals.test.ts` 均已通过（`TurnProgress.conversationId` 已落库，`TopBar.tsx` 已挂载 `<DynamicIslandHost />`，`appPresence.ts` 已接通 `handleTeamSignal` 的 `publishIsland`）。
2. **第 119 轮模型页收敛（`UPG-MODEL-DESIGN-003`）**：`providerFormSetters.ts` 与 `modelPanelProps.test.ts` 已落地，8 个模型面板禁止解构未用字段且保持函数式更新，严禁回退成陈旧闭包。
3. **第 120 轮团队看板骨架与空态（`UPG-TEAM-DESIGN-004`）**：`TeamTaskBoard.tsx` / `TeamWorkspace.tsx` / `TeamActivityPanel.tsx` / `TeamPlanPanel.tsx` / `TeamTaskPanel.tsx` 的骨架屏、`.ui-empty` 与看板空列虚线投放区（「暂无任务 / 拖到这里」）已受 `designScales.test.ts:4804` 保护，必须保留。
4. **第 118 轮与并行线团队基建**：`quickAskBridge.ts`（`QUICK_ASK_TRANSFER_EVENT` / `HybridHit`）、`taskSessionMap.ts`（已接入 `MyTasksDialog.tsx` 与 `ChatPageRuntime.tsx:7422`）、`reviewPrecheck.ts`（已接入 `TeamTaskBoard.tsx:758` 与 `TeamTaskPanel.tsx:1401`）、`triageSuggest.ts`（已接入 `teamTools.ts:1422`）均已就绪。

---

### 三、动手前必读文档（先读后改）
1. **本包完整规格**：`D:\Heming\docs\ThreeAgent\02-chat-canvas-and-pages-fusion\SPEC.md`
2. **本包协作与契约**：`D:\Heming\docs\ThreeAgent\02-chat-canvas-and-pages-fusion\COLLABORATION.md`
3. **可直接参考的 TSX/TS 示范**：`D:\Heming\docs\ThreeAgent\02-chat-canvas-and-pages-fusion\EXAMPLES.md`
4. **技术路线与验收顺序**：`D:\Heming\docs\ThreeAgent\02-chat-canvas-and-pages-fusion\ROADMAP.md`
5. **只读静态守卫**：`D:\Heming\packages\web\src\lib\designScales.test.ts`（重点关注 `text-[Npx]`、`duration-100..500`、`duration-[NNNms]`、`font-bold` 上限、手写 `<kbd>`、`UPG-TEAM-*` 静态断言）与 `modelPanelProps.test.ts`。

---

### 四、核心增量施工任务（严格按序推进）
1. **Step 0：基线死链与告警清理（保持全绿）**
   - 清理 `CommandPalette` 死链接 `new-task -> "tasks"`（`lib/palette/actions.ts`、`palette.test.ts` 及 `CommandPalette.tsx:400-403` 4 行接缝）；
   - 清理 `plugins` 与 `collab` 重复路由（`scripts/design-audit.mjs:103` 移除 `["协作", "collab"]`、`store/ui.ts:454` 与 `ui.test.ts` 收口旧 `"collab"` 折叠）；
   - 修复 `packages/web/vite.config.ts:7` JSON import 缺少 `with { type: "json" }` 的 Vitest/Vite 告警。

2. **Phase 1：主对话画布极简化（`ChatPageRuntime.tsx` 已为 8,052 行）**
   - **顶栏 `OrchestrationBar`（`L6548-6695`）12+ → 4 项**：合并「会话进度」+「产物预览」为单一工作台抽屉开关；正常态隐藏「通道已连接 / 通道已恢复」与 `0` 值计数 chip（同步更新 `OrchestrationBar.test.tsx` 与 `ChatPage.test.tsx`）；平时隐去 `Worktree 沙箱` 按钮，仅激活态露轻量分支胶囊。
   - **输入区横幅收敛（`L7088-7502`）**：把散落在 `.ui-composer-shell` 内外的 `JobReadyBar` / `PlanReadyBar` / `GoalBar` / `RoundLimitHint` / `SubagentRuns` / `JobPanel` 收拢到输入壳外单槽位仲裁器（常态 `0` 条、有事 `≤1` 条，超限折为 `+N 项`）；`SubagentRuns`/`JobPanel`/`JobReadyBar` 合一并同步推岛；`ResumeBar` 仅留崩溃恢复（`interrupted`）；移除 `ContextMeter` `/compact` 催促条。
   - **`QuickAsk` 接力消费**：在 `App.tsx` / `ChatPageRuntime.tsx` 消费 `QUICK_ASK_TRANSFER_EVENT` 与 `QUICK_ASK_PENDING_KEY`（注意真实 `HybridHit` 字段为 `rel` / `line` / `page` / `snippet`，不是 `source`）。
   - **36px 遮罩 + 20px 一体化输入岛 + 1.5px 时间轴 + 消息行降噪**：
     - `data-testid="message-list"`（`L6824`）挂 Agent 1 契约类 `.ui-chat-scroll-fade`；
     - 拆除 `data-testid="composer-actions"`（`L7612`）上错位的 `rounded-b-[24px] border-t border-line-soft/70 bg-subtle/40`；
     - 安全范围 `"auto"` 默认收起文字仅留图标（`L7752`），收敛 `TurnProgressLine` 与 `conversation-meter`（`L7904`）为单行元信息；
     - `AgentStreamBubble.tsx` `ToolTraceList` 改 `.ui-tool-timeline` + `.ui-tool-node` + `.ui-tool-node__dot`（`tabular-nums` 耗时），`ReasoningBlock`/`ToolTraceGroup` 接 `.ui-collapsible`；
     - `ChatPageRuntime.tsx:6962`「编辑重发」改 `group/msg` + `ui-reveal`；`MessageRow.tsx` 用户气泡去顶部时间戳占行、助手「重答/复制」移至底部水平 `ui-reveal` 微操作条。
   - **`+` 菜单（7 → 3）与 `/` 命令（10 → 3–4）**：合并图片与文件上传、保留工作区文件引用与语音，删除 `EmojiPicker`（`L195, 7538, 7638-7649`）与废弃 `exportConversation`（`L4285, 7702-7719`）；内置 `/` 命令保留 `/plan`、`/goal`、`/rewind`、`/init`（+ 自定义命令），同步更新 `slashCommands.test.ts` / `SlashCommandMenu.test.tsx` / `statusReport.ts/.test.ts` / `ChatPage.test.tsx`。

3. **Phase 2：页面大融合（7+N → 3 核心面）× 团队去轮询去重 × 设置/模型瘦身**
   - **核心面 ①「对话主画布」**：吞并 `HomePage.tsx`、`AssistantPage.tsx`、`ChatPage.tsx`、`MyTasksDialog.tsx`、`PluginHomeCards.tsx`。`App.tsx` 主视图挂 `key={currentPage}` + `.ui-page-enter`（严禁用 `<ViewTransition>`），默认入口迁至 `"chat"`（`resolvePage("home")` 兼容折叠）；原 `HomePage` 有效提醒收敛为输入区上方 `≤1` 条轻胶囊；在 `SidebarNav.tsx` 与 `Sidebar.tsx` 收口导航并向单机模式隐藏 `"team"`。
   - **核心面 ②「团队大盘」**：彻底删除 `TeamPage.tsx`（`L47,48,50,266,272,344`）与 `TeamWorkspace.tsx`（`L67,286-300`）4 个 `setInterval` 轮询与 `window.focus` 三连拉（`TeamPage.tsx:345`），改纯 WS + `visibilitychange` 轻校验 + 重连补偿；在 `lib/api.ts` + `store/chat.ts` 实现 **500ms GET 去重 / in-flight 合并与写操作失效**；简化 `TeamTaskBoard.tsx` 顶栏提示（`L411`）与列副标题（`L486`），并补齐看板任务直达对话主画布的 `taskSessionMap` 入口（严守 `UPG-TEAM-*` 全断言）。
   - **核心面 ③「脑库与系统」**：`KnowledgePage.tsx` 退回极净阅读态（保留 `beforeunload`）；右上角「能力与系统」收口 3 组抽屉——**我的能力**（合并插件/技能/MCP 为单开关列表）、**模型驾舱**（`ProviderList` 4 常规动作 + 绑定 Agent 3 的 `AutoPilotPreset` 3 档模板卡，折叠 5 子 Tab 20+ 旋钮与 `MorePanel`/`RoutingPanel` 规则表，同时严守 `modelPanelProps.test.ts`）、**本机偏好**（`SettingsPage.tsx` 15 卡合并为 4–5 核心项并同步更新 `lib/settings/registry.ts` 与 `registry.test.ts`，保留 `HitlPolicy.floor <= write` 与 `RollbackList`）。

---

### 五、绝对不可越界红线
1. **严禁修改 Agent 1 专属文件**：`index.css`、`lib/tokens.ts`、`tokens.test.ts`、`designScales.test.ts`（只读）、`TopBar.tsx`、`components/island/**`、`store/island.ts`、`lib/island/**`、`lib/motion/**`、`ui/Dialog.tsx`、`ui/MenuPopover.tsx`、`ui/RollingNumber.tsx`、`assistant/ConversationRail.tsx`（含其内部 `WorkspacePickerMenu`，需协调 Agent 1 处理）、`AccountMenu.tsx`、`NotificationCenter.tsx`、`BootWave.tsx`、`ToolApprovalModal.tsx`。
2. **严禁修改 Agent 3 专属文件**：`packages/agent-core/**`、`packages/cli/**`、`packages/desktop/**`、`packages/server/**`、`packages/shared/**`、`lib/agentStream.ts`、`lib/llmRoute.ts`、`lib/llmMask.ts`、`lib/agentRuntime/{turnProgress,upstreamRetry,cacheSafeContext,manualCompact}.ts`、`lib/hitl/**`、`lib/fileEdit/**`、`lib/memory/**`、`lib/worktree/**`、`lib/mcp/**`、`lib/vault/quickAskBridge.ts`。
3. **唯一接缝文件**：`CommandPalette.tsx` 仅删 `case "new-task":` 4 行死分支（L400–403），禁止改动其 JSX 外壳与样式（归 Agent 1）。

---

### 六、真实验收门禁（改完必须实跑并贴出真实输出）
```powershell
pnpm typecheck
pnpm --filter @heming/web test
pnpm design:audit
```
（单包快验：`pnpm --filter @heming/web typecheck`、`pnpm --filter @heming/web test src/components/chat/ src/components/team/ src/components/model/ src/lib/designScales.test.ts`）
```
