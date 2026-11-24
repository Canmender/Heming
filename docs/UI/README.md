# 和鸣（Heming）UI/UX 3.0 与动效升级指南总览（Editorial Ink 3.0）

> **适用基线**：和鸣 `d.414.4.198.14`（`D:\Heming` · Electron `^45.2.1` / Chromium 156 + React `19.3.1` + Tailwind CSS `4.3.3`）  
> **专项定位**：本目录沉淀了和鸣界面从「整洁好用（Editorial Ink 2.5）」跃迁至「前沿极简高级感与丝滑物理手感（Editorial Ink 3.0）」的完整设计工程体系。**当前阶段仅输出规范与改造蓝图，不改动任何业务源码。**

---

## 一、Editorial Ink 3.0 核心设计宣言（简约 · 高级 · 丝滑）

从 `2.5` 迈向 `3.0`，和鸣不追逐炫技式重特效，而是以 **「Quiet Luxury（静默高级感）」** 与 **「Ink-on-Paper Physics（如墨落纸，收放有度）」** 为准则，完成以下五项气质跃迁：

1. **光学发丝与方向性顶光（Optical Hairline & Specular Rim）**
   - 保持静止态零模糊阴影汤（Shadow Soup），以 `1px` 光学发丝描边（`--c-border`）区分层级；对英雄容器与浮层（悬浮输入岛、`CommandPalette`、弹窗）注入极微弱的顶部方向性内高光（`mask-composite: exclude` / `1px` 顶缘高光），浅色如暖卡纸压边、深色如端砚微泽。
2. **暖纸端砚全链路 OKLCH 感知统一（Perceptual Tonal Ladder）**
   - 清理 `index.css` 中暖宣纸（`#f7f6f2`）混杂冷灰（`--subtle-2/3/4: #f7f7f7 / #f3f3f3 / #f0f0f0`）的温差脏感；全系收敛至同一色相微偏的 **OKLCH 感知中性梯**（浅纸 `H≈85°` / 深砚 `H≈255°`），并配以极轻静态宣纸肌理（`.ui-paper-grain`）与等感知亮度的矿物质语义/图表色板。
3. **零重依赖原生物理动效（Zero-Bloat Native Motion）**
   - 零引入 `framer-motion` 等第三方动画库，充分释放 Electron 45 / React 19 原生能力：以阻尼谐振子解析采样的 CSS `linear()` 弹簧曲线（临界阻尼 `ζ=1.0` 零回弹、微阻尼 `ζ=0.86` 仅 0.5% 微收尾）搭配 `@starting-style`、`interpolate-size: allow-keywords`、`animation-timeline: scroll()` 与 `<ViewTransition>`，做到高频操作 `0ms` 瞬启、中低频交互全程可打断。
4. **Quiet Chrome 静默去噪与阅读呼吸感（Silent Rest, Progressive Reveal）**
   - 剥离平时常驻的次级噪音：侧栏「新对话」让出高饱和朱砂重色、会话行时间与 `⋯` 原位交叉淡入、对话头隐藏 0 值静态徽标、消息操作栏悬停现形；对话主区引入 `36px` 顶部柔化渐变遮罩与 `1.5px` 极简工具时间轴，聚焦内容本身。
5. **与双形态灵动岛同源共生（Unified Ink-Pill HUD）**
   - 全站共享同一套「**松烟墨点 · 朱砂轻脉**」视觉基因：应用内 `TopBar` 居中嵌合松烟墨玉灵动岛（`#141517` / `#0b0c0e`），桌面端失焦后由透明穿透悬浮岛无感接力；全站单真源动效节拍、HITL 安全底线与低打扰仲裁严格同频。

---

## 二、文档导航矩阵与阅读路径

建议团队按「**美学规范 → 动效物理 → 逐页施工图 → 灵动岛专项**」的顺序协同阅读与落地：

