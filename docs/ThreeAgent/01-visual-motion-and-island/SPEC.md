# Agent 1 可执行规格书（基于 `d.415.4.198.14` 实证重校准）

> **基线仓库**：`D:\Heming`（`d.415.4.198.14` · Electron `^45.2.1` + React `19.3.1` + Tailwind CSS `4.3.3` + Zustand `^5.0.16` + Vitest `^5.0.5`）  
> **角色定位**：负责全站 **Editorial Ink 3.0 Token**、**Motion 3.0 物理动效底座**、**零依赖微交互原语**、**应用内灵动岛 3.0 增量升级** 以及 **全局外壳/安全弹窗去噪**。  
> **实时基线声明**：本文档所有诊断、行号与冲突作废决议均经过今日最新真实文件与命令行实测核验（`pnpm --filter @heming/web typecheck` 及全仓 `pnpm typecheck` 均已 `exit 0`；18 个 Agent 1 相关 Web 单测文件 569 个用例全绿）。

---

## 第一部分：最新源码现状三类精准盘点

### 1.1 ① 已落地资产（严禁推翻重做）

以下模块已在今日版本（`f0c7231d` / `6cfc6abf` / `26096611` 及此前第 92–120 轮视觉升级）稳定入库并有测试守卫覆盖，Agent 1 **只能增量增强，严禁推翻重写**：

| 资产域 | 今日真实落盘文件 | 已落地的核心能力与守卫状态 |
| :--- | :--- | :--- |
| **灵动岛 P0 / P1 / P2 全链路** | • `packages/web/src/store/island.ts`（463 行）<br>• `packages/web/src/lib/island/{types,scheduler,labels,adapters,ctrlHooks,desktopBridge,modelAlert,undo}.ts`<br>• `packages/web/src/components/island/{DynamicIslandHost,DynamicIslandPill,IslandCompactView,IslandExpandedView}.tsx` + `cards/*.tsx`<br>• `packages/desktop/{island-window,island-bridge,island-preload}.js` + `island.html`<br>• `packages/web/src/index.css`（L3108–3717 `UPG-ISLAND-001`） | P0 HITL 岛内逐项裁决 + 副槽降级、P1 团队高优白名单与模型限流切号、P2 轮次/子代理/撤回/上下文预警、形态 B 桌面透明悬浮窗跨屏接力与防焦点死锁全部就绪；8 个岛测文件（`DynamicIslandHost.test.tsx`、`HitlIslandCard.test.tsx`、`IslandCards.test.tsx`、`scheduler.test.ts`、`labels.test.ts`、`desktopBridge.test.ts`、`ctrlHooks.test.ts`、`modelAlert.test.ts`）今日全部 PASS。 |
| **开屏与 `BootWave` 1.9s 时间轴（已移交 Agent 4，Agent 1 严禁修改）** | • `splash-pipa-workbench/**`<br>• `packages/desktop/splash*`（含 `splash-config.js`、`splash.html`、`splash.test.js`）<br>• `packages/web/src/components/BootWave.{tsx,test.tsx}`<br>• `packages/web/src/components/WordmarkWrite.{tsx,test.tsx}` | `UPG-DESK-MOTION-002` 已将开屏从 `4.5s` 压缩至 **`1.9s`**（`WRITE 620 + SPLASH 640 + GAP 90 + WAVE 550 = 1900ms`），非首次启动 / `reduced-motion` 走 `FAST_SPLASH_CLOSE_MS = 500`。**上述全链路文件已正式移交 Agent 4（`04-splash-pipa-workbench`）独占维护**，Agent 1 仅只读对齐，严禁修改。 |
| **TopBar 顶栏三段嵌合** | • `packages/web/src/components/TopBar.tsx`（120 行）<br>• `packages/web/src/components/TopBar.test.tsx`<br>• `packages/web/src/App.test.tsx`（L110–118） | `40px` `.desktop-titlebar` / `h-10` 顶栏、`.app-no-drag`、左侧手写 `<Wordmark />` 回主页按钮、正中 `<DynamicIslandHost />` 绝对居中槽、`Ctrl/⌘+B` 快捷键监听。 |
| **Editorial Ink 2.5 底座与跨栈守卫** | • `packages/web/src/index.css`（3,718 行）<br>• `packages/web/src/lib/tokens.ts`（85 行）<br>• `packages/web/src/lib/designScales.test.ts`（346 tests）<br>• `packages/web/src/lib/shard6Visual.test.ts`（50 tests）<br>• `packages/web/src/components/ui/{Dialog,MenuPopover,TabIndicator}.tsx` | `@theme` 刻度、`--g-main/alt/dark`、`--c-border`、`--m-*` 动效刻度、`.ui-card` / `.ui-float` / `.ui-composer-shell` / `.m-tab-ind` / `.ui-hit` / `.ui-reveal` / `.ui-seal-stamp` 全量生效；QuickAsk、Splash、Setup、Tray、NSIS、第 92–120 轮视觉升级已入库并通过 `shard6Visual.test.ts` 守卫。 |
| **`TurnProgress.conversationId` 类型对齐** | • `packages/web/src/lib/agentRuntime/turnProgress.ts:18`<br>• `packages/web/src/lib/island/adapters.ts:174-204` | `TurnProgress.conversationId: string` 已正式落盘，全仓 `pnpm typecheck` 与 `pnpm --filter @heming/web typecheck` 今日实测 **PASS（exit 0）**。 |

