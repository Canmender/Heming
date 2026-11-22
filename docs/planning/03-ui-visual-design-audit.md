# 03. UI 设计与美术视觉现状审计及统一方案（R3）

> **调研基线**：`和鸣 (Heming)` 版本 `d.413.4.198.14` · Commit `20ea72d1` · 调研日期 `2026-11-22`  
> **关联文档**：[总览导航](./README.md) · [架构与性能分析](./01-architecture-and-performance.md) · [功能与竞品分析](./02-features-ux-and-market-benchmark.md) · [路线图与需求规格](./04-roadmap-and-requirements.md) · [智能体提示词与操作手册](./05-agent-prompts-and-handoff-guide.md)

---

## 一、全仓 UI 与视觉资产盘点

和鸣在不同子包中沉淀了非常完整的工程化设计基础，但也存在跨包视觉语言分裂与暗色模式/交互边界失守的问题。

| 所属包 | 核心文件与资产路径 | 视觉体系 / 技术栈 | 关键位置 / 规模依据 |
|---|---|---|---|
| **Web 令牌与配置** | `packages/web/tailwind.config.js` | Tailwind v4 (`@config`) + 语义颜色映射 | L1–84（45 个颜色令牌、`chat-gutter`、2 级阴影 `card`/`float`） |
| **Web 全局 CSS 与基元** | `packages/web/src/index.css` | `@import "tailwindcss"`, `@theme`, `@layer base/components`, `[data-theme="dark"]` | L1–1224（10 档字号、3 档动效、`.ui-*`/`.plugin-*`/`.rta-*` 基元、`--shadow-overlay` L263） |
| **Web 本地字体资产** | `packages/web/src/assets/fonts/` | `instrument-sans-latin.woff2` (30KB), `dm-mono-400-latin.woff2` (14.8KB), `dm-mono-500-latin.woff2` (15KB) | `index.css:23-52`（仅覆盖拉丁字符集，CJK 回落系统字体） |
| **Web 主题与亮度算法** | `packages/web/src/lib/theme.ts` | `light/dark/system` + WCAG `readableOn` + 6 个预设 Accent | L11–244（浅色默认 `#1a1a1a`，暗色默认 `#e8eaed`） |
| **Web 图标与品牌字样** | `packages/web/src/components/icons.tsx`<br>`Wordmark.tsx` · `WordmarkWrite.tsx` | 线性 SVG（`24×24`, `strokeWidth` 1.5/1.75）+ 手写 `"Heming"` 笔画 SVG | `icons.tsx:1-424`（40+ 图标）；`Wordmark.tsx:1-39`；`WordmarkWrite.tsx:1-185` |
| **Web 外壳与导航** | `App.tsx` · `TopBar.tsx` · `Sidebar.tsx` · `SidebarNav.tsx` · `ConversationRail.tsx` | 40px 顶栏 + 268px 常驻不可折叠侧栏 + 路由懒加载 | `App.tsx:1-609`, `TopBar.tsx:17-69`, `SidebarNav.tsx:26-78`, `ConversationRail.tsx:670-885` |
| **Web 布局与 UI 基元** | `layout/PageShell.tsx` · `layout/PageTabs.tsx` · `ui/{Button,IconButton,Dialog,EmptyState,ErrorState,Field,Skeleton,Stat,Switch,SectionCard,ListRow,Kbd,AsyncBoundary}.tsx` | `PageShell` 6 档宽度（full/wide 1200/readable 960/form 760/prose 680/narrow 720）+ 下划线页签 | `PageShell.tsx:29-134`, `PageTabs.tsx:56-89`, `ui/*` |
| **设计自动化守卫** | `packages/web/src/lib/designScales.test.ts`<br>`scripts/design-audit.mjs` | Vitest 静态正则守卫 + Headless Chrome CDP 运行时审计（对比度/命中区≥32px/溢出） | `designScales.test.ts:1-233`, `design-audit.mjs:51-93`；`.taste-skill/final-audit.json` (`2026-11-20`, 0 failures) |
| **Desktop 原生壳** | `packages/desktop/title-bar.js` · `splash.html` · `main.js` | `titleBarStyle: "hidden"` + `titleBarOverlay` (40px) + 启动窗 | `title-bar.js:14-45`, `splash.html:6-50`, `main.js:771` |
| **Windows 安装器 UI** | `packages/setup/renderer/index.html` · `styles.css` | 900×620 无边框「纸面、墨线、朱砂印」独立 HTML/CSS 界面（宋体展示字 + `#f5f2ea` 米纸底 + `#a63d2e` 朱砂印） | `index.html:1-132`, `styles.css:1-560` |
| **桌宠桌面小组件** | `plugin-kit/plugins/pet-widget/src/components/pet/PetWindow.tsx` | PixiJS + Live2D Cubism (`Hiyori` 模型 `moc3` + 10 组动作 + 2048px 贴图) | `PetWindow.tsx:60-250`, `public/pet/Hiyori/*` |
| **信息中枢独立 GUI** | `packages/infohub/infohub/ui/theme.py` · `main_window.py` | PySide6 QSS 主题（`#2f6fed` 通用亮蓝 + `#ffffff` 纯白背景 + 7px 圆角） | `theme.py:1-42`, `main_window.py:1-150` |