| 文档名称 | 核心定位 | 关键工艺与核心交付清单 | 推荐读者 / 落地域 |
|---|---|---|---|
| **[01 · 前沿极简 UI/UX 与高级界面效果研究](./01-frontier-minimalist-ui-ux.md)** | **美学基线与工艺词典**<br/>*(Editorial Ink 3.0 视觉规范)* | 1. 现状 6 大视觉落差诊断 + **10 条 Anti-Slop 禁忌清单**<br/>2. **12 项高定视觉工艺 + 双主题 CSS/OKLCH 配方**（OKLCH 色梯、双层内高光、同心圆角、静态纸纹、滚动渐隐羽化、`510/560` 字重 + `text-autospace`、Thinking 扫光 & 溯源胶囊、Raycast 键帽、矿物质图表色板、光学对齐、失焦窗口沉静）<br/>3. 与 `tokens.ts` / `index.css` 对齐的增量 Token 表 | 全体前端 / UI 设计<br/>(`index.css`, `tokens.ts`, `theme.ts`) |
| **[02 · 前沿动效物理学与微交互规范](./02-motion-physics-and-microinteractions.md)** | **物理动效与组件配方**<br/>*(Editorial Ink Motion 3.0)* | 1. 8 大动效断点诊断 + 5 大原生浏览器技术底座验证<br/>2. **单一真源动效 Token 矩阵**（3 条 `linear()` 精确弹簧曲线、离场加速比 `0.62–0.75×`、`≤110ms` Stagger 封顶）<br/>3. **10 大高频交互场景详案 + 5 套即用源码配方**（`<ViewTransition>` 切页、`@starting-style` 有进有退、Origin-Aware 弹窗、`interpolate-size` 零跳动折叠、`useSmoothStream`、`RollingNumber`、WAAPI FLIP、Sonner 叠卡） | 前端架构 / 交互动效<br/>(`App.tsx`, `Dialog.tsx`, `AgentStreamBubble.tsx`, `TabIndicator.tsx`) |
| **[03 · 界面实战改造蓝图](./03-heming-ui-upgrade-blueprint.md)** | **逐页面施工蓝图**<br/>*(Component-Level Blueprint)* | 1. 巡检和鸣真实组件树，覆盖**五大核心战区**（全局外壳+灵动岛、对话流+轨迹+悬浮 Composer、首页+团队看板、模型+设置、弹窗+`Ctrl+K`+HITL）<br/>2. **关键区域 ASCII 线框示意图** + **改造前后对比总表**<br/>3. **涉及真实文件清单** + P0/P1/P2 实施排期与验收清单 | 页面级业务开发<br/>(`TopBar`, `ConversationRail`, `ChatPageRuntime`, `HomePage`, `TeamTaskBoard`, `CommandPalette`, `ToolApprovalModal`) |
| **[../levelup/03 · 灵动岛视觉与工程设计](../levelup/03-dynamic-island-design.md)** | **中枢 HUD 专项方案**<br/>*(Web + Electron 双形态)* | 1. 四态状态机（`Dormant / Minimal / Compact / Expanded`）与 P0–P4 优先级仲裁<br/>2. **双形态互斥接力**：应用内 `TopBar` 居中岛 + Electron `460×360` 透明穿透悬浮岛（`focusable: false` + 混合 DPI）<br/>3. HITL 岛内 Diff 审批、子代理脉搏、团队信号与一键 `/compact`/撤回 | 桌面端与全局状态<br/>(`store/island.ts`, `components/island/`, `packages/desktop/island-*.js`) |
| **[04 · UI 3.0 工程执行施工包](./04-agent-execution-pack.md)** | **终审裁减与即用施工包**<br/>*(Agent Execution Pack)* | 1. **Neon 4 条终审裁减决议**（砍掉 SVG 宣纸噪点、`useSmoothStream` 与全屏 `<ViewTransition>`，锁定真实门禁命令）<br/>2. **4 套完整可抄写 Code Recipes**：OKLCH + `linear()` + `@starting-style` + `interpolate-size`、主对话区 36px 遮罩/悬浮 Composer/1.5px 时间轴、`useFlipMorph` & `RollingNumber`、灵动岛 MVP 骨架<br/>3. **PR-1 ~ PR-4 施工拆解** + **4 段即复制即用标准 Prompt** | 全体接手 PR 的编程智能体<br/>(`PR-1 ~ PR-4` 最高优先级施工准绳) |

---

## 三、「立刻显高级」Top 8 高性价比 P0 速赢清单

以下 8 项改动**几乎零业务状态风险、投入极小但肉眼高级感提升最立竿见影**，建议在第一批 PR 中优先交付：

1. **修正暖纸冷灰混杂，统一度量 OKLCH 表面梯（`index.css`）**：把浅色模式 `--subtle-2/3/4`（`#f7f7f7` 等冷灰）收归宣纸暖相（`H=85°`），消除「暖底脏灰块」；同步清理 `--m-*` 与 `--transition-duration-*` 双套动效变量为单一真源。
2. **重塑一体化悬浮 Composer + 顶部 `36px` 柔化渐变遮罩（`ChatPageRuntime.tsx`）**：拆除 `composer-actions` 内部生硬的 `border-t` 与错配 `rounded-b-[24px]`，与外框 `--r-lg (20px)` 统一为连续悬浮岛；在消息流底端叠加 `36px` 渐隐遮罩，告别文字被输入框「一刀切死」。
3. **工具轨迹去方框，升级 `1.5px` 极简时间轴（`AgentStreamBubble.tsx`）**：取消 `ToolTraceList` 每步独立白色边框盒的「表单堆叠感」，改为左侧贯通 `1.5px` 光学细线 + 状态微点 + 等宽耗时右对齐。
4. **`interpolate-size: allow-keywords` 消除折叠高度跳变（`index.css` + `AgentStreamBubble.tsx` + `ConversationRail.tsx`）**：为思考块、处理过程、工作区分组与 `ComposerBanner` 启用纯 CSS 原生 `height: 0 ↔ auto` 过渡，流式结束自动折叠时再无整屏瞬跳。
5. **`@starting-style` + Origin-Aware 让浮层「有进有退」（`index.css` + `Dialog.tsx` + `MenuPopover.tsx`）**：补齐全部弹窗/菜单的 `140–160ms` 退出收缩淡出过渡，并修正输入区向上弹出菜单的 `transform-origin`。
6. **侧栏静默降噪与朱砂预算释放（`ConversationRail.tsx` + `OrchestrationBar.tsx`）**：侧栏「新对话」从满屏朱砂实心降为精致轮廓抬升键；会话行平时仅显弱化时间，悬停原位交叉淡入 `⋯`（CLS=0）；对话头隐去 `0 个工具调用 / 0 个后台任务` 等零值胶囊。
7. **全局排版微雕：`text-autospace` + `510/560` 中间字重 + 等宽对齐（`index.css`）**：激活 `Instrument Sans` `510/560` 可变字重、标题 `text-wrap: balance` 与原生中西文自动呼吸隙 `text-autospace: normal`，动态计数全面锁定 `tabular-nums`。
8. **TopBar 应用内灵动岛嵌合 & HITL 冷静警示条（`TopBar.tsx` + `ToolApprovalModal.tsx`）**：在 `40px` 顶栏正中嵌入 `28px` 松烟墨灵动岛（零改高），两侧按钮 72% 静默灰降噪；HITL 危险卡从「整卡铺大红底」改为「`3px` 左侧危险竖条 + 清晰等宽 Diff 视窗」。