---

### 1.2 ② 旧调研与现网冲突 / 已过时作废项（必须废弃）

以下内容曾在旧版 `01-visual-motion-and-island/SPEC.md` 或 `docs/UI/01–03`、`docs/creativity/05` 中出现，**现已与今日最新代码冲突或已失效，执行时一律作废**：

| 作废编号 | 旧文档过时假设 / 冲突设计 | 今日真实源码事实 | 最新裁决（必须遵守） |
| :---: | :--- | :--- | :--- |
| **D01** | Step 0 需要修 `island/adapters.ts` L140/148/152/153 的 4 处 TS2339 | `turnProgress.ts:18` 已声明 `conversationId: string`，`adapters.ts` 已同步至 L174–204 且 `tsc --noEmit` 全绿 | **作废 Step 0 修编译错误任务**；Step 0 改为「全绿基线复核 + 补齐缺失的 `store/island.test.ts` / `adapters.test.ts` + 清 `act()` 警告」。 |
| **D02** | `BootWave.tsx` 仍为 `3s–7s`，需把 `WAVE_MS` 改成 `360ms`、`SKIP_AFTER_MS = 400ms`、`FALLBACK_MS = 800ms` | `splash-config.js` 已压缩至 `1.9s`；且 `splash-pipa-workbench/**`、`packages/desktop/splash*`、`BootWave.{tsx,test.tsx}`、`WordmarkWrite.{tsx,test.tsx}` 现已正式移交 **Agent 4** | **已整体移交 Agent 4**：原 `BootWave.tsx` 残留 `1.3s` 波纹与音效收敛任务现由 Agent 4 在 `04-splash-pipa-workbench` 统一闭环，Agent 1 **严禁触碰**上述任何开屏文件。 |
| **D03** | `ConversationRail.tsx` `renderGroup` 直接常驻挂载 `.ui-collapsible` + `data-open={expanded}` | `ConversationRail.test.tsx:114-120` 明确断言「折叠后组内会话按钮从 DOM 中移除（`not.toBeInTheDocument()`）」 | **禁止折叠后仍把子项留在 DOM**！改用 `expanded` 挂载时触发平滑入场（`@starting-style` / 动画），或退场动画完成后再卸载。 |
| **D04** | `index.css` 末尾直接追加新 `.ui-composer-shell` 块 | `index.css:1180-1192` 与 `L1265-1273` **已存在** `.ui-composer-shell` 及其 `:focus-within` 0s 焦点环规则 | **禁止文件末尾重复定义 `.ui-composer-shell`**！必须在 L1180–1192 **原地升级**（补 `--shell-top-hi` 与 `--ease-spring-snappy`），保留 L1265 `:focus-within` 0s 规则。 |
| **D05** | `docs/UI/01` `.ui-paper-grain`（SVG `<feTurbulence>` 噪点）、`02` `useSmoothStream`、`02` 全屏 `<ViewTransition>` | 已被 Neon 4 条终审决议正式一票否决（见 §2.1） | **永久作废**，任何 PR 中出现即直接驳回。 |