> **关键洞察**：尽管已有 `designScales.test.ts` 与 `design-audit.mjs`，但它们只检查「默认浅/深色首屏节点数值」，**不检查**：(a) 点击弹窗/浮层展开后的视口边界；(b) 动态生成的 Shiki HTML 与 CodeMirror 语法主题；(c) Tailwind v4 自定义类名拼写是否真实生成 CSS；(d) 鼠标导航闭环与窄窗栏宽挤压。

---

## 二、P0 破坏性视觉与暗色可读性缺陷（高危）

### P0-1：`NotificationCenter` 通知浮层飞出视口上方与右侧（`REQ-001`）
- **位置**：`packages/web/src/components/TopBar.tsx:52-65` 与 `packages/web/src/components/NotificationCenter.tsx:140, 194`
- **现象与根因**：`NotificationCenter` 已迁移至顶栏右上角 `topbar-actions`（`h-10`，y=0~40px），但 `#notification-center-panel` 仍沿用旧版侧栏左下角定位类 `className="absolute bottom-0 left-full z-40 ml-2 ... w-[320px] ..."`（`NotificationCenter.tsx:194`）。`left-full` 把 320px 浮层推向视口右外侧，`bottom-0` 把面板推向视口顶边之上，导致点击铃铛后浮层完全不可见。

### P0-2：暗色模式下 Shiki 代码块与 CodeMirror 编辑器文字不可读（`REQ-002`）
- **位置**：
  1. `packages/web/src/lib/markdown/highlight.ts:39, 61-62, 131` & `packages/web/src/components/MarkdownMessage.tsx:43-66, 101, 116`
  2. `packages/web/src/components/knowledge/editorCodeMirror.ts:43-44, 79`
- **现象与根因**：
  - `highlight.ts:39` 仅导入并写死 `const THEME_NAME = "github-light"`；暗色模式下代码块容器是 `bg-subtle-2`（`#1b1c20`）且强制 `[&_pre]:!bg-transparent`，结果浅色高亮的深灰/深蓝字符直接画在近黑底色上（对比度 < 1.5:1）。
  - `editorCodeMirror.ts:79` 使用内置亮色 `defaultHighlightStyle` 搭配暗色 `--surface: #16171a`（L38），且第 43–44 行硬编码系统等宽字体栈，未引用 `var(--heming-font-mono)`，丢失 `DM Mono` 与 `Sarasa Mono SC` 排版。

### P0-3：全仓 7 处 `text-white` 在暗色模式下对比度崩塌（`REQ-003`）
- **位置与实测对比度**：
  - `NotificationCenter.tsx:153, 173, 241`、`TeamBoardPage.tsx:159, 173`、`WikiPanel.tsx:222`：使用 `bg-ink text-white`；在 `[data-theme="dark"]` 下 `--heming-accent` 反转为浅灰 `#e8eaed`，白字配浅灰对比度仅 **~1.2:1**（应改用 `text-accent-on`）。
  - `ChatPage.tsx:6181`：`my-task-badge` 使用 `bg-danger ... text-white`；暗色下 `--danger` 为 `#ff8a80`（浅珊瑚红），对比度约 **2.3:1**（应改用 `text-danger-on`）。
  - `packages/web/src/components/model/Avatar.tsx:26`、`ModelTraceView.tsx:338, 399, 455`、`ModelUsageView.tsx:74`：在暗色高亮后的 `--avatar-3: #3fbfa9`、`--avatar-4: #e8a33d`、`--avatar-5: #4fd8c0`（`index.css:338-343`）上仍写死 `text-white`，实测对比度仅 **1.75:1 – 2.25:1**。

