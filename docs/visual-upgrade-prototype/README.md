# 和鸣 Heming — Editorial Ink 视觉与交互升级原型 (`taste-skill-main` Benchmark)

本目录包含《和鸣 (Heming) 非插件目录视觉与 UI 升级主规范》(`d:\Heming\docs\VISUAL-DESIGN-UPGRADE-SPEC.md`) 对应的**独立可运行交互式视觉原型**，全方位展示从旧版碎片化样式到 **Editorial Ink 2.5（宣纸浅色 / 端砚深色 + 零回弹微交互）** 的升级效果。

---

## 1. 文件清单与职责

| 文件 | 职责说明 |
|---|---|
| `index.html` | 独立可渲染原型入口，包含顶栏全局控制器、Spec Inspector 实时溯源抽屉、4 个核心升级界面及 `ToolApprovalModal` 无障碍审批弹窗。采用经典 `<script src="./app.js" defer></script>`，同时兼容 HTTP 服务与本地 `file://` 直接双击打开（零 CORS / 模块打包依赖）。 |
| `styles.css` | 严格对齐 `taste-skill-main` (`tasteskill 2.5.1`) 的设计令牌体系：三层扁平基底 (`--g-main`、`--g-alt`、`--g-dark`)、宣纸浅色 (`#f7f6f2`/`#1a1a1a`/`#a63d2e`) 与端砚深色 (`#111214`/`#16171a`/`#f2f4f7`/`#e0785f`)、深色卡片 `1px` 顶部内高光、静止态零模糊阴影、`16px` 正文 / `13px` 标签字阶底线、非对称零回弹动效曲线 (`--m-ease: cubic-bezier(.2,.8,.2,1)`) 以及 `1440×900` / `390×844` 零横向溢出响应式布局。 |
| `app.js` | 纯原生无依赖状态机：4 屏视图切换、浅色/深色主题切换、减弱动效 (`data-reduced-motion`) 切换、设计标注模式 (`data-spec-inspector`) 浮动 `UPG-*` 溯源查看器、FLIP 滑动胶囊标签 (`240ms`)、无障碍 Combobox (`role="combobox"`)、高对比度开关 (`.m-switch` 按压 `scaleX(1.22)` 拉伸)、`20×20px` 矢量复选框 (`.m-check`)、分段控制器 (`role="radiogroup"`)、异步代码变更应用状态机 (`.ui-diff__apply`)、`32px` 循环动画暂停圆盘 (`.loop-pause` `44px` 触控热区) 与 `ToolApprovalModal` 弹窗交互。 |
| `README.md` | 原型启动/验证指南与 `data-spec-id="UPG-CHAT-BADGE-001"` 等规范条目映射索引。 |

---

## 2. 启动与渲染预览方式

### 方式一：本地静态 HTTP 服务（推荐）
在 `d:\Heming` 根目录下通过任意静态 HTTP 服务托管 `docs/visual-upgrade-prototype`：

```bash
npx serve d:\Heming\docs\visual-upgrade-prototype
```

### 方式二：直接通过浏览器打开 `file://`
所有 SVG 品牌图标、矢量 Lucide 图标、CSS 令牌与交互脚本均已内联或采用经典相对路径加载，无任何外部 CDN 请求或 ES Module `file://` 跨域限制，可直接双击 `d:\Heming\docs\visual-upgrade-prototype\index.html` 在 Chrome / Edge 中运行。

---

## 3. 四大关键界面与核心交互验证点

1. **Screen 01 — 会话工作台 (`[data-screen="workspace"]`)**
   - **真实全彩品牌铭牌 (`.ic-tile`)**：替代单色首字母圆圈 (`UPG-CORE-BADGE-002`, `UPG-MODEL-BADGE-001`)，在深色模式下自带 `94%` 浅色保护底板。
   - **智能体星芒圆盘与流式进度**：`24×24px` `.ui-agent` 墨色星芒标识 (`UPG-CHAT-BADGE-001`)、`.ui-chip--live` 呼吸状态胶囊 (`UPG-CHAT-BADGE-002`) 与 GPU `transform: scaleX()` 零重排进度条 (`UPG-CHAT-MOTION-001`)。
   - **宣纸/端砚自适应 `ChatChart`**：彻底消除硬编码 `#F0EFEB` 奶油底色与禁用字体 `Inter` (`UPG-CHAT-DESIGN-001`)。
   - **异步代码应用按钮 (`.ui-diff__apply`)**：点击触发 `idle` -> `is-wait` (`12px` `.ui-spin` 旋转环) -> `is-done` (`✓ 已应用变更` 翠绿完成态)，零布局抖动 (`UPG-CHAT-BUTTON-001`, `UPG-CHAT-MOTION-005`)。
   - **无障碍 `ToolApprovalModal`**：点击「工具审批弹窗 (HITL)」按钮打开 `role="dialog"` / `aria-modal="true"` 弹窗，采用纯色扁平 `--scrim`（零 `backdrop-filter`），支持按钮与 `Escape` 键关闭 (`UPG-CHAT-DESIGN-003`, `UPG-CORE-DESIGN-005`, `UPG-CORE-MOTION-002`, `UPG-CORE-BUTTON-002`)。

