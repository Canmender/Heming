# Agent 2 可执行规格书：一问一答主画布 × 页面大融合 × 团队与设置瘦身

> **文档定位**：本规格书是 `D:\Heming\docs\ThreeAgent\02-chat-canvas-and-pages-fusion\` 的唯一权威工程施工指南，整合自 `docs/UI/03–04` 与 `docs/creativity/04–06`。  
> **北极星原则**：**「减少用户配置操作，减少用户功能性操作，回归于一问一答，要尽可能的简单。」**  
> **并行分工**：Agent 1 负责 Token/CSS 底座、灵动岛壳层与公共浮层质感；Agent 3 负责后台静默引擎、Auto-Pilot、SafeEditTransaction 与 `@heming/agent-core`；**Agent 2 专注 `packages/web/src/` 的一问一答主画布重构、7+N→3 核心面融合、团队实时去轮询与设置/模型大瘦身**。

---

## 目录

- [Step 0：先修红灯与死路由清理](#step-0先修红灯与死路由清理)
- [模块一：主对话工作区高级化与极简化](#模块一主对话工作区高级化与极简化)
- [模块二：页面大融合（7+N → 3 核心面）与 QuickAsk 续聊闭环](#模块二页面大融合7n--3-核心面与-quickask-续聊闭环)
- [模块三：团队大盘纯 WS 去轮询与 500ms 请求去重](#模块三团队大盘纯-ws-去轮询与-500ms-请求去重)
- [模块四：设置页与模型页极端瘦身](#模块四设置页与模型页极端瘦身)
- [模块五：减法自检 5 问门禁与安全底线](#模块五减法自检-5-问门禁与安全底线)
- [模块六：关键 React TSX / TS 改造示例](#模块六关键-react-tsx--ts-改造示例)

---

## Step 0：先修红灯与死路由清理

> **目标**：在动手重构页面前，先清掉 Agent 2 边界内的既有类型/路由/构建红灯与死链，保证基线干净。

| 编号 | 问题描述与真实源码锚点 | 具体修法 | 同步更新测试 / 校验 |
| :--- | :--- | :--- | :--- |
| **S0-1** | **`teamSignals.test.ts` 与 `teamIslandAdapter.ts` 字段契约对齐**<br>（`packages/web/src/lib/team/teamSignals.test.ts:95–102`、`teamIslandAdapter.ts:25–37`） | 检查 `toIslandActivity` 返回值与 `IslandTeamActivity`（`packages/web/src/lib/island/types.ts:56–65`）对齐情况：让 `toIslandActivity(signal: TeamIslandSignal): IslandTeamActivity` 显式收窄返回类型（保留 `eventType` / `title` / `summary`），避免与新版 `IslandActivity` 联合分支发生 TS2339 字段失配；`teamSignals.test.ts` 保持强类型断言。*(注：`lib/island/adapters.ts` 与 `TurnProgress.conversationId` 由 Agent 1 + Agent 3 在 Step 0 同步修复。)* | `pnpm --filter @heming/web typecheck`<br>`pnpm --filter @heming/web test src/lib/team/teamSignals.test.ts` |
| **S0-2** | **清理命令面板死链接 `new-task -> "tasks"`**<br>（`packages/web/src/lib/palette/actions.ts:11,36–40`、`CommandPalette.tsx:400–403`） | `"tasks"` 页早已合并下线，且当前由自然语言对话替代。从 `PaletteActionId` 与 `PALETTE_ACTIONS` 移除 `"new-task"`；在 `CommandPalette.tsx` 删除 `case "new-task":` 分支（协调 Agent 1：仅删此 4 行死分支，不改样式）。 | 同步更新 `packages/web/src/lib/palette/palette.test.ts`（L94/104/148/150/190/197 移除 `"new-task"` 用例）。 |
| **S0-3** | **消除 `plugins` 与 `collab` 重复路由**<br>（`packages/web/src/store/ui.ts:37,454`、`scripts/design-audit.mjs:88–89`） | `collab` 协作页已于 d.409 删除，但 `SESSION_PAGE_IDS` 与 `scripts/design-audit.mjs` 仍保留 `["协作", "collab"]` 导致审计工具重复扫描同屏视图。将 `resolvePage("collab")` 折叠至 `"plugins"`（或 `"chat"`），从 `SESSION_PAGE_IDS` 与 `scripts/design-audit.mjs` 移除 `"collab"` 条目。 | 同步更新 `packages/web/src/store/ui.test.ts:120–122`（验证旧 `"collab"` 存档兼容折叠而非作为独立宿主页）。 |
| **S0-4** | **补齐 `vite.config.ts` JSON 导入断言告警**<br>（`packages/web/vite.config.ts:7`） | 将 `import appPkg from "../desktop/package.json";` 改为 `import appPkg from "../desktop/package.json" with { type: "json" };`，消除 Vitest 5 / Node ESM 运行时告警。 | `pnpm --filter @heming/web test src/lib/tokens.test.ts` 无 JSON attribute 告警。 |

---

## 模块一：主对话工作区高级化与极简化

> **核心目标**：把 `ChatPageRuntime.tsx`（~7,888 行）、`OrchestrationBar.tsx`、`AgentStreamBubble.tsx`、`MessageRow.tsx` 从“堆满状态徽标和方框的调试台”，升级为如 **Claude Desktop / Craft / Linear** 般通透、克制的一问一答主画布。

### 1.1 会话顶栏瘦身：`OrchestrationBar` 12+ 控件 → 4 项核心控件
- **涉及文件**：`packages/web/src/components/chat/OrchestrationBar.tsx`、`packages/web/src/components/chat/ChatPageRuntime.tsx`（L6384–6530）、`packages/web/src/components/chat/ProgressPanel.tsx`。
- **具体改造**：
  1. **右栏双开关二合一（M01）**：将 `ChatPageRuntime.tsx:6490–6518` 中同时打开同一个 `<ProgressPanel>` 的「会话进度（`WorkflowIcon`）」与「产物预览（`FileIcon`）」两枚独立 `IconButton`，合并为**单一「工作台 / 进度」开关按钮**（当流式输出产出了新产物且面板关闭时，按钮右上角显露 6px 轻提示点并在点开时默认聚焦 `artifacts` Tab）。
  2. **隐藏正常态与零值噪音**：
     - `ChatPageRuntime.tsx:6405–6420`：「`通道已连接`」与「`通道已恢复`」绿胶囊在 `connState === "open"` 时**完全不渲染**（正常连网不刷存在感），仅在 `connState === "closed"` 或 `"connecting"` 异常态露出一枚警告胶囊。
     - `OrchestrationBar.tsx:74–82`：当 `toolsCount === 0` 时不渲染 `[data-chip="tools"]`；当 `tasksCount === 0` 时不渲染 `[data-chip="tasks"]`（新开对话头部零 0 值胶囊）。同步更新 `OrchestrationBar.test.tsx:44–48` 的断言！
  3. **Worktree 控件退隐主顶栏**：`ChatPageRuntime.tsx:6424–6461` 平时隐藏常驻 `Worktree 沙箱` 按钮（由 Agent 3 后台在 Git 仓库下自动拉起隐形沙箱）；仅当 `worktreeSession !== null`（沙箱真实激活且有待决策变更）时，才露出 1 枚轻量分支胶囊（点击展开「合入 / 丢弃」）。
  4. **最终常驻顶栏只留 4 项**：`[← 返回]` + `[会话标题]` + `[工作台/进度开关]` + `[会话内搜索 Ctrl+F]`（团队成员未领活时隐藏 `MyTasksDialog` 入口，见 §2.1）。保留 `OrchestrationBar` 的 `对话 / 轨迹 / 上下文` 页签与 `TabIndicator` FLIP 滑块（或在精简态收起零价值冗余信息，不破坏 `data-view` 与 `aria-controls` 契约）。

### 1.2 8 类 `ComposerBanner` 收敛：常态 0 条、有事 ≤1 条 + 灵动岛分流
- **涉及文件**：`packages/web/src/components/chat/ChatPageRuntime.tsx`（L7041–7330）、`packages/web/src/components/chat/ComposerBanner.tsx`、`packages/web/src/components/TodoPanel.tsx`、`packages/web/src/components/TurnUndoBar.tsx`、`packages/web/src/components/ResumeBar.tsx`。
- **具体改造**：
  1. **非阻塞瞬态推入 Agent 1 灵动岛**：
     - 轮次/工具运行态（`TurnProgress`）、`SubagentRuns` 运行中状态、上下文 80% 预警，统一经 `useIslandStore.getState().upsertActivity(...)` 投递至顶栏灵动岛（P2/P3），**不再在输入框上方占用纵向高度**。
  2. **合并后台任务横幅（M02）**：
     - 把可同时堆叠的 `SubagentRuns`（L7313）、`JobPanel`（L7322）、`JobReadyBar`（L7272）合并为**单一紧凑后台任务胶囊**（仅在有运行中或刚完成的任务且未进岛时显示 1 行，点击展开详情/停止）。
  3. **消除冗余打断横幅**：
     - `ResumeBar`（L7064）：取消用户主动点击「停止」后的重跑提醒横幅，仅保留 `reason === "interrupted"`（异常崩溃恢复）提示。
     - `ContextMeter` 催促 `/compact` 横幅：彻底移除（由 Agent 3 在 80% 水位后台静默压缩）。
  4. **横幅严格上限闸门（≤1 条）**：
     - 输入框上方建立单槽位优先级裁决器（复用 `ComposerBanner` 外壳，挂载在 `.ui-composer-shell` 之外）：`PlanReadyBar`（计划待拍板） > `TurnUndoBar`（本轮刚落盘可撤回） > `RoundLimitHint`（达到轮次上限） > `ResumeBar(interrupted)` > `GoalBar`（当前目标）/ `TodoPanel`。
     - 同屏最多渲染 **1 条**主横幅；若有第 2 条及以上待处理提示，在右侧折叠为轻胶囊 `+N 项`（点击就地切换查看），**常态无事时为 0 条**。

### 1.3 消息区底部 `36px` 柔化渐变遮罩 + `20px` 一体化悬浮输入岛
- **涉及文件**：`packages/web/src/components/chat/ChatPageRuntime.tsx`（L6670–7750）。
- **具体改造**：
  1. **消息列表顶部/底部渐变消融**：在 `data-testid="message-list"` 滚动容器上应用 Agent 1 在 `index.css` 定义的 `.ui-chat-scroll-fade`（`mask-image` 顶部 `36px` 与底部 `12px` 柔和虚化消融，禁止自行新增自定义渐变 CSS）。
  2. **拆除 `composer-actions` 内部错位横线**：
     - 当前 `ChatPageRuntime.tsx:7448` 为：
       `<div data-testid="composer-actions" className="flex flex-wrap items-center gap-2 rounded-b-[24px] border-t border-line-soft/70 bg-subtle/40 px-3 py-2">`
     - **致命瑕疵**：`rounded-b-[24px]` 与外层 `.ui-composer-shell` 的 `--r-lg`（`20px`）存在 4px 圆角错位，且 `border-t + bg-subtle/40` 把一体化的输入岛生硬切成了两半。
     - **改法**：删除 `rounded-b-[24px]`、`border-t`、`border-line-soft/70` 与 `bg-subtle/40`，改为 `flex flex-wrap items-center gap-2 px-3 pb-2.5 pt-1`，与外层 `.ui-composer-shell`（`20px` 圆角）浑然一体。
  3. **安全范围图标静默化 & 底注收敛**：
     - `ChatPageRuntime.tsx:7562` 安全范围按钮在默认 `"auto"` 态收起文字标签，仅显示极简锁图标（`aria-label` 与 `title` 保留完整无障碍说明），仅切换至 `"manual"` 或 `"full"` 高风险态时展开文字警示胶囊。
     - `data-testid="conversation-meter"`（L7741）与 `TurnProgressLine` 合并为输入岛下方居中的**单行极简元信息**（`text-ui-xs tabular-nums text-muted`，静止态不抢视线）。

### 1.4 工具轨迹 `ToolTraceList` 去方框改 `1.5px` 左侧极简时间轴
- **涉及文件**：`packages/web/src/components/AgentStreamBubble.tsx`（L367–520）。
- **具体改造**：
  1. **去白底方框，改用 `.ui-tool-timeline`**：
     - 删除外层 `flex flex-col gap-1` 与每条 `<details>` 上的 `rounded-md border border-line-soft bg-surface px-2 py-1`。
     - 外层容器使用 Agent 1 提供的 `.ui-tool-timeline`；每条 `<details>` 使用 `.ui-tool-node group/tool px-2 py-1`，内部左侧锚入 `<span className="ui-tool-node__dot" data-status={t.status} aria-hidden="true" />`。
     - 保留所有原有功能与单测契约：`foldToolTraces`、`parseToolFailure`、`failureNextStep`、`argDiff`、`toolNameLabel`、`summarizeToolArgs`、`toolArgPath`、`data-testid="tool-trace-hidden"`、`data-testid="tool-trace-collapse"`、`data-testid="tool-failure-headline"`、`data-testid="tool-arg-summary"`；耗时强制 `tabular-nums`。
  2. **平滑折叠与展开**：
     - 为 `ReasoningBlock` 与 `ToolTraceGroup` 的折叠体接入 Agent 1 在 `index.css` 提供的 `.ui-collapsible` + `data-open={open}`（或确保流式结束自动收起时平滑过渡、不整屏瞬跳）。

### 1.5 消息行降噪：Hover「编辑重发」与水平微操作条
- **涉及文件**：`packages/web/src/components/chat/ChatPageRuntime.tsx`（L6755–6825）、`packages/web/src/components/chat/MessageRow.tsx`（L137–226）。
- **具体改造**：
  1. **用户消息上方常驻控制条去噪（`ChatPageRuntime.tsx:6758–6806`）**：
     - 给消息外层包装加上 `group/msg`；
     - **`编辑重发`（`data-testid="edit-resend"`）平时隐藏**：仅当 `group-hover/msg` 或 `group-focus-within/msg` 时通过 `ui-reveal`（`opacity-0 group-hover/msg:opacity-100 group-focus-within/msg:opacity-100 transition-opacity duration-fast`）浮现，不再为每一条用户消息都常驻占用一整行高度！
     - 仅当 `branchList.length > 1` 时，常驻展示紧凑 `1 / 2` 分支切换器（`data-testid="branch-switcher"`）；`branchList.length <= 1` 且未 hover 时控制条不占或零视觉干扰。
  2. **`MessageRow.tsx` 排版与操作条位置优化**：
     - 用户气泡移除顶部独占一行的冗余时间条，将时间融入 hover/focus 显现或轻置于消息角落（`tabular-nums text-ui-xs text-muted`）；
     - 助手消息将原本在正文右侧竖排占位（`flex-col self-end`）的「重答 / 复制」按钮组，收拢到**消息底部左对齐的水平微操作条**（保留 `ui-reveal`，严禁使用 `hidden` 以免破坏键盘 Tab 序），把完整的 `--chat-col-max` 水平阅读宽度还给正文。

### 1.6 `+` 菜单（7 → 3）与内置 `/` 命令（10 → 3–4）瘦身
- **涉及文件**：`packages/web/src/components/chat/ChatPageRuntime.tsx`（L175, L4121, L7374–7558）、`packages/web/src/lib/agentRuntime/slashCommands.ts`（+ `slashCommands.test.ts`、`SlashCommandMenu.test.tsx`、`statusReport.ts`、`statusReport.test.ts`、`inputHistory.ts`）。
- **具体改造**：
  1. **`+` 菜单 7 项 → 3 项**：
     - **保留 3 项**：
       1. `上传图片或文件（≤6MB）`（合并原 `图片` 与 `文件` 两项，文件选择器允许 `image/*` 与常用文档，一次直选）；
       2. `工作区文件（引用内容，不上传）`；
       3. `语音输入`（保留既有 `MenuPopover` 双选项）。
     - **直接删除 4 项**：删除 `EmojiPicker` 菜单项及弹窗状态（桌面端系统原生 `Win+.` / `Ctrl+Cmd+Space` 已完备）、删除已下线 `/export` 链残留的 `导出这段对话（Markdown）`、`导出这段对话（JSON）` 与 `exportConversation` 函数（L4121）。
  2. **内置 `/` 命令 10 个 → 3–4 个**：
     - **保留核心**：`/plan`（先给方案）、`/goal`（设定目标）、`/rewind`（退回文件改动），以及按需保留 `/init`（生成 `AGENTS.md`）+ 工作区自定义 `.heming/commands/*.md`。
     - **减去 6 个低频/已静默化命令**：
       - `/compact`（彻底由 Agent 3 后台 80% 水位自动静默压缩替代）；
       - `/subagent`（子代理继承当前会话安全策略与 `TurnUndoBar`）；
       - `/hooks`（首次检测到 `.heming/hooks.json` 时弹窗一次性信任，按工作区记住）；
       - `/status`、`/notify`、`/help`（打 `/` 本身即是命令清单，通知默认静默开启并入偏好，状态收敛入顶栏/灵动岛/设置诊断）。
     - **测试同步**：更新 `slashCommands.test.ts`、`SlashCommandMenu.test.tsx`、`statusReport.ts/.test.ts` 中对被删内置命令常量的依赖。

---

## 模块二：页面大融合（7+N → 3 核心面）与 QuickAsk 续聊闭环

> **架构跃迁**：废除 `7+N` 独立宿主页分裂结构（`home / team / chat / model / vault / plugins / settings + PluginPageHost`），收口为 **3 个极简核心面**，彻底消灭“首页中转税”与多入口迷失。

### 2.1 三核心面信息架构（`App.tsx` + `SidebarNav.tsx` + `store/ui.ts` + `lib/palette/pages.ts`）

| 核心面 | 吞并旧页面 / 模块 | 默认呈现与交互设计 | 左侧栏导航表现 |
| :--- | :--- | :--- | :--- |
| **① 对话主画布**<br>*(默认首屏)* | `HomePage.tsx`<br>`AssistantPage.tsx`<br>`ChatPage.tsx`<br>`MyTasksDialog.tsx`<br>`PluginHomeCards.tsx` | 打开软件直接进入对话主画布（`AssistantPage` / `ChatPage` 极简输入区）。<br>1. **取消新建阻断（M03）**：点「新对话」或首句发送直接落入当前/最近工作区，不再弹 `WorkspacePickerMenu` 阻断；<br>2. **吸收 `HomePage` 有效价值**：原首跑引导、`NeedsAttention`、最近可续聊、`PluginHomeCards` 快捷动作收敛为输入框上方 **≤1 条按需轻胶囊**（无待办时彻底隐身）；第二屏 4 张大统计卡、`UsageCard` 与健康页脚退役；<br>3. **吸收 `MyTasksDialog`**：领活与汇报改在主画布用自然语言一问一答（或从团队大盘点击任务带上下文跳转）。 | 侧栏主会话区即核心面 ① 载体；`HomePage` 从主导航退役（旧 `"home"` 路由自动解析到 `"chat"`，保留兼容不崩）。 |
| **② 团队大盘**<br>*(仅登录团队账号可见)* | `TeamPage.tsx`<br>`TeamWorkspace.tsx`<br>`TeamTaskBoard.tsx`<br>`TeamTaskPanel.tsx`<br>`TeamActivityPanel.tsx` | **单机模式（`isLocalGuest`）彻底隐藏此入口**。<br>1. **退居只读状态流 + 轻验收**：合流成员动向与待我审批的看板任务，砍掉重型派活填表页面；<br>2. **一键轻验收**：支持对已提交成果一键「验收通过 / 退回」；<br>3. **干活带上下文回对话**：点击任何任务卡片，通过 `taskSessionMap`（`heming.teamTaskSessions.v1`）携带 `taskId` 与上下文直接切入核心面 ① 对话推进。 | `SidebarNav.tsx` 仅在非单机团队态渲染「团队」导航项。 |
| **③ 脑库与系统**<br>*(阅读态 + 右上角 3 组抽屉)* | `KnowledgePage.tsx`<br>`PluginsPage.tsx`<br>`SkillsPage.tsx`<br>`InterfacesPage.tsx`<br>`PluginPageHost.tsx`<br>`ModelPage.tsx`<br>`SettingsPage.tsx` | **主体画布**：极净阅读态本地知识库（`KnowledgePage.tsx`），默认隐藏三栏重工具条，编辑时按需展开 CodeMirror/Canvas；`StandardCheckDialog` 与 `VaultSettingsDialog` 日记正则后台默认应用。<br>**右上角「能力与系统」收口抽屉**（替代原 3 个独立顶层管理页）：<br>1. **我的能力**：插件/技能/MCP 统一开关卡片（动态插件页在组内浮层按需打开，不再无限撑长左侧栏）；<br>2. **模型驾舱**：一键来源 + 3 档路由模板；<br>3. **本机偏好**：合并后的 4–5 项核心设置。 | `SidebarNav.tsx` 顶部从 4+N 项极简收敛（如仅「团队[条件显]」与「脑库与系统」，或保留清晰 1–2 个切换键；底部账户只留身份/登出，绝不重复设置入口）。 |

> **向后兼容约束**：`store/ui.ts` 的 `resolvePage` 必须继续兼容旧字符串（`"home"` → `"chat"`、`"skills"`/`"interfaces"`/`"plugins"`/`"model"`/`"settings"` → 指向对应核心面及内部抽屉意图），确保快捷键（`Alt+数字`）、命令面板历史记录和通知跳转不白屏；同步更新 `lib/palette/pages.ts` 与 `palette.test.ts`、`ui.test.ts`。

### 2.2 消费 `QUICK_ASK_TRANSFER_EVENT`，打通 `QuickAsk` → 主画布无缝续聊
- **现网断链**：`packages/web/src/lib/vault/quickAskBridge.ts:39,151` 已定义并派发 `QUICK_ASK_TRANSFER_EVENT`（`detail: { question: string; hits: HybridHit[] }`），且在无监听者时写入 `localStorage` 的 `QUICK_ASK_PENDING_KEY`（`heming:quickask:pending-transfer`），但 `packages/web/src` 尚无消费端。
- **施工方案**：
  1. 在 `App.tsx`（或新建纯前端桥接 Hook 由 `ChatPage.tsx` / `AssistantPage.tsx` 挂载）注册全局 `window.addEventListener(QUICK_ASK_TRANSFER_EVENT, ...)`，并在首帧挂载时消费一次 `localStorage.getItem(QUICK_ASK_PENDING_KEY)`（读后即删）。
  2. 收到 `{ question, hits }` 时：
     - 若当前不在核心面 ① 对话主画布，立即 `setPage("chat")`；
     - 若当前无活跃会话或用户希望新起话题，自动在默认/当前工作区创建或切换会话；
     - 将 `question` 填入草稿（或直接作为带本地引用片段 `hits` 的首句上下文胶囊挂载于输入区），并自动 `composerRef.current?.focus()`，用户按一次 Enter（或自动续问）即可无缝继续深度对话。

---

## 模块三：团队大盘纯 WS 去轮询与 500ms 请求去重

> **性能与实时性双重修复**：当前服务端 `ws.ts` 与 `teamSignals.ts` 已完整跑通 WS 推送，前端却仍保留 4 个定时器轮询与无去重并发请求，造成首页 5ms 内重复请求两次同接口与 SQLite 并发读压力。

### 3.1 废除 4 个冗余 `setInterval` 轮询，升级纯 WS + 重连补偿
- **定位的 4 处冗余轮询**：
  1. `packages/web/src/components/TeamPage.tsx:47,266`（`ROSTER_POLL_MS = 60_000`）
  2. `packages/web/src/components/TeamPage.tsx:48,272`（`FEED_POLL_MS = 180_000`）
  3. `packages/web/src/components/TeamPage.tsx:50,344`（`SYNC_POLL_MS = 60_000`）
  4. `packages/web/src/components/team/TeamWorkspace.tsx:67,286–300`（`WORKSPACE_POLL_MS = 120_000`）
- **具体改法**：
  1. **删除上述 4 个 `window.setInterval`** 及对应的 `*_POLL_MS` 常量。
  2. **事件驱动刷新**：
     - 保留并强化 `subscribeTeamSignals((signal) => ...)`（涵盖 `p0_interrupt` / `p1_aggregate` / `p2_silent`），按 `teamId` 精准增量刷新名册、动向或工作台快照。
     - 将 `TeamPage.tsx:345` 粗暴的 `window.focus` 全量三连拉（`loadRoster` + `loadFeed` + `sync`），改为 **`document.visibilitychange` 节流轻校验**（距离上次刷新 `> 30_000ms` 且页面转为 `visible` 时才静默补偿拉取一次）。
     - 补充 **WS 断线重连补偿（`reconnect sync`）**：在全局 presence WS 重连成功回调或自定义重连事件时触发一次快照校准，彻底保证断网恢复不丢状态。
  3. **接通 `teamSignals.ts` 的 `publishIsland`**：
     - 在 `TeamPage.tsx` 或 `App.tsx` 调用 `handleTeamSignal` 时（或通过 `teamSignals.ts` 默认 `publishIsland` 注入点），将 `p0_interrupt` / `p1_aggregate` 的 `toIslandActivity(island)` 直接写入 `useIslandStore.getState().upsertActivity(...)`，让团队待办与打回实时触达灵动岛。

### 3.2 消除首页挂载 5ms 并发双请求（500ms 请求去重 / SWR）
- **根因**：挂载首屏时多组件（`Sidebar` / `HomePage` / `TeamPage` / 预热逻辑）同时调用 `fetchWorkspaces`、`fetchConversations`、`fetchTeam`、`fetchTeamActivities`，而 `packages/web/src/lib/api.ts` 与 `packages/web/src/store/chat.ts` 没有 in-flight 并发合并与短窗口去重。
- **具体改法**：
  1. **共享请求层 `packages/web/src/lib/api.ts`**：为 `api()` 的无自定义 `signal` 的纯 `GET` 请求（`!init.method || init.method.toUpperCase() === "GET"`）增加轻量 **in-flight 并发复用 + 500ms 短窗口去重缓存**（缓存键 `${token ?? ""}::${path}`；注意一旦有任何写操作 `POST/PUT/PATCH/DELETE` 经过 `api()`，立即失效对应前缀的短缓存，防止写后读到陈旧响应；测试环境下若需要可通过导出 `clearApiGetCacheForTests()` 隔离单测）。
  2. **Store 级幂等合并（`packages/web/src/store/chat.ts`）**：`loadWorkspace` 与 `loadWorkspaces` 复用进行中的 Promise（或依赖 `api()` 去重），确保无论多少处组件在首帧并发触发，网络层同一 URL 在 5ms 内只发出 **1 次请求**。
  3. **团队看板协同降噪（`TeamTaskBoard.tsx`）**：
     - 移除顶部常驻整行「`拖动卡片即可改状态 · 交活拖到「待验收」...`」提示（改在拖过或列空态时轻提示），压缩 5 列列头为单行（去常驻 `col.hint`），任务卡底部统一 `tabular-nums` 单行基线。
     - **静态守卫红线**：改动 `TeamTaskBoard.tsx` / `TeamWorkspace.tsx` / `TeamPage.tsx` 时**严禁违反** `designScales.test.ts` 中的 `UPG-TEAM-DESIGN-001~004`、`UPG-TEAM-MOTION-001~003`、`UPG-TEAM-BADGE-001~003`、`UPG-TEAM-SELECT-001~004`、`UPG-TEAM-BUTTON-001~003` 全部源码断言，严禁使用 `/40` `/50` `/60` `/70` 半透明洗色地面。

---

## 模块四：设置页与模型页极端瘦身

### 4.1 设置页瘦身：`15 张卡 → 核心 4–5 项`
- **涉及文件**：`packages/web/src/components/SettingsPage.tsx`、`packages/web/src/lib/settings/registry.ts`（+ `registry.test.ts`）、`HitlPolicyCard.tsx`、`StorageUsageCard.tsx`、`KeyStorageCard.tsx`、`settings/MemorySettingsPanel.tsx`、`FileEditCard.tsx`、`ContextSettingsCard.tsx`、`NetworkPolicyCard.tsx`、`PersonaCard.tsx`、`BackgroundModelCard.tsx`。
- **具体减法与合并方案**：
  1. **合并存储与密钥安全（M08）**：将 `StorageUsageCard.tsx`（9 类本地存储字节明细）与 `KeyStorageCard.tsx`（DPAPI / `heming.e2e.chains` 技术说明）合并为**「本机空间与安全」**单一摘要行（安全状态绿点 + 占用总览 + 一键「清理缓存」；明文降级安全告警必须保留，9 类表与术语折入可展开的「高级诊断」）。
  2. **合并记忆 3 Tab（M09）**：`MemorySettingsPanel.tsx` 去掉让用户区分「情景记忆 / 语义偏好 / 工作记忆」3 个学术分类的 Tab，收口为单一可搜索的**「和鸣记住的偏好」**清单（支持自然语言纠偏与删除）。
  3. **合并安全档位与免问下限（M07）**：`HitlPolicyCard.tsx` 将「确认档位（3 选 1）」与「免问下限（`read`/`write`）」合并为单一 **2–3 档分段控件**（如「谨慎：每次询问」/「标准：自动读、写前询问」），默认折叠 20 条审计日志；底层仍强制夹紧 `HitlPolicy.floor <= write`（绝不提供“全部免问”）。
  4. **人设去危险选项 & 文件授权收拢（M10）**：
     - `PersonaCard.tsx`：主界面移除高危的「完全替代内置人设」选项（防止用户误删工具与验证规则导致降智），改为**「补充个人偏好（如：回答简短、优先中文）」**，全文替换折入高级诊断。
     - `FileEditCard.tsx`：收拢为「只读提示 + 可写目录白名单管理」（保留 `RollbackList` 一键回滚入口）。
  5. **隐藏技术公式与白名单表单**：
     - `ContextSettingsCard.tsx`（4 个 Token 压缩数字公式）与 `BackgroundModelCard.tsx` 从主视图隐藏（默认全自动，折入高级诊断）；
     - `NetworkPolicyCard.tsx` 多行 `*.example.com` 白名单表单默认折叠为单一开关/摘要「限制可访问网站（默认不限制）」。
  6. **最终设置页仅呈 4–5 个核心组**：① 个人资料、② 外观（主题 / 色系 / 音效 / 灵动岛偏好）、③ 行为边界（可写目录 + 简约安全档位 + 个人偏好）、④ 和鸣记住的偏好、⑤ 本机空间与更新（底部附可折叠「高级诊断」）。**注意**：`lib/settings/registry.ts` 与组件 `data-settings-id` 必须严格一一对应，改后必跑 `registry.test.ts`！

### 4.2 模型页瘦身：`20+ 旋钮 & MorePanel 5 Tab → 一键来源 + 3 档自动路由模板`
- **涉及文件**：`packages/web/src/components/ModelPage.tsx`、`packages/web/src/components/model/*`（`ProviderList.tsx`、`MorePanel.tsx`、`RoutingPanel.tsx`、`GlobalModelSettings.tsx`、`SearchProviderSettings.tsx`、`AgentPanel.tsx`、`ImageModelSettings.tsx`、`BackupPanel.tsx`、`SourceSetupPanel.tsx`、`RunPanel.tsx`）。
- **具体减法与折叠方案**：
  1. **来源卡片极简化（`ProviderList.tsx` & `SourceSetupPanel.tsx`）**：
     - 每个服务商/账号卡片主视图仅保留 **4 个常规动作**：`测试` / `停用` / `改 Key` / `删除`。
     - 原点击「高级」展开的 **5 个子 Tab / 20+ 参数**（客户端伪装头、请求耐心、`atOnce`/`rpm`/`queue`/`quotaRest`/`restCap` 调流、清单正则、`free`/`context`/`family`/`unmasked` 画像等）**从普通主视图移除**，统一折叠进底部按需开启的「开发者高级抽屉」（或交由 CLI 处理）。
     - 取消「手动今日签到」与「手动切号弹窗催促」的显眼主按钮（由 Agent 3 后台自动签到 & 429 自动无感切号）。
  2. **路由与全局设置收口（`RoutingPanel.tsx` & `RunPanel.tsx`）**：
     - 砍掉 6 字段手工规则表（`tokens=150k / folders / time / intent`）与 5 组复杂配置，前端只展示 **3 张一键自动路由模板卡**（直接绑定 Agent 3 暴露的 `AutoPilotPreset` 与 `AUTO_PILOT_STRATEGY_MAP`）：
       - **省钱优先（`"frugal"`）**（日常问答与后台摘要优先轻量模型）；
       - **难易均衡（`"balanced"` · 默认推荐）**（按上下文与推理复杂度自动分流）；
       - **稳健兜底（`"resilient"`）**（关键代码/高复杂度优先旗舰模型 + 同池自动容灾）。
     - `MorePanel.tsx`（5 子 Tab：资源库/搜索、网关密钥轮换、会话与启动器、高级交互终端、代理）、`GlobalModelSettings.tsx`、`SearchProviderSettings.tsx`、`AgentPanel.tsx`（逐工具选模）、`ImageModelSettings.tsx`（视觉模型由 Agent 3 自动匹配 `supportsVision`）、`BackupPanel.tsx` **全部从主面板移除，按需折叠进「故障排查 / 开发者高级抽屉」**。
  3. **能力整合（M11）**：`PluginsPage.tsx` + `InterfacesPage.tsx` + `SkillsPage.tsx` + `PluginToolPanel.tsx` 收敛为单一「我的能力」开关列表，取消让用户在表格里逐个工具勾选「交给模型」，普通只读能力安装即默认静默可用。

---

## 模块五：减法自检 5 问门禁与安全底线

### 5.1 减法自检 5 问门禁（修改任何 UI 前逐条必查）
1. **第 1 问**：用户能不能直接“用一句话说出来”代替这个操作？（除了热键/拖文件/高危拍板，能说就删按钮/开关）
2. **第 2 问**：和鸣后台能不能“自己猜对 90% 的情况”而不用问用户？（模型路由、压缩、切号、视觉分流一律后台自动做）
3. **第 3 问**：这个界面是不是在“展示内部零件”自我感动？（删除 0 值计数 chip、常态连接绿牌、9 类存储字节表、Token 压缩公式）
4. **第 4 问**：不加这个独立页面/弹窗，能不能就在当前回复流或灵动岛里解决？（取消 `HomePage` 中转站、`MyTasksDialog`、`WorkspacePickerMenu` 阻断）
5. **第 5 问**：如果 90% 的普通用户一辈子都不点它，它凭什么常驻在屏幕上？（`MorePanel` 5 Tab、每家 20+ 旋钮、常驻「编辑重发」、`+` 菜单冗余项全部退隐）

### 5.2 绝不可破的 4 条安全与质量底线
1. **回滚网与未保存拦截**：严禁删除 `TurnUndoBar.tsx`、`RollbackList` 一键撤销入口及 `KnowledgePage.tsx` 的 `beforeunload` 未保存拦截。
2. **策略夹紧与确认门禁**：`HitlPolicyCard.tsx` 仍需保证 `HitlPolicy.floor <= write`（绝不提供“全部免问”）；删除成员、卸载插件、退出登录等不可逆动作保留 `ConfirmDialog` 二次确认。
3. **键盘无障碍与读屏**：hover 显隐按钮必须使用 `ui-reveal`（`opacity`），**严禁**用 `hidden` / `display: none` 把焦点移出 Tab 序；保留 `data-testid`、`aria-label`、`aria-expanded`、`role="status"`。
4. **静态尺度守卫（`designScales.test.ts`）**：所有 `.ts`/`.tsx` 禁止 `text-[Npx]`、`duration-100..500`、`duration-[NNNms]`、新增 `font-bold`、手写 `<kbd>`（用 `ui/Kbd.tsx`），团队页禁止 `/40` `/50` `/60` `/70` 半透明洗色。

---

## 模块六：关键 React TSX / TS 改造示例

> 以下片段严格对齐仓库真实类名、Token（`text-ui-*` / `duration-fast` / `.ui-chat-scroll-fade` / `.ui-composer-shell` / `.ui-tool-timeline`）与 `designScales.test.ts` 守卫，可直接对照落地。

### 示例 1：`OrchestrationBar.tsx` 零噪音收口（隐去 0 值胶囊）

```tsx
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
    <div
      data-testid="chat-orchestration"
      className="shrink-0 border-b border-line-soft px-chat-gutter"
    >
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
      {/* 第二行：页签保持 data-view / aria-selected / aria-controls 契约 */}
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

