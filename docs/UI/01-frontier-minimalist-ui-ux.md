# 和鸣（Heming）前沿极简 UI/UX 与高级界面效果专项研究报告

> **定位**：面向桌面端 AI 原生应用（Electron 45 + React 19 + Tailwind CSS v4）的 **Editorial Ink 3.0（Quiet Luxury / Craft Software）** 视觉工艺升级指南。  
> **基准体系**：严格承接和鸣既有 `Editorial Ink 2.5`（宣纸浅色 / 端砚深色 + 单一朱砂印点缀 + 极简桌面外壳），在不破坏既有色彩红线与性能纪律的前提下，对齐 2025–2026 全球顶流设计工程标准。  
> **边界声明**：本文档为研究与设计规范输出，不直接修改 `packages/web` 等业务源码。

---

## 一、和鸣（`D:\Heming`）现状基线诊断

通过核查 [`tokens.ts`](file:///d:/Heming/packages/web/src/lib/tokens.ts)、[`theme.ts`](file:///d:/Heming/packages/web/src/lib/theme.ts)、[`index.css`](file:///d:/Heming/packages/web/src/index.css)、[`README.md`](file:///d:/Heming/docs/visual-upgrade-prototype/README.md) 及核心壳层/会话组件，和鸣在 **Editorial Ink 2.5** 中已经打下了远超普通 AI 应用的扎实底座：

### 1.1 已有高水准资产（必须保留的骨架与红线）
1. **三层平底色系统（Three Flat Grounds）**：`--g-main`（浅 `#f7f6f2` / 深 `#111214`）、`--g-alt`（浅 `#efede7` / 深 `#1a1c20`）、`--g-dark`（`#141517` / `#0b0c0e`），明确拒绝大面积渐变、阴影汤与模态毛玻璃（`--scrim` 纯色扁平）。
2. **单一强调色预算与紫罗兰守卫**：朱砂色 `--seal`（浅 `#a63d2e` / 深 `#e0785f`）全屏占比严格 `< 3%`；[`isBannedViolet()`](file:///d:/Heming/packages/web/src/lib/theme.ts#L56-L75) 硬性拦截 OKLCH 色相 `270°–330°`（`C > 0.05`）的“AI 紫/丁香色”。
3. **离线自有字体栈**：本地内嵌可变字体 `Instrument Sans`（400–700）与 `DM Mono`（400/500），配合 `Songti SC / Source Han Serif SC` 展示衬线与 CJK 系统字体栈（拉丁在前、CJK 在后）。
4. **去模糊化描边分层**：静态 `.ui-card` 采用 `color-mix(in oklab, var(--ink) 9%/10%, transparent)` 1px 发丝描边与暗色 `1px` 顶部内高光（`--card-top-hi: oklch(1 0 0 / 0.06)`），静止态零模糊阴影。
5. **编辑部阅读与克制交互**：对话列 `--chat-col-max: 800px` + 正文 `max-width: 66ch` + `text-wrap: pretty`；`.ui-stream-fold` 2px 左侧脉络线；`.ui-reveal` / `.ui-row-time` 精细指针悬停显隐；`0s` 瞬时焦点环与 `.ui-pause` 循环暂停机制。

### 1.2 从“整洁克制（2.5）”跃迁到“显高级（3.0）”的 6 大落差
| 维度 | 当前现状（`index.css` / `tokens.ts`） | 2025–2026 顶流差距 |
| :--- | :--- | :--- |
| **色彩温差与感知一致性** | `--g-main` 为暖宣纸 `#f7f6f2`，但 `--subtle-2/3/4`（`#f7f7f7`、`#f3f3f3`、`#f0f0f0`）与 `--line`（`#e6e6e6`）仍是**无色偏冷灰**；暗色与语义色均为手写 Hex | 暖底配冷灰会产生轻微“脏感”与割裂感；顶级系统全量采用 **OKLCH 统一色相微偏的感知灰阶**，保证同明度梯度的温润一致 |
| **光影微质感与材质感** | 浅色模式 `--card-top-hi: transparent`，卡片与浮层在亮底上只有扁平框；底色是 100% 纯平数字色块 | **Quiet Luxury** 讲究“空气感与纸墨质感”：暗色可升级方向性渐变高光边缘；浅色核心浮层/输入壳需要极微弱的暖白顶光与微肌理打破塑料感 |
| **同心圆角与高 DPI 锐度** | `--r-sm(8)` / `--r-md(12)` / `--r-lg(20)` 静态固定，卡片内嵌按钮/列表项未按 `R_inner = R_outer - padding` 计算 | 内外圆角不同心会导致视觉拐角厚薄不一；Windows 125%–150% 缩放下传统 `1px` 描边易显得偏粗 |
| **滚动边界与空间连续性** | 仅 `.ui-tab-scroll` 有 `mask-image`；主聊天流、侧栏会话列表、命令面板列表、代码块仍直接被容器硬裁切 | 顶流桌面应用利用 **滚动驱动 `mask-image` 渐进羽化**，让内容如卷轴般滑入顶栏与输入壳之下 |
| **排版微工艺** | 已有 `pretty` 与 `tabular-nums`，但未启用 `text-autospace`、`text-spacing-trim`、`font-optical-sizing`，标题/正文仍跳用 `400/500/600` | **Linear / Craft** 善用可变字体中间字重（`450 / 510`）与自动中西文间隙，消除硬编码空格与字重突兀感 |
| **AI 流式与命令面板精致度** | `ReasoningBlock`“进行中”仅静态 muted 文案；缺少内联溯源引用胶囊、流式排版容器隔离及 Raycast 级键帽微斜面 | 2025–2026 AI 标杆把推理状态、溯源引用、命令面板和键盘焦点做成**可触碰的精密仪器** |

---

## 二、2025–2026 前沿极简高级感（Quiet Luxury / Craft Software）标杆拆解表

综合对顶流软件与知名 Design Engineer 实践的深度检索，整理核心可复用工艺标杆如下：

| 标杆产品 / 实践者 | 核心审美定位 | 最值得和鸣吸收的高级感工艺 | 参考来源 |
| :--- | :--- | :--- | :--- |
| **Linear** | Quiet Luxury / 精密工程基础设施 | OKLCH 感知中性色阶（避开纯黑 `#000`）；以“表面阶梯（Surface Ladder）+ 1px 发丝边”替代模糊投影；可变字体中间字重（`510`）与负字距标题；单一电压点缀色 | [Linear Aesthetics & OKLCH](https://reseedapp.com) / [Design Systems Collective](https://designsystemscollective.com) |
| **Raycast** | 键盘优先桌面中枢 | `Cmd+K` 零延迟唤起；组合框（Combobox）虚拟焦点高亮条；实体微斜面 `<kbd>` 键帽；“无多余装饰”的密集列表对齐 | [Raycast](https://raycast.com) / [Keyboard-First Patterns](https://techinterview.org) |
| **Zed** | 极致性能与去噪工作台 | Chromeless 无边框呼吸感；超低视觉噪音的面板分割；高帧率渲染下的清晰代码/面板层级 | [Zed Editor](https://zed.dev) |
| **Things 3 / Craft** | 暖纸数字文具感（Digital Paper） | 克制的留白即奢侈品；Craft 把文档视为精致实体纸张，结构化块级排版与恰到好处的内高光 | [Craft](https://craft.do) / [Things 3 Minimalism](https://medium.com) |
| **Arc / Dia** | 环境融合与克制边框 | 无缝标题栏融合内容区；极简垂直导航与低存在感边界，让主内容永远占主导 | [Arc / Dia Browser](https://diabrowser.com) |
| **Claude Desktop / Perplexity / Vercel AI Elements** | AI-Native 可信流式体验 | **Claude**：可折叠推理流 + 实时工具状态卡 + 随时打断；**Perplexity**：内联可悬停溯源引用徽标；**Vercel Elements**：`<Reasoning>` / `<Tool>` / `<MessageResponse>` 防抖流式排版 | [Vercel AI Elements](https://vercel.com) / [AI-Native UX](https://yaroslavboiko.com) |
| **Emil Kowalski** | *Animations on the Web* / *Sonner* / *Vaul* / AI Anti-Slop Skills | 拒绝弹跳花哨动效；`scale(0.97)` 触感回执；Origin-Aware 浮层出现；不该做动画的场景（高频快捷键）坚决 0ms | [emilkowal.ski](https://emilkowal.ski) / [emilkowalski/skills](https://github.com) |
| **Rauno Freiberg** | *Invisible Details of Interaction Design* / *Devouring Details* | **光学对齐（Optical Alignment）**、**同心圆角（Concentric Radius）**、子像素发丝线；让用户“感觉对劲却说不出哪里改了”的隐形细节 | [Devouring Details](https://devouringdetails.com) / [Invisible Details](https://every.to) |
| **Paco Coursey / Jakub Krehel** | 无头组件原语 & *better-interface* | 键盘可达性与美学的无损结合；自动审查数字对齐（`tabular-nums`）、阴影透明度与微对齐缺陷 | [jakub.kr](https://jakub.kr) / [jakubkrehel/skills](https://github.com) |

---

## 三、反廉价感 / Anti-Slop 视觉禁忌清单

任何让 AI 桌面端瞬间暴露“模板味、廉价感”的做法，在和鸣 **Editorial Ink 3.0** 中一律列为红线：

1. **禁止“AI 紫/霓虹蓝渐变”与发光光环**：延续 `isBannedViolet()`，绝不在按钮、徽标、卡片边框或空状态插画中使用紫罗兰/洋红渐变或霓虹外发光。
2. **禁止静止态多层模糊阴影汤（Shadow Soup）**：页面中同时存在多张带 `blur > 12px` 投影的卡片会让宣纸变灰、端砚变糊。卡片分层只靠 **底色阶梯 + 1px 发丝线 + 顶部内高光**。
3. **禁止模态遮罩与常规面板滥用 `backdrop-filter: blur()`**：重度毛玻璃在 Electron Windows 下易引发合成掉帧与文字糊边，仅极轻量的顶部滚动羽化或局部浮标可做微透处理，主遮罩维持纯色 `--scrim`。
4. **禁止默认字重滥用与全大写高字距眉题**：禁止通篇 `font-bold (700)` 抢重心；禁止 `10px–11px` + `uppercase` + `tracking-[0.12em]` 的营销着陆页式眉题（严格守住 `13px` 桌面标签下限）。
5. **禁止“盒中盒中盒”嵌套**：从消息外层到内容/参数最多 **两层容器**（例如 `.ui-stream-fold` 只用 `2px` 左竖线而无底色外框，内部工具卡为唯一一层实线卡）。
6. **禁止同心圆角失调**：外层 `rounded-xl (12px)` 内嵌 `p-3 (12px)` 子块时，子块绝不能同样写 `rounded-xl`，必须按公式收窄，避免“四角鼓包”。
7. **禁止冷暖灰混搭**：宣纸暖纸（`#f7f6f2`）上绝不再出现纯中性冷灰（`#f3f3f3` / `#e5e7eb`）；端砚深底上也禁止混入纯黑 `#000000` 或高亮白字 `#ffffff`。
8. **禁止非等宽动态数字与无规则中英挤排**：Token 数、耗时、金额、进度百分比未设 `tabular-nums` 会导致流式输出时整行左右微颤；中英文数字紧贴不留呼吸缝显得粗糙。
9. **禁止高频快捷键与焦点环加过渡延迟**：`Cmd+K` 打开、键盘 `Tab` 焦点的显示必须 `0ms` 瞬时响应；拖慢焦点反馈会破坏桌面软件的精密手感。
10. **禁止常驻全露的次级操作噪点**：每条会话行、每条消息、每张卡片默认不应常驻 4–5 个灰色小图标按钮，次级动作应随悬停或键盘聚焦温柔现形。

---

## 四、核心视觉工艺武器库（12 项可直接落地的精微工艺）

以下每项工艺均针对和鸣 **宣纸浅色（Light）** 与 **端砚深色（Dark）** 给出精确到 CSS 与 OKLCH 的配方。

---

### 工艺 1：全链路 OKLCH 感知色阶与温差统一（Perceptual Tonal Ladder）

* **原理与高级感来源**：HSL 的亮度在人眼中是非线性的（同等 L 下黄色比蓝色亮得多），而 Hex 硬编码灰阶容易在亮暗切换或跨面板叠加时产生冷暖断层。使用 **OKLCH（Lightness, Chroma, Hue）** 构建中性表面阶梯，让宣纸浅色全系保持微暖宣纸色相（`H ≈ 85°`, `C ≈ 0.008–0.012`），端砚深色全系保持沉稳徽墨青灰（`H ≈ 255°`, `C ≈ 0.008–0.012`），实现“同出一块料”的整体高级感。
* **适用场景**：替代当前 [`index.css`](file:///d:/Heming/packages/web/src/index.css#L217-L227) 中混杂冷灰的 `--subtle-2/3/4`、`--line`、`--muted` 及暗色层级。
* **精确配方（宣纸 & 端砚）**：

```css
:root {
  /* 宣纸浅色：微暖象牙纸调（H=85°），告别 #f3f3f3 / #e6e6e6 冷灰 */
  --ink-oklch: oklch(21.5% 0.006 85);          /* 主墨 #1a1917 质感 */
  --body-oklch: oklch(42% 0.006 85);           /* 正文副墨 */
  --muted-oklch: oklch(54% 0.006 85);          /* 次要信息（WCAG AA 达标） */

  --ground-0: oklch(97.2% 0.007 85);           /* --g-main 宣纸主底 (#f7f6f2 等价温润值) */
  --ground-1: oklch(94.8% 0.009 85);           /* --g-alt 次地面（侧栏/分组底） */
  --ground-2: oklch(99.3% 0.003 85);           /* --surface 卡片/输入壳，比纯白略柔不刺眼 */
  --ground-3: oklch(98.4% 0.005 85);           /* --panel 浮层底 */
  --ground-hover: oklch(93.5% 0.009 85);       /* 列表悬停，统一暖灰不再发冷 */
  --ground-active: oklch(91.5% 0.010 85);      /* 选中/按下态 */
}

[data-theme="dark"] {
  /* 端砚深色：极克制的青墨石调（H=255°），拒绝死黑 #000 与刺眼纯白 #fff */
  --ink-oklch: oklch(95.5% 0.005 255);         /* 温润月白字 */
  --body-oklch: oklch(82% 0.008 255);          /* 正文灰 */
  --muted-oklch: oklch(68% 0.010 255);         /* 辅助文字 */

  --ground-0: oklch(17.8% 0.008 255);          /* --g-main 砚台底 (#111214 等价) */
  --ground-1: oklch(21.2% 0.010 255);          /* --g-alt 侧栏/次地面 */
  --ground-2: oklch(20.2% 0.009 255);          /* --surface 卡片 */
  --ground-3: oklch(23.5% 0.011 255);          /* --panel 浮层，明确高出卡片一档 */
  --ground-hover: oklch(25.2% 0.011 255);
  --ground-active: oklch(28.0% 0.012 255);
}
```

---

### 工艺 2：光学发丝细线与双层方向性内高光（Optical Hairline + Directional Specular Rim）

* **原理与高级感来源**：真实物理材质在顶光源下，只有**顶部边缘**会接住一缕极细的漫反射高光，而四边仅靠低透明度发丝线收边。Linear 与 Apple 在深色卡片上采用 `mask-composite: exclude` 画出**随高度衰减的顶部高光环**；而在宣纸浅色上，纯高光不可见，改为 **极浅暖白顶缘高光 + 极微弱底层接地压线（1px `0 1px 1px`）**，让面板像“薄厚恰当的硬卡纸落在宣纸上”。
* **适用场景**：`.ui-composer-shell`、`.ui-card`、`.ui-select-pop`、`CommandPalette`、模态弹窗。
* **精确配方（宣纸 & 端砚）**：

```css
/* 高 DPI 屏幕光学发丝边变量 */
:root {
  --hairline-w: 1px;
  --rim-specular: linear-gradient(180deg, oklch(100% 0 0 / 0.72) 0%, oklch(100% 0 0 / 0) 45%);
  --card-elevation-light:
    inset 0 1px 0 oklch(100% 0 0 / 0.75),
    0 1px 2px oklch(20% 0.01 85 / 0.04);
}
@media (min-resolution: 2dppx) {
  /* Retina / 高分屏可选用于纯内分割线，外框仍建议 1px 或 0.75px 保证边缘实感 */
  :root { --hairline-subpixel: 0.5px; }
}

[data-theme="dark"] {
  --rim-specular: linear-gradient(
    180deg,
    oklch(100% 0 0 / 0.11) 0%,
    oklch(100% 0 0 / 0.03) 35%,
    oklch(100% 0 0 / 0) 75%
  );
}

/* 核心英雄容器（Composer / CommandPalette / 重点浮层）双层方向性内高光 */
.ui-craft-surface {
  position: relative;
  border: 1px solid var(--c-border);
  box-shadow: var(--card-elevation-light);
}
[data-theme="dark"] .ui-craft-surface {
  box-shadow: 0 16px 36px -18px oklch(0% 0 0 / 0.65);
}
.ui-craft-surface::after {
  content: "";
  position: absolute;
  inset: 0;
  padding: 1px;
  border-radius: inherit;
  background: var(--rim-specular);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;
}
```

---

### 工艺 3：同心圆角几何纪律（Concentric Border Radius）

* **原理与高级感来源**：Rauno Freiberg 在 *Devouring Details* 中强调，当外容器圆角 `R_outer` 与内元素圆角 `R_inner` 相同时，由于内边距 `P` 的存在，四个斜对角距离会变宽，给人“错位/廉价”感。严格遵循 **`R_inner = max(R_outer - P, 4px)`**，边框与内部按钮、选中条才能形成光学同心弧线。
* **适用场景**：`.ui-composer-shell`（外 `20px` + `padding: 10px–12px` → 内部操作区/附件卡用 `8px–10px`）、`CommandPalette`（外 `16px` + `padding: 6px` → 列表选中项用 `10px`）、`.ui-card`（外 `12px` + `padding: 12px/16px` → 内部 `.ui-panel-inset` 应为 `6px` 而非 `12px`）。
* **精确配方**：

```css
/* 同心圆角计算原语（可直接用于容器与直接子块） */
.ui-concentric-outer {
  --r-outer: var(--r-lg); /* 20px */
  --p-outer: 12px;
  border-radius: var(--r-outer);
  padding: var(--p-outer);
}
.ui-concentric-inner {
  /* 自动推导精确同心内圆角：20 - 12 = 8px；若外框 12px 内距 6px → 6px */
  border-radius: max(4px, calc(var(--r-outer) - var(--p-outer)));
}
```

---

### 工艺 4：宣纸 / 端砚超微肌理与色调海拔（Micro-Grain + Tonal Elevation）

* **原理与高级感来源**：纯数字色块在现代高对比广色域屏上常显得“过于光滑像塑料”，且暗色大背景易出现 8-bit 色阶断层（Banding）。在保持三层平涂原则（不加模糊投影）的前提下，给主背景（`--g-main`）铺一层 **静态、无缝平铺、极低不透明度（1.8%–2.8%）的程序化 SVG `feTurbulence` 噪点**，能让界面瞬间拥有宣纸纤维与砚台石纹的触觉呼吸感。
* **性能关键**：绝不在滚动元素上直接挂 live `filter: url(#noise)`（会触发每帧重栅格化），必须**烘焙成静态 `data:image/svg+xml` URI + `200×200` `stitchTiles="stitch"` 平铺**，放在 `body::before` 固定层（`pointer-events: none`），零重排零掉帧。
* **精确配方**：

```css
/* 仅用于主背景的静态微纸纹（宣纸浅色 0.022 / 端砚深色 0.032） */
.ui-paper-grain::before {
  content: "";
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  opacity: 0.022;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  background-repeat: repeat;
  background-size: 180px 180px;
}

[data-theme="dark"] .ui-paper-grain::before {
  opacity: 0.032;
  mix-blend-mode: soft-light;
}
```

---

### 工艺 5：渐进式滚动边缘羽化遮罩（Progressive Scroll Mask via `mask-image`）

* **原理与高级感来源**：普通应用滚动列表或对话流时，文字会被硬生生截断在容器顶部/底部边界，像一把刀切过去。利用 Electron 45（Chromium 134+）原生支持的 **`@property` + `animation-timeline: scroll(self)` + `mask-image`**，可实现**零 JS 监听**的自适应羽化：顶部未滚动时不羽化（首条内容 100% 锐利），一旦向下滚动，顶边自动柔和渐隐进背景，滚到底时底边自动收实。
* **适用场景**：主对话消息滚动容器（`ChatPage`）、侧栏会话列表（`Sidebar`）、`CommandPalette` 结果列表、代码块横向溢出（左右双端羽化）。
* **精确配方**：

```css
@property --mask-top {
  syntax: "<length>";
  inherits: false;
  initial-value: 0px;
}
@property --mask-bottom {
  syntax: "<length>";
  inherits: false;
  initial-value: 20px;
}

.ui-scroll-fade-y {
  overflow-y: auto;
  mask-image: linear-gradient(
    to bottom,
    transparent 0,
    #000 var(--mask-top),
    #000 calc(100% - var(--mask-bottom)),
    transparent 100%
  );
  animation: ui-scroll-mask linear both;
  animation-timeline: scroll(self y);
}

@keyframes ui-scroll-mask {
  0%   { --mask-top: 0px;  --mask-bottom: 20px; }
  4%   { --mask-top: 16px; --mask-bottom: 20px; }
  96%  { --mask-top: 16px; --mask-bottom: 20px; }
  100% { --mask-top: 16px; --mask-bottom: 0px;  }
}

/* 降级兜底：非滚动或不支持 scroll-timeline 时不强行遮挡首行 */
@supports not (animation-timeline: scroll(self y)) {
  .ui-scroll-fade-y {
    mask-image: none;
  }
}
```

---

### 工艺 6：光学排版与中英混排呼吸感（Editorial Hierarchy + `text-autospace`）

* **原理与高级感来源**：界面高级感 60% 来自排版。和鸣已内置可变字体 `Instrument Sans (400–700)` 与 `DM Mono`，但目前全仓只用到 `400 / 500 / 600`。引入 Linear 式的 **中间字重（`450` / `510`）**、Chromium 现代排版属性 **`text-autospace`**（自动在中英/数字间插入 1/4 字距呼吸隙，不再依赖人肉敲空格）与 **`text-spacing-trim`**（挤压连续中文标点空白），配合标题 **`text-wrap: balance`** 与正文 **`text-wrap: pretty`**，能立刻拉出精装出版物般的排版秩序。
* **精确配方**：

```css
/* 1. 全局中英混排自动间距与字体光学尺寸（渐进增强） */
:root {
  font-optical-sizing: auto;
  text-autospace: normal; /* 自动在汉字与拉丁/数字间插入光学隙 */
  text-spacing-trim: trim-start;
  -webkit-font-smoothing: antialiased;
}

/* 2. 编辑部展示标题：平衡换行 + 微负字距 + 中高权重 */
.ui-page-title {
  font-weight: 560; /* 利用 Instrument Sans 可变字重，比 600 更显克制精炼 */
  letter-spacing: -0.018em;
  text-wrap: balance;
}

/* 3. 密集 UI 导航/按钮/卡片标题：使用 Linear 式 510 权威中间字重 */
.ui-section-title,
.ui-btn {
  font-weight: 510;
  letter-spacing: -0.006em;
}

/* 4. 精确数字列与代码参数：等宽数字 + 零字形跳动 */
.ui-numeric,
.ui-traj-duration,
.ui-counter {
  font-variant-numeric: tabular-nums lining-nums;
  font-feature-settings: "tnum" 1, "cv02" 1, "cv03" 1, "cv04" 1, "cv11" 1;
}

/* 5. 对话正文阅读黄金尺度：16px / 1.68 行高，中文与英文混排最优节奏 */
.markdown-body {
  font-size: var(--text-ui-body);
  line-height: 1.68;
  text-wrap: pretty;
  overflow-wrap: break-word;
}
```

---

### 工艺 7：静默态去噪与「悬停现形」克制 Chrome（Quiet Chrome & Hover-Reveal）

* **原理与高级感来源**：工具栏越多，界面越像老式后台管理。和鸣已在列表行实现了 `.ui-reveal` 与 `.ui-row-time`，建议进一步推广为全站 **“静默态去噪法则”**：
  - 消息气泡（`MessageRow`）下方的“复制 / 重新生成 / 引用 / 分支”操作条，在非最后一条消息上默认仅占位透明（`opacity: 0`），**不占位跳动**，随鼠标悬停或键盘 `focus-within` 浮现；
  - 输入区次要工具（附件/语音/参数）在未聚焦且无输入时降低透明度至 `0.72`，`focus-within` 或 `hover` 时拉满到 `1.0`；
  - 侧栏分组分割线平时隐藏，仅在列表滚动或悬停时呈现极轻 hairline。
* **精确配方**：

```css
/* 消息动作条：永远保留最小高度防抖动，静态隐藏、悬停/聚焦现形 */
.ui-msg-actions {
  min-height: 28px;
  display: flex;
  align-items: center;
  gap: 2px;
  opacity: 1;
  transition: opacity var(--m-out) var(--m-ease);
}

@media (hover: hover) and (pointer: fine) {
  .ui-msg-row:not(:last-of-type) .ui-msg-actions {
    opacity: 0;
  }
  .ui-msg-row:hover .ui-msg-actions,
  .ui-msg-row:focus-within .ui-msg-actions {
    opacity: 1;
    transition-duration: var(--m-in);
  }
}
```

---

### 工艺 8：AI 流式内容、思考脉络与溯源引用的杂志级呈现（Editorial AI Stream）

* **原理与高级感来源**：2025–2026 顶流 AI 产品（Claude Desktop / Perplexity / Vercel AI Elements）把 AI 生成的“不确定等待过程”转化为极具秩序感的编辑体验：
  1. **思考扫光（Editorial Shimmer）**：替代呆板的 `...` 或脉冲圆点，用低对比度线性渐变沿文字缓慢扫过（`background-clip: text`），同时严守和鸣的 `.ui-pause` / `prefers-reduced-motion` 规则。
  2. **脉冲脉络线（Living Fold Rail）**：和鸣 [`AgentStreamBubble.tsx`](file:///d:/Heming/packages/web/src/components/AgentStreamBubble.tsx#L278) 的 `.ui-stream-fold` 已有 `2px` 左竖线；当 `streaming === true` 时，竖线用朱砂微混色表达“当下焦点”，结束后悄然退回 `--line` 静默墨线。
  3. **内联溯源胶囊（Provenance Citation Pill）**：借鉴 Perplexity，文档/知识库/网页引用不再渲染成丑陋的裸 URL 或普通蓝字 `[1]`，而是 `18px` 高、圆角 `5px`、带 `tabular-nums` 的精巧石印微胶囊，悬停展示来源摘要卡。
  4. **流式稳定容器（Zero-Jank Streaming）**：给已落定的历史消息加 `content-visibility: auto; contain-intrinsic-size: auto 120px;` 加速长对话渲染，配合 `overflow-anchor: auto` 防止工具块折叠/展开时视口乱跳。
* **精确配方**：

```css
/* 1. 思考中/工具执行中：低噪单色扫光文字（浅/深自适应） */
.ui-thinking-shimmer {
  background: linear-gradient(
    110deg,
    var(--muted) 30%,
    var(--ink) 50%,
    var(--muted) 70%
  );
  background-size: 220% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: ui-text-shimmer 2.4s linear infinite;
}
@keyframes ui-text-shimmer {
  0%   { background-position: 120% 0; }
  100% { background-position: -100% 0; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-thinking-shimmer {
    animation: none;
    background: none;
    color: var(--muted);
  }
}

/* 2. 流式左脉络线（思考完成态退回静默墨线） */
.ui-stream-fold[data-streaming="true"] {
  border-left-color: color-mix(in oklab, var(--heming-accent) 55%, var(--line));
}

/* 3. Perplexity 式内联溯源引用胶囊 */
.ui-cite-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  margin-inline: 2px;
  vertical-align: 1px;
  border-radius: 5px;
  font-family: var(--heming-font-mono);
  font-size: 11px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  background-color: var(--ground-1);
  color: var(--muted);
  border: 1px solid var(--c-border);
  transition: background-color var(--m-in) var(--m-ease), color var(--m-in) var(--m-ease), border-color var(--m-in) var(--m-ease);
}
.ui-cite-pill:hover,
.ui-cite-pill[aria-expanded="true"] {
  background-color: color-mix(in oklab, var(--heming-accent) 12%, var(--surface));
  color: var(--heming-accent);
  border-color: color-mix(in oklab, var(--heming-accent) 35%, transparent);
}
```

---

### 工艺 9：键盘优先、`Cmd+K` 命令面板与键帽微质感（Command Palette & Keycap Craft）

* **原理与高级感来源**：Raycast 与 Linear 之所以让专业用户感到“快且高级”，在于其 `Cmd+K` 面板与 `<kbd>` 键帽有着清晰的实体隐喻：
  - **命令面板居中偏上（`top: 16vh`）**：视线自然落点，配合极清脆的 `1px` 边框 + 顶部高光 + 高密度分组；
  - **虚拟激活条（Active Row Indicator）**：用背景微抬 + 左侧 `2px` 朱砂竖线标明 `aria-activedescendant` 焦点项，比整行高亮大红大黑克制得多；
  - **物理键帽微斜面（Bevel Keycap）**：`<kbd>` 通过底部 `inset 0 -1px 0` 极细压边做出轻微物理键程厚度，不显得干瘪。
* **精确配方**：

```css
/* 实体微斜面键帽（替换或增强现有 Kbd.tsx / .ui-kbd） */
.ui-kbd-craft {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 6px;
  border-radius: 6px;
  font-family: var(--heming-font-mono);
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  color: var(--body);
  background-color: var(--ground-2);
  border: 1px solid var(--c-border);
  box-shadow: inset 0 -1px 0 color-mix(in oklab, var(--ink) 12%, transparent);
}
[data-theme="dark"] .ui-kbd-craft {
  background-color: var(--subtle-3);
  box-shadow:
    inset 0 1px 0 oklch(100% 0 0 / 0.08),
    inset 0 -1px 0 oklch(0% 0 0 / 0.45);
}

/* 命令面板激活行：左侧 2px 朱砂印指示 + 温和底色 */
.ui-palette-item {
  position: relative;
  border-radius: 8px;
}
.ui-palette-item[data-active="true"] {
  background-color: var(--ground-hover);
  color: var(--ink);
}
.ui-palette-item[data-active="true"]::before {
  content: "";
  position: absolute;
  left: 0;
  top: 6px;
  bottom: 6px;
  width: 2px;
  border-radius: 2px;
  background-color: var(--heming-accent);
}
```

---

### 工艺 10：高定语义色预算与 OKLCH 等感知图表色板（High-Couture Semantic & Chart Palette）

* **原理与高级感来源**：目前 [`index.css`](file:///d:/Heming/packages/web/src/index.css#L235-L283) 的 `--danger / --warn / --success / --info` 及 `--chart-1..4` 是各自独立的 sRGB Hex，饱和度参差不齐（例如 `#2f6feb` 与 `#0f9d8a` 的视觉刺眼度不同）。通过 OKLCH **锁定同级色度（Chroma `0.11–0.14`）与等对比度明度（Lightness 浅底 `48%–54%` / 深底 `72%–78%`）**，所有图表与状态标签都会呈现沉稳、不刺眼的高级“矿物质颜料”调性，衬托唯一的朱砂强调色。
* **精确配方**：

```css
:root {
  /* 矿物质低刺眼高定语义色（浅底 L≈48%-52%, C≈0.13-0.16） */
  --seal-oklch: oklch(48% 0.145 27);      /* 朱砂主印（暖红褐） */
  --info-oklch: oklch(50% 0.135 255);     /* 群青蓝 */
  --success-oklch: oklch(48% 0.115 155);  /* 石绿 */
  --warn-oklch: oklch(54% 0.130 68);      /* 雄黄赭 */
  --danger-oklch: oklch(47% 0.165 24);    /* 胭脂警 */

  /* 语义淡底由 color-mix 自动推导，无需手动维护多套 *-soft / *-line Hex */
  --info-soft-oklch: color-mix(in oklch, var(--info-oklch) 9%, var(--ground-2));
  --info-line-oklch: color-mix(in oklch, var(--info-oklch) 24%, transparent);
}

[data-theme="dark"] {
  /* 暗色同步提亮至同感知明度（L≈73%-78%, C≈0.11-0.13），杜绝荧光刺眼 */
  --seal-oklch: oklch(68% 0.135 28);      /* #e0785f 提亮等价，对比度 >=5.8:1 */
  --info-oklch: oklch(74% 0.110 255);
  --success-oklch: oklch(75% 0.115 155);
  --warn-oklch: oklch(78% 0.115 72);
  --danger-oklch: oklch(72% 0.140 24);
}
```

---

### 工艺 11：光学对齐与隐形命中区补偿（Optical Alignment & Invisible Hit Target）

* **原理与高级感来源**：几何居中 ≠ 视觉居中。三角形播放图标（`PlayIcon`）、向右箭头、带徽标圆形按钮若按像素居中，人眼会觉得偏左。此外，和鸣已有 `.ui-hit`（32px 命中区），对于桌面端高频悬浮圆盘按钮（如暂停循环 `.ui-pause`、滚动回底锚点），应统一使用 **`40–44px` 隐形伪元素热区 + 图标视觉重心微移 `0.5px–1px`**。
* **精确配方**：

```css
/* 播放/发送等右向三角形图标的光学重心右移补偿 */
.ui-optical-play > svg {
  transform: translateX(1px);
}

/* 对话底部"回到底部"浮动药丸：视觉小巧 32px，命中区 40px，无模糊脏阴影 */
.ui-scroll-anchor {
  position: relative;
  height: 32px;
  padding-inline: 12px;
  border-radius: 999px;
  background-color: var(--ground-3);
  border: 1px solid var(--c-border);
  box-shadow: 0 4px 12px -4px oklch(0% 0 0 / 0.12), inset 0 1px 0 oklch(100% 0 0 / 0.7);
}
[data-theme="dark"] .ui-scroll-anchor {
  box-shadow: 0 6px 16px -4px oklch(0% 0 0 / 0.5), inset 0 1px 0 oklch(100% 0 0 / 0.08);
}
```

---

### 工艺 12：桌面原生壳层融合与失焦沉静态（Frameless Titlebar & Window Unfocus）

* **原理与高级感来源**：Electron 桌面应用显高级的关键在于**消除“网页套壳感”**。借鉴 Arc / Linear / Zed：
  1. **顶栏无缝融合**：[`TopBar.tsx`](file:///d:/Heming/packages/web/src/components/TopBar.tsx#L66) 当前常驻 `border-b border-line-soft`，当主内容尚未滚动时，一根横贯全屏的顶栏底线会割裂空间。改用 **静态无边 / 滚动后由 `animation-timeline: scroll()` 渐现 1px 发丝边**，顶栏与宣纸/端砚浑然一体。
  2. **窗口失焦沉静态（`window:inactive`）**：桌面窗口切换至后台时（Electron `blur` 给 `document.documentElement` 打 `data-window-focused="false"`），将朱砂主焦点/光标呼吸暂停并把边框/品牌微调降对比 15%，用户能直觉感受到“原生桌面软件的呼吸感”。
* **精确配方**：

```css
/* 后台失焦窗口降噪（避免多个窗口并排时抢夺视觉焦点） */
[data-window-focused="false"] .ui-caret,
[data-window-focused="false"] .ui-chip--live::before {
  animation-play-state: paused;
  opacity: 0.45;
}
[data-window-focused="false"] [data-testid="topbar"] {
  opacity: 0.78;
  transition: opacity var(--m-out) var(--m-ease);
}
```

---

## 五、与和鸣现有 `tokens.ts` / `index.css` 的对齐与增量 Token 建议表

为确保平滑演进且不破坏现有 500+ 处 Tailwind 类名与测试断言，下表列出**建议对齐及增量 Token**（保持 `tokens.ts` 与 `index.css` 双向同源）：

| 类别 | 现有定义（`tokens.ts` / `index.css`） | 建议升级 / 增量 Token | 兼容性与红线说明 |
| :--- | :--- | :--- | :--- |
| **中性表面梯** | `--subtle-2/3/4`（冷灰 Hex）、`--panel` / `--surface` | 新增 `--ground-0..3`、`--ground-hover`、`--ground-active`（OKLCH 宣纸 H=85° / 端砚 H=255°），并让 `--subtle-2/3/4` 映射至新温润梯 | 保持明度对比度不变，消除暖底冷灰混色脏感 |
| **高光与描边** | `--card-top-hi`（亮色 `transparent` / 暗色 `oklch(1 0 0 / 0.06)`）、`--c-border` | 新增 `--rim-specular`（渐变顶部高光）、`--card-elevation-light`、`--hairline-subpixel: 0.5px` | 仅作用于英雄容器与核心浮层，不加全局模糊投影 |
| **纸纹肌理** | 无 | 新增 `--grain-opacity`（浅 `0.022` / 深 `0.032`）及 `.ui-paper-grain`（静态 URI 平铺） | 零 JS、零滤镜重绘，保持三层平涂视觉纯度 |
| **同心圆角** | `--r-sm: 8`, `--r-md: 12`, `--r-lg: 20` | 新增 `--r-outer` / `--p-outer` 上下文约定及 `--r-inner: max(4px, calc(var(--r-outer) - var(--p-outer)))` | 保留 `GEOMETRY` 导出原值，避免破坏现有测试 |
| **滚动羽化** | 仅 `.ui-tab-scroll` 静态 mask | 新增 `@property --mask-top / --mask-bottom` 与 `.ui-scroll-fade-y` | 依赖 Chromium scroll-timeline，附带 `@supports` 降级 |
| **可变字重与混排** | `400 / 500 / 600`、`text-wrap: pretty`、`tabular-nums` | 新增 `--fw-ui-medium: 510`、`--fw-title: 560`、全局 `text-autospace: normal`、`text-spacing-trim: trim-start`、`text-wrap: balance` | 充分利用本地已打包的 `Instrument Sans` 可变字体 |
| **AI 流式与溯源** | `.ui-stream-fold`、`.ui-caret` | 新增 `.ui-thinking-shimmer`、`.ui-cite-pill`、`data-streaming="true"` 脉络着墨态 | 严格受 `prefers-reduced-motion: reduce` 与 `.ui-pause` 管控 |
| **键盘与键帽** | `.ui-kbd`、`:focus-visible` 2px 环 | 新增 `.ui-kbd-craft`（微斜面键帽）、`.ui-palette-item[data-active="true"]` 左侧朱砂标识 | `focus-visible` 延续 `0s` 瞬时显示纪律 |
| **语义与图表色** | `--info / --success / --warn / --danger`（Hex）、`--chart-1..4` | 新增 OKLCH 同感知彩度语义底基（`--*-oklch`），支持 `color-mix(in oklch, ...)` 自动生成 soft/line | 绝不触碰 OKLCH `270°–330°` 紫罗兰禁区 |

---

## 六、分阶段落地优先级建议（不涉及本轮改码，供后续排期）

1. **P0（零结构改动、立竿见影显高级）**：
   - 将 `index.css` 中 `--subtle-2/3/4`、`--line`、`--muted` 收拢到宣纸暖灰 / 端砚青灰 OKLCH 色阶，消除冷暖冲突；
   - 启用全局 `text-autospace: normal`、`text-wrap: balance`（标题）与 `510 / 560` 可变字重；
   - 为 `.ui-composer-shell`、`CommandPalette`、重点卡片加上工艺 2 的双层方向性内高光与工艺 3 的同心圆角修正。
2. **P1（桌面原生感与 AI 流式体验跃迁）**：
   - 在主背景层引入静态 `.ui-paper-grain` 宣纸/端砚微肌理；
   - 为主对话滚动区、侧栏列表与命令面板加上 `scroll(self)` 渐进式边缘羽化遮罩（`.ui-scroll-fade-y`）；
   - 落地 `AgentStreamBubble` / `MessageRow` 的 `.ui-thinking-shimmer`、`.ui-cite-pill` 溯源胶囊与消息操作条“静默隐形 / 悬停现形”。
3. **P2（极致桌面精密感闭环）**：
   - Electron `Titlebar` 无缝融底与后台失焦 `data-window-focused="false"` 沉静态联动；
   - 全站语义色与 `--chart-1..4` / `--heat-0..4` 切换为 OKLCH 等感知亮度矿物质色板。