2. **Screen 02 — 模型与网关路由中心 (`[data-screen="models"]`)**
   - **FLIP 滑动胶囊标签 (`role="tablist"`)**：`.m-tab-ind` 在 `240ms cubic-bezier(.65,0,.35,1)` 下平滑滑行 (`UPG-CORE-SELECT-004`, `UPG-CORE-MOTION-004`, `UPG-MODEL-SELECT-003`)。
   - **自定义无障碍 Combobox (`role="combobox"`)**：`44px` 标准高度、`0s` 瞬时朱砂焦点环 (`2px solid var(--action)` + `4px` `20%` 柔光)、下拉列表项左侧 `2px` 朱砂选中竖条 (`UPG-CORE-SELECT-001`, `UPG-MODEL-SELECT-001`)。
   - **`ModelTraceView` 拓扑流与 `.loop-pause` 暂停圆盘**：`Client -> Magpie 网关 -> 主模型 / 热备模型` 连续 SVG 数据包动画，右上角配备实心 `32px` `.loop-pause` 暂停圆盘（`inset: -6px` 扩展至 `44×44px` 触控热区），点击切换 `aria-pressed="true|false"` 并暂停/恢复 SVG 动画 (`UPG-MODEL-MOTION-001`, `UPG-MODEL-DESIGN-004`, `UPG-MODEL-BADGE-003`)。
   - **配额水位与供应商卡片**：`1px` 墨线描边、静止零阴影、悬停 `-2px` 抬升、`transform: scaleX()` 配额条与 `tabular-nums` 指标 (`UPG-MODEL-DESIGN-001`, `UPG-MODEL-MOTION-005`, `UPG-MODEL-BUTTON-003`)。

3. **Screen 03 — 团队协作看板与知识库 (`[data-screen="team"]`)**
   - **显式三态分段状态选择器 (`role="radiogroup"`)**：替代任务卡片上的盲点循环按钮，直接点击切换「待办 / 进行中 / 已完成」并实时联动顶部完成计数 (`UPG-TEAM-SELECT-001`, `UPG-TEAM-BADGE-001`, `UPG-TEAM-BUTTON-001`, `UPG-TEAM-DESIGN-001`)。
   - **高对比度开关 (`.m-switch`)**：`40×24px` 胶囊开关，关态轨道对比度 `>=3.3:1`，按压时滑块执行 `scaleX(1.22)` 触感拉伸 (`UPG-CORE-SELECT-002`, `UPG-CORE-MOTION-003`, `UPG-TEAM-SELECT-002`)。
   - **矢量复选框 (`.m-check`) 与旋转目录树**：`20×20px` 复选框勾号从 `scale(0.7)` 过渡至 `scale(1)` (`UPG-KNOW-SELECT-002`)，目录树 Lucide 箭头点击平滑旋转 `rotate(90deg)` (`UPG-KNOW-BADGE-001`, `UPG-KNOW-MOTION-001`, `UPG-KNOW-MOTION-003`, `UPG-KNOW-SELECT-003`, `UPG-KNOW-DESIGN-003`, `UPG-PLG-BADGE-001`)。

4. **Screen 04 — 随手问、桌面壳层与安装器微交互 (`[data-screen="micro"]`)**
   - **`QuickAsk` 桌面随手问浮窗**：告别旧版 `#f6f7f9`/`#2563eb` 冷灰蓝、`10px` 徽标与 `23px` 微型按钮，升级为宣纸/端砚双主题、`13px` `.ui-kbd` 立体键帽与 `36px` `.btn--sm` 操作按钮 (`UPG-DESK-DESIGN-001`, `UPG-DESK-BADGE-001`, `UPG-DESK-BUTTON-001`, `UPG-DESK-MOTION-001`, `UPG-DESK-SELECT-001`)。
   - **`Setup` 安装器与 `UpdateMotion` 零过冲落印**：采用 `transform: scaleX()` 进度条与 `240ms --m-ease-enter` 沉稳朱砂落印，消除旧版 `width/left` 重排与弹跳过冲 (`UPG-SETUP-MOTION-001`, `UPG-SETUP-BADGE-001`, `UPG-SETUP-SELECT-001`, `UPG-SETUP-BUTTON-001`, `UPG-SETUP-DESIGN-001`, `UPG-SET-BADGE-004`, `UPG-SET-MOTION-002`, `UPG-SET-MOTION-003`)。
   - **`InfoHub` 资讯中枢与 `Splash` 琵琶画境**：采用 `13px` `.ui-chip--info` (`#2f6feb`) 语义标签与两层扁平资讯卡片，淘汰 `9px` 徽标、`#2f6fed` 退役色与 HTML4 `<table bgcolor>` 布局 (`UPG-INFO-BADGE-001`, `UPG-INFO-MOTION-001`, `UPG-INFO-SELECT-001`, `UPG-INFO-BUTTON-001`, `UPG-INFO-DESIGN-001`, `UPG-SPLASH-BADGE-001`, `UPG-SPLASH-MOTION-001`, `UPG-SPLASH-SELECT-001`, `UPG-SPLASH-BUTTON-001`, `UPG-SPLASH-DESIGN-001`)。