### 示例 2：`ChatPageRuntime.tsx` 36px 渐隐遮罩 + 一体化悬浮岛 + Hover「编辑重发」+ 合并右栏开关

```tsx
{/* A. 消息行上方：平时隐藏「编辑重发」，仅多分支时常驻切换器 */}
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

{/* B. 消息滚动区：挂载 Agent 1 提供的 .ui-chat-scroll-fade（36px 顶部渐变遮罩） */}
<div className="relative flex min-h-0 flex-1 flex-col">
  <div
    ref={scrollRef}
    data-testid="message-list"
    onScroll={onMessageScroll}
    onDragOver={onMessagesDragOver}
    onDrop={onMessagesDrop}
    className="ui-chat-scroll-fade flex-1 overflow-y-auto px-chat-gutter pb-6 pt-7"
  >
    <div className="ui-chat-col">{/* 消息列表与流式气泡 */}</div>
  </div>
</div>

{/* C. 悬浮输入岛：拆除 composer-actions 内部 border-t / bg-subtle/40 / rounded-b-[24px] */}
<div className="shrink-0 px-chat-gutter pb-4 pt-1">
  <div className="ui-chat-col space-y-1.5">
    {/* 至多 1 条高优 ComposerBanner 槽位放于 .ui-composer-shell 之外 */}
    <div className="ui-composer-shell">
      {/* 待发附件与 textarea */}
      <div
        data-testid="composer-actions"
        className="flex flex-wrap items-center gap-2 px-3 pb-2.5 pt-1"
      >
        {/* 「+」3 项菜单（上传图片或文件 / 引用工作区文件 / 语音输入） + 极简安全图标 + 发送键 */}
      </div>
    </div>
  </div>
</div>
```