---

## 四、联合实施路线图（P0 / P1 / P2）与六条硬性门禁

### 4.1 三阶段联合推进节奏

| 阶段 | 核心目标 | 跨模块交付内容 |
|---|---|---|
| **P0：视觉去噪与速赢基线**<br/>*(第 1 周 · 低风险立现高级)* | 消灭硬割裂、冷暖混色与跳变感 | - Top 8 速赢清单中的 1–6 项及排版 `text-autospace` / `tabular-nums` / 同心圆角修正<br/>- `CommandPalette` 细发丝分隔与 `2px` 锚点、`TeamTaskBoard` 去冗余提示行与基线对齐、`ToolApprovalModal` 左侧 `3px` 警示条 |
| **P1：物理动效与应用内中枢**<br/>*(第 2–3 周 · 丝滑交互成形)* | 落地原生弹簧物理、灵动岛形态 A 与核心流式质感 | - 全量启用 `linear()` 弹簧曲线、`<ViewTransition>` 切页、滚动顶栏渐显线（`scroll(self)`）与思考扫光/脉络线<br/>- `TopBar` 应用内灵动岛（Dormant / Compact / Expanded + HITL / 撤回 / `/compact` / 团队高优直达）<br/>- `useSmoothStream` 流式平滑与 `<RollingNumber>` 位级数字滚动 |
| **P2：桌面悬浮接力与精雕闭环**<br/>*(第 4–6 周 · 桌面原生级体验)* | 打通双窗接力、纸纹微肌理与高分屏细节 | - Electron 透明穿透独立悬浮岛（形态 B：`focusable: false` + 混合 DPI `workArea` + 失焦自动接力）与 `SettingsPage` 外观开关<br/>- 主背景静态 `.ui-paper-grain` 宣纸/端砚微肌理 + 窗口失焦沉静态（`data-window-focused="false"`）<br/>- 全站语义/图表色板全面迁移至等感知亮度 OKLCH 矿物质色系 |

### 4.2 视觉、动效与工程六条硬性验收门禁

任何改造代码合并前，必须 100% 满足以下 6 条红线门禁（并保持 `pnpm design:audit` 与既有 `data-testid` / `aria-*` 测试全绿）：

1. **CLS = 0（零布局抖动）**：悬停操作显隐、页签滑动、工具轨迹展开、动态数字跳动均不得挤压兄弟元素宽度或造成基线位移；动态数字 100% 启用 `tabular-nums`。
2. **纯合成层高性能渲染（60 / 120fps）**：常驻动效只驱动 `transform`、`opacity`、`clip-path`（小范围折叠才使用 `interpolate-size` + `overflow: clip`），严禁对 `Sidebar` 宽度或长列表做每帧重排动画，流式单帧 JS 耗时 `< 4ms`。
3. **朱砂印强调色预算严格 `< 3%`**：全屏高饱和朱砂仅归属核心发射键、焦点锚点、活跃态脉搏与 P0 确认，绝不用于通栏静态装饰或大面积卡片填充。
4. **零紫粉 AI Slop 与无渐变/毛玻璃滥用**：严守 `isBannedViolet()`（OKLCH `270°–330°` 禁区），保持三层平底色系统，不在常规卡片/模态遮罩滥用重度模糊阴影汤或 `backdrop-filter`。
5. **明暗双主题 WCAG 对比度达标**：宣纸浅色与端砚深色下正文对比度 `≥ 4.5:1`、非文本边界与状态控件 `≥ 3:1`；暗色浮层与输入壳体必须正确呈现 `1px` 顶部内高光与可辨识表面阶梯。
6. **无障碍与减少动态效果全覆盖**：`:focus-visible` 与 `:focus-within` 必须 `0ms` 瞬时显现；`prefers-reduced-motion: reduce` 下所有位移/缩放/扫光/滚轮均按四级降级矩阵平滑退化为静态或瞬时反馈。