---

### 1.3 ③ 本次待执行的精准增量改造清单

核对今日真实源码后，Agent 1 真正尚未落地、需本次执行的增量工作聚焦为以下 **4 组**：
1. **测试护城河补齐（Step 0）**：
   - 修复 `DynamicIslandHost.test.tsx:139-147` 主题变更用例的 React `act(...)` stderr 告警；
   - 新增 `packages/web/src/store/island.test.ts` 与 `packages/web/src/lib/island/adapters.test.ts`（当前两个测试文件均不存在）。
2. **Editorial Ink 3.0 & Motion 3.0 底座（Phase 1）**：
   - `index.css`：将 `--subtle-2/3/4`（L225–227 & L382–384）校准为 OKLCH 暖纸（H=85°）/端砚（H=255°）；新增 `--shell-top-hi`、3 条阻尼 `linear()` 曲线、`--dur-*` 时长；`@layer base` 补 `text-autospace: normal` / `font-synthesis-weight: none` / `text-wrap: balance|pretty`；`@layer components` 补 `.ui-specular-*`、`.ui-page-enter`、`.markdown-body.is-streaming`、`.ui-dialog-backdrop`/`.ui-dialog-panel`、`.ui-popover-surface`、`.ui-collapsible`、`.ui-scroll-hairline`、`.ui-chat-scroll-fade`、`.ui-tool-timeline`，并原地升级 `.ui-composer-shell`（L1180–1192）与 4 级 `prefers-reduced-motion`。
   - `tokens.ts` + `tokens.test.ts`：保留 2.5 原值，末尾追加 `SUBTLE_TONES_3` & `MOTION_3` 并加同源断言。
   - `Dialog.tsx`、`MenuPopover.tsx`、`TabIndicator.tsx`：接入 `@starting-style` + Origin-Aware `data-placement`/`data-align` + `ResizeObserver`。
   - 新增 `lib/motion/useFlipMorph.ts` 与 `components/ui/RollingNumber.tsx`（含单测）。
3. **灵动岛 3.0 质感升级（Phase 2A）**：
   - `DynamicIslandHost.tsx` / `DynamicIslandPill.tsx`：胶囊/展开卡接入 `useFlipMorph`（`morphRadius: true`）；
   - `index.css` `UPG-ISLAND-001`：清除 `.island-body`（L3413/3417）中的 `filter: blur(2px)`；为 `.island-expanded` 接入 `@starting-style` + `--ease-spring-smooth`；为 `.island-dot--accent` / `.island-dot--danger`（非 dormant）增加节制微脉呼吸（`reduced-motion` 下关闭）。
4. **全局外壳与安全弹窗去噪（Phase 2B）**：
   - `TopBar.tsx`（L95）：右侧 `topbar-actions` 平时静默降噪（`opacity-75 transition-opacity duration-fast hover:opacity-100 focus-within:opacity-100`）；
   - `ConversationRail.tsx`（L793–802, L857–871）：展开/收起态「新对话」主按钮改为轮廓抬升键释放朱砂预算（保留 `WorkspacePickerMenu`）；组折叠保留卸载语义并补温和入场；
   - `AccountMenu.tsx`（L69–79）：移除弹层内重复「设置」菜单项；
   - `NotificationCenter.tsx`（L57–63）：移除 `FILTERS` 废弃 `staff` 标签，保留 `KIND_LABEL.staff` 与 `jump()` 兼容，更新 `NotificationCenter.test.tsx`；
   - `ToolApprovalModal.tsx`（L229–234）：`danger` 卡片去大面积红底，改为 `border-line border-l-[3px] border-l-danger`；
   - `CommandPalette.tsx`（L583, L610, L641–643）：面板接入 `.ui-dialog-panel`、输入底线 `border-line-soft`、选中项 `border-l-2 border-l-accent`。
   - *边界移交说明*：原 `BootWave.{tsx,test.tsx}` 已连同 `WordmarkWrite.{tsx,test.tsx}`、`packages/desktop/splash*`、`splash-pipa-workbench/**` 正式移交 **Agent 4**（列入 Agent 1 黑名单），Agent 1 不再修改。