---

## 4. 原型内嵌 `data-spec-id` 覆盖索引（共 60 项真实 `UPG-*` 标识，覆盖全部 5 大类别与全部 11 个分片前缀）

- **UI 标志 (`BADGE`)**：`UPG-CORE-BADGE-001`, `UPG-CORE-BADGE-002`, `UPG-CORE-BADGE-003`, `UPG-CORE-BADGE-004`, `UPG-CORE-BADGE-005`, `UPG-SET-BADGE-004`, `UPG-CHAT-BADGE-001`, `UPG-CHAT-BADGE-002`, `UPG-CHAT-BADGE-003`, `UPG-CHAT-BADGE-005`, `UPG-MODEL-BADGE-001`, `UPG-MODEL-BADGE-002`, `UPG-MODEL-BADGE-003`, `UPG-KNOW-BADGE-001`, `UPG-PLG-BADGE-001`, `UPG-TEAM-BADGE-001`, `UPG-DESK-BADGE-001`, `UPG-SETUP-BADGE-001`, `UPG-INFO-BADGE-001`, `UPG-SPLASH-BADGE-001`
- **动画效果 (`MOTION`)**：`UPG-CORE-MOTION-001`, `UPG-CORE-MOTION-002`, `UPG-CORE-MOTION-003`, `UPG-CORE-MOTION-004`, `UPG-SET-MOTION-002`, `UPG-SET-MOTION-003`, `UPG-CHAT-MOTION-001`, `UPG-CHAT-MOTION-005`, `UPG-MODEL-MOTION-001`, `UPG-MODEL-MOTION-005`, `UPG-KNOW-MOTION-001`, `UPG-KNOW-MOTION-003`, `UPG-DESK-MOTION-001`, `UPG-SETUP-MOTION-001`, `UPG-INFO-MOTION-001`, `UPG-SPLASH-MOTION-001`
- **选择选项 (`SELECT`)**：`UPG-CORE-SELECT-001`, `UPG-CORE-SELECT-002`, `UPG-CORE-SELECT-004`, `UPG-CORE-SELECT-005`, `UPG-MODEL-SELECT-001`, `UPG-MODEL-SELECT-003`, `UPG-KNOW-SELECT-002`, `UPG-KNOW-SELECT-003`, `UPG-TEAM-SELECT-001`, `UPG-TEAM-SELECT-002`, `UPG-DESK-SELECT-001`, `UPG-SETUP-SELECT-001`, `UPG-INFO-SELECT-001`, `UPG-SPLASH-SELECT-001`
- **老式按钮 (`BUTTON`)**：`UPG-CORE-BUTTON-001`, `UPG-CORE-BUTTON-002`, `UPG-CORE-BUTTON-003`, `UPG-CORE-BUTTON-004`, `UPG-CHAT-BUTTON-001`, `UPG-CHAT-BUTTON-004`, `UPG-MODEL-BUTTON-003`, `UPG-TEAM-BUTTON-001`, `UPG-DESK-BUTTON-001`, `UPG-SETUP-BUTTON-001`, `UPG-INFO-BUTTON-001`, `UPG-SPLASH-BUTTON-001`
- **UI 设计 (`DESIGN`)**：`UPG-CORE-DESIGN-001`, `UPG-CORE-DESIGN-004`, `UPG-CORE-DESIGN-005`, `UPG-CHAT-DESIGN-001`, `UPG-CHAT-DESIGN-002`, `UPG-CHAT-DESIGN-003`, `UPG-CHAT-DESIGN-004`, `UPG-MODEL-DESIGN-001`, `UPG-MODEL-DESIGN-004`, `UPG-KNOW-DESIGN-003`, `UPG-TEAM-DESIGN-001`, `UPG-DESK-DESIGN-001`, `UPG-SETUP-DESIGN-001`, `UPG-INFO-DESIGN-001`, `UPG-SPLASH-DESIGN-001`