### 示例 3：`ToolTraceList`（`AgentStreamBubble.tsx`）`1.5px` 极简时间轴

```tsx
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
          <span className="shrink-0 text-ui-xs tabular-nums text-muted">{statusLabel(t.status)}</span>
          {t.endedAt ? (
            <span className="shrink-0 text-ui-xs tabular-nums text-muted">
              {formatDuration(t.endedAt - t.startedAt)}
            </span>
          ) : null}
        </summary>
        {/* 保留原展开详情区（inlineDiff / 参数 / ToolResultText / nextStep） */}
      </details>
    );
  })}
</div>
```

### 示例 4：`QUICK_ASK_TRANSFER_EVENT` 消费与无摩擦续聊（`ChatPage.tsx` / `App.tsx`）

```tsx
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
    .map((h) => `- [${h.source}] ${h.snippet.replace(/\s+/g, " ").slice(0, 120)}`)
    .join("\n");
  return `${q}\n\n参考本地笔记：\n${refs}`;
}

// 在 ChatPageRuntime / App 挂载后：
// 1. 读取并清除 localStorage.getItem(QUICK_ASK_PENDING_KEY)（兜底）；
// 2. 监听 window.addEventListener(QUICK_ASK_TRANSFER_EVENT, handler)；
// 3. 收到载荷后切回核心面 ① ("chat")，填入草稿并调用 composerRef.current?.focus()。
```

### 示例 5：`packages/web/src/lib/api.ts` 500ms GET 请求去重（根治 5ms 并发双请求）

```ts
const GET_DEDUPE_TTL_MS = 500;
const inflightGet = new Map<string, Promise<unknown>>();
const recentGet = new Map<string, { expiresAt: number; value: unknown }>();

export function clearApiGetCacheForTests(): void {
  inflightGet.clear();
  recentGet.clear();
}

// 在 api<T>(path, init, options) 内部：
const method = (init.method ?? "GET").toUpperCase();
const canDedupeGet = method === "GET" && !options.signal && !init.signal && !init.headers;
const cacheKey = canDedupeGet ? `${t ?? ""}::${path}` : "";

if (canDedupeGet) {
  const hit = recentGet.get(cacheKey);
  if (hit && hit.expiresAt > Date.now()) return hit.value as T;
  const pending = inflightGet.get(cacheKey);
  if (pending) return (await pending) as T;
} else if (method !== "GET") {
  // 任意写请求立即清空短窗口读缓存，保证写后读强一致
  recentGet.clear();
}
```