---

## 第二部分：Neon 4 条裁减红线与静态守卫

### 2.1 Neon 4 条终审裁减决议（一票否决）
1. **禁止全屏 SVG `<feTurbulence>` / `.ui-paper-grain` 噪点叠加层**：严守「三层平底色」+ 暖调 OKLCH + 1px 发丝边 + 顶部内高光。
2. **禁止 JS `useSmoothStream` 逐字延迟队列**：不人为加 `50–120ms` 延迟，保持真实零延迟流式吞吐 + `.markdown-body.is-streaming` 块级 `140ms` 淡入 + 既有伪元素光标。
3. **禁止全屏 `<ViewTransition>` 截屏合成**：全页切换由 CSS `.ui-page-enter`（`110ms`）承担；WAAPI FLIP 仅用于 `TabIndicator` 与 `DynamicIsland`；`@starting-style` 用于 `Dialog`/`MenuPopover`/`IslandExpandedView`；`interpolate-size: allow-keywords` 用于 `.ui-collapsible`。
4. **双源同步与守卫不可破**：修改 `index.css` 的颜色或动效 Token 必须同步 `tokens.ts`，且 `tokens.test.ts` + `designScales.test.ts` + `shard6Visual.test.ts` 必须全数通过。

### 2.2 必避静态回归守卫（`designScales.test.ts` & `tokens.test.ts`）
- **禁止字号/时长/行高字面量**：`.ts`/`.tsx` 严禁出现 `text-[Npx]`、`duration-100/150/160/200/280/300/500`、`duration-[NNNms]`、`leading-[...]`；Tailwind 时长只用 `duration-fast | base | slow`。
- **禁止字重与键帽回归**：`.ts`/`.tsx` 严禁新增 `font-bold`（全仓上限 `0` 处，`designScales.test.ts:147-156`）；严禁手写 `<kbd>`（统一用 `components/ui/Kbd.tsx`）。
- **必须保留的 2.5 Token 与组件断言**：
  - `index.css` 保留全部 `@theme` 变量、`--g-main/alt/dark`、`--c-border`、`--m-ease`、`--btn-h: 44px`、暗色 `--card-top-hi: oklch(1 0 0 / 0.06)`、`.ui-card` 的 `var(--c-border)` 与 `inset 0 1px 0 var(--card-top-hi)`（**不可把 `:root --card-top-hi` 改成非 `transparent` 外的值以外造成误匹配，3.0 亮色顶高光统一走新变量 `--shell-top-hi`**）、`.ui-float` 的 `border: 1px solid var(--line-soft)` / `var(--panel)` / `var(--shadow-overlay)`；
  - `tokens.ts` 保留 `GROUNDS`、`ACCENT`、`HAIRLINE`、`MOTION`、`GEOMETRY`、`DESIGN_TOKENS` 原值不动；
  - `AccountMenu.tsx` 保留 `ui-float rounded-lg p-1 text-ui-sm`；`NotificationCenter.tsx` 保留 `ui-float rounded-xl`；
  - `ToolApprovalModal.tsx` 保留 `mr-auto border-line-strong bg-subtle-2 text-ink`、`回到该会话\n`、`Object.create(null)`、`denyRef` 初始聚焦与 `isFileWriteTool` 约束；
  - `ConversationRail.tsx` 保留 `WorkspacePickerMenu`、`PICKER_ROW_CURRENT`、`group relative ml-2 flex items-center`、`data-testid="conv-row-time"`、`PanelLeftIcon`、`ui-alert ui-alert-danger mx-2 mb-2`。

---

## 第三部分：逐模块精准增量规格