### P0-4：失效的 Tailwind 类名、不存在的 CSS 变量与 `TextAreaField` 被压扁（`REQ-004`）
1. **死类 `bg-subtle-1`**（`index.css:200-203` 与 `tailwind.config.js:25-28` 仅定义 `subtle`/`subtle-2`/`subtle-3`/`subtle-4`）：出现在 `components/chat/TrajectoryView.tsx:41, 248, 425, 437, 478, 519`、`components/chat/ContextView.tsx:411`、`ContextSettingsCard.tsx:75`、`RoundLimitHint.tsx:36`、`TodoPanel.tsx:47`。
2. **死类 `text-heming-accent`**（`tailwind.config.js:42` 真实键为 `accent` 即 `text-accent`）：出现在 `ChatPage.tsx:7308`（Plan 模式失去强调色）、`PlanReadyBar.tsx:27`、`RunningTurnBadge.tsx:22`。
3. **不存在的变量 `--heming-warn` 与 `--heming-line-soft`**：`components/chat/ContextView.tsx:108, 111` 引用了这两个无效名，导致上下文进度环永远回退至硬编码亮色 `#d97706` / `#e5e7eb`，暗色下圆环底轨发白。
4. **`TextAreaField` 被压成单行高**：`components/ui/Field.tsx:95-102` 将 `.ui-input` 挂在 `<textarea rows={rows}>` 上，而 `index.css:729` 的 `.ui-input` 固定 `h-8`（32px），导致所有多行文本域被强制压扁。

### P0-5：桌面端原生标题栏与开屏动画暗色失配（`REQ-005`）
- `packages/desktop/title-bar.js:16-20` 写死 `TITLE_BAR_COLOR = "#fafafa"`、`TITLE_BAR_SYMBOL_COLOR = "#666666"`、`WINDOW_BACKGROUND = "#fafafa"`，暗色模式下窗口右上角原生最小化/最大化/关闭按钮区仍是一块亮灰补丁，且冷启动闪白。
- `packages/desktop/splash.html:10, 23, 33, 41` 写死 `background: #ffffff` 与 `#1a1a1a` 墨线粒子；`WordmarkWrite.tsx:96` 写死 `stroke: #1a1a1a`（暗色预览不可见）；`BootWave.tsx:119` 波前光晕写死 `rgba(0,0,0,0.10)`。

---

## 三、P1 信息架构、窄窗布局、文案与一致性缺陷

### P1-1：Shell 缺少鼠标返回「主页」入口 & 顶栏接缝（`REQ-006`）
- `SidebarNav.tsx:26-31` 仅列 `插件 / 团队 / 模型 / 知识库` 四项，`TopBar.tsx:50` 的 `<Wordmark width={78} />` 是不可点击的纯 `<svg>` 且位于 `-webkit-app-region: drag` 拖拽区内。鼠标切出主页后无法直接点回，只能靠 `Alt+1` 或 `Ctrl+K`。
- `TopBar.tsx:37-38` 用 `bg-surface`（`#ffffff`），而 `ConversationRail.tsx:671` 与 `title-bar.js:16` 用 `#fafafa`，导致桌面端顶栏右侧控件与左侧主体出现一道明暗色差接缝。

### P1-2：会话空态双重按钮冗余 & 阻断即开即聊（`REQ-006`）
- `ConversationRail.tsx:636-649, 722-736` 无会话时在侧栏上下紧挨着渲染两个相同功能的黑底 `primary` 按钮（`+ 新对话` 与 `新建会话`）。
- `AssistantPage.tsx:57-75` 在未选中会话时展示孤立的 `<EmptyState title="开始新会话" />`，屏蔽了已实现好的 `ChatEmptyState.tsx` 与底部输入框（见 `.taste-skill/final-shots/chat-light.png` 大面积留白问题）。

### P1-3：1024px 窄窗下「知识库」四栏挤压与页头溢出（`REQ-019`）
- `KnowledgePage.tsx:780-881` 页头 `actions` 堆叠 11 个控件，在 `1024px` 视口下直接折行。
- 不可折叠的 `Sidebar`（268px）+ 知识库 `FileTree`（248px）+ 中栏编辑区 + `BacklinkPane`（264px）在 1024px 下并排挤压，留给中栏编辑器的宽度仅剩 **~244px**（`1024 - 268 - 248 - 264`），比手机竖屏还窄；右栏无选中文件时（`KnowledgePage.tsx:1251`）仅剩一行无交互文本 `反链 · 出链 · 未解析链接 · 大纲 · 属性`。

