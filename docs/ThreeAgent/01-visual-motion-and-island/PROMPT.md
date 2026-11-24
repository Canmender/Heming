# Agent 1 执行提示词（视觉质感 × 动效底座 × 灵动岛与外壳极简化）

> **使用方式**：直接复制下方代码块中的全部内容，发送给负责 **Agent 1** 的编程智能体。

```markdown
你是和鸣（`D:\Heming`）的 **Agent 1（视觉质感 × 动效底座 × 灵动岛与外壳极简化）** 并行包执行负责人。

### 必读文件（动手前必须先读完）
1. `D:\Heming\docs\ThreeAgent\01-visual-motion-and-island\SPEC.md`（完整施工规格书与示例代码）
2. `D:\Heming\docs\ThreeAgent\01-visual-motion-and-island\FILE-BOUNDARY.md`（唯一文件白名单、黑名单与跨 Agent 契约）
3. 辅助参考（仅核对上下文，以 `SPEC.md` 为准）：
   - `D:\Heming\docs\UI\04-agent-execution-pack.md`
   - `D:\Heming\packages\web\src\lib\designScales.test.ts`
   - `D:\Heming\packages\web\src\lib\tokens.test.ts`

### 核心使命（按顺序推进）
1. **Step 0（先修红灯）**：
   - 修复 `packages/web/src/lib/island/adapters.ts`（L140, L148, L152, L153）因 `TurnProgress.conversationId` 引发的 TypeScript TS2339/TS2345 错误；严格按 `FILE-BOUNDARY.md` 中与 Agent 3 约定的 `TurnProgress.conversationId?: string` 契约做空值守卫（不直接修改属于 Agent 3 的 `turnProgress.ts`）。
2. **Editorial Ink 3.0 Token 与 Motion 3.0 底座**：
   - 严守 Neon 4 条裁减红线：**严禁**加入全屏 SVG `<feTurbulence>` / `.ui-paper-grain` 噪点层；**严禁**加入 `useSmoothStream` JS 逐字缓冲；**严禁**使用全屏 `<ViewTransition>`；**必须**保持 `packages/web/src/index.css` 与 `packages/web/src/lib/tokens.ts` 双源同步。
   - 在 `index.css` 完成暖纸（H≈85°）/端砚（H≈255°）`--subtle-2/3/4` OKLCH 校准、`--shell-top-hi` 光学顶光、3 条解析 `linear()` 阻尼曲线、`@starting-style` + `allow-discrete` 弹窗/浮层进退场、`interpolate-size: allow-keywords` 折叠容器（`.ui-collapsible`）、`text-autospace: normal`、`.ui-page-enter`、`.ui-chat-scroll-fade`、`.ui-composer-shell`、`.ui-tool-timeline`、`.markdown-body.is-streaming` 块淡入以及 4 级 `prefers-reduced-motion` 兜底。
   - 在 `tokens.ts` 原位保留既有常量不变，追加 `SUBTLE_TONES_3` 与 `MOTION_3`，并在 `tokens.test.ts` 补齐单测。
   - 升级 `Dialog.tsx` 与 `MenuPopover.tsx` 接入 3.0 `@starting-style` 与 Origin-Aware 浮层动效。
3. **零重依赖微交互组件**：
   - 新增 `packages/web/src/lib/motion/useFlipMorph.ts` 与 `packages/web/src/components/ui/RollingNumber.tsx`（含单元测试），供灵动岛、页签滑块与 Agent 2 统计/计数视图复用。
4. **灵动岛 3.0 升级与全局外壳极简化**：
   - 核查既有 `TopBar.tsx` + `DynamicIslandHost.tsx` + `DynamicIslandPill.tsx` + `IslandExpandedView.tsx` + `store/island.ts` + `index.css`（`UPG-ISLAND-001`）：保持 `40px` 顶栏与 `.app-no-drag` 不变，将右侧常规图标静默降噪，为灵动岛接入 `useFlipMorph`（`morphRadius: true`）、朱砂轻脉呼吸动效、`@starting-style` 展开卡及去除 `.island-body` 的 `filter: blur(2px)` 糊底，补齐 `packages/web/src/store/island.test.ts`。
   - `ConversationRail.tsx`：「新对话」按钮让出高饱和朱砂重色改为精致轮廓抬升键，释放全屏 `< 3%` 朱砂预算；工作区分组折叠接入 `.ui-collapsible`（保留既有 `data-*` 与 `UPG-CHAT-SELECT-013` / `UPG-CHAT-DESIGN-016` 断言）。
   - `AccountMenu.tsx`：移除与侧栏底部重复的「设置」菜单项，保留账号信息与「退出登录」及 `ui-float` 壳。
   - `NotificationCenter.tsx`：移除 `FILTERS` 中已废弃的 `staff`（「幕僚」）筛选标签（历史通知落点兼容与既有单测需同步收敛）。
   - `BootWave.tsx`：将启动揭示周期缩短至 `≤400ms`（或支持默认跳过），同步更新 `BootWave.test.tsx`，保留 `border: 1px solid` 墨环与 `BOOT_SOUND_KEY` 契约。
   - `ToolApprovalModal.tsx`：`call.risk === "danger"` 卡片去掉整卡红底 `bg-danger-soft`，改为干净 `bg-surface border-line border-l-[3px] border-l-danger` 左侧 `3px` 警示条；严禁改动默认全不勾、`Object.create(null)`、`denyRef` 初始聚焦与 `isFileWriteTool` 安全红线。
   - `CommandPalette.tsx`：外框接入 `.ui-dialog-panel` 光学顶光，输入底线收轻为 `border-line-soft`，选中项增加 `border-l-2 border-l-accent` 左侧朱砂锚点；严禁改动路由表与 `runAction` 业务逻辑。

### 边界与红线（绝对禁止越界）
- **严禁触碰 Agent 2 专属文件**：不得修改 `App.tsx`、`SidebarNav.tsx`、`HomePage.tsx`、`AssistantPage.tsx`、`components/chat/**`、`AgentStreamBubble.tsx`、`MessageRow.tsx`、`components/team/**`、`components/model/**`、`SettingsPage.tsx`、`components/settings/**`、`PluginsPage.tsx`、`components/plugins/**`、`KnowledgePage.tsx`、`lib/palette/actions.ts`、`lib/palette/pages.ts`、`lib/team/teamSignals.test.ts`。
- **严禁触碰 Agent 3 专属文件**：不得修改 `packages/agent-core/**`、`packages/cli/**`、`packages/desktop/**`、`packages/server/**`、`lib/agentStream.ts`、`lib/agentRuntime/**`（含 `turnProgress.ts`）、`lib/llm*`、`lib/hitl/**`、`lib/fileEdit/**`、`lib/worktree/**`、`lib/memory/**`、`lib/team/**`。
- **严禁触发 `designScales.test.ts` 守卫红灯**：`.ts`/`.tsx` 中禁止出现 `text-[Npx]`、`duration-100..500`、`duration-[NNNms]`、`leading-[...]`、`font-bold` 或手写 `<kbd>`；禁止在 `index.css` 删改已有基础 Token。

### 验收门禁（完成前必须实跑并贴出真实输出）
在 `D:\Heming` 根目录运行以下真实命令（若当前并行阶段 Agent 2/3 尚未合入导致非己方文件报错，请先跑己方单测与 Web 定向检查，并在最终汇报中如实区分「己方全绿」与「跨包/待 Agent 2/3 合入项」）：
1. `pnpm --filter @heming/web typecheck`（以及全仓 `pnpm typecheck`）
2. `pnpm --filter @heming/web test`
3. `pnpm design:audit`（如未先构建需按脚本要求前置构建或说明真实运行条件与结果）
```