### 3.1 `index.css` + `tokens.ts` + `Dialog` / `MenuPopover` / `TabIndicator`
1. **OKLCH 表面阶梯校准**：
   - 浅色 `:root`（L225–227）：`--subtle-2: oklch(0.958 0.006 85)`、`--subtle-3: oklch(0.941 0.007 85)`、`--subtle-4: oklch(0.922 0.008 85)`，并新增 `--shell-top-hi: inset 0 1px 0 oklch(1 0 0 / 0.72)`（保留 L349 `--card-top-hi: transparent;` 以守护 `.ui-card` 静态对比基线）。
   - 暗色 `[data-theme="dark"]`（L382–384）：`--subtle-2: oklch(0.222 0.007 255)`、`--subtle-3: oklch(0.258 0.008 255)`、`--subtle-4: oklch(0.294 0.009 255)`，新增 `--shell-top-hi: inset 0 1px 0 oklch(1 0 0 / 0.07)`。
2. **Motion 3.0 曲线与基元**：
   - 新增 `--ease-spring-snappy`（$\zeta=1.0$）、`--ease-spring-smooth`（$\zeta=0.96$）、`--ease-spring-gentle`（$\zeta=0.92$）及 `--dur-page-enter: 110ms` / `stream-fade: 140ms` / `popover-in: 180ms` / `popover-out: 130ms` / `collapse: 220ms` / `island-morph: 280ms`。
   - 新增跨 Agent CSS 类：`.ui-specular-rim`、`.ui-specular-card`、`.ui-page-enter`、`.markdown-body.is-streaming > :is(...)`、`.ui-dialog-backdrop`、`.ui-dialog-panel`、`.ui-popover-surface`、`.ui-collapsible`、`.ui-scroll-hairline`、`.ui-chat-scroll-fade`、`.ui-tool-timeline` / `.ui-tool-node` / `.ui-tool-node__dot`；原地升级 `.ui-composer-shell`（L1180–1192）。
3. **UI 原语升级**：
   - `Dialog.tsx`（L90, L102）：在既有类名上叠加 `.ui-dialog-backdrop` 与 `.ui-dialog-panel`（保留 `ui-enter-pop` / `ui-overlay-shadow` / `SIZE_CLASS` 与所有 `aria-*` 契约，避免破坏 `Dialog.test.tsx:24` 对 `ui-overlay-shadow` 的断言！注意：`.ui-dialog-panel` 的 `box-shadow` 叠加后不要删掉元素上的 `ui-overlay-shadow` 类名）。
   - `MenuPopover.tsx`（L126–135）：在面板 `className` 叠加 `ui-popover-surface`，并输出 `data-placement={placement}` 与 `data-align={align}`，同时保留 `ui-menu-pop` 以通过 `designScales.test.ts:1554` 断言！
   - `TabIndicator.tsx`（L40–48）：保留 `useTabIndicator` / `TabIndicator` 外部签名，追加 `ResizeObserver` 监听容器尺寸变化；`index.css` L2893 `.m-tab-ind` 可选用 `var(--ease-spring-snappy)` 平滑滑动。

### 3.2 零依赖微交互原语（新增）
- `packages/web/src/lib/motion/useFlipMorph.ts`：可打断 WAAPI FLIP Hook（先 cancel 已有 `el.getAnimations()`，再做 `translate + scale + 可选 borderRadius` 补间，尊重 `prefers-reduced-motion` 与 `disabled`）。
- `packages/web/src/components/ui/RollingNumber.tsx`：`tabular-nums` 位级滚轮组件，视觉层 `aria-hidden="true"` + 完整可读文本 `sr-only`，仅使用 `duration-base` + `var(--ease-spring-snappy)` + `motion-reduce:transition-none`。