### P1-4：局部原语混用、隐藏小命中区与 AI 紫泄漏（`REQ-022`、`REQ-026`）
- **头像组件三分天下**：`components/Avatar.tsx`（灰底）、`components/model/Avatar.tsx`（彩色 `text-white`）、`ModelTraceView.tsx` / `ModelUsageView.tsx` 各自内联 `Avatar()`。
- **原生字符充当图标**：`ChatPage.tsx:7250-7254, 7284, 7310, 7326` 混用 Unicode 字符 `⚠ / ⛨ / ▾ / ✓ / ◉ / ○`，在 Windows 触发系统符号字体回落，与 `icons.tsx` 1.5–1.75px 线性 SVG 基线不齐；且 `ChatPage.tsx:7048` 拖动手柄设为 `opacity-0 hover:opacity-100`，平时不可见。
- **弹窗与阴影绕过统一令牌**：`packages/web/src/components/skills/SkillHubPanel.tsx:354-380, 612` 未复用 `ui/Dialog.tsx`，用裸 `shadow-xl` 且第 360 行缺 `border border-line`；`ConversationRail.tsx:742`（`shadow-lg`）、`SlashCommandMenu.tsx:24`（`shadow-sm`）、`CommandPalette.tsx:583` 与 `ChatPage.tsx:6787`（任意 `shadow-[...]`）绕过了 `--shadow-overlay`。
- **小命中区漏网**：`ConversationRail.tsx:507, 619`（会话行 `⋯` ≈22px、组头 `+` 24px）、`KnowledgePage.tsx:1079`（关闭标签 24×20px）、`SkillHubPanel.tsx:378`（关闭按钮 `p-1`）均小于 32px 且未挂 `.ui-hit`。
- **图谱违反去 AI 紫与字号守卫**：`packages/web/src/components/WikiGraphView.tsx:38-44` 的 `KIND_COLOR` 硬编码 `#8b5cf6`（违背 `index.css:235` 去 AI 紫规范），L336-337 节点标签用 `fontSize={9.5}`、`fontWeight={700}`（违背 12px 下限与 ≤600 字重）。
- **静态守卫盲区**：`designScales.test.ts` 未扫描 `index.css`，导致 `index.css:840` `.ui-table th` 残留 `text-[11px]`、L729/860/877 残留 `text-[13px]`。

---

## 四、P2 美术视觉评估与「和鸣编辑部美学」跨包统一方向

### 4.1 三端视觉割裂诊断
目前仓库同时存在**三套互不关联的视觉语言**：
1. **`packages/setup`（安装器）**：采用 `#f5f2ea` 米纸暖底、细墨线分割、宋体展示字与 `#a63d2e` **朱砂印章**点睛，具备极具辨识度的东方编辑部人文质感。
2. **`packages/web`（主工作台）**：退化为 `#ffffff / #fafafa / #fcfcfc` 无色差冷白灰，唯一保留的编辑部铜色 `--editorial-rule: #9a5a33` 仅偶见于 `.ui-stat-label`（`index.css:1163`）；同时 `PluginsPage` 7 个圆角线框盒子堆叠、`SettingsPage` 760px 表单在 1440px 宽屏右侧留出 60% 大空白，呈现普通后台管理系统观感。
3. **`packages/infohub`（Python PySide6 GUI）**：使用通用 SaaS 亮蓝 `#2f6fed` + 纯白 `#ffffff`（`infohub/ui/theme.py:1-42`），与主端和安装器完全割裂。

### 4.2 品牌美学统一与空间重构蓝图（对应 `REQ-026`）

1. **「和鸣暖纸朱砂编辑部美学（Warm Ink-on-Paper）」跨包融合**：
   - **Web 暖纸表面阶梯**：将浅色模式 `--subtle`（`#fafafa` → `#f7f6f2`）、`--panel`（`#fcfcfc` → `#fbfaf7`）微调为极克制的温润暖纸色阶（保持 `--surface: #ffffff` 阅读对比度，暗色延续 `#16171a / #1b1c20` 沉稳炭墨），消除安装器到主端的冷暖断层。
   - **双点睛色收敛**：日常数据线与引用标保留编辑部铜色 `--editorial-rule: #9a5a33`；在品牌锚点（登录印章、启动标、`Wordmark` 印记、关键状态徽记）引入安装器同源朱砂印色 `--seal: #a63d2e`（暗色适配提亮对比），建立跨端统一识别符号。
   - **拉齐 InfoHub GUI 主题**：更新 `packages/infohub/infohub/ui/theme.py` 将 `#2f6fed` 替换为主端同源墨黑/暖纸/铜朱砂令牌。
   - **展示字体层级**：在 `HomePage` 问候语与 `LoginPage` 标题引入与 `packages/setup` 同源的宋体/衬线展示字回落，拉开首屏人文温度。
2. **De-boxing 降框与设置/知识库空间重构**：
   - `PluginsPage.tsx:561-717` 减少「框套框」：顶部操作栏与搜索栏改用 `border-b border-line-soft` 细线分隔，让插件卡片成为唯一圆角边框容器。
   - `SettingsPage.tsx:225-278` 在宽屏（≥1200px）升级为「左栏分类目录（带即时搜索）+ 右栏表单（760px）+ 语义预览说明」结构，消除右侧 60% 空置并解决二级 Tab 与卡片标题复读；同步在「外观」页补齐 `BootWave.tsx:37` 预留的「启动动画与启动音效（`BOOT_SOUND_KEY`）」开关。
   - 清理 `WikiGraphView.tsx` 的 `#8b5cf6` AI 紫为 `--chart-1..4` 令牌；将 `designScales.test.ts` 扩展覆盖 `index.css`（消除 `11px`/`13px` 残留）及无效类名检测。
