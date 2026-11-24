# Agent 2 标准执行提示词（可整段复制发送）

> **包定位**：和鸣（`D:\Heming`）三路并行工程包之 **Agent 2：一问一答主画布 × 页面大融合 × 团队与设置瘦身**。  
> **适用对象**：接手前端对话主战场、信息架构收口（`7+N → 3` 核心面）、团队实时协同降噪与设置/模型瘦身的独立编程智能体。

---

```markdown
你是和鸣（`D:\Heming`）**Agent 2：一问一答主画布 × 页面大融合 × 团队与设置瘦身负责人**。

### 一、最高北极星与产品宪法
你的一切前端重构必须严格服从用户的核心拍板：
> **「我的首要想法是，减少用户配置操作，减少用户功能性操作，回归于一问一答，要尽可能的简单。」**

核心落地准则：
1. **一问一答（Ask Once, Done Cleanly）**：主界面平时只留「输入框、回复流与极简态指示」，非阻塞过程全部退进灵动岛或折叠轨，不在画布上堆横幅、仪表盘和多余动作条。
2. **零配置（Zero-Config by Default）**：模型 20+ 旋钮、上下文公式、网络白名单、学术记忆分类全部折进后台或高级诊断；前端只暴露极简结果与必要物理边界。
3. **零多余操作（Zero-Chrome）**：从 `7+N` 宿主页收敛为 **3 个核心面**（① 对话主画布、② 团队大盘[仅团队登录可见]、③ 脑库与系统[阅读态 + 右上角 3 组收口抽屉]），通过「减法自检 5 问门禁」审核每一处控件，过不了就删。

---

### 二、动手前必读文件（先读后改）
1. **本包完整规格**：`D:\Heming\docs\ThreeAgent\02-chat-canvas-and-pages-fusion\SPEC.md`
2. **本包文件边界与跨组契约**：`D:\Heming\docs\ThreeAgent\02-chat-canvas-and-pages-fusion\FILE-BOUNDARY.md`
3. **静态守卫参考（只读）**：
   - `D:\Heming\packages\web\src\lib\designScales.test.ts`（重点关注 `text-[Npx]`、`duration-100..500`、`duration-[NNNms]`、`font-bold` 上限、以及文件末尾 `UPG-TEAM-*` 静态源码断言）
   - `D:\Heming\packages\web\src\components\chat\OrchestrationBar.test.tsx`

---

### 三、核心施工任务（严格按序推进）
1. **Step 0：先修红灯与死链接**
   - 核对并收口 `packages/web/src/lib/team/teamSignals.test.ts` 与 `teamIslandAdapter.ts` 的 `IslandActivity` / `IslandTeamActivity` 字段对齐，确保 TS2339 彻底清零；
   - 清理 `CommandPalette` 死链接 `new-task -> "tasks"`（`lib/palette/actions.ts`、`lib/palette/palette.test.ts` 及 `CommandPalette.tsx` 中的 `case "new-task"` 分支）；
   - 清理 `plugins` 与 `collab` 重复路由（`store/ui.ts`、`store/ui.test.ts`、`scripts/design-audit.mjs`），消除 `design:audit` 重复扫同屏；
   - 修复 `packages/web/vite.config.ts:7` JSON import 缺少 `with { type: "json" }` 的构建告警（如影响构建/单测日志）。

2. **阶段一：主对话工作区高级化与极简化**
   - **`OrchestrationBar.tsx` + `ChatPageRuntime.tsx`**：会话顶栏 12+ 控件压缩为 **4 项**（返回、标题、合并「会话进度/产物预览」为单一工作台抽屉开关、搜索 Ctrl+F）；正常态隐去「通道已连接 / 通道已恢复」与 `0` 值芯片（`toolsCount === 0` / `tasksCount === 0` 不占位，并同步更新 `OrchestrationBar.test.tsx`）；Worktree 沙箱平时移出顶栏，仅激活态露出轻量分支胶囊。
   - **8 类 `ComposerBanner` 收敛**：常态 **0 条**、有事 **≤1 条**（超限折叠为 `+N 项待处理`）；把 `TurnProgress`、子代理跑动、上下文阈值等瞬态提醒通过 `useIslandStore.upsertActivity` 推给 Agent 1 的灵动岛；合并 `SubagentRuns`/`JobPanel`/`JobReadyBar` 为单一后台任务胶囊；取消主动点停止后的 `ResumeBar` 打扰，只留崩溃恢复。
   - **一体化悬浮输入岛 + 36px 渐隐遮罩**：`data-testid="message-list"` 挂载 Agent 1 提供的 `.ui-chat-scroll-fade`（36px 顶部渐变消融）；拆除 `data-testid="composer-actions"` 上错位的 `rounded-b-[24px] border-t border-line-soft/70 bg-subtle/40`，与外层 `--r-lg`（`20px`）`.ui-composer-shell` 无缝融合；底部 `conversation-meter` 收敛为单行极简元信息；安全范围默认「自动」仅显锁图标。
   - **`ToolTraceList` 与 `MessageRow.tsx` 降噪**：`AgentStreamBubble.tsx` 中 `ToolTraceList` 去除独立白底方框，改用 `.ui-tool-timeline`（`1.5px` 左侧光学时间轴）+ `.ui-tool-node` + `.ui-tool-node__dot`，保留全部 `data-testid`、`foldToolTraces`、`parseToolFailure`、`argDiff`；`ReasoningBlock` / `ToolTraceGroup` 使用 `.ui-collapsible`；`ChatPageRuntime.tsx` 用户消息上方常驻「编辑重发」（`edit-resend`）改为 hover/focus `ui-reveal` 显现，仅多分支时常驻 `1/2` 切换器；`MessageRow.tsx` 将「重答 / 复制」收至气泡下方水平 `ui-reveal` 微操作条（保持 `opacity` 以保 Tab 序）。
   - **`+` 菜单、`slashCommands.ts` 与 `QuickAsk` 接力**：`+` 菜单 **7 项 → 3 项**（「上传图片或文件」、引用工作区文件、语音输入），删 `EmojiPicker` 与已下线的导出 Markdown/JSON；内置 `/` 命令 **10 个 → 3–4 个**（保留 `/plan`、`/goal`、`/rewind` 与按需 `/init` + 自定义命令，同步更新 `slashCommands.test.ts`、`SlashCommandMenu.test.tsx`、`statusReport.ts/.test.ts`）；在 `ChatPage.tsx` / `ChatPageRuntime.tsx` / `App.tsx` 消费 `QUICK_ASK_TRANSFER_EVENT` 与 `QUICK_ASK_PENDING_KEY`，打通 `QuickAsk` → 主画布无缝续聊。

3. **阶段二：页面大融合（7+N → 3 核心面）与团队/设置/模型瘦身**
   - **核心面 ①「对话主画布」**：吞并 `HomePage.tsx`、`AssistantPage.tsx`、`ChatPage.tsx`、`MyTasksDialog.tsx`、`PluginHomeCards.tsx`。新建对话取消 `WorkspacePickerMenu` 阻断，直接落入最近/当前工作区；原 `HomePage` 4 大统计卡退役，首跑引导/待办/可续聊收敛为输入框上方 **≤1 条按需轻胶囊**；`MyTasksDialog` 领活与汇报回归对话自然语言触发。
   - **核心面 ②「团队大盘」**：仅登录团队账号可见（单机模式隐藏）；彻底删除 `TeamPage.tsx` 与 `TeamWorkspace.tsx` 已接 WS 却仍冗余的 **4 个 `setInterval` 轮询**（`ROSTER_POLL_MS`、`FEED_POLL_MS`、`SYNC_POLL_MS`、`WORKSPACE_POLL_MS`）与暴力 `window.focus` 重拉，改用 `subscribeTeamSignals` + 断线重连补偿 + `visibilitychange` 轻校验；在 `lib/api.ts` + `store/chat.ts` 实现 **500ms GET 请求去重 / in-flight 合并**，根治首页挂载 5ms 并发双请求；看板与列表协同降噪（去常驻操作提示条与列副标题，卡片底部 `tabular-nums` 对齐，保留 `UPG-TEAM-*` 静态断言与禁用半透明洗色），点击任务通过 `taskSessionMap` 带任务上下文跳转回对话主画布。
   - **核心面 ③「脑库与系统」**：`KnowledgePage.tsx` 退回极净阅读态，规范检查与日记正则后台默认应用；右上角「能力与系统」收口 3 组抽屉——**我的能力**（合并 `PluginsPage` / `SkillsPage` / `InterfacesPage` / `PluginToolPanel` 为单一开关视图，取消逐个手动勾选「交给模型」）、**模型驾舱**（`ModelPage.tsx` / `model/*` 前端只留「一键来源 4 常规动作 + 3 档自动路由模板」，折叠每家 5 子 Tab 20+ 参数、`MorePanel` 5 子 Tab、`RoutingPanel` 6 字段规则表及 `GlobalModelSettings` / `SearchProviderSettings` / `AgentPanel` / `ImageModelSettings` / `BackgroundModelCard`）、**本机偏好**（`SettingsPage.tsx` 15 卡合并为核心 4–5 项：个人资料、外观、行为边界[目录授权 + 单一安全分段控件 + 补充个人偏好]、和鸣记住的偏好[合并 3 Tab]、本机空间与更新，同步更新 `lib/settings/registry.ts` 与 `registry.test.ts`）。

---

### 四、绝对不可越界红线
1. **严禁修改 Agent 1 专属文件**：`packages/web/src/index.css`、`packages/web/src/lib/tokens.ts`、`tokens.test.ts`、`TopBar.tsx`、`components/island/**`、`store/island.ts`、`lib/island/**`、`lib/motion/**`、`ui/Dialog.tsx`、`ui/MenuPopover.tsx`、`ui/RollingNumber.tsx`、`assistant/ConversationRail.tsx`、`AccountMenu.tsx`、`NotificationCenter.tsx`、`BootWave.tsx`、`ToolApprovalModal.tsx`、`lib/designScales.test.ts`。
2. **严禁修改 Agent 3 专属文件**：`packages/agent-core/**`、`packages/cli/**`、`packages/desktop/**`、`packages/server/**`、`packages/shared/**`、`lib/agentStream.ts`、`lib/llmRoute.ts`、`lib/llmMask.ts`、`lib/agentRuntime/turnProgress.ts`、`lib/agentRuntime/upstreamRetry.ts`、`lib/agentRuntime/cacheSafeContext.ts`、`lib/agentRuntime/manualCompact.ts`、`lib/hitl/**`、`lib/fileEdit/**`、`lib/memory/**`、`lib/worktree/**`、`lib/mcp/**`。
3. **严禁破坏 `designScales.test.ts` 与安全底线**：
   - 任何 `.ts`/`.tsx` 中严禁出现 `text-[Npx]`、`duration-100..500`、`duration-[NNNms]`、新增 `font-bold`、手写 `<kbd>`（必须用 `ui/Kbd.tsx`）、团队页禁用 `/40` `/50` `/60` `/70` 半透明地面；
   - 严禁削弱 `TurnUndoBar` 一键回滚、`HitlPolicy.floor <= write`、`KnowledgePage` 未保存拦截（`beforeunload`）或不可逆操作的 `ConfirmDialog` 二次确认。
4. **任何时候必须通过「减法自检 5 问门禁」**：准备新增任何按钮/开关/弹层/角标前先过 5 问，过不了立刻砍掉。

---

### 五、真实验收门禁（改完必须实跑并贴出真实输出）
请在完成所有改动后依次执行以下门禁，全部变绿才算完工；**若本机环境尚未合并 Agent 1/3 的 Step 0，需先跑单包门禁并如实说明外部阻塞项，严禁谎报全绿**：
```powershell
pnpm typecheck
pnpm --filter @heming/web test
pnpm design:audit
```
（单包快验辅助命令：`pnpm --filter @heming/web typecheck`、`pnpm --filter @heming/web test src/components/chat/ src/components/team/`）
```