### 3.3 灵动岛 3.0 增量升级（不推翻现有 P0–P2）
- **保留不变**：`types.ts` 7 种活动、`scheduler.ts` 五档仲裁与 `shouldAutoExpand` 克制规则、`labels.ts` 文案与读屏策略、`desktopBridge.ts` 形态 B 跨进程投影、P0/P1/P2 全部交互卡片。
- **增量升级**：
  1. `DynamicIslandHost.tsx`（L217）或 `DynamicIslandPill.tsx`：在胶囊外壳引入 `useFlipMorph(morphRef, `${snapshot.presentation}:${snapshot.primary?.id ?? "dormant"}`, { durationMs: 280, morphRadius: true, disabled: snapshot.animationsPaused })`，实现 `dormant ↔ compact ↔ minimal ↔ expanded` 可打断形变；
  2. `index.css`（L3410–3419）：删除 `@keyframes island-body-fade` 中的 `filter: blur(2px)` / `filter: blur(0)`，改为纯 `opacity: 0 → 1` + `transform: translateY(2px → 0)`；
  3. `index.css`（L3338–3351）：`.island-expanded` / `.island-enter` 引入 `@starting-style` + `--ease-spring-smooth`；
  4. `index.css`（L3292–3299）：为活跃态（非 `.island-dormant`）`.island-dot--accent` 与 `.island-dot--danger` 添加克制呼吸轻脉（`2.4s` / `1.2s`，并在 `prefers-reduced-motion: reduce` 下完全停止）；
  5. 补齐 `packages/web/src/store/island.test.ts` 与 `packages/web/src/lib/island/adapters.test.ts`，并修复 `DynamicIslandHost.test.tsx:139-147` 的 `act(...)` 告警。

### 3.4 全局外壳与弹窗去噪
- **`TopBar.tsx`**（L95）：`data-testid="topbar-actions"` 改为 `app-no-drag ml-auto flex items-center gap-1 opacity-75 transition-opacity duration-fast hover:opacity-100 focus-within:opacity-100`（`motion-reduce:transition-none`），在保持 40px 高度与所有按钮可访问名的前提下突出居中灵动岛。
- **`ConversationRail.tsx`**（L793–802, L857–871）：展开态「新对话」按钮由 `variant="primary"` 改为 `variant="ghost"` + 轮廓抬升类（`w-full justify-center border border-line bg-surface text-ink hover:bg-subtle-2`），收起态 `+` 按钮由 `bg-accent text-accent-on` 改为 `border border-line bg-surface text-ink hover:bg-subtle-2`；组折叠保持 `expanded` 时才渲染节点（`ConversationRail.test.tsx:114-120` 刚性要求），通过挂载入场类名（如 `ui-drop-enter`）消除生硬感。
- **`AccountMenu.tsx`**（L69–79）：移除弹层内重复「设置」按钮（同时清理不再使用的 `useUiStore` / `setPage`），保留 `ui-float rounded-lg p-1 text-ui-sm` 与「退出登录」+ `ConfirmDialog`。
- **`NotificationCenter.tsx`**（L57–63）：`FILTERS` 去掉 `{ id: "staff", label: "幕僚" }`，保留 `KIND_LABEL.staff` 与 `jump()` 内历史通知兼容，并修改空态提示语“还没有通知。任务完成与需要确认的工具调用会出现在这里。”（或保留语义清晰）；同步把 `NotificationCenter.test.tsx` L302–343 对 `"幕僚"` 筛选按钮的旧测试替换为 `"团队"` 筛选断言。
- **开屏全链路移交说明（归属 Agent 4，Agent 1 严禁触碰）**：`splash-pipa-workbench/**`、`packages/desktop/splash*`、`packages/web/src/components/BootWave.{tsx,test.tsx}` 与 `packages/web/src/components/WordmarkWrite.{tsx,test.tsx}` 已全部移交 **Agent 4（`04-splash-pipa-workbench`）**，Agent 1 不得再编辑 `BootWave.tsx`。
- **`ToolApprovalModal.tsx`**（L229–234）：`call.risk === "danger"` 时去掉整卡 `bg-danger-soft border-danger-line`，改为 `border-line border-l-[3px] border-l-danger`（外框 `bg-surface`）。
- **`CommandPalette.tsx`**（L583, L610, L641–643）：面板叠加 `.ui-dialog-panel`（保留 `ui-overlay-shadow`）、输入底线 `border-line-strong → border-line-soft`、选项行补 `border-l-2` 与选中态 `border-l-accent bg-subtle-3`（未选中 `border-l-transparent`）。
