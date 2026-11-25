# Agent 1 调研与设计准则精粹（RESEARCH）

> **来源整合**：本文浓缩提炼自 `D:\Heming\docs\UI\01–04`、`docs\levelup\03-dynamic-island-design.md` 与 `docs\creativity\04–06` 中**经今日最新源码对账后仍然有效**的极简审美工艺、动效物理学与防廉价红线。所有已被 Neon 否决或过时冲突的旧提案已剔除。

---

## 一、Editorial Ink 3.0（Quiet Luxury / Craft Software）核心工艺

### 1.1 三层平底色 + OKLCH 感知色阶
- **核心原理**：保持「**三层平底色（Three Flat Grounds）**」：主地面 `--g-main`（宣纸 `#f7f6f2` / 端砚 `#111214`）、次地面 `--g-alt`（`#efede7` / `#1a1c20`）、反相地面 `--g-dark`（`#141517` / `#0b0c0e`）。
- **解决当前冷暖断层**：将原冷灰 `--subtle-2/3/4`（`#f7f7f7`、`#f3f3f3`、`#f0f0f0`）收归到 **OKLCH 统一色相微偏**：
  - **宣纸浅色**：微暖象牙色相 `H ≈ 85°`（`C = 0.006–0.008`），消除暖底叠冷灰带来的脏感；
  - **端砚深色**：微凉青墨石色相 `H ≈ 255°`（`C = 0.007–0.009`），避开死黑 `#000` 与纯白刺眼反差。

### 1.2 光学发丝描边与方向性顶部内高光
- 真实物理纸片与端砚台面在顶光源下仅在**顶部边缘**受光。
- 卡片静止态保持零模糊阴影（`1px` `color-mix(in oklab, var(--ink) 9%/10%, transparent)`）；**仅在英雄浮层、对话框、悬浮输入岛**施以单向顶部内高光 `--shell-top-hi`（浅色 `oklch(1 0 0 / 0.72)` / 暗色 `oklch(1 0 0 / 0.07)`）。

### 1.3 `< 3%` 朱砂印预算与去色块警示
- 朱砂印（`#a63d2e` / `#e0785f`）是整屏最高对比注意力资源，必须留给主发送键、焦点微锚点与 P0 紧急审批，**不得被左侧栏通栏大按钮（如旧版实心「新对话」）消耗**。
- 危险审批（`ToolApprovalModal`）不再整卡铺大红底（`bg-danger-soft`），改用冷静的 `3px` 左侧危险竖条（`border-l-[3px] border-l-danger`）。

### 1.4 现代 CSS 排版微工艺与同心圆角
- **`text-autospace: normal`**：在 Chromium 156 原生自动插入中英文/数字间呼吸缝，告别手工加空格；
- **`font-synthesis-weight: none` + `text-wrap: balance/pretty`**：防止缺字重伪粗体并消除标题孤行；
- **`tabular-nums`**：动态秒表、轮次、百分比数字全量等宽防微颤；
- **同心圆角**：外框 `--r-lg: 20px` 内嵌子块满足 $R_{\text{inner}} = \max(R_{\text{outer}} - P, 4\text{px})$。

---

## 二、Motion 3.0：如墨落纸，收放有度（Ink-on-Paper Physics）

### 2.1 五大物理律
1. **即时响应（Feedback First）**：焦点环与高敏按键（`:focus-visible`、`:focus-within`、`Ctrl+K`）必须 `0ms` 响应。
2. **全程可打断（Interruptible）**：弃用不可逆定时器，使用 CSS `transition` 与先 `cancel()` 再 `animate()` 的 WAAPI 实例，允许用户任意时刻反悔折返。
3. **临界阻尼零果冻**：采用解析求得的阻尼谐振子 `linear()` 曲线（`snappy` $\zeta=1.0$ 零过冲、`smooth` $\zeta=0.96$ `<0.3%` 微收尾、`gentle` $\zeta=0.92$），彻底杜绝弹跳 slop。
4. **高频静默法则（Frequency-Aware）**：
   - 高频（100+ 次/天，焦点/`Ctrl+K`）：`0ms`；
   - 中频（按钮/页签/菜单/轻切页）：`90ms–180ms`（全页 `.ui-page-enter` 仅 `110ms`）；
   - 低频（灵动岛形变/折叠容器）：`220ms–280ms`，且离场恒快于入场（`130ms` vs `180ms`）。
5. **合成层优先与 `prefers-reduced-motion`**：仅动 `transform` / `opacity` / `border-radius`（零 `width`/`filter: blur()` 动效），四级减动效规则确保无障碍下零残余动画。

### 2.2 Electron 45 原生零依赖能力精确分工（Neon 终审定调）
| 原生能力 | 唯一合法应用范围 | 禁止滥用范围 |
| :--- | :--- | :--- |
| **CSS `linear()`** | 全站弹簧时间曲线真源 | 禁止写进 Tailwind `duration-[...]` |
| **`@starting-style` + `allow-discrete`** | `Dialog`、`MenuPopover`、`AccountMenu`、`.island-expanded` | 不用于高频闪烁文字 |
| **`interpolate-size: allow-keywords`** | `.ui-collapsible`（思考块、工具组等平滑折叠） | 不用于破坏 `queryBy*` 卸载断言的组 |
| **WAAPI FLIP（`useFlipMorph`）** | `DynamicIsland` 四态形变与 `TabIndicator` 滑块 | 禁止扩展到整页列表大洗牌 |
| **`animation-timeline: scroll()`** | `.ui-scroll-hairline` 顶栏滚动发丝线 | 禁止挂载 JS `onScroll` 监听做同样事 |

---

## 三、灵动岛 4 态克制准则与双形态协同

1. **四态密度梯**：`Dormant`（静默墨点，不呼吸不发光）→ `Minimal`（28×28 副槽/窄屏锚点）→ `Compact`（28px 双槽胶囊，左状态右单指标）→ `Expanded`（400px 展开详卡）。
2. **反误触铁律**：绝不「悬停即炸开」大卡片；Hover `280ms` 去抖仅微亮 `1px` 描边，展开必须由点击或 P0 跨页审批触发。
3. **双形态互斥**：主窗聚焦看顶栏形态 A；主窗失焦由桌面悬浮窗形态 B 接力（`focusable: false` + 鼠标穿透防死锁）；同一时刻屏幕至多存在一个激活岛。
4. **零糊底纪律**：`.island-body` 内容过渡禁用 `filter: blur(2px)`，保持字体像素在 Windows 125%/150% DPI 下 100% 锐利。

---

## 四、Anti-Slop 视觉红线（10 条禁令速查）

1. **禁** AI 紫/丁香渐变与霓虹光晕（沿用 `isBannedViolet()` OKLCH 270°–330° 拦截）；
2. **禁** 静态卡片多层模糊阴影汤（静止态只用 `1px` 发丝边）；
3. **禁** 模态遮罩/常规面板滥用 `backdrop-filter: blur()` 与文字 `filter: blur()`；
4. **禁** 新增 `font-bold (700)` 与 `10px–11px` `ALL-CAPS` 眉题（守住 `13px` 标签与 `16px` 阅读正文）；
5. **禁** 盒中盒嵌套超过 2 层；
6. **禁** 同心圆角失调；
7. **禁** 宣纸暖底混入冷灰或死黑纯白；
8. **禁** 动态计数不使用 `tabular-nums`；
9. **禁** 焦点环或命令面板加入延迟过渡；
10. **禁** 为低频动作常驻高饱和朱砂按钮或多余Chrome（恪守 `04` 极简宪法「Zero-Chrome」）。
