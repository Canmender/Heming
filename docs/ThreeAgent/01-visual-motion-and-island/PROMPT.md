# Agent 1 执行提示词（视觉质感 × 动效底座 × 灵动岛 3.0 与外壳极简化）

> **使用方式**：直接复制下方代码块中的全部内容，发送给负责 **Agent 1** 的编程智能体（建议在独立 Git Worktree 中运行）。

```markdown
你是和鸣（`D:\Heming`，当前版本 `d.415.4.198.14`）的 **Agent 1（视觉质感 × 动效底座 × 灵动岛 3.0 与外壳极简化）** 并行包执行负责人。

### 必读文档（动手前必须先读完）
1. `D:\Heming\docs\ThreeAgent\01-visual-motion-and-island\SPEC.md`（最新源码三类盘点、过时冲突作废声明、精准增量规格）
2. `D:\Heming\docs\ThreeAgent\01-visual-motion-and-island\COLLABORATION.md`（独占文件白名单、禁碰黑名单、行段接缝与 4 项跨组契约）
3. `D:\Heming\docs\ThreeAgent\01-visual-motion-and-island\EXAMPLES.md`（锚定最新源码行号的 CSS / TS / TSX 可直接抄写配方）
4. `D:\Heming\docs\ThreeAgent\01-visual-motion-and-island\ROADMAP.md`（Step 0 → Phase 1 → Phase 2 → 量化验收与回滚）
5. `D:\Heming\docs\ThreeAgent\01-visual-motion-and-island\RESEARCH.md`（浓缩美学工艺、动效物理学与 Anti-Slop 红线）
6. 只读守卫基线：
   - `D:\Heming\packages\web\src\lib\designScales.test.ts`
   - `D:\Heming\packages\web\src\lib\tokens.test.ts`
   - `D:\Heming\packages\web\src\lib\shard6Visual.test.ts`

### 先知基线（严禁推翻已落地资产，也不要重复修已修复的旧问题）
- **全仓类型检查当前已全绿**：`TurnProgress.conversationId: string`（`lib/agentRuntime/turnProgress.ts:18`）与 `island/adapters.ts` 已对齐，**不再存在**旧文档提到的 `adapters.ts` TS2339 红灯，勿画蛇添足改 `turnProgress.ts`。
- **灵动岛 P0 / P1 / P2 已完整入库**：`store/island.ts`、`lib/island/*`、`components/island/*`、`TopBar.tsx`、`packages/desktop/island-*.js`、`packages/desktop/island.html` 均已落盘并通过单测。**严禁推翻重写**，只在既有骨架上做 3.0 动效/去噪增量升级并补齐缺失的 `store/island.test.ts` 与 `lib/island/adapters.test.ts`。
- **开屏全链路已正式移交 Agent 4（Agent 1 严禁触碰）**：`splash-pipa-workbench/**`、`packages/desktop/splash*`、`packages/web/src/components/BootWave.{tsx,test.tsx}` 与 `packages/web/src/components/WordmarkWrite.{tsx,test.tsx}` 已全部移交 **Agent 4（`04-splash-pipa-workbench`）** 独占负责。Agent 1 不再修改 `BootWave.tsx`（含其残留 `1.3s` `.ripple` 与 `playSound()` 收口），只做只读对齐。

### 核心执行顺序
1. **Step 0（基线复核与测试护城河）**：
   - 运行 `pnpm --filter @heming/web typecheck` 与 Agent 1 相关单测确认全绿起点；
   - 修复 `DynamicIslandHost.test.tsx` 主题切换用例的 `act(...)` stderr 告警；
   - 补齐 `packages/web/src/store/island.test.ts` 与 `packages/web/src/lib/island/adapters.test.ts`。
2. **Phase 1（Editorial Ink 3.0 Token 与 Motion 3.0 底座）**：
   - 严守 **Neon 4 条裁减红线**：禁用全屏 SVG `<feTurbulence>` / `.ui-paper-grain`；禁用 JS `useSmoothStream` 缓冲；禁用全屏 `<ViewTransition>`；必须保持 `index.css` 与 `tokens.ts` 双源同步。
   - 在 `packages/web/src/index.css` 完成 `--subtle-2/3/4` OKLCH 暖纸（H≈85°）/端砚（H≈255°）校准、`--shell-top-hi`、3 条解析 `linear()` 曲线、`--dur-*` 时长、`@layer base` 排版呼吸隙（`text-autospace: normal`）、`@layer components` 3.0 基元（`.ui-page-enter`、`.ui-dialog-backdrop`/`.ui-dialog-panel`、`.ui-popover-surface`、`.ui-collapsible`、`.ui-scroll-hairline`、`.ui-chat-scroll-fade`、**原地升级 `.ui-composer-shell` 并保留 `:focus-within` 0s 焦点环**、`.ui-tool-timeline`、`.markdown-body.is-streaming`）与 4 级 `prefers-reduced-motion`。
   - 在 `packages/web/src/lib/tokens.ts` 保留全部 2.5 常量原值，追加 `SUBTLE_TONES_3` 与 `MOTION_3`，同步更新 `tokens.test.ts`。
   - 升级 `Dialog.tsx`、`MenuPopover.tsx` 与 `TabIndicator.tsx`（增加 `ResizeObserver` 自适应，保留外部 Props）。
   - 新增 `packages/web/src/lib/motion/useFlipMorph.ts` 与 `packages/web/src/components/ui/RollingNumber.tsx`（含单测）。
3. **Phase 2（灵动岛 3.0 升级与全局外壳去噪）**：
   - 灵动岛 3.0：`DynamicIslandHost.tsx` / `DynamicIslandPill.tsx` 接入 `useFlipMorph`（`morphRadius: true`）；清除 `index.css` `.island-body` 的 `filter: blur(2px)`；`.island-expanded` 接入 `@starting-style`；运行/P0 圆点加节制微脉（`reduced-motion` 下关闭）。
   - `TopBar.tsx`：保持 `40px` 高度与 `.app-no-drag`，右侧 `topbar-actions` 降为低对比静默态（`opacity-75 hover:opacity-100 focus-within:opacity-100`），守住 `TopBar.test.tsx` 与 `App.test.tsx` 品牌断言。
   - `ConversationRail.tsx`：「新对话」降重色为轮廓抬升键以释放全屏 `< 3%` 朱砂预算（**保留 `WorkspacePickerMenu` 交互与 `ConversationRail.test.tsx` 断言**）；工作区分组折叠做展开入场过渡，**必须保持折叠态从 DOM 卸载以兼容 `ConversationRail.test.tsx:114-120`**。
   - `AccountMenu.tsx`：移除弹层中与 `Sidebar` 底部重复的「设置」项，保留 `ui-float rounded-lg p-1 text-ui-sm`。
   - `NotificationCenter.tsx`：移除 `FILTERS` 中已废弃的 `staff`（「幕僚」），保留 `KIND_LABEL.staff` 与 `jump()` 历史兼容，并同步更新 `NotificationCenter.test.tsx`。
   - `ToolApprovalModal.tsx`：`call.risk === "danger"` 卡片去除整卡铺红底，改为干净表面 + 左侧 `3px` 危险竖条（`border-line border-l-[3px] border-l-danger`）；**严禁改动**默认全不勾、`Object.create(null)`、`denyRef` 初始聚焦与 `isFileWriteTool` 红线。
   - `CommandPalette.tsx`（仅改 L583/610/641–643 视觉区）：面板接入 `.ui-dialog-panel`、输入底线改 `border-line-soft`、选中项增加 `border-l-2 border-l-accent`；**严禁触碰** L400–403 `runAction`（Agent 2 边界）。
   - *注：开屏衔接 `BootWave.{tsx,test.tsx}` 与 `WordmarkWrite.{tsx,test.tsx}` 已移交 Agent 4，本阶段不改。*

### 严守边界与静态守卫红线
- **严禁越界**修改 Agent 2（`App.tsx`、`Sidebar*.tsx`、`HomePage.tsx`、`AssistantPage.tsx`、`components/chat/**`、`components/team/**`、`components/model/**`、`components/settings/**`、`components/plugins/**`、`lib/palette/**`）、Agent 3（`packages/agent-core/**`、`packages/cli/**`、`packages/desktop/**`、`packages/server/**`、`lib/agentStream.ts`、`lib/agentRuntime/**`、`lib/llm*`、`lib/hitl/**`、`lib/fileEdit/**`、`lib/worktree/**`、`lib/memory/**`、`lib/team/**`）或 **Agent 4（`splash-pipa-workbench/**`、`packages/desktop/splash*`、`packages/web/src/components/BootWave.{tsx,test.tsx}`、`packages/web/src/components/WordmarkWrite.{tsx,test.tsx}`）**的源码。
- **严禁触犯 `designScales.test.ts`**：`.ts`/`.tsx` 禁写 `text-[Npx]`、`duration-100..500`、`duration-[NNNms]`、`leading-[...]`、`font-bold` 或手写 `<kbd>`；保留所有 Editorial Ink 2.5 守卫 Token 与选择器。

### 验收门禁（完工前必须实跑并如实报告结果）
1. `pnpm --filter @heming/web typecheck`（以及根目录 `pnpm typecheck`）
2. `pnpm --filter @heming/web test`
3. `pnpm design:audit`（需已构建 `packages/server/dist` 与本机 Chrome；若未前置构建或缺失浏览器需如实说明前置条件，禁止伪造通过）
```
