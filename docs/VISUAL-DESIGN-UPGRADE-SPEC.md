# 和鸣系统（Heming）全量美术设计视觉效果升级规范总文档
**Master Visual Design & UI Upgrade Specification (`d:\Heming`)**

- **基准参考项目（Reference Benchmark）**：`D:\testprogram\taste-skill-main`（`tasteskill 2.5.1` — Editorial Ink / Anti-Slop Design System）
- **目标工作区（Target Workspace）**：`d:\Heming`（全量非插件代码；已严格识别并排除全部插件目录）
- **配套交互与视觉原型（Interactive Prototype）**：`d:\Heming\docs\visual-upgrade-prototype\`（`index.html`, `styles.css`, `app.js`, `README.md`）
- **升级条目总量（Total Upgrade Entries）**：**312 项**（M1 Shards 1–3 共 **200 项** + M2 Shards 4–6 共 **112 项**），100% 绑定真实源码路径、组件/符号与精确行范围（`L<start>-L<end>`）
- **五大核心升级类别（Five Required Categories）**：
  1. **UI 标志（`BADGE` — 63 项）**：图标体系、品牌全彩标识与保护底板（`.ic-tile`）、状态标签（`.ui-chip` `22px/6px`）、印章（`--seal`）、键帽（`.ui-kbd`）、智能体火花标识（`.ui-agent`）
  2. **动画效果（`MOTION` — 53 项）**：零回弹物理缓动（`--m-ease: cubic-bezier(.2,.8,.2,1)`）、不对称进出时长（`150ms` in / `120ms` out / `90ms` press / `240ms` FLIP）、仅合成层属性（禁 `width/height/left/top` 布局抖动）、`>5s` 循环必配 `.loop-pause` 暂停圆盘、`prefers-reduced-motion: reduce` 完整降级
  3. **选择选项（`SELECT` — 56 项）**：原生 `<select>` / `<input type="checkbox|radio">` 全面升级为定制无障碍原语（`Select` / `Combobox`、`.m-switch` `40×24px` 高对比轨道与按压拉伸、`.m-check` `20×20px` 矢量绘制勾选、`SegmentedControl`、FLIP 滑动指示器 Tabs `.m-tab-ind`）
  4. **老式按钮（`BUTTON` — 58 项）**：告别 `opacity: 0.88` 灰雾悬停、`23–28px` 微型裸按钮与失序幽灵按钮堆叠；统一为 Editorial Ink 现代按钮体系（桌面紧凑 `36px` / 标准 `44px`、`color-mix` 色彩加深、`-1px` 悬停微抬、`90ms` `translateY(1px) scale(.985)` 按压下沉、`.ui-diff__apply` 异步状态机、`0s` 瞬时焦点环）
  5. **UI 设计（`DESIGN` — 82 项）**：宣纸（Light Paper `#f7f6f2`）与砚台（Dark Inkstone `#111214`）三层平涂背景层级、最高两层容器嵌套上限（禁盒中盒中盒）、静止零模糊阴影与深色 `1px` 顶边内高光、零毛玻璃（禁 `backdrop-filter`）、零紫罗兰色相（禁 `OKLCH 270°–330°`）、严格字号底线（正文 `16px` / 紧凑桌面标签绝对底线 `13px`，禁 `Inter` 与字距大写眉题）

---

## 目录（Table of Contents）

1. [第一部分：目录边界清单与 100% 非插件 UI 文件盘点矩阵（Directory Boundary & 100% File Accounting）](#第一部分目录边界清单与-100-非插件-ui-文件盘点矩阵)
2. [第二部分：参考项目 `taste-skill-main` 权威视觉、交互与动效标准（Authoritative Taste-Skill Benchmark Spec）](#第二部分参考项目-taste-skill-main-权威视觉交互与动效标准)
3. [第三部分：五大升级类别跨模块总览与索引（Five-Category Cross-Cutting Architecture & Summary）](#第三部分五大升级类别跨模块总览与索引)
4. [第四部分：分片 1（Shard 1）全量升级规范 — Web 核心 Token、壳层、认证、首页、设置与诊断（`UPG-CORE-*`, `UPG-SET-*` · 93 项）](#第四部分分片-1shard-1全量升级规范--web-核心-token壳层认证首页设置与诊断)
5. [第五部分：分片 2（Shard 2）全量升级规范 — 会话工作台、智能体流、进度面板与图表（`UPG-CHAT-*` · 79 项）](#第五部分分片-2shard-2全量升级规范--会话工作台智能体流进度面板与图表)
6. [第六部分：分片 3（Shard 3）全量升级规范 — 模型与网关路由管理中心（`UPG-MODEL-*` · 28 项）](#第六部分分片-3shard-3全量升级规范--模型与网关路由管理中心)
7. [第七部分：分片 4（Shard 4）全量升级规范 — 知识库与 Wiki 图谱工作台（`UPG-KNOW-*` · 43 项）](#第七部分分片-4shard-4全量升级规范--知识库与-wiki-图谱工作台)
8. [第八部分：分片 5（Shard 5）全量升级规范 — 插件宿主界面、技能中心、团队协作与 MCP 接口（`UPG-PLG-*`, `UPG-TEAM-*` · 42 项）](#第八部分分片-5shard-5全量升级规范--插件宿主界面技能中心团队协作与-mcp-接口)
9. [第九部分：分片 6（Shard 6）全量升级规范 — Electron 桌面壳层、随手问、Setup 安装器、InfoHub PySide6 与琵琶启动台（`UPG-DESK-*`, `UPG-SETUP-*`, `UPG-INFO-*`, `UPG-SPLASH-*` · 27 项）](#第九部分分片-6shard-6全量升级规范--electron-桌面壳层随手问setup-安装器infohub-pyside6-与琵琶启动台)
10. [第十部分：关键界面交互与视觉原型映射表（Interactive Prototype & Spec-ID Traceability Matrix）](#第十部分关键界面交互与视觉原型映射表)

---

## 第一部分：目录边界清单与 100% 非插件 UI 文件盘点矩阵

### 1.1 被排除的插件目录清单（Excluded Plugin Directories）
以下 3 个目录经清单文件（`plugin.json`）、构建脚本与模块架构核验确认为插件目录，已严格从非插件 UI 升级盘点中排除：
- `plugin-kit/`（`d:\Heming\plugin-kit\`）：官方插件 SDK、插件模板（`templates/`）、示例插件（`examples/`）与第一方沙箱插件源码（`plugins/`），共 310 个文件、16 个源码 `plugin.json` 清单。
- `plugins-catalog/`（`d:\Heming\plugins-catalog\`）：已发布插件版本化目录（含 `heming.automations`、`heming.infohub`、`heming.pet`、`heming.studio`、`heming.video-editor`），共 14 个文件、6 个版本化 `plugin.json` 清单。
- `vendor/magpie-core/plugins/`（`d:\Heming\vendor\magpie-core\plugins\`）：第三方 Go 网关内部路由与中间件插件子包，共 15 个文件。

### 1.2 纳入盘点的非插件目录清单（Included Non-Plugin Directories）

#### A. 非插件 UI 与视觉资产目录（5 大核心界面域 — 全量逐行盘点）
- `packages/web`（Surface A）：主 React 19 + Tailwind CSS v4 + Vite 8 渲染器应用（含 `index.html`、`tailwind.config.js`、`src/App.tsx`、`src/main.tsx`、`src/index.css`、`src/store/theme.ts`、`src/lib/{tokens.ts,theme.ts,ui/*,a11y/*,charts/*,pages/icons.ts}` 及 `src/components/**` 全部 194 个非测试组件文件，共 214 个核心 UI 文件）。*注：`packages/web/src/components/plugins/*` 为主程序宿主侧插件管理中心 UI，属于非插件宿主代码，已全量纳入 Shard 5。*
- `packages/desktop`（Surface B）：Electron 45 桌面宿主壳层与原生窗口（`splash.html`、`quick-ask.html`、`title-bar.js`、`splash-config.js`、`splash-lifecycle.js`、`quickAsk.js`、`widget-theme.js`、`home-cards.js`、`smoke/renderer.html`、`assets/widget-tray.png`、`build/*.ico,*.bmp`）。
- `packages/setup`（Surface C）：定制 Electron NSIS 安装向导 UI（`renderer/index.html`、`renderer/styles.css`、`renderer/app.js`、`renderer/wordmark.js`、`main.js`、`preload.js`、`build/icon.ico`、`build/splash.bmp`）。
- `packages/infohub`（Surface D）：Python 3.11+ 原生引擎与 PySide6 桌面客户端（`infohub/ui/main_window.py`、`infohub/ui/agent_dialog.py`、`infohub/ui/settings.py`、`infohub/ui/theme.py` 及 HTML 日报渲染器 `infohub/digest.py`）。
- `splash-pipa-workbench`（Surface E）：琵琶仕女 WebGL SDF 启动动画工作台（`preview/splash-combined.html`、`HANDOFF.md` 及纹章/图集资产）。

#### B. 非插件非 UI 后端/工具/基础设施目录（已核验无遗漏产品 UI）
- `packages/server`：Express 5 + WebSocket + SQLite 后端服务（61 个文件，0 个产品 UI 文件）。
- `packages/shared`：跨包 TypeScript 类型与 Zod 校验器（22 个文件，0 个产品 UI 文件）。
- `packages/cli`：Node CLI 命令行工具（51 个文件，0 个 GUI 文件）。
- `services/agent-pipeline`：Python FastAPI 智能体编排后端（363 个文件，0 个产品 UI 文件）。
- `scripts`：构建、发布、图标生成与自动化设计审计脚本（41 个文件，其中 `make-installer-assets.py`、`make-setup-assets.py`、`make-widget-tray-icon.mjs`、`design-audit.mjs` 已纳入 Shard 6 盘点）。
- `docs`：架构文档与设计规范目录（242 个历史文档 + 本次新增 `VISUAL-DESIGN-UPGRADE-SPEC.md` 与 `visual-upgrade-prototype/`）。
- `deploy`：Nginx 与 systemd 部署配置（4 个文件，0 个 UI 文件）。
- `evals`：评测用例与基准报告（223 个原始文件 / 155 个非依赖文件，0 个产品 UI 文件）。
- `data`：本地 SQLite 运行时数据（3 个文件，0 个 UI 文件）。
- `vendor/magpie-core`（不含 `plugins/`）：以 `-tags nogui` 编译的 Go 网关后端源码（1,896 个文件，无活跃产品 UI）。

### 1.3 Step 0 目录分类详情与 M1/M2 全量文件核验表

# `d:\Heming` Directory Classification & UI Scope Inventory (Step 0)

Generated: 2026-11-22T13:55:00Z

## 1. Excluded Plugin Directories (插件目录 — 排除)

| Directory | Evidence of Plugin Status | Contents |
|---|---|---|
| `D:\Heming\plugin-kit\` | Official plugin SDK, templates, examples, and first-party plugin sources. Verified via `package.json` (`plugin:lint`, `plugin:check`, `plugin:pack`, `plugin:publish`), `pnpm-workspace.yaml` (`plugin-kit/plugins/pet-widget`), `scripts/plugin-lint.mjs`, and 16 `plugin.json` manifests inside `examples/`, `plugins/`, `templates/`. | `examples/` (`01-hello-skill`..`05-plugin-page`, `_invalid`), `plugins/` (`automations`, `infohub`, `infohub-collector`, `pet-widget`, `studio`, `video-editor`, `workflow-kit`), `templates/` (`bundle`, `manifest`). Total: 310 files. |
| `D:\Heming\plugins-catalog\` | Built/published plugin release catalog containing versioned `plugin.json` manifests (6 manifests found). | `heming.automations/1.0.0`, `heming.infohub/{1.2.0,1.3.0,1.4.0}`, `heming.pet/1.0.2`, `heming.studio/0.2.2`, `heming.video-editor/0.1.0`. Total: 14 files. |
| `D:\Heming\vendor\magpie-core\plugins\` | Upstream vendored Go gateway plugin registry (`main.go` built-in routing/middleware plugins, e.g. `budget`, `gateway`, `groups`, `routing`). Part of third-party vendored Go binary (`vendor/magpie-core/PROVENANCE.md`). | 15 Go plugin subpackages (`all`, `budget`, `gateway`, ...). |

> **Boundary Note on `packages/infohub` vs `plugin-kit/plugins/infohub`**:
> `packages/infohub` is **NOT** a plugin — it is a standalone Python native engine & PySide6 desktop GUI (`pyproject.toml`: `name = "infohub"`, `PySide6-Essentials>=6.6`), packaged as a signed `module.tgz` native engine (`packages/desktop/module-package.js:10-23`, `packages/desktop/infohub-engine.js:3-19`). By contrast, `plugin-kit/plugins/infohub` and `plugins-catalog/heming.infohub` are the sandboxed plugin wrappers and MUST be excluded.

> **Boundary Note on `packages/web/src/components/plugins/*` & `packages/desktop/plugin-*.js`**:
> These are **host-side non-plugin** UI and runtime files (the Plugins management page, install dialog, plugin page iframe host, plugin card list) inside `@heming/web` and `@heming/desktop`. They **ARE INCLUDED** in scope.

---

## 2. Included Non-Plugin Directories (非插件目录 — 纳入盘点)

### 2A. UI / Frontend / Visual Asset Directories (Direct UI Scope)

| Directory | Role & Tech | Non-Test UI / Asset File Count | Total Files (excl. build/deps) |
|---|---|---|---|
| `packages/web/` | Primary React 19 + Tailwind CSS v4 + Vite 8 web/Electron renderer app (`@heming/web`). | **194** in `src/components/` (excl. `.test.*`), plus `index.html`, `src/index.css`, `src/App.tsx`, `src/main.tsx`, `src/assets/fonts/` (3 `.woff2`), `src/lib/tokens.ts`, `src/lib/theme.ts`, `src/lib/ui/` (2), `src/lib/charts/` (palette/tokens/renderer/exportHtml), `src/lib/pages/icons.ts` | 1,075 in `src/` (incl. tests/lib/store) |
| `packages/desktop/` | Electron 45 shell + native HTML windows (`splash.html`, `quick-ask.html`, `smoke/renderer.html`) + window/titlebar styling (`title-bar.js`, `splash-config.js`) + icon/NSIS BMP assets (`build/*.ico,*.bmp`, `assets/widget-tray.png`). | **~15** UI/visual/config files (out of 71 non-test files) | ~130 (incl. `.test.js`) |
| `packages/setup/` | Custom Electron installer UI (`@heming/setup`: `renderer/index.html`, `renderer/styles.css`, `renderer/app.js`, `renderer/wordmark.js`, `build/icon.ico`, `build/splash.bmp`). | **6** UI/visual files + 13 `main/preload/lib` JS | 25 non-test (35 incl. tests) |
| `packages/infohub/` | Python 3.11+ optional native engine with PySide6 desktop GUI (`infohub/ui/main_window.py`, `agent_dialog.py`, `settings.py`, `theme.py`). | **5** files in `infohub/ui/` (4 non-init `.py`) | 49 (27 src + 22 tests) |
| `splash-pipa-workbench/` | Unmerged standalone splash animation workbench (`HANDOFF.md`, `preview/splash-combined.html`, 30-frame Pipa girl WebGL SDF atlas & assets). | **7** (1 HTML preview, 5 media assets, 4 Python scripts, 1 doc) | 11 |

### 2B. Non-UI / Backend / Infra / Tooling / Reference Directories (Included in Non-Plugin Tree, Non-UI unless noted)

| Directory | Role & Notes | Files |
|---|---|---|
| `packages/server/` | Express 5 + WebSocket + SQLite backend (`@heming/server`). No UI. | 18 non-test src |
| `packages/shared/` | Shared TypeScript types, Zod schemas, plugin manifest v5 validator (`@heming/shared`). No UI. | 11 non-test src |
| `packages/cli/` | Node/TSX CLI tool (`@heming/cli`). No GUI (CLI stdout only). | 23 non-test src |
| `services/agent-pipeline/` | Python FastAPI/graph agent service (`src/agent_pipeline/*.py`). No UI. | 363 (incl. tests/scripts) |
| `scripts/` | 41 build, release, plugin tooling, asset generation (`make-installer-assets.py`, `make-setup-assets.py`, `make-widget-tray-icon.mjs`), and runtime design gate (`design-audit.mjs`). | 41 |
| `docs/` | Architecture, research, SDD specs, and prior UI audit docs (`AUDIT-2026-11-13.md`, `DESIGN-AUDIT-2026-11-14.md`, `AUDIT-A/B/C`). | 242 |
| `deploy/` | Deployment configs (`nginx-heming.conf`, `heming-api.service`, `install-app.sh`, `provision.sh`). | 4 |
| `evals/` | Agent evaluation cases, fixtures, runner, reports. | 155 |
| `data/` | Local runtime SQLite DB (`heming.db*`). | 3 |
| `vendor/magpie-core/` | Vendored third-party Go source for `yetone/magpie` v0.1.3246 compiled with `-tags nogui` (`PROVENANCE.md:11`). Third-party Go backend, no active UI. | 1,911 |

### 2C. Workspace Tooling / Scratch / VCS / Ephemeral Directories (Non-Product Code)
- `.git/`, `node_modules/`, `.worktrees/` (0 tracked files here), `.agents/` (4,421 files — old worktrees/agent artifacts), `.claude/` (19 files — worktree), `.superpowers/` (209 — brainstorm/sdd/qa artifacts), `.taste-skill/` (232 — prior audit JSONs & PNG screenshots), `.heming-cleanup-plan/` (4), `.heming-core-opt/` (4), `.tmp/` (512), `.tmp-pipeline-live-*` (0), `pytest-of-ADMIN/` (270), `.githooks/` (2), `.github/` (2).

---

## 3. `packages/web/src/components` Complete File & Line-Count Breakdown (194 non-test files)

| Subdirectory / Group | Non-Test Files | Total Lines | Scope Description |
|---|---:|---:|---|
| Top-level `components/*.tsx` & `*.ts` | 69 | 17,973 | Pages (`SettingsPage`, `SkillsPage`, `TeamPage`, `PluginsPage`, `HomePage`, `InterfacesPage`, `RegistryPage`, `ModelPage`, `LoginPage`, `AssistantPage`, `TeamBoardPage`, `ChatPage`), shell (`Sidebar`, `SidebarNav`, `TopBar`, `TitleBar`, `AccountMenu`, `NotificationCenter`, `CommandPalette`), badges/cards/modals (`BootWave`, `Wordmark`, `WordmarkWrite`, `Avatar`, `icons.tsx`, `AgentStreamBubble`, `ToolApprovalModal`, `StorageUsageCard`, `HitlPolicyCard`, `ProgressPanel`, `ModelTraceView`, `ModelUsageView`, `WikiPanel`, `WikiGraphView`, `FileEditCard`, `MarkdownMessage`, `UpdateCard`, `UpdateMotion`, `RunningTurnBadge`, `PendingJobBadge`, `UnfinishedTurnBadge`, etc.) |
| `components/chat/` | 7 | 9,941 | `ChatPageRuntime.tsx` (~7.3k lines!), `ChatPrimitives.tsx`, `MessageRow.tsx`, `ContextView.tsx`, `TrajectoryView.tsx`, `ArtifactPreviewPanel.tsx`, `OrchestrationBar.tsx` |
| `components/model/` | 29 | 9,712 | Model & Gateway admin panels (`ProviderList.tsx`, `ModelCatalogPanel.tsx`, `AgentPanel.tsx`, `RoutingPanel.tsx`, `ConsolePanel.tsx`, `QuotaCards.tsx`, `QuotaTrendCard.tsx`, `QuotaReminder.tsx`, `DomesticCard.tsx`, `BackupPanel.tsx`, `CloudSyncCard.tsx`, etc.) |
| `components/knowledge/` | 24 | 6,360 | Knowledge vault (`KnowledgePage.tsx`, `EditorPane.tsx`, `PreviewPane.tsx`, `FileTree.tsx`, `GraphPane.tsx`, `canvas/CanvasPane.tsx`, `SearchPanel.tsx`, `TagPanel.tsx`, `BacklinkPane.tsx`, `TeamKnowledgeView.tsx`, dialogs) |
| `components/plugins/` | 20 | 4,730 | Host-side Plugin Manager UI (`PluginCard.tsx`, `BundlePluginCard.tsx`, `SystemPluginCard.tsx`, `InstallDialog.tsx`, `OnlineCatalogPanel.tsx`, `PluginDetailDialog.tsx`, `PluginBundlePage.tsx`, `PluginDeclarativePage.tsx`, `PluginPageHost.tsx`, `PluginHomeCards.tsx`, `UnitListView.tsx`, `shared.tsx`, etc.) |
| `components/team/` | 6 | 3,779 | Team workspace (`TeamWorkspace.tsx`, `TeamTaskPanel.tsx`, `TeamTaskBoard.tsx`, `TeamSchedulePanel.tsx`, `TeamPlanPanel.tsx`, `TeamActivityPanel.tsx`) |
| `components/skills/` | 1 | 1,410 | `SkillHubPanel.tsx` |
| `components/assistant/` | 3 | 1,174 | `ConversationRail.tsx`, `WorkspaceDialog.tsx`, `conversationTitle.ts` |
| `components/settings/` | 3 | 961 | `MemorySettingsPanel.tsx`, `WidgetSettingsCard.tsx`, `ThemeModeCard.tsx` |
| `components/ui/` | 13 | 937 | `Button`, `IconButton`, `Dialog`, `Field`, `Switch`, `Kbd`, `ListRow`, `SectionCard`, `EmptyState`, `ErrorState`, `Stat`, `Skeleton`, `AsyncBoundary` |
| `components/home/` | 4 | 667 | `NeedsAttention.tsx`, `RecentConversations.tsx`, `TeamActivityCard.tsx`, `UsageCard.tsx` |
| `components/ux/` | 4 | 392 | `ChatEmptyState.tsx`, `ComposerHints.tsx`, `OnboardingCard.tsx`, `UnboundModelNotice.tsx` |
| `components/progress/` | 3 | 252 | `FlowDiagram.tsx`, `StepsList.tsx`, `status.ts` |
| `components/layout/` | 2 | 223 | `PageShell.tsx`, `PageTabs.tsx` |
| `components/mcp/` | 1 | 182 | `SystemCapabilityStatus.tsx` |
| `components/a11y/` | 1 | 47 | `GlobalFocusRing.tsx` |
| **Total `components/`** | **194** | **~58,740** | **100% of React UI component surface** |


---

### 1.4 全量 242 个非插件核心 UI 文件 100% 盘点对账矩阵（100% Non-Plugin UI File Accounting Matrix）

| 序号 | 所属界面域 (Surface) | 源码相对路径 (Relative Path from `d:\Heming`) | 行数 / 类型 | 盘点状态与归属 |
|---:|---|---|---|---|
| 1 | Surface A (`packages/web`) | `packages/web/index.html` | 13 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 2 | Surface A (`packages/web`) | `packages/web/src/App.tsx` | 630 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 3 | Surface A (`packages/web`) | `packages/web/src/components/AccountMenu.tsx` | 123 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 4 | Surface A (`packages/web`) | `packages/web/src/components/AgentStreamBubble.tsx` | 678 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 5 | Surface A (`packages/web`) | `packages/web/src/components/AssistantPage.tsx` | 159 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 6 | Surface A (`packages/web`) | `packages/web/src/components/Avatar.tsx` | 101 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 7 | Surface A (`packages/web`) | `packages/web/src/components/BackgroundModelCard.tsx` | 68 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 8 | Surface A (`packages/web`) | `packages/web/src/components/BootWave.tsx` | 433 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 9 | Surface A (`packages/web`) | `packages/web/src/components/ChangeDiffDialog.tsx` | 203 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 10 | Surface A (`packages/web`) | `packages/web/src/components/ChatChart.tsx` | 108 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 11 | Surface A (`packages/web`) | `packages/web/src/components/ChatPage.tsx` | 14 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 12 | Surface A (`packages/web`) | `packages/web/src/components/CommandPalette.tsx` | 776 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 13 | Surface A (`packages/web`) | `packages/web/src/components/ConfirmDialog.tsx` | 47 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 14 | Surface A (`packages/web`) | `packages/web/src/components/ContextMeter.tsx` | 44 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 15 | Surface A (`packages/web`) | `packages/web/src/components/ContextSettingsCard.tsx` | 150 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 16 | Surface A (`packages/web`) | `packages/web/src/components/EmojiPicker.tsx` | 30 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 17 | Surface A (`packages/web`) | `packages/web/src/components/FileEditCard.tsx` | 381 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 18 | Surface A (`packages/web`) | `packages/web/src/components/FileRefPicker.tsx` | 255 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 19 | Surface A (`packages/web`) | `packages/web/src/components/GoalBar.tsx` | 44 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 20 | Surface A (`packages/web`) | `packages/web/src/components/HitlPolicyCard.tsx` | 431 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 21 | Surface A (`packages/web`) | `packages/web/src/components/HomePage.tsx` | 428 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 22 | Surface A (`packages/web`) | `packages/web/src/components/HomeTeamUsage.tsx` | 140 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 23 | Surface A (`packages/web`) | `packages/web/src/components/InterfacesPage.tsx` | 760 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 24 | Surface A (`packages/web`) | `packages/web/src/components/JobPanel.tsx` | 121 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 25 | Surface A (`packages/web`) | `packages/web/src/components/JobReadyBar.tsx` | 56 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 26 | Surface A (`packages/web`) | `packages/web/src/components/KeyStorageCard.tsx` | 142 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 27 | Surface A (`packages/web`) | `packages/web/src/components/LoginPage.tsx` | 183 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 28 | Surface A (`packages/web`) | `packages/web/src/components/MarkdownMessage.tsx` | 355 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 29 | Surface A (`packages/web`) | `packages/web/src/components/ModelPage.tsx` | 208 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 30 | Surface A (`packages/web`) | `packages/web/src/components/ModelSwitcher.tsx` | 108 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 31 | Surface A (`packages/web`) | `packages/web/src/components/ModelTraceView.tsx` | 533 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 32 | Surface A (`packages/web`) | `packages/web/src/components/ModelUsageView.tsx` | 417 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 33 | Surface A (`packages/web`) | `packages/web/src/components/MyTasksDialog.tsx` | 165 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 34 | Surface A (`packages/web`) | `packages/web/src/components/NetworkPolicyCard.tsx` | 186 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 35 | Surface A (`packages/web`) | `packages/web/src/components/NotificationCenter.tsx` | 354 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 36 | Surface A (`packages/web`) | `packages/web/src/components/PendingJobBadge.tsx` | 44 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 37 | Surface A (`packages/web`) | `packages/web/src/components/PersonaCard.tsx` | 136 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 38 | Surface A (`packages/web`) | `packages/web/src/components/PlanReadyBar.tsx` | 44 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 39 | Surface A (`packages/web`) | `packages/web/src/components/PluginsPage.tsx` | 853 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 40 | Surface A (`packages/web`) | `packages/web/src/components/ProgressPanel.tsx` | 430 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 41 | Surface A (`packages/web`) | `packages/web/src/components/RegistryInstallCard.tsx` | 167 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 42 | Surface A (`packages/web`) | `packages/web/src/components/RegistryPage.tsx` | 424 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 43 | Surface A (`packages/web`) | `packages/web/src/components/ResumeBar.tsx` | 47 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 44 | Surface A (`packages/web`) | `packages/web/src/components/RollbackList.tsx` | 170 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 45 | Surface A (`packages/web`) | `packages/web/src/components/RoundLimitHint.tsx` | 52 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 46 | Surface A (`packages/web`) | `packages/web/src/components/RunningTurnBadge.tsx` | 47 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 47 | Surface A (`packages/web`) | `packages/web/src/components/SessionChangesBar.tsx` | 55 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 48 | Surface A (`packages/web`) | `packages/web/src/components/SettingsPage.tsx` | 1060 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 49 | Surface A (`packages/web`) | `packages/web/src/components/ShortcutsHelp.tsx` | 102 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 50 | Surface A (`packages/web`) | `packages/web/src/components/Sidebar.tsx` | 299 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 51 | Surface A (`packages/web`) | `packages/web/src/components/SidebarNav.tsx` | 79 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 52 | Surface A (`packages/web`) | `packages/web/src/components/SkillsPage.tsx` | 1021 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 53 | Surface A (`packages/web`) | `packages/web/src/components/SlashCommandMenu.tsx` | 50 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 54 | Surface A (`packages/web`) | `packages/web/src/components/StorageUsageCard.tsx` | 810 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 55 | Surface A (`packages/web`) | `packages/web/src/components/SubagentRuns.tsx` | 76 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 56 | Surface A (`packages/web`) | `packages/web/src/components/TeamBoardPage.tsx` | 313 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 57 | Surface A (`packages/web`) | `packages/web/src/components/TeamPage.tsx` | 955 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 58 | Surface A (`packages/web`) | `packages/web/src/components/TitleBar.tsx` | 17 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 59 | Surface A (`packages/web`) | `packages/web/src/components/TodoPanel.tsx` | 118 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 60 | Surface A (`packages/web`) | `packages/web/src/components/TokenHeatmap.tsx` | 103 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 61 | Surface A (`packages/web`) | `packages/web/src/components/ToolApprovalModal.tsx` | 454 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 62 | Surface A (`packages/web`) | `packages/web/src/components/TopBar.tsx` | 116 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 63 | Surface A (`packages/web`) | `packages/web/src/components/TurnProgressLine.tsx` | 60 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 64 | Surface A (`packages/web`) | `packages/web/src/components/TurnUndoBar.tsx` | 153 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 65 | Surface A (`packages/web`) | `packages/web/src/components/UnfinishedTurnBadge.tsx` | 21 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 66 | Surface A (`packages/web`) | `packages/web/src/components/UpdateCard.tsx` | 231 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 67 | Surface A (`packages/web`) | `packages/web/src/components/UpdateMotion.tsx` | 190 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 68 | Surface A (`packages/web`) | `packages/web/src/components/WikiGraphView.tsx` | 399 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 69 | Surface A (`packages/web`) | `packages/web/src/components/WikiPanel.tsx` | 409 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 70 | Surface A (`packages/web`) | `packages/web/src/components/Wordmark.tsx` | 40 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 71 | Surface A (`packages/web`) | `packages/web/src/components/WordmarkWrite.tsx` | 186 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 72 | Surface A (`packages/web`) | `packages/web/src/components/a11y/GlobalFocusRing.tsx` | 48 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 73 | Surface A (`packages/web`) | `packages/web/src/components/assistant/ConversationRail.tsx` | 948 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 74 | Surface A (`packages/web`) | `packages/web/src/components/assistant/WorkspaceDialog.tsx` | 165 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 75 | Surface A (`packages/web`) | `packages/web/src/components/assistant/conversationTitle.ts` | 64 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 76 | Surface A (`packages/web`) | `packages/web/src/components/chat/ArtifactPreviewPanel.tsx` | 488 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 77 | Surface A (`packages/web`) | `packages/web/src/components/chat/ChatPageRuntime.tsx` | 7476 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 78 | Surface A (`packages/web`) | `packages/web/src/components/chat/ChatPrimitives.tsx` | 435 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 79 | Surface A (`packages/web`) | `packages/web/src/components/chat/ContextView.tsx` | 627 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 80 | Surface A (`packages/web`) | `packages/web/src/components/chat/MessageRow.tsx` | 245 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 81 | Surface A (`packages/web`) | `packages/web/src/components/chat/OrchestrationBar.tsx` | 105 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 82 | Surface A (`packages/web`) | `packages/web/src/components/chat/TrajectoryView.tsx` | 572 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 83 | Surface A (`packages/web`) | `packages/web/src/components/graphViewport.ts` | 171 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 84 | Surface A (`packages/web`) | `packages/web/src/components/home/NeedsAttention.tsx` | 150 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 85 | Surface A (`packages/web`) | `packages/web/src/components/home/RecentConversations.tsx` | 122 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 86 | Surface A (`packages/web`) | `packages/web/src/components/home/TeamActivityCard.tsx` | 181 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 87 | Surface A (`packages/web`) | `packages/web/src/components/home/UsageCard.tsx` | 216 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 88 | Surface A (`packages/web`) | `packages/web/src/components/icons.tsx` | 425 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 89 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/BacklinkPane.tsx` | 273 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 90 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/EditorPane.tsx` | 231 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 91 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/FileTree.tsx` | 417 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 92 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/GraphPane.tsx` | 134 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 93 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/KnowledgePage.tsx` | 1569 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 94 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/NewNoteDialog.tsx` | 104 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 95 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/PreviewPane.tsx` | 457 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 96 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/PromptDialog.tsx` | 88 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 97 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/QuickOpen.tsx` | 168 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 98 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/SearchPanel.tsx` | 204 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 99 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/StandardCheckDialog.tsx` | 208 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 100 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/TagPanel.tsx` | 108 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 101 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/TeamKnowledgeView.tsx` | 151 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 102 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/VaultSettingsDialog.tsx` | 125 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 103 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/canvas/CanvasPane.tsx` | 678 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 104 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/canvas/canvasModel.ts` | 605 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 105 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/canvas/index.ts` | 52 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 106 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/daily.ts` | 95 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 107 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/editorCodeMirror.ts` | 161 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 108 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/model.ts` | 91 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 109 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/quickOpenModel.ts` | 61 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 110 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/remarkWikiLinks.ts` | 109 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 111 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/testFixtures.ts` | 117 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 112 | Surface A (`packages/web`) | `packages/web/src/components/knowledge/wikilinks.ts` | 178 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 113 | Surface A (`packages/web`) | `packages/web/src/components/layout/PageShell.tsx` | 135 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 114 | Surface A (`packages/web`) | `packages/web/src/components/layout/PageTabs.tsx` | 90 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 115 | Surface A (`packages/web`) | `packages/web/src/components/mcp/SystemCapabilityStatus.tsx` | 183 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 116 | Surface A (`packages/web`) | `packages/web/src/components/model/AccountFilterRow.tsx` | 48 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 117 | Surface A (`packages/web`) | `packages/web/src/components/model/AgentPanel.tsx` | 580 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 118 | Surface A (`packages/web`) | `packages/web/src/components/model/Avatar.tsx` | 6 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 119 | Surface A (`packages/web`) | `packages/web/src/components/model/BackupPanel.tsx` | 251 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 120 | Surface A (`packages/web`) | `packages/web/src/components/model/CloudSyncCard.tsx` | 338 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 121 | Surface A (`packages/web`) | `packages/web/src/components/model/ConsolePanel.tsx` | 169 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 122 | Surface A (`packages/web`) | `packages/web/src/components/model/DomesticCard.tsx` | 90 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 123 | Surface A (`packages/web`) | `packages/web/src/components/model/GlobalModelSettings.tsx` | 187 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 124 | Surface A (`packages/web`) | `packages/web/src/components/model/ImageModelSettings.tsx` | 200 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 125 | Surface A (`packages/web`) | `packages/web/src/components/model/MergedQuotaStrip.tsx` | 42 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 126 | Surface A (`packages/web`) | `packages/web/src/components/model/ModelCatalogPanel.tsx` | 722 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 127 | Surface A (`packages/web`) | `packages/web/src/components/model/ModelTracePanel.tsx` | 265 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 128 | Surface A (`packages/web`) | `packages/web/src/components/model/ModelUsagePanel.tsx` | 271 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 129 | Surface A (`packages/web`) | `packages/web/src/components/model/MorePanel.tsx` | 554 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 130 | Surface A (`packages/web`) | `packages/web/src/components/model/ProviderList.tsx` | 1148 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 131 | Surface A (`packages/web`) | `packages/web/src/components/model/QuotaCards.tsx` | 79 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 132 | Surface A (`packages/web`) | `packages/web/src/components/model/QuotaReminder.tsx` | 154 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 133 | Surface A (`packages/web`) | `packages/web/src/components/model/QuotaTrend.tsx` | 163 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 134 | Surface A (`packages/web`) | `packages/web/src/components/model/QuotaTrendCard.tsx` | 95 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 135 | Surface A (`packages/web`) | `packages/web/src/components/model/RoutingPanel.tsx` | 510 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 136 | Surface A (`packages/web`) | `packages/web/src/components/model/RunPanel.tsx` | 294 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 137 | Surface A (`packages/web`) | `packages/web/src/components/model/SearchProviderSettings.tsx` | 146 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 138 | Surface A (`packages/web`) | `packages/web/src/components/model/SectionCard.tsx` | 44 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 139 | Surface A (`packages/web`) | `packages/web/src/components/model/SourceSetupPanel.tsx` | 757 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 140 | Surface A (`packages/web`) | `packages/web/src/components/model/SubscriptionRow.tsx` | 261 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 141 | Surface A (`packages/web`) | `packages/web/src/components/model/WindowBar.tsx` | 68 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 142 | Surface A (`packages/web`) | `packages/web/src/components/model/modelPageBits.tsx` | 338 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 143 | Surface A (`packages/web`) | `packages/web/src/components/model/quotaBadge.ts` | 14 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 144 | Surface A (`packages/web`) | `packages/web/src/components/model/useModelPage.ts` | 1935 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 145 | Surface A (`packages/web`) | `packages/web/src/components/plugins/BundlePluginCard.tsx` | 173 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 146 | Surface A (`packages/web`) | `packages/web/src/components/plugins/InstallDialog.tsx` | 583 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 147 | Surface A (`packages/web`) | `packages/web/src/components/plugins/OnlineCatalogPanel.tsx` | 166 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 148 | Surface A (`packages/web`) | `packages/web/src/components/plugins/PluginBundlePage.tsx` | 412 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 149 | Surface A (`packages/web`) | `packages/web/src/components/plugins/PluginCard.tsx` | 198 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 150 | Surface A (`packages/web`) | `packages/web/src/components/plugins/PluginDeclarativePage.tsx` | 549 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 151 | Surface A (`packages/web`) | `packages/web/src/components/plugins/PluginDetailDialog.tsx` | 475 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 152 | Surface A (`packages/web`) | `packages/web/src/components/plugins/PluginHomeCards.tsx` | 128 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 153 | Surface A (`packages/web`) | `packages/web/src/components/plugins/PluginPageHost.tsx` | 39 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 154 | Surface A (`packages/web`) | `packages/web/src/components/plugins/PluginPageIcon.tsx` | 71 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 155 | Surface A (`packages/web`) | `packages/web/src/components/plugins/PluginPermissionList.tsx` | 75 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 156 | Surface A (`packages/web`) | `packages/web/src/components/plugins/PluginRepositoryDialog.tsx` | 201 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 157 | Surface A (`packages/web`) | `packages/web/src/components/plugins/PluginStats.tsx` | 75 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 158 | Surface A (`packages/web`) | `packages/web/src/components/plugins/PluginToolPanel.tsx` | 294 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 159 | Surface A (`packages/web`) | `packages/web/src/components/plugins/RemovePluginDialog.tsx` | 50 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 160 | Surface A (`packages/web`) | `packages/web/src/components/plugins/SystemPluginCard.tsx` | 52 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 161 | Surface A (`packages/web`) | `packages/web/src/components/plugins/UnitDiagnostics.tsx` | 134 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 162 | Surface A (`packages/web`) | `packages/web/src/components/plugins/UnitListView.tsx` | 469 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 163 | Surface A (`packages/web`) | `packages/web/src/components/plugins/shared.tsx` | 127 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 164 | Surface A (`packages/web`) | `packages/web/src/components/plugins/viewModel.ts` | 476 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 165 | Surface A (`packages/web`) | `packages/web/src/components/progress/FlowDiagram.tsx` | 94 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 166 | Surface A (`packages/web`) | `packages/web/src/components/progress/StepsList.tsx` | 47 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 167 | Surface A (`packages/web`) | `packages/web/src/components/progress/status.ts` | 111 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 168 | Surface A (`packages/web`) | `packages/web/src/components/settings/MemorySettingsPanel.tsx` | 386 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 169 | Surface A (`packages/web`) | `packages/web/src/components/settings/ThemeModeCard.tsx` | 98 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 170 | Surface A (`packages/web`) | `packages/web/src/components/settings/WidgetSettingsCard.tsx` | 480 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 171 | Surface A (`packages/web`) | `packages/web/src/components/skills/SkillHubPanel.tsx` | 1411 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 172 | Surface A (`packages/web`) | `packages/web/src/components/team/TeamActivityPanel.tsx` | 213 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 173 | Surface A (`packages/web`) | `packages/web/src/components/team/TeamPlanPanel.tsx` | 342 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 174 | Surface A (`packages/web`) | `packages/web/src/components/team/TeamSchedulePanel.tsx` | 116 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 175 | Surface A (`packages/web`) | `packages/web/src/components/team/TeamTaskBoard.tsx` | 504 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 176 | Surface A (`packages/web`) | `packages/web/src/components/team/TeamTaskPanel.tsx` | 1349 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 177 | Surface A (`packages/web`) | `packages/web/src/components/team/TeamWorkspace.tsx` | 1261 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 178 | Surface A (`packages/web`) | `packages/web/src/components/ui/AsyncBoundary.tsx` | 135 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 179 | Surface A (`packages/web`) | `packages/web/src/components/ui/Button.tsx` | 70 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 180 | Surface A (`packages/web`) | `packages/web/src/components/ui/Dialog.tsx` | 129 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 181 | Surface A (`packages/web`) | `packages/web/src/components/ui/EmptyState.tsx` | 90 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 182 | Surface A (`packages/web`) | `packages/web/src/components/ui/ErrorState.tsx` | 83 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 183 | Surface A (`packages/web`) | `packages/web/src/components/ui/Field.tsx` | 118 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 184 | Surface A (`packages/web`) | `packages/web/src/components/ui/IconButton.tsx` | 47 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 185 | Surface A (`packages/web`) | `packages/web/src/components/ui/Kbd.tsx` | 30 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 186 | Surface A (`packages/web`) | `packages/web/src/components/ui/ListRow.tsx` | 32 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 187 | Surface A (`packages/web`) | `packages/web/src/components/ui/SectionCard.tsx` | 49 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 188 | Surface A (`packages/web`) | `packages/web/src/components/ui/Skeleton.tsx` | 48 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 189 | Surface A (`packages/web`) | `packages/web/src/components/ui/Stat.tsx` | 60 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 190 | Surface A (`packages/web`) | `packages/web/src/components/ui/Switch.tsx` | 54 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 191 | Surface A (`packages/web`) | `packages/web/src/components/useModalA11y.ts` | 231 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 192 | Surface A (`packages/web`) | `packages/web/src/components/ux/ChatEmptyState.tsx` | 52 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 193 | Surface A (`packages/web`) | `packages/web/src/components/ux/ComposerHints.tsx` | 35 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 194 | Surface A (`packages/web`) | `packages/web/src/components/ux/OnboardingCard.tsx` | 194 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 195 | Surface A (`packages/web`) | `packages/web/src/components/ux/UnboundModelNotice.tsx` | 113 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 196 | Surface A (`packages/web`) | `packages/web/src/components/wordmarkGlyphs.ts` | 76 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 197 | Surface A (`packages/web`) | `packages/web/src/index.css` | 1292 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 198 | Surface A (`packages/web`) | `packages/web/src/lib/a11y/focus.ts` | 44 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 199 | Surface A (`packages/web`) | `packages/web/src/lib/charts/catalog.ts` | 321 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 200 | Surface A (`packages/web`) | `packages/web/src/lib/charts/client.ts` | 106 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 201 | Surface A (`packages/web`) | `packages/web/src/lib/charts/exportHtml.ts` | 59 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 202 | Surface A (`packages/web`) | `packages/web/src/lib/charts/palette.ts` | 160 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 203 | Surface A (`packages/web`) | `packages/web/src/lib/charts/renderer.ts` | 1341 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 204 | Surface A (`packages/web`) | `packages/web/src/lib/charts/spec.ts` | 198 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 205 | Surface A (`packages/web`) | `packages/web/src/lib/charts/tokens.ts` | 161 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 206 | Surface A (`packages/web`) | `packages/web/src/lib/charts/tools.ts` | 273 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 207 | Surface A (`packages/web`) | `packages/web/src/lib/pages/icons.ts` | 51 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 208 | Surface A (`packages/web`) | `packages/web/src/lib/theme.ts` | 245 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 209 | Surface A (`packages/web`) | `packages/web/src/lib/tokens.ts` | 8 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 210 | Surface A (`packages/web`) | `packages/web/src/lib/ui/tabStyles.ts` | 23 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 211 | Surface A (`packages/web`) | `packages/web/src/lib/ui/tabs.ts` | 138 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 212 | Surface A (`packages/web`) | `packages/web/src/main.tsx` | 51 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 213 | Surface A (`packages/web`) | `packages/web/src/store/theme.ts` | 90 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 214 | Surface A (`packages/web`) | `packages/web/tailwind.config.js` | 87 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 215 | Surface B (`packages/desktop`) | `packages/desktop/assets/widget-tray.png` | Binary / Asset | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 216 | Surface B (`packages/desktop`) | `packages/desktop/build/icon.ico` | Binary / Asset | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 217 | Surface B (`packages/desktop`) | `packages/desktop/build/installerHeader.bmp` | Binary / Asset | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 218 | Surface B (`packages/desktop`) | `packages/desktop/build/installerSidebar.bmp` | Binary / Asset | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 219 | Surface B (`packages/desktop`) | `packages/desktop/build/uninstallerSidebar.bmp` | Binary / Asset | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 220 | Surface B (`packages/desktop`) | `packages/desktop/home-cards.js` | 255 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 221 | Surface B (`packages/desktop`) | `packages/desktop/quick-ask.html` | 228 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 222 | Surface B (`packages/desktop`) | `packages/desktop/quickAsk.js` | 104 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 223 | Surface B (`packages/desktop`) | `packages/desktop/smoke/renderer.html` | 12 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 224 | Surface B (`packages/desktop`) | `packages/desktop/splash-config.js` | 103 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 225 | Surface B (`packages/desktop`) | `packages/desktop/splash-lifecycle.js` | 195 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 226 | Surface B (`packages/desktop`) | `packages/desktop/splash.html` | 312 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 227 | Surface B (`packages/desktop`) | `packages/desktop/title-bar.js` | 155 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 228 | Surface B (`packages/desktop`) | `packages/desktop/widget-theme.js` | 45 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 229 | Surface C (`packages/setup`) | `packages/setup/build/icon.ico` | Binary / Asset | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 230 | Surface C (`packages/setup`) | `packages/setup/build/splash.bmp` | Binary / Asset | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 231 | Surface C (`packages/setup`) | `packages/setup/main.js` | 514 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 232 | Surface C (`packages/setup`) | `packages/setup/preload.js` | 34 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 233 | Surface C (`packages/setup`) | `packages/setup/renderer/app.js` | 795 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 234 | Surface C (`packages/setup`) | `packages/setup/renderer/index.html` | 133 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 235 | Surface C (`packages/setup`) | `packages/setup/renderer/styles.css` | 561 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 236 | Surface C (`packages/setup`) | `packages/setup/renderer/wordmark.js` | 42 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 237 | Surface D (`packages/infohub`) | `packages/infohub/infohub/ui/agent_dialog.py` | 131 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 238 | Surface D (`packages/infohub`) | `packages/infohub/infohub/ui/main_window.py` | 1508 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 239 | Surface D (`packages/infohub`) | `packages/infohub/infohub/ui/settings.py` | 656 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 240 | Surface D (`packages/infohub`) | `packages/infohub/infohub/ui/theme.py` | 54 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 241 | Surface E (`splash-pipa-workbench`) | `splash-pipa-workbench/preview/splash-combined.html` | 580 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |
| 242 | Surface E (`splash-pipa-workbench`) | `splash-pipa-workbench/HANDOFF.md` | 70 lines | 100% Audited (Covered in Shards 1–6 / Checklist) |

---

### 1.5 M1（Shards 1–3）与 M2（Shards 4–6）文件级详细核验清单

# Milestone M1 — Complete File Coverage Checklist (Shards 1–3, `d:\Heming\packages\web`)

**Milestone:** M1 — Deep UI Audit (Shards 1–3)  
**Audit Date:** 2026-11-22  
**Target Directory:** `d:\Heming\packages\web` (read-only during audit)  
**Web Census Basis:** 581 non-test `.ts/.tsx/.css/.html/.js` files + 3 `.woff2` fonts (`explorer_s1_core` census)  
**`src/components/` Reconciliation:** `34 (S1A) + 27 (S1B) + 41 (S2) + 32 (S3) = 134` in M1; `+ 27 (S4) + 33 (S5) = 194` total (100% of `src/components/`, zero unaccounted files).

---

## 1. Shard 1 Coverage Checklist (81 Files Inspected 100% — `m1_shard1_audit.md`)

*Includes 61 `src/components/` files (34 in Shard 1A + 27 in Shard 1B) and 20 root/infra/store/lib files (excl. `model/Avatar.tsx` counted in Shard 3 and `lib/markdown/highlight.ts` cross-referenced in Shard 2).*

### 1A. Root, Styling, Store & Core Infrastructure (20 Files)
- [x] `packages/web/index.html` (12L) — Clean shell entry (`lang="zh-CN"`)
- [x] `packages/web/tailwind.config.js` (86L) — `UPG-CORE-DESIGN-001`
- [x] `packages/web/postcss.config.js` (5L) — Clean Tailwind v4 PostCSS config
- [x] `packages/web/vite.config.ts` (94L) — Clean (`katexWoff2Only`, `__APP_VERSION__`)
- [x] `packages/web/src/index.css` (1,291L) — `UPG-CORE-BADGE-002..004`, `MOTION-001`, `SELECT-001,002,004`, `BUTTON-001`, `DESIGN-001..004,007`
- [x] `packages/web/src/App.tsx` (629L) — `UPG-CORE-MOTION-005`, `UPG-CORE-BUTTON-004`
- [x] `packages/web/src/main.tsx` (50L) — Clean (`initThemeMode()`)
- [x] `packages/web/src/store/theme.ts` (90L) — `UPG-CORE-DESIGN-003`
- [x] `packages/web/src/lib/tokens.ts` (7L) — `UPG-CORE-DESIGN-001`
- [x] `packages/web/src/lib/theme.ts` (244L) — `UPG-CORE-DESIGN-003`
- [x] `packages/web/src/lib/ui/tabs.ts` (138L) — Clean (APG roving tabindex)
- [x] `packages/web/src/lib/ui/tabStyles.ts` (22L) — `UPG-CORE-MOTION-004`, `UPG-CORE-SELECT-004`
- [x] `packages/web/src/lib/a11y/focus.ts` (43L) — Clean (`FOCUS_RING` / `FOCUS_RING_TIGHT`)
- [x] `packages/web/src/lib/pages/icons.ts` (50L) — Clean (plugin page icon vocabulary)
- [x] `packages/web/src/lib/pages/ids.ts` (32L) — Clean
- [x] `packages/web/src/lib/pages/registry.ts` (142L) — Clean
- [x] `packages/web/src/lib/pages/usePluginPages.ts` (50L) — Clean
- [x] `packages/web/src/lib/viewport.ts` (52L) — `UPG-CORE-DESIGN-004`
- [x] `packages/web/src/lib/widgetTheme.ts` (86L) — Clean (`data-theme` sync; note accent not synced)
- [x] `packages/web/src/lib/changelogUi.ts` (84L) — Clean
- *(Cross-checked non-UI bridge: `packages/web/src/lib/pluginPageFrame.ts` 190L — clean; `src/assets/fonts/` 3 `.woff2` files totaling 59.9 KB)*

### 1B. Shell, Auth, Overlays, Primitives, Layout & A11y (34 Component Files)
- [x] `packages/web/src/components/TopBar.tsx` (115L) — `UPG-CORE-BADGE-004`, `BUTTON-004`, `DESIGN-004`
- [x] `packages/web/src/components/TitleBar.tsx` (16L) — Clean (`.desktop-titlebar`)
- [x] `packages/web/src/components/Sidebar.tsx` (298L) — `UPG-CORE-BUTTON-003`
- [x] `packages/web/src/components/SidebarNav.tsx` (78L) — `UPG-CORE-MOTION-006`, `BUTTON-003`
- [x] `packages/web/src/components/AccountMenu.tsx` (122L) — `UPG-CORE-BADGE-002`, `MOTION-002`, `SELECT-003`, `BUTTON-003`
- [x] `packages/web/src/components/LoginPage.tsx` (182L) — `UPG-CORE-BADGE-004`, `DESIGN-003`
- [x] `packages/web/src/components/BootWave.tsx` (432L) — `UPG-CORE-MOTION-005`, `DESIGN-007`
- [x] `packages/web/src/components/Wordmark.tsx` (39L) — `UPG-CORE-BADGE-004`
- [x] `packages/web/src/components/WordmarkWrite.tsx` (185L) — `UPG-CORE-BADGE-004`, `MOTION-005`
- [x] `packages/web/src/components/wordmarkGlyphs.ts` (75L) — `UPG-CORE-BADGE-004`
- [x] `packages/web/src/components/CommandPalette.tsx` (775L) — `UPG-CORE-BADGE-003,005`, `MOTION-002`, `SELECT-005`
- [x] `packages/web/src/components/NotificationCenter.tsx` (353L) — `UPG-CORE-BADGE-001,003`, `MOTION-002`, `SELECT-003`, `BUTTON-002`
- [x] `packages/web/src/components/ShortcutsHelp.tsx` (101L) — `UPG-CORE-BADGE-005`, `DESIGN-002`
- [x] `packages/web/src/components/ConfirmDialog.tsx` (47L) — `UPG-CORE-DESIGN-005`
- [x] `packages/web/src/components/EmojiPicker.tsx` (29L) — `UPG-CORE-MOTION-002`, `SELECT-003`
- [x] `packages/web/src/components/useModalA11y.ts` (230L) — Clean
- [x] `packages/web/src/components/Avatar.tsx` (100L) — `UPG-CORE-BADGE-002`
- [x] `packages/web/src/components/icons.tsx` (424L) — `UPG-CORE-BADGE-001`
- [x] `packages/web/src/components/ui/Button.tsx` (69L) — `UPG-CORE-MOTION-006`, `BUTTON-001`
- [x] `packages/web/src/components/ui/IconButton.tsx` (47L) — `UPG-CORE-MOTION-006`, `BUTTON-002`
- [x] `packages/web/src/components/ui/Dialog.tsx` (129L) — `UPG-CORE-MOTION-002`, `BUTTON-002`, `DESIGN-005`
- [x] `packages/web/src/components/ui/Field.tsx` (117L) — `UPG-CORE-SELECT-001`
- [x] `packages/web/src/components/ui/Switch.tsx` (53L) — `UPG-CORE-MOTION-003`, `SELECT-002`
- [x] `packages/web/src/components/ui/SectionCard.tsx` (49L) — `UPG-CORE-DESIGN-005`
- [x] `packages/web/src/components/ui/Stat.tsx` (59L) — `UPG-CORE-MOTION-001,006`
- [x] `packages/web/src/components/ui/Skeleton.tsx` (47L) — `UPG-CORE-MOTION-001`
- [x] `packages/web/src/components/ui/EmptyState.tsx` (90L) — `UPG-CORE-DESIGN-006`
- [x] `packages/web/src/components/ui/ErrorState.tsx` (82L) — `UPG-CORE-BADGE-001`, `DESIGN-006`
- [x] `packages/web/src/components/ui/AsyncBoundary.tsx` (135L) — Clean
- [x] `packages/web/src/components/ui/ListRow.tsx` (31L) — Clean
- [x] `packages/web/src/components/ui/Kbd.tsx` (29L) — `UPG-CORE-BADGE-005`
- [x] `packages/web/src/components/layout/PageShell.tsx` (134L) — `UPG-CORE-DESIGN-004`
- [x] `packages/web/src/components/layout/PageTabs.tsx` (89L) — `UPG-CORE-MOTION-004`, `SELECT-004`
- [x] `packages/web/src/components/a11y/GlobalFocusRing.tsx` (47L) — Clean

### 1C. Home, UX, Registry, Settings & Diagnostics (27 Component Files)
- [x] `packages/web/src/components/HomePage.tsx` (428L) — `UPG-CORE-BUTTON-005`, `DESIGN-008,009`
- [x] `packages/web/src/components/HomeTeamUsage.tsx` (139L) — `UPG-CORE-MOTION-008`, `BUTTON-008`, `DESIGN-010`
- [x] `packages/web/src/components/home/NeedsAttention.tsx` (149L) — `UPG-CORE-BADGE-006`, `BUTTON-006`
- [x] `packages/web/src/components/home/RecentConversations.tsx` (121L) — `UPG-CORE-BADGE-007`, `BUTTON-007`
- [x] `packages/web/src/components/home/UsageCard.tsx` (216L) — `UPG-CORE-MOTION-007`, `SELECT-006`, `BUTTON-008`, `DESIGN-010`
- [x] `packages/web/src/components/home/TeamActivityCard.tsx` (181L) — `UPG-CORE-BADGE-008`, `MOTION-008`, `BUTTON-009`
- [x] `packages/web/src/components/ux/OnboardingCard.tsx` (194L) — `UPG-CORE-BADGE-009`, `BUTTON-010`, `DESIGN-011`
- [x] `packages/web/src/components/ux/ChatEmptyState.tsx` (52L) — `UPG-CORE-BUTTON-011`, `DESIGN-012`
- [x] `packages/web/src/components/ux/ComposerHints.tsx` (34L) — `UPG-CORE-BADGE-010`
- [x] `packages/web/src/components/ux/UnboundModelNotice.tsx` (112L) — `UPG-CORE-SELECT-007`, `BUTTON-012`, `DESIGN-013`
- [x] `packages/web/src/components/RegistryPage.tsx` (423L) — `UPG-CORE-BADGE-011`, `MOTION-008`, `SELECT-008`, `BUTTON-013`, `DESIGN-014`
- [x] `packages/web/src/components/RegistryInstallCard.tsx` (166L) — `UPG-CORE-BUTTON-014`, `DESIGN-015,016`
- [x] `packages/web/src/components/SettingsPage.tsx` (1,059L) — `UPG-SET-BADGE-002`, `SELECT-001`, `BUTTON-001`, `DESIGN-002`
- [x] `packages/web/src/components/settings/ThemeModeCard.tsx` (97L) — `UPG-SET-SELECT-002`
- [x] `packages/web/src/components/settings/MemorySettingsPanel.tsx` (385L) — `UPG-SET-SELECT-003`, `DESIGN-003`
- [x] `packages/web/src/components/settings/WidgetSettingsCard.tsx` (479L) — `UPG-SET-BADGE-003`, `SELECT-004`, `DESIGN-004`
- [x] `packages/web/src/components/UpdateCard.tsx` (231L) — `UPG-SET-BUTTON-002`
- [x] `packages/web/src/components/UpdateMotion.tsx` (189L) — `UPG-SET-BADGE-004`, `MOTION-001..003`
- [x] `packages/web/src/components/StorageUsageCard.tsx` (809L) — `UPG-SET-BADGE-005`, `MOTION-004`, `BUTTON-003`, `DESIGN-005`
- [x] `packages/web/src/components/HitlPolicyCard.tsx` (430L) — `UPG-SET-BADGE-006`, `SELECT-005`, `BUTTON-004`, `DESIGN-006`
- [x] `packages/web/src/components/NetworkPolicyCard.tsx` (185L) — `UPG-SET-SELECT-006`, `DESIGN-007`
- [x] `packages/web/src/components/KeyStorageCard.tsx` (141L) — `UPG-SET-BADGE-007`, `DESIGN-008`
- [x] `packages/web/src/components/PersonaCard.tsx` (135L) — `UPG-SET-BUTTON-005`, `DESIGN-009`
- [x] `packages/web/src/components/BackgroundModelCard.tsx` (67L) — `UPG-SET-SELECT-007`, `DESIGN-010`
- [x] `packages/web/src/components/ContextSettingsCard.tsx` (149L) — `UPG-SET-SELECT-008`, `DESIGN-011`
- [x] `packages/web/src/components/RollbackList.tsx` (169L) — `UPG-SET-DESIGN-012`
- [x] `packages/web/src/components/TokenHeatmap.tsx` (103L) — `UPG-SET-BADGE-001`, `DESIGN-001`

---

## 2. Shard 2 Coverage Checklist (50 Files Inspected 100% — `m1_shard2_audit.md`)

*Includes all 41 `src/components/` files in Shard 2 (3 in S2A + 38 in S2B) + all 8 `src/lib/charts/` files + `src/lib/markdown/highlight.ts` (cross-checked in S1A).*

### 2A. Assistant Entry & Chat Runtime (3 Files)
- [x] `packages/web/src/components/AssistantPage.tsx` (158L) — `UPG-CHAT-MOTION-005`, `BUTTON-007`, `DESIGN-002,003`
- [x] `packages/web/src/components/ChatPage.tsx` (14L) — Clean re-export shell
- [x] `packages/web/src/components/chat/ChatPageRuntime.tsx` (7,475L, **100% read L1–L7475**) — `UPG-CHAT-BADGE-001..007`, `MOTION-001..006`, `SELECT-001..006`, `BUTTON-001..006`, `DESIGN-001..007`

### 2B. Chat Subcomponents, Assistant Rail, Progress, Stream, Bars & Modals (38 Component Files)
- [x] `packages/web/src/components/chat/OrchestrationBar.tsx` (104L) — `UPG-CHAT-BADGE-008`, `MOTION-012`, `SELECT-010`
- [x] `packages/web/src/components/chat/MessageRow.tsx` (244L) — `UPG-CHAT-MOTION-011`, `BUTTON-008,014`, `DESIGN-014`
- [x] `packages/web/src/components/chat/ChatPrimitives.tsx` (434L) — `UPG-CHAT-MOTION-013`, `BUTTON-008`, `DESIGN-009,010`
- [x] `packages/web/src/components/chat/TrajectoryView.tsx` (571L) — `UPG-CHAT-BADGE-013`, `SELECT-011`, `BUTTON-015`, `DESIGN-012`
- [x] `packages/web/src/components/chat/ContextView.tsx` (626L) — `UPG-CHAT-MOTION-009,015`, `BUTTON-009`, `DESIGN-011`
- [x] `packages/web/src/components/chat/ArtifactPreviewPanel.tsx` (487L) — `UPG-CHAT-BADGE-016`, `MOTION-012`, `SELECT-010,014`, `BUTTON-008,015`
- [x] `packages/web/src/components/assistant/ConversationRail.tsx` (947L) — `UPG-CHAT-BADGE-009,010`, `MOTION-010,011`, `SELECT-013`, `BUTTON-012`, `DESIGN-016`
- [x] `packages/web/src/components/assistant/WorkspaceDialog.tsx` (164L) — `UPG-CHAT-BUTTON-014`, `DESIGN-018`
- [x] `packages/web/src/components/assistant/conversationTitle.ts` (63L) — Clean helper
- [x] `packages/web/src/components/progress/FlowDiagram.tsx` (94L) — `UPG-CHAT-BADGE-011`, `DESIGN-013`
- [x] `packages/web/src/components/progress/StepsList.tsx` (47L) — `UPG-CHAT-BADGE-011`, `DESIGN-013`
- [x] `packages/web/src/components/progress/status.ts` (111L) — `UPG-CHAT-BADGE-011`, `MOTION-009`
- [x] `packages/web/src/components/ChatChart.tsx` (107L) — `UPG-CHAT-MOTION-007,015`, `BUTTON-008`, `DESIGN-008`
- [x] `packages/web/src/components/AgentStreamBubble.tsx` (677L) — `UPG-CHAT-BADGE-014`, `MOTION-008`, `BUTTON-011`, `DESIGN-014`
- [x] `packages/web/src/components/MarkdownMessage.tsx` (354L) — `UPG-CHAT-MOTION-013,014`, `BUTTON-008`, `DESIGN-009,015`
- [x] `packages/web/src/components/ProgressPanel.tsx` (430L) — `UPG-CHAT-BADGE-011`, `MOTION-009,012`, `SELECT-010`, `DESIGN-013`
- [x] `packages/web/src/components/TodoPanel.tsx` (117L) — `UPG-CHAT-BADGE-012`, `MOTION-009`
- [x] `packages/web/src/components/ContextMeter.tsx` (43L) — `UPG-CHAT-DESIGN-017`
- [x] `packages/web/src/components/TurnProgressLine.tsx` (59L) — `UPG-CHAT-BADGE-017`, `MOTION-009`, `DESIGN-017`
- [x] `packages/web/src/components/TurnUndoBar.tsx` (152L) — `UPG-CHAT-MOTION-015`, `BUTTON-013`, `DESIGN-017`
- [x] `packages/web/src/components/SessionChangesBar.tsx` (54L) — `UPG-CHAT-BUTTON-013`, `DESIGN-017`
- [x] `packages/web/src/components/ChangeDiffDialog.tsx` (202L) — `UPG-CHAT-SELECT-014`, `DESIGN-018`
- [x] `packages/web/src/components/FileEditCard.tsx` (380L) — `UPG-CHAT-BADGE-016`, `SELECT-007`, `BUTTON-010`, `DESIGN-018`
- [x] `packages/web/src/components/FileRefPicker.tsx` (254L) — `UPG-CHAT-BADGE-016`, `MOTION-013`, `SELECT-008,012`, `DESIGN-018`
- [x] `packages/web/src/components/SlashCommandMenu.tsx` (49L) — `UPG-CHAT-MOTION-013`, `SELECT-012`
- [x] `packages/web/src/components/ModelSwitcher.tsx` (107L) — `UPG-CHAT-SELECT-009`, `BUTTON-014`
- [x] `packages/web/src/components/GoalBar.tsx` (43L) — `UPG-CHAT-BUTTON-013`, `DESIGN-017`
- [x] `packages/web/src/components/PlanReadyBar.tsx` (43L) — `UPG-CHAT-BADGE-014`, `BUTTON-013`, `DESIGN-017`
- [x] `packages/web/src/components/JobReadyBar.tsx` (55L) — `UPG-CHAT-BUTTON-013`, `DESIGN-017`
- [x] `packages/web/src/components/JobPanel.tsx` (120L) — `UPG-CHAT-BADGE-016`, `BUTTON-013`, `DESIGN-017`
- [x] `packages/web/src/components/SubagentRuns.tsx` (75L) — `UPG-CHAT-BUTTON-013`, `DESIGN-017`
- [x] `packages/web/src/components/ResumeBar.tsx` (46L) — `UPG-CHAT-BUTTON-013`, `DESIGN-017`
- [x] `packages/web/src/components/RoundLimitHint.tsx` (51L) — `UPG-CHAT-BUTTON-013`, `DESIGN-017`
- [x] `packages/web/src/components/MyTasksDialog.tsx` (164L) — `UPG-CHAT-SELECT-014`, `DESIGN-018`
- [x] `packages/web/src/components/RunningTurnBadge.tsx` (46L) — `UPG-CHAT-BADGE-009`, `MOTION-009`
- [x] `packages/web/src/components/UnfinishedTurnBadge.tsx` (20L) — `UPG-CHAT-BADGE-009`
- [x] `packages/web/src/components/PendingJobBadge.tsx` (43L) — `UPG-CHAT-BADGE-009`
- [x] `packages/web/src/components/ToolApprovalModal.tsx` (453L) — `UPG-CHAT-BADGE-015`, `SELECT-008`, `BUTTON-008,014`, `DESIGN-018`

### 2C. Charts & Markdown Highlighting Libs (9 Files)
- [x] `packages/web/src/lib/charts/palette.ts` (159L) — `UPG-CHAT-DESIGN-008`
- [x] `packages/web/src/lib/charts/tokens.ts` (160L) — `UPG-CHAT-MOTION-007`, `DESIGN-008`
- [x] `packages/web/src/lib/charts/exportHtml.ts` (58L) — `UPG-CHAT-MOTION-007`, `DESIGN-008`
- [x] `packages/web/src/lib/charts/renderer.ts` (1,340L) — `UPG-CHAT-MOTION-007`, `DESIGN-008`
- [x] `packages/web/src/lib/charts/spec.ts` (197L) — `UPG-CHAT-DESIGN-008`
- [x] `packages/web/src/lib/charts/catalog.ts` (320L) — Clean catalog
- [x] `packages/web/src/lib/charts/client.ts` (105L) — Clean IPC bridge
- [x] `packages/web/src/lib/charts/tools.ts` (272L) — Clean LLM tool schema
- [x] `packages/web/src/lib/markdown/highlight.ts` (165L) — Hardcoded `"github-light"`/`"github-dark"` Shiki themes (cross-ref `UPG-CHAT-MOTION-014` / `DESIGN-015`)

---

## 3. Shard 3 Coverage Checklist (32 Files Inspected 100% — `m1_shard3_audit.md`)

- [x] `packages/web/src/components/ModelPage.tsx` (207L)
- [x] `packages/web/src/components/ModelTraceView.tsx` (532L)
- [x] `packages/web/src/components/ModelUsageView.tsx` (416L)
- [x] `packages/web/src/components/model/AccountFilterRow.tsx` (48L)
- [x] `packages/web/src/components/model/AgentPanel.tsx` (580L)
- [x] `packages/web/src/components/model/Avatar.tsx` (5–6L)
- [x] `packages/web/src/components/model/BackupPanel.tsx` (250L)
- [x] `packages/web/src/components/model/CloudSyncCard.tsx` (337L)
- [x] `packages/web/src/components/model/ConsolePanel.tsx` (168L)
- [x] `packages/web/src/components/model/DomesticCard.tsx` (89L)
- [x] `packages/web/src/components/model/GlobalModelSettings.tsx` (186L)
- [x] `packages/web/src/components/model/ImageModelSettings.tsx` (199L)
- [x] `packages/web/src/components/model/MergedQuotaStrip.tsx` (41L)
- [x] `packages/web/src/components/model/ModelCatalogPanel.tsx` (721L)
- [x] `packages/web/src/components/model/ModelTracePanel.tsx` (265L)
- [x] `packages/web/src/components/model/ModelUsagePanel.tsx` (271L)
- [x] `packages/web/src/components/model/MorePanel.tsx` (554L)
- [x] `packages/web/src/components/model/ProviderList.tsx` (1,148L)
- [x] `packages/web/src/components/model/QuotaCards.tsx` (78L)
- [x] `packages/web/src/components/model/QuotaReminder.tsx` (153L)
- [x] `packages/web/src/components/model/QuotaTrend.tsx` (162L)
- [x] `packages/web/src/components/model/QuotaTrendCard.tsx` (95L)
- [x] `packages/web/src/components/model/RoutingPanel.tsx` (510L)
- [x] `packages/web/src/components/model/RunPanel.tsx` (294L)
- [x] `packages/web/src/components/model/SearchProviderSettings.tsx` (145L)
- [x] `packages/web/src/components/model/SectionCard.tsx` (43L)
- [x] `packages/web/src/components/model/SourceSetupPanel.tsx` (757L)
- [x] `packages/web/src/components/model/SubscriptionRow.tsx` (260L)
- [x] `packages/web/src/components/model/WindowBar.tsx` (67L)
- [x] `packages/web/src/components/model/modelPageBits.tsx` (338L)
- [x] `packages/web/src/components/model/quotaBadge.ts` (13L)
- [x] `packages/web/src/components/model/useModelPage.ts` (1,935L)

---

## 4. Census Notes for Downstream M2/M3 Milestones
1. **Total M1 Inspected Files:** **163 files** (`81` Shard 1 + `50` Shard 2 + `32` Shard 3; zero skipped ranges; `134 / 134` M1 `src/components/` files covered).
2. **Flagged for M2 (Shards 4–5):** `components/knowledge/*` actually has **24** non-test files (`21` in `knowledge/` + `3` in `knowledge/canvas/` vs `18` listed in `PROJECT.md`), making Shard 4 **27 files** total; `src/lib/plugins/{homeCards,installedNotice,pluginPageFrame}.ts` flagged for Shard 5.
3. **Additional `src/lib/` UI-coupled helpers discovered:** `src/lib/palette/*` (7 files supporting `CommandPalette`), `src/lib/chatScroll.ts`, `src/lib/progress/{model,useConversationProgress}.ts`.


---

# `d:\Heming` Complete M2 Directory Boundary & Shards 4–6 File Coverage Checklist (`m2_dir_verification.md`)

**Verified Date:** 2026-11-22  
**Workspace Root:** `d:\Heming` (Read-Only Empirical Scan)  
**Scope:** Complete Excluded Plugin Directories, Complete Non-UI Directories Verification (10 dirs), and Complete Per-File Coverage Checklists for **Shard 4** (44 files), **Shard 5** (49 files), and **Shard 6** (all non-test & asset files across `packages/desktop/`, `packages/setup/`, `packages/infohub/`, `splash-pipa-workbench/`, and `scripts/`).

---

## 1. Complete Excluded Plugin Directories (`插件目录 — 排除`)

Empirical PowerShell scan across `d:\Heming\plugin-kit\`, `d:\Heming\plugins-catalog\`, and `d:\Heming\vendor\magpie-core\plugins\` (excluding `node_modules/`, `dist/`, `.venv/`, `__pycache__/`):

### 1.1 Summary Table

| Excluded Directory | Total Files | `plugin.json` Manifests | `.html/.css/.tsx` Files Inside | Exclusion Rationale | Non-Plugin UI Files Inside? |
|---|---:|---:|---:|---|---|
| `plugin-kit\` | 310 | 16 | 26 | Official first-party plugin SDK, examples, templates, and sandboxed widget/page plugin sources (`pnpm-workspace.yaml`, `scripts/plugin-lint.mjs`). | **0** (all 26 UI files belong to `examples/` or `plugins/` or `templates/` plugin bundles) |
| `plugins-catalog\` | 14 | 7 | 0 | Built/published versioned plugin release catalog (`plugin.json` + `.tgz`/metadata). | **0** |
| `vendor\magpie-core\plugins\` | 15 | 0 | 0 | Vendored upstream `yetone/magpie` v0.1.3246 Go gateway internal routing/middleware subpackages (`all`, `budget`, `gateway`, `groups`, `library`, `middleware`, `otel`, `redact`, `rotation`, `routing`, `search`, `sessions`, `tools`, `usage`, `warmups`). | **0** |

### 1.2 Exact `plugin.json` Manifest Inventory (23 Manifests Total)

#### `plugin-kit\` (16 manifests)
| # | Relative Path | `id` | `name` | `version` |
|---:|---|---|---|---|
| 1 | `plugin-kit\examples\01-hello-skill\plugin.json` | `acme.hello-skill` | 周报助手 | `1.0.0` |
| 2 | `plugin-kit\examples\02-mcp-and-commands\plugin.json` | `acme.report-toolkit` | 报告工具箱 | `1.2.0` |
| 3 | `plugin-kit\examples\03-commands\plugin.json` | `acme.shortcuts` | 快捷入口集 | `1.0.0` |
| 4 | `plugin-kit\examples\04-widget-bundle\plugin.json` | `heming.demo-widget` | 示例小组件 | `1.0.0` |
| 5 | `plugin-kit\examples\05-plugin-page\plugin.json` | `acme.ops-board` | 运维看板 | `1.0.0` |
| 6 | `plugin-kit\examples\_invalid\demo-bad\plugin.json` | `heming.demo-bad` | 坏包示例 | `0.0.1` |
| 7 | `plugin-kit\examples\_invalid\page-entry-on-declarative\plugin.json` | `heming.demo-bad-page` | 坏页面示例 | `0.0.1` |
| 8 | `plugin-kit\plugins\automations\plugin.json` | `heming.automations` | 自动化 | `1.0.0` |
| 9 | `plugin-kit\plugins\infohub\plugin.json` | `heming.infohub` | 信息中枢 | `1.6.0` |
| 10 | `plugin-kit\plugins\infohub-collector\plugin.json` | `heming.infohub-collector` | InfoHub 采集桥 | `0.3.0` |
| 11 | `plugin-kit\plugins\pet-widget\plugin.json` | `heming.pet` | 桌宠 | `1.0.2` |
| 12 | `plugin-kit\plugins\studio\plugin.json` | `heming.studio` | 建模室 | `0.2.2` |
| 13 | `plugin-kit\plugins\video-editor\plugin.json` | `heming.video-editor` | 剪辑室 | `0.1.0` |
| 14 | `plugin-kit\plugins\workflow-kit\plugin\plugin.json` | `heming.workflow-kit` | 工作流引擎 | `1.4.0` |
| 15 | `plugin-kit\templates\bundle\plugin.json` | `{{id}}` | `{{name}}` | `0.1.0` |
| 16 | `plugin-kit\templates\manifest\plugin.json` | `{{id}}` | `{{name}}` | `0.1.0` |

> **UI files inside `plugin-kit\` (26 files — all plugin-scoped, verified 0 non-plugin UI files):**
> `examples\04-widget-bundle\files\index.html`; `plugins\automations\files\{background.html,index.html}`; `plugins\infohub\files\{index.html,styles\app.css}`; `plugins\pet-widget\{index.html,src\main.tsx,src\components\pet\PetWindow*.tsx}`; `plugins\studio\src\{base.css,index.html,viewport.css,ui\panels.css,ui\timeline.css}`; `plugins\video-editor\src\{base.css,index.html,ui\ai.css,ui\panels.css,ui\preview.css,ui\timeline.css}`; `plugins\workflow-kit\public\{canvas.css,index.html,style.css}`; `templates\bundle\files\index.html`.

#### `plugins-catalog\` (7 manifests)
| # | Relative Path | `id` | `name` | `version` |
|---:|---|---|---|---|
| 1 | `plugins-catalog\heming.automations\1.0.0\plugin.json` | `heming.automations` | 自动化 | `1.0.0` |
| 2 | `plugins-catalog\heming.infohub\1.2.0\plugin.json` | `heming.infohub` | 信息中枢 | `1.2.0` |
| 3 | `plugins-catalog\heming.infohub\1.3.0\plugin.json` | `heming.infohub` | 信息中枢 | `1.3.0` |
| 4 | `plugins-catalog\heming.infohub\1.4.0\plugin.json` | `heming.infohub` | 信息中枢 | `1.4.0` |
| 5 | `plugins-catalog\heming.pet\1.0.2\plugin.json` | `heming.pet` | 桌宠 | `1.0.2` |
| 6 | `plugins-catalog\heming.studio\0.2.2\plugin.json` | `heming.studio` | 建模室 | `0.2.2` |
| 7 | `plugins-catalog\heming.video-editor\0.1.0\plugin.json` | `heming.video-editor` | 剪辑室 | `0.1.0` |

> **Boundary Confirmation:** `packages\infohub\` is **NOT** a plugin (it is the standalone Python native engine & PySide6 desktop GUI `infohub/ui/*`). Likewise `packages\desktop\plugin-*.js` and `packages\web\src\components\plugins\*` are **host-side non-plugin** infrastructure and remain **included**.

---

## 2. Complete Non-UI Directories Verification (`非 UI 目录核验`)

Scanned extensions: `.html`, `.htm`, `.css`, `.scss`, `.tsx`, `.jsx`, `.vue`, `.svelte`, `.qss`.  
Scanned keywords (`.js`, `.mjs`, `.cjs`, `.ts`, `.py`, `.go`, `.sh`, `.md`): `PySide6|PyQt|tkinter|BrowserWindow|createWindow|QApplication|QMainWindow|QWidget`.

| Directory | Total Files (excl. deps/build) | UI Extension Hits | Keyword Hits | Empirical Finding & Disposition |
|---|---:|---:|---:|---|
| `packages\server\` | 61 | **0** | **0** | Pure Express 5 + WebSocket + SQLite backend API (`@heming/server`). **Confirmed 0 UI files.** |
| `packages\cli\` | 51 | **0** | **0** | Pure Node/TSX CLI (`@heming/cli`, stdout/terminal only). **Confirmed 0 UI files.** |
| `packages\shared\` | 22 | **0** | 1 | 1 comment hit in `packages\shared\src\plugin\widget.ts:20` (JSDoc mentioning `BrowserWindow.fromWebContents`). **Confirmed 0 UI files.** |
| `services\agent-pipeline\` | 363 | **0** | **0** | Pure Python FastAPI/graph agent service (`src/agent_pipeline/*.py`). **Confirmed 0 UI files.** |
| `scripts\` | 41 | **0** | 1 | 1 allowlist string hit in `scripts\runtime-slim.mjs:45` (`["Lib", "tkinter"]` — strips tkinter from bundled Python). Note: `make-installer-assets.py`, `make-setup-assets.py`, `make-widget-tray-icon.mjs`, and `design-audit.mjs` generate/audit visual assets and are audited in **Shard 6**. **0 HTML/CSS/GUI files.** |
| `docs\` | 242 | **0** | 41 | All 41 keyword hits are Markdown prose/architecture specs/plans (`docs/planning/*`, `docs/research/*`, `docs/superpowers/*`) referencing Electron/PySide6 design. **0 HTML/CSS/product UI files.** |
| `deploy\` | 4 | **0** | **0** | Deployment scripts/configs (`nginx-heming.conf`, `heming-api.service`, `install-app.sh`, `provision.sh`). **Confirmed 0 UI files.** |
| `evals\` | 223 (155 non-vcs/non-deps) | 1 | **0** | `223` total files on disk (`baselines: 4, cases: 51, fixtures: 148, reports: 8, runner: 11, tools: 1`; `155` when excluding nested fixture `.git`/`.node_modules`). 1 fixture HTML file: `evals\fixtures\bench-fix-git\site\index.html` (2 lines: `<h1>My Site</h1><p>v1</p>`), an agent git-fix evaluation test fixture, NOT Heming product UI. **0 product UI files.** |
| `data\` | 3 | **0** | **0** | Runtime SQLite DB files (`heming.db*`). **Confirmed 0 UI files.** |
| `vendor\magpie-core\` (excl. `plugins\`) | 1,896 | 11 | **0** | 11 upstream vendored HTML/CSS files (`internal/browserext/ext/popup.html`, `internal/gateway/keypage.html`, `internal/gui/assets/{index.html,*.css}`). Verified via `vendor\magpie-core\PROVENANCE.md:11,22-23` & `scripts\build-magpie-core.mjs:114-115`: compiled strictly with **`CGO_ENABLED=0 go build -tags nogui`** (*"`nogui` 构建不链接原生 GUI"*). Inactive dead upstream assets, NOT active Heming UI. |

**Conclusion of Part B:** Zero un-audited active non-plugin UI files exist outside `packages/web/`, `packages/desktop/`, `packages/setup/`, `packages/infohub/infohub/ui/` (+ `digest.py` HTML generator), `splash-pipa-workbench/`, and `scripts/` visual asset/audit tooling.

---

## 3. Shard 4 Per-File Coverage Checklist (44 Files: 27 Non-Test + 17 Test)

Total files enumerated on disk: **44 files** (41 under `packages/web/src/components/knowledge/` + 3 under `packages/web/src/components/`).  
- **Non-test files inspected in full (100% line coverage):** **27 files**  
- **Test files (`*.test.*`) excluded from visual audit:** **17 files**

### 3.1 Non-Test Files Inspected in Full (27 / 27)

| # | Relative Path (from `d:\Heming`) | Lines | Role | Audit Status |
|---|---|---|---|---|
| 1 | `packages/web/src/components/knowledge/KnowledgePage.tsx` | 1568 | Three-pane Knowledge Vault workbench | Audited (14 entries) |
| 2 | `packages/web/src/components/knowledge/FileTree.tsx` | 416 | Collapsible file tree & context menu | Audited (6 entries) |
| 3 | `packages/web/src/components/knowledge/EditorPane.tsx` | 230 | Markdown editor / split preview host | Audited (3 entries) |
| 4 | `packages/web/src/components/knowledge/editorCodeMirror.ts` | 160 | Lazy CodeMirror 6 theme & highlight | Audited (1 entry) |
| 5 | `packages/web/src/components/knowledge/PreviewPane.tsx` | 456 | Markdown + wikilink + embed preview | Audited (4 entries) |
| 6 | `packages/web/src/components/knowledge/BacklinkPane.tsx` | 272 | 5-tab right inspector (links/outline/props) | Audited (4 entries) |
| 7 | `packages/web/src/components/knowledge/GraphPane.tsx` | 133 | Vault graph scope/depth wrapper | Audited (1 entry) |
| 8 | `packages/web/src/components/knowledge/SearchPanel.tsx` | 203 | Obsidian-subset search & syntax hints | Audited (5 entries) |
| 9 | `packages/web/src/components/knowledge/TagPanel.tsx` | 107 | Tag count & filter panel | Audited (3 entries) |
| 10 | `packages/web/src/components/knowledge/TeamKnowledgeView.tsx` | 150 | Team read-only knowledge browser | Audited (4 entries) |
| 11 | `packages/web/src/components/knowledge/QuickOpen.tsx` | 167 | `Ctrl/Cmd+O` quick switcher modal | Audited (3 entries) |
| 12 | `packages/web/src/components/knowledge/NewNoteDialog.tsx` | 103 | New note + template dialog | Audited (2 entries) |
| 13 | `packages/web/src/components/knowledge/PromptDialog.tsx` | 87 | Single-line input prompt modal | Audited (1 entry) |
| 14 | `packages/web/src/components/knowledge/StandardCheckDialog.tsx` | 207 | Karpathy standard check & repair dialog | Audited (2 entries) |
| 15 | `packages/web/src/components/knowledge/VaultSettingsDialog.tsx` | 124 | Daily note folder/format/template dialog | Audited (2 entries) |
| 16 | `packages/web/src/components/knowledge/daily.ts` | 94 | Pure daily-note config & localStorage | Audited (pure logic, 0 UI defects) |
| 17 | `packages/web/src/components/knowledge/model.ts` | 90 | Pure tree/path utility functions | Audited (pure logic, 0 UI defects) |
| 18 | `packages/web/src/components/knowledge/quickOpenModel.ts` | 60 | Pure quick-open ranking adapter | Audited (pure logic, 0 UI defects) |
| 19 | `packages/web/src/components/knowledge/remarkWikiLinks.ts` | 108 | Pure remark mdast wikilink plugin | Audited (pure logic, 0 UI defects) |
| 20 | `packages/web/src/components/knowledge/wikilinks.ts` | 177 | Pure wikilink resolver & href codec | Audited (pure logic, 0 UI defects) |
| 21 | `packages/web/src/components/knowledge/testFixtures.ts` | 116 | Shared VaultIndex test fixtures | Audited (test helper, 0 UI defects) |
| 22 | `packages/web/src/components/knowledge/canvas/CanvasPane.tsx` | 677 | SVG Obsidian Canvas editor/viewer | Audited (4 entries) |
| 23 | `packages/web/src/components/knowledge/canvas/canvasModel.ts` | 604 | Pure `.canvas` JSON model & geometry | Audited (pure logic, 0 UI defects) |
| 24 | `packages/web/src/components/knowledge/canvas/index.ts` | 51 | Canvas barrel exports | Audited (exports only, 0 UI defects) |
| 25 | `packages/web/src/components/WikiPanel.tsx` | 409 | Personal LLM Wiki 3-view panel | Audited (7 entries) |
| 26 | `packages/web/src/components/WikiGraphView.tsx` | 398 | Interactive SVG force-graph canvas | Audited (4 entries) |
| 27 | `packages/web/src/components/graphViewport.ts` | 170 | Pure anchor-zoom viewport math | Audited (pure logic, 0 UI defects) |

### 3.2 Test Files Excluded (`*.test.*`, 17 files)

| # | Relative Path (from `d:\Heming`) | Lines | Status |
|---|---|---|---|
| 1 | `packages/web/src/components/knowledge/BacklinkPane.test.tsx` | 143 | Excluded (`*.test.*`) |
| 2 | `packages/web/src/components/knowledge/daily.test.tsx` | 130 | Excluded (`*.test.*`) |
| 3 | `packages/web/src/components/knowledge/EditorPane.test.tsx` | 189 | Excluded (`*.test.*`) |
| 4 | `packages/web/src/components/knowledge/FileTree.test.tsx` | 176 | Excluded (`*.test.*`) |
| 5 | `packages/web/src/components/knowledge/GraphPane.test.tsx` | 66 | Excluded (`*.test.*`) |
| 6 | `packages/web/src/components/knowledge/KnowledgePage.test.tsx` | 589 | Excluded (`*.test.*`) |
| 7 | `packages/web/src/components/knowledge/KnowledgePagePublish.test.tsx` | 107 | Excluded (`*.test.*`) |
| 8 | `packages/web/src/components/knowledge/model.test.ts` | 97 | Excluded (`*.test.*`) |
| 9 | `packages/web/src/components/knowledge/PreviewPane.test.tsx` | 303 | Excluded (`*.test.*`) |
| 10 | `packages/web/src/components/knowledge/QuickOpen.test.tsx` | 83 | Excluded (`*.test.*`) |
| 11 | `packages/web/src/components/knowledge/SearchPanel.test.tsx` | 99 | Excluded (`*.test.*`) |
| 12 | `packages/web/src/components/knowledge/StandardCheckDialog.test.tsx` | 108 | Excluded (`*.test.*`) |
| 13 | `packages/web/src/components/knowledge/TagPanel.test.tsx` | 68 | Excluded (`*.test.*`) |
| 14 | `packages/web/src/components/knowledge/TeamKnowledgeView.test.tsx` | 110 | Excluded (`*.test.*`) |
| 15 | `packages/web/src/components/knowledge/wikilinks.test.ts` | 92 | Excluded (`*.test.*`) |
| 16 | `packages/web/src/components/knowledge/canvas/canvasModel.test.ts` | 407 | Excluded (`*.test.*`) |
| 17 | `packages/web/src/components/knowledge/canvas/CanvasPane.test.tsx` | 299 | Excluded (`*.test.*`) |

---

## 4. Shard 5 Per-File Coverage Checklist (49 Files Enumerated: 33 Non-Test Audited, 16 Test Excluded)

| # | Relative Path (from `d:\Heming`) | Type | Lines | Audit Status | Notes |
|---|---|---|---:|---|---|
| 1 | `packages/web/src/components/PluginsPage.tsx` | Non-test | 852 | Audited (L1–L852) | Top-level Plugins/Capabilities host |
| 2 | `packages/web/src/components/SkillsPage.tsx` | Non-test | 1020 | Audited (L1–L1020) | `SkillsView` + legacy `SkillsPage` wrapper |
| 3 | `packages/web/src/components/InterfacesPage.tsx` | Non-test | 759 | Audited (L1–L759) | `InterfacesView` + legacy `InterfacesPage` wrapper |
| 4 | `packages/web/src/components/TeamPage.tsx` | Non-test | 954 | Audited (L1–L954) | Top-level Team page (workspace/feed/board) |
| 5 | `packages/web/src/components/TeamBoardPage.tsx` | Non-test | 312 | Audited (L1–L312) | Legacy activity board view (`TeamBoardView`) |
| 6 | `packages/web/src/components/mcp/SystemCapabilityStatus.tsx` | Non-test | 182 | Audited (L1–L182) | Built-in MCP capability status strip |
| 7 | `packages/web/src/components/mcp/SystemCapabilityStatus.test.tsx` | Test | 196 | Excluded (Test) | — |
| 8 | `packages/web/src/components/plugins/BundlePluginCard.tsx` | Non-test | 173 | Audited (L1–L173) | Bundle/widget plugin card |
| 9 | `packages/web/src/components/plugins/BundlePluginCard.test.tsx` | Test | 146 | Excluded (Test) | — |
| 10 | `packages/web/src/components/plugins/InstallDialog.tsx` | Non-test | 582 | Audited (L1–L582) | Plugin install/update & signature preview modal |
| 11 | `packages/web/src/components/plugins/InstallDialog.catalog.test.tsx` | Test | 121 | Excluded (Test) | — |
| 12 | `packages/web/src/components/plugins/OnlineCatalogPanel.tsx` | Non-test | 165 | Audited (L1–L165) | Inline cloud plugin catalog panel |
| 13 | `packages/web/src/components/plugins/OnlineCatalogPanel.test.tsx` | Test | 103 | Excluded (Test) | — |
| 14 | `packages/web/src/components/plugins/PluginBundlePage.tsx` | Non-test | 412 | Audited (L1–L412) | Sandboxed `widget://` iframe plugin page host |
| 15 | `packages/web/src/components/plugins/PluginBundlePage.test.tsx` | Test | 669 | Excluded (Test) | — |
| 16 | `packages/web/src/components/plugins/PluginCard.tsx` | Non-test | 197 | Audited (L1–L197) | Installed declarative plugin card |
| 17 | `packages/web/src/components/plugins/PluginDeclarativePage.tsx` | Non-test | 548 | Audited (L1–L548) | Declarative block-based plugin page host |
| 18 | `packages/web/src/components/plugins/PluginDeclarativePage.test.tsx` | Test | 315 | Excluded (Test) | — |
| 19 | `packages/web/src/components/plugins/PluginDetailDialog.tsx` | Non-test | 474 | Audited (L1–L474) | Plugin detail modal + kind toggles + tool packs |
| 20 | `packages/web/src/components/plugins/PluginDetailDialog.test.tsx` | Test | 93 | Excluded (Test) | — |
| 21 | `packages/web/src/components/plugins/PluginHomeCards.tsx` | Non-test | 127 | Audited (L1–L127) | Home plugin summary cards & quick actions |
| 22 | `packages/web/src/components/plugins/PluginHomeCards.test.tsx` | Test | 179 | Excluded (Test) | — |
| 23 | `packages/web/src/components/plugins/PluginPageHost.tsx` | Non-test | 38 | Audited (L1–L38) | Pure router wrapper (no direct visual defects) |
| 24 | `packages/web/src/components/plugins/PluginPageIcon.tsx` | Non-test | 70 | Audited (L1–L70) | Icon token mapper for declarative pages |
| 25 | `packages/web/src/components/plugins/PluginPermissionList.tsx` | Non-test | 74 | Audited (L1–L74) | Permission declaration summary box |
| 26 | `packages/web/src/components/plugins/PluginPermissionList.test.tsx` | Test | 63 | Excluded (Test) | — |
| 27 | `packages/web/src/components/plugins/PluginRepositoryDialog.tsx` | Non-test | 200 | Audited (L1–L200) | Cloud plugin repository search & install modal |
| 28 | `packages/web/src/components/plugins/PluginStats.tsx` | Non-test | 75 | Audited (L1–L75) | Capability overview stats strip |
| 29 | `packages/web/src/components/plugins/PluginToolPanel.tsx` | Non-test | 293 | Audited (L1–L293) | Tool catalog search, collapsible groups & packs |
| 30 | `packages/web/src/components/plugins/PluginToolPanel.test.tsx` | Test | 167 | Excluded (Test) | — |
| 31 | `packages/web/src/components/plugins/PluginsPage.capabilities.test.tsx` | Test | 1143 | Excluded (Test) | — |
| 32 | `packages/web/src/components/plugins/RemovePluginDialog.tsx` | Non-test | 49 | Audited (L1–L49) | Uses `ConfirmDialog` + `Button` (`size="md"`) |
| 33 | `packages/web/src/components/plugins/SystemPluginCard.tsx` | Non-test | 51 | Audited (L1–L51) | Built-in pinned read-only system plugin card |
| 34 | `packages/web/src/components/plugins/UnitDiagnostics.tsx` | Non-test | 133 | Audited (L1–L133) | Capability unit diagnostics panel |
| 35 | `packages/web/src/components/plugins/UnitListView.tsx` | Non-test | 468 | Audited (L1–L468) | Unified capability unit list & filters |
| 36 | `packages/web/src/components/plugins/UnitListView.test.tsx` | Test | 327 | Excluded (Test) | — |
| 37 | `packages/web/src/components/plugins/shared.tsx` | Non-test | 126 | Audited (L1–L126) | Shared styles, `Switch` re-export, `DiffChips` |
| 38 | `packages/web/src/components/plugins/viewModel.ts` | Non-test | 475 | Audited (L1–L475) | Pure view-model logic & label text formatting |
| 39 | `packages/web/src/components/plugins/viewModel.filter.test.ts` | Test | 99 | Excluded (Test) | — |
| 40 | `packages/web/src/components/skills/SkillHubPanel.tsx` | Non-test | 1410 | Audited (L1–L1410) | Community skill marketplace, key/preview/bulk modals |
| 41 | `packages/web/src/components/skills/SkillHubPanel.test.tsx` | Test | 679 | Excluded (Test) | — |
| 42 | `packages/web/src/components/team/TeamActivityPanel.tsx` | Non-test | 212 | Audited (L1–L212) | Workspace event timeline collapsible card |
| 43 | `packages/web/src/components/team/TeamPlanPanel.tsx` | Non-test | 341 | Audited (L1–L341) | Team plans & linked task progress card |
| 44 | `packages/web/src/components/team/TeamSchedulePanel.tsx` | Non-test | 115 | Audited (L1–L115) | Due-date schedule buckets collapsible card |
| 45 | `packages/web/src/components/team/TeamTaskBoard.tsx` | Non-test | 503 | Audited (L1–L503) | Drag-and-drop 5-column Kanban task board |
| 46 | `packages/web/src/components/team/TeamTaskBoard.test.tsx` | Test | 344 | Excluded (Test) | — |
| 47 | `packages/web/src/components/team/TeamTaskPanel.tsx` | Non-test | 1348 | Audited (L1–L1348) | Full task list, inline forms, comments, review |
| 48 | `packages/web/src/components/team/TeamWorkspace.tsx` | Non-test | 1260 | Audited (L1–L1260) | Team sidebar, summary, members, report/discover |
| 49 | `packages/web/src/components/team/TeamWorkspace.test.tsx` | Test | 1779 | Excluded (Test) | — |

*(Note: `PluginPageHost.tsx` and `viewModel.ts` contain pure routing/data logic with zero direct JSX/styling defects; `RemovePluginDialog.tsx` wraps `ConfirmDialog` cleanly aside from shared `Button` sizing covered in `UPG-PLG-BUTTON-001`. Across the 49 rows above: `5 + 1 + 20 + 1 + 6 = 33` non-test files and `1 + 12 + 1 + 2 = 16` test files.)*

### 4.1 Shard 5 Supporting Domain, Protocol & UI Token Libraries (`packages/web/src/lib/{plugins,pluginPageFrame.ts,pages,ui,team}`)

Cross-milestone sync with M1 (`explorer_lib_plugins`): all **80 files** (**41 non-test** = 10,434 lines; **39 test** = 10,070 lines) across `packages/web/src/lib/plugins/*`, `packages/web/src/lib/pluginPageFrame.ts`, `packages/web/src/lib/pages/*`, `packages/web/src/lib/ui/*`, and `packages/web/src/lib/team/*` were verified as non-UI domain/protocol/helper logic (`0` direct JSX component defects, with icon and tab token definitions cross-referenced in Shard 5 `UPG-PLG-BADGE-004` and `UPG-PLG-MOTION-004`):

| Library Subtree | Total Files | Non-Test Files (Lines) | Test Files (Lines) | Non-Test File Inventory & Cross-References |
|---|---:|---:|---:|---|
| `packages/web/src/lib/plugins/*` | 34 | 15 (7,501L) | 19 (7,334L) | `catalog.ts` (336L), `catalogClient.ts` (197L), `descriptors.ts` (238L), `homeCards.ts` (283L), `index.ts` (66L), `installedNotice.ts` (136L), `integrity.ts` (114L), `manifest.ts` (1,872L), `marketClient.ts` (220L), `permissions.ts` (130L), `signature.ts` (467L), `store.ts` (2,797L), `system.ts` (142L), `toolCeiling.ts` (51L), `tools.ts` (452L). Pure plugin manifest/store/signature/catalog domain logic (**0 UI defects**). |
| `packages/web/src/lib/pluginPageFrame.ts` | 1 | 1 (190L) | 0 (0L) | `pluginPageFrame.ts` (190L). Sandboxed `widget://` iframe protocol & postMessage frame helper (**0 UI defects**). |
| `packages/web/src/lib/pages/*` | 5 | 4 (274L) | 1 (208L) | `icons.ts` (50L — `PLUGIN_PAGE_ICON_IDS` `L9-L31` cross-referenced in `UPG-PLG-BADGE-004`), `ids.ts` (32L), `registry.ts` (142L), `usePluginPages.ts` (50L). |
| `packages/web/src/lib/ui/*` | 3 | 2 (160L) | 1 (138L) | `tabStyles.ts` (22L — `L12-L22` cross-referenced in `UPG-PLG-MOTION-004`), `tabs.ts` (138L). |
| `packages/web/src/lib/team/*` | 37 | 19 (2,309L) | 18 (2,390L) | `assignedTasks.ts` (135L), `assigneeGroups.ts` (112L), `digest.ts` (227L), `findTasks.ts` (147L), `labels.ts` (64L), `load.ts` (78L), `myTaskBadge.ts` (63L), `myTaskPrompt.ts` (107L), `roles.ts` (44L), `schedule.ts` (107L), `selection.ts` (19L), `share.ts` (438L), `taskAge.ts` (63L), `taskResult.ts` (53L), `teamBrief.ts` (111L), `teamKnowledgeShare.ts` (46L), `teamKnowledgeStore.ts` (108L), `teamSummary.ts` (80L), `weeklyReport.ts` (307L). Pure team data/report/sync domain helpers (**0 UI defects**). |

---

## 5. Shard 6 Per-File Coverage Checklist

Directory totals (excluding `node_modules/`, `dist/`, `.venv/`, `__pycache__/`, `.pytest_cache/`, `release/`, `out/`, `runtime/`, `web-dist/`, `build/win-unpacked/`, `.egg-info/`):
- `packages\desktop\`: 138 source files (80 non-test incl. `module-fixture.test-helper.js`, 58 `*.test.js`)
- `packages\setup\`: 36 source files (26 non-test, 10 test)
- `packages\infohub\`: 50 source files (30 non-test, 20 test)
- `splash-pipa-workbench\`: 11 files (11 non-test)
- `scripts\`: 41 files (37 non-test, 4 test)

Every UI, visual, window-chrome, bridge, installer, asset-generation, and audit file inspected in Shard 6 (with exact line counts verified via `[System.IO.File]::ReadAllLines()`):

### 5.1 `packages\desktop\` (20 inspected files + 5 binary/asset inventory)
| # | Relative Path | Lines | Bytes | Role & Inspection Status |
|---:|---|---:|---:|---|
| 1 | `packages\desktop\splash.html` | 311 | 11,914 | Line-by-line full read (wordmark SVG, particles, core dot, audio, reduced-motion) |
| 2 | `packages\desktop\quick-ask.html` | 227 | 9,793 | Line-by-line full read (Quick Ask floating search/result window) |
| 3 | `packages\desktop\title-bar.js` | 154 | 6,432 | Line-by-line full read (Win32 `titleBarOverlay` / macOS `trafficLightPosition` colors & height) |
| 4 | `packages\desktop\splash-config.js` | 102 | 4,406 | Line-by-line full read (boot timeline constants & `splashWindowOptions`) |
| 5 | `packages\desktop\splash-lifecycle.js` | 194 | 8,228 | Line-by-line full read (splash close/skip/watchdog/BootWave wiring) |
| 6 | `packages\desktop\main.js` | 2,105 | 94,827 | Line-by-line full read (Electron BrowserWindows, Quick Ask, Menu, Tray/Host wiring, dialogs) |
| 7 | `packages\desktop\smoke\renderer.html` | 11 | 301 | Line-by-line full read (headless bridge smoke fixture) |
| 8 | `packages\desktop\preload.js` | 701 | 40,968 | Full read (host IPC bridge verification) |
| 9 | `packages\desktop\quickAsk.js` | 103 | 3,647 | Full read (Quick Ask sandboxed preload bridge) |
| 10 | `packages\desktop\widget-preload.js` | 248 | 13,853 | Full read (widget sandbox preload) |
| 11 | `packages\desktop\widget-frame-bridge.js` | 250 | 9,575 | Full read (iframe postMessage bridge) |
| 12 | `packages\desktop\widget-theme.js` | 44 | 1,612 | Full read (persisted light/dark theme helper) |
| 13 | `packages\desktop\plugin-window.js` | 679 | 27,904 | Full read (host widget window options & tray spec) |
| 14 | `packages\desktop\plugin-host.js` | 2,307 | 93,253 | Inspected tray/menu/BrowserWindow creation (`L780-L920` + keyword scan) |
| 15 | `packages\desktop\window-state.js` | 152 | 5,710 | Full read (window bounds & maximize state persistence) |
| 16 | `packages\desktop\home-cards.js` | 254 | 10,419 | Full read (host home card projection) |
| 17 | `packages\desktop\notify-bridge.js` | 74 | 3,376 | Full read (OS Notification bridge) |
| 18 | `packages\desktop\plugin-notify.js` | 99 | 4,138 | Full read (plugin notification router) |
| 19 | `packages\desktop\build\installer.nsh` | 185 | 8,357 | Full read (NSIS MUI2 wizard pages, abort warning, custom uninstall page) |
| 20 | `packages\desktop\package.json` | 170 | 9,407 | Full read (electron-builder NSIS icons/bitmaps config) |
| 21 | `packages\desktop\splash.test.js` | 136 | 6,169 | Read for test contract verification |
| 22 | `packages\desktop\wordmark-drift.test.js` | 93 | 3,939 | Read for wordmark single-source-of-truth contract |
| — | `packages\desktop\assets\widget-tray.png` | binary | 305 | Inventoried (generated by `scripts/make-widget-tray-icon.mjs`) |
| — | `packages\desktop\build\icon.ico` | binary | 22,052 | Inventoried (generated by `scripts/make-installer-assets.py`) |
| — | `packages\desktop\build\installerHeader.bmp` | binary | 25,818 | Inventoried (generated by `scripts/make-installer-assets.py`) |
| — | `packages\desktop\build\installerSidebar.bmp` | binary | 154,542 | Inventoried (generated by `scripts/make-installer-assets.py`) |
| — | `packages\desktop\build\uninstallerSidebar.bmp` | binary | 154,542 | Inventoried (generated by `scripts/make-installer-assets.py`) |

*(Note: All remaining non-test JS files in `packages\desktop\` were scanned via `Select-String` for `BrowserWindow|Tray|Menu\.build|backgroundColor|titleBar|#[0-9a-fA-F]{6}|<html|<style|font-family`, confirming zero missed UI/HTML/CSS/window styling files.)*


#### 5.1.1 Complete `packages\desktop\` Non-Test File Enumeration (80 / 80 Files — Verified 0 Unaudited UI Files)

| # | Relative Path | Lines | Bytes | Disposition |
|---:|---|---:|---:|---|
| 1 | `packages\desktop\__electron-stub.js` | 15 | 315 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 2 | `packages\desktop\app-protocol.js` | 535 | 25,428 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 3 | `packages\desktop\app-version.js` | 115 | 4,514 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 4 | `packages\desktop\assets\widget-tray.png` | binary | 305 | Audited / Inventoried (UI/Host/Asset) |
| 5 | `packages\desktop\auto-update.js` | 645 | 25,504 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 6 | `packages\desktop\build\icon.ico` | binary | 22,052 | Audited / Inventoried (UI/Host/Asset) |
| 7 | `packages\desktop\build\installer.nsh` | 185 | 8,357 | Audited / Inventoried (UI/Host/Asset) |
| 8 | `packages\desktop\build\installerHeader.bmp` | binary | 25,818 | Audited / Inventoried (UI/Host/Asset) |
| 9 | `packages\desktop\build\installerSidebar.bmp` | binary | 154,542 | Audited / Inventoried (UI/Host/Asset) |
| 10 | `packages\desktop\build\uninstallerSidebar.bmp` | binary | 154,542 | Audited / Inventoried (UI/Host/Asset) |
| 11 | `packages\desktop\bundled-runtime.js` | 414 | 17,724 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 12 | `packages\desktop\chart-fs.js` | 120 | 4,755 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 13 | `packages\desktop\child-kill.js` | 215 | 8,736 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 14 | `packages\desktop\crash-log.js` | 416 | 16,117 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 15 | `packages\desktop\csp-report.js` | 114 | 4,806 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 16 | `packages\desktop\data-root.js` | 120 | 4,399 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 17 | `packages\desktop\export-fs.js` | 167 | 7,255 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 18 | `packages\desktop\file-fs.js` | 2273 | 100,542 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 19 | `packages\desktop\home-cards.js` | 254 | 10,419 | Audited / Inventoried (UI/Host/Asset) |
| 20 | `packages\desktop\http-bridge.js` | 232 | 9,440 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 21 | `packages\desktop\infohub-bridge.js` | 655 | 22,130 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 22 | `packages\desktop\infohub-engine.js` | 145 | 5,846 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 23 | `packages\desktop\local-runtime.js` | 181 | 8,351 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 24 | `packages\desktop\magpie-cli.js` | 292 | 8,579 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 25 | `packages\desktop\magpie-domestic.js` | 399 | 16,968 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 26 | `packages\desktop\magpie-host.js` | 247 | 8,980 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 27 | `packages\desktop\magpie-proxy.js` | 170 | 6,807 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 28 | `packages\desktop\main.js` | 2105 | 94,827 | Audited / Inventoried (UI/Host/Asset) |
| 29 | `packages\desktop\mcp-stdio.js` | 584 | 24,756 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 30 | `packages\desktop\module-download.js` | 143 | 5,113 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 31 | `packages\desktop\module-fixture.test-helper.js` | 77 | 2,948 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 32 | `packages\desktop\module-package.js` | 202 | 9,445 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 33 | `packages\desktop\module-store.js` | 297 | 11,154 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 34 | `packages\desktop\notify-bridge.js` | 74 | 3,376 | Audited / Inventoried (UI/Host/Asset) |
| 35 | `packages\desktop\on-demand.js` | 145 | 6,039 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 36 | `packages\desktop\ondemand-specs.json` | 39 | 1,858 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 37 | `packages\desktop\package.json` | 170 | 9,407 | Audited / Inventoried (UI/Host/Asset) |
| 38 | `packages\desktop\path-guard.js` | 132 | 5,681 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 39 | `packages\desktop\plugin-engine.js` | 544 | 21,457 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 40 | `packages\desktop\plugin-host.js` | 2307 | 93,253 | Audited / Inventoried (UI/Host/Asset) |
| 41 | `packages\desktop\plugin-notify.js` | 99 | 4,138 | Audited / Inventoried (UI/Host/Asset) |
| 42 | `packages\desktop\plugin-package.js` | 943 | 44,404 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 43 | `packages\desktop\plugin-signature.js` | 621 | 27,240 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 44 | `packages\desktop\plugin-store.js` | 738 | 29,496 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 45 | `packages\desktop\plugin-tar.js` | 186 | 8,364 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 46 | `packages\desktop\plugin-window.js` | 679 | 27,904 | Audited / Inventoried (UI/Host/Asset) |
| 47 | `packages\desktop\preload.js` | 701 | 40,968 | Audited / Inventoried (UI/Host/Asset) |
| 48 | `packages\desktop\quick-ask.html` | 227 | 9,793 | Audited / Inventoried (UI/Host/Asset) |
| 49 | `packages\desktop\quickAsk.js` | 103 | 3,647 | Audited / Inventoried (UI/Host/Asset) |
| 50 | `packages\desktop\resources\llm-wiki.md` | 87 | 12,193 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 51 | `packages\desktop\resources\magpie\.gitkeep` | 0 | 0 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 52 | `packages\desktop\resources\magpie\magpie-core.exe` | binary | 70,982,144 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 53 | `packages\desktop\resources\magpie-domestic\manifest.json` | 16 | 505 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 54 | `packages\desktop\resources\magpie-domestic\plugin-providers.json` | 1 | 58,864 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 55 | `packages\desktop\resources\magpie-domestic\plugins\bun.lock` | 30 | 1,762 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 56 | `packages\desktop\resources\magpie-domestic\plugins\package.json` | 12 | 413 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 57 | `packages\desktop\resources\magpie-domestic\plugins.json` | 22 | 470 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 58 | `packages\desktop\resources\magpie-domestic\plugins.yml` | 4 | 167 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 59 | `packages\desktop\resources\official-keys.json` | 8 | 1,646 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 60 | `packages\desktop\runtime-requirements.txt` | 107 | 1,935 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 61 | `packages\desktop\secret-store.js` | 335 | 15,089 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 62 | `packages\desktop\secure-origins.js` | 141 | 5,354 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 63 | `packages\desktop\shell-run.js` | 956 | 39,091 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 64 | `packages\desktop\smoke\main.js` | 750 | 41,745 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 65 | `packages\desktop\smoke\renderer.html` | 11 | 301 | Audited / Inventoried (UI/Host/Asset) |
| 66 | `packages\desktop\smoke.js` | 108 | 4,587 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 67 | `packages\desktop\splash-config.js` | 102 | 4,406 | Audited / Inventoried (UI/Host/Asset) |
| 68 | `packages\desktop\splash-lifecycle.js` | 194 | 8,228 | Audited / Inventoried (UI/Host/Asset) |
| 69 | `packages\desktop\splash.html` | 311 | 11,914 | Audited / Inventoried (UI/Host/Asset) |
| 70 | `packages\desktop\title-bar.js` | 154 | 6,432 | Audited / Inventoried (UI/Host/Asset) |
| 71 | `packages\desktop\update-helper\.gitignore` | 1 | 6 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 72 | `packages\desktop\update-helper\README.md` | 8 | 451 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 73 | `packages\desktop\update-helper.js` | 86 | 3,148 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 74 | `packages\desktop\vault-fs.js` | 1845 | 78,137 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 75 | `packages\desktop\vault-watch.js` | 148 | 6,324 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 76 | `packages\desktop\widget-frame-bridge.js` | 250 | 9,575 | Audited / Inventoried (UI/Host/Asset) |
| 77 | `packages\desktop\widget-preload.js` | 248 | 13,853 | Audited / Inventoried (UI/Host/Asset) |
| 78 | `packages\desktop\widget-theme.js` | 44 | 1,612 | Audited / Inventoried (UI/Host/Asset) |
| 79 | `packages\desktop\wiki-fs.js` | 194 | 8,206 | Scanned (Non-UI IPC/Runtime/Bridge/Data; 0 HTML/CSS/UI) |
| 80 | `packages\desktop\window-state.js` | 152 | 5,710 | Audited / Inventoried (UI/Host/Asset) |

### 5.2 `packages\setup\` (10 inspected files + 2 binary assets)
| # | Relative Path | Lines | Bytes | Role & Inspection Status |
|---:|---|---:|---:|---|
| 23 | `packages\setup\main.js` | 513 | 19,878 | Line-by-line full read (Electron frameless installer window, `#f5f2ea` bg, close dialog) |
| 24 | `packages\setup\preload.js` | 33 | 1,489 | Line-by-line full read |
| 25 | `packages\setup\renderer\index.html` | 132 | 5,851 | Line-by-line full read (4-screen installer DOM) |
| 26 | `packages\setup\renderer\styles.css` | 560 | 15,237 | Line-by-line full read (Editorial paper theme CSS, animations, controls, buttons) |
| 27 | `packages\setup\renderer\app.js` | 794 | 29,453 | Line-by-line full read (wordmark rAF drawer, wave dots, screen transitions, progress) |
| 28 | `packages\setup\renderer\wordmark.js` | 41 | 1,730 | Line-by-line full read (10-stroke SVG glyph data) |
| 29 | `packages\setup\lib\capture.js` | 126 | 5,472 | Line-by-line full read (visual screenshot state harness) |
| 30 | `packages\setup\lib\config.js` | 75 | 2,695 | Line-by-line full read |
| 31 | `packages\setup\lib\format.js` | 99 | 2,997 | Line-by-line full read |
| 32 | `packages\setup\package.json` | 62 | 2,281 | Line-by-line full read (portable splashImage/icon config) |
| — | `packages\setup\build\icon.ico` | binary | 20,161 | Inventoried (generated by `scripts/make-setup-assets.py`) |
| — | `packages\setup\build\splash.bmp` | binary | 1,674,054 | Inventoried (generated by `scripts/make-setup-assets.py`) |


#### 5.2.1 Complete `packages\setup\` Non-Test File Enumeration (26 / 26 Files — Verified 0 Unaudited UI Files)

| # | Relative Path | Lines | Bytes | Disposition |
|---:|---|---:|---:|---|
| 1 | `packages\setup\.gitignore` | 9 | 348 | Scanned (Non-UI CLI/Download/Pipeline Logic; 0 HTML/CSS/UI) |
| 2 | `packages\setup\build\icon.ico` | binary | 20,161 | Audited / Inventoried (UI/Installer/Asset) |
| 3 | `packages\setup\build\splash.bmp` | binary | 1,674,054 | Audited / Inventoried (UI/Installer/Asset) |
| 4 | `packages\setup\config\generated.json` | 8 | 190 | Scanned (Non-UI CLI/Download/Pipeline Logic; 0 HTML/CSS/UI) |
| 5 | `packages\setup\lib\args.js` | 58 | 2,316 | Scanned (Non-UI CLI/Download/Pipeline Logic; 0 HTML/CSS/UI) |
| 6 | `packages\setup\lib\capture.js` | 126 | 5,472 | Audited / Inventoried (UI/Installer/Asset) |
| 7 | `packages\setup\lib\config.js` | 75 | 2,695 | Audited / Inventoried (UI/Installer/Asset) |
| 8 | `packages\setup\lib\dir-stats.js` | 129 | 4,319 | Scanned (Non-UI CLI/Download/Pipeline Logic; 0 HTML/CSS/UI) |
| 9 | `packages\setup\lib\download.js` | 375 | 13,222 | Scanned (Non-UI CLI/Download/Pipeline Logic; 0 HTML/CSS/UI) |
| 10 | `packages\setup\lib\errors.js` | 63 | 2,293 | Scanned (Non-UI CLI/Download/Pipeline Logic; 0 HTML/CSS/UI) |
| 11 | `packages\setup\lib\eta.js` | 70 | 2,172 | Scanned (Non-UI CLI/Download/Pipeline Logic; 0 HTML/CSS/UI) |
| 12 | `packages\setup\lib\feed.js` | 183 | 6,085 | Scanned (Non-UI CLI/Download/Pipeline Logic; 0 HTML/CSS/UI) |
| 13 | `packages\setup\lib\format.js` | 99 | 2,997 | Audited / Inventoried (UI/Installer/Asset) |
| 14 | `packages\setup\lib\installer.js` | 80 | 2,540 | Scanned (Non-UI CLI/Download/Pipeline Logic; 0 HTML/CSS/UI) |
| 15 | `packages\setup\lib\log.js` | 49 | 1,547 | Scanned (Non-UI CLI/Download/Pipeline Logic; 0 HTML/CSS/UI) |
| 16 | `packages\setup\lib\paths.js` | 167 | 6,239 | Scanned (Non-UI CLI/Download/Pipeline Logic; 0 HTML/CSS/UI) |
| 17 | `packages\setup\lib\pipeline.js` | 699 | 27,784 | Scanned (Non-UI CLI/Download/Pipeline Logic; 0 HTML/CSS/UI) |
| 18 | `packages\setup\lib\update-plan.js` | 131 | 4,655 | Scanned (Non-UI CLI/Download/Pipeline Logic; 0 HTML/CSS/UI) |
| 19 | `packages\setup\main.js` | 513 | 19,878 | Audited / Inventoried (UI/Installer/Asset) |
| 20 | `packages\setup\package.json` | 62 | 2,281 | Audited / Inventoried (UI/Installer/Asset) |
| 21 | `packages\setup\payload\README.md` | 10 | 581 | Scanned (Non-UI CLI/Download/Pipeline Logic; 0 HTML/CSS/UI) |
| 22 | `packages\setup\preload.js` | 33 | 1,489 | Audited / Inventoried (UI/Installer/Asset) |
| 23 | `packages\setup\renderer\app.js` | 794 | 29,453 | Audited / Inventoried (UI/Installer/Asset) |
| 24 | `packages\setup\renderer\index.html` | 132 | 5,851 | Audited / Inventoried (UI/Installer/Asset) |
| 25 | `packages\setup\renderer\styles.css` | 560 | 15,237 | Audited / Inventoried (UI/Installer/Asset) |
| 26 | `packages\setup\renderer\wordmark.js` | 41 | 1,730 | Audited / Inventoried (UI/Installer/Asset) |

### 5.3 `packages\infohub\` (8 inspected files)
| # | Relative Path | Lines | Bytes | Role & Inspection Status |
|---:|---|---:|---:|---|
| 33 | `packages\infohub\infohub\ui\__init__.py` | 0 | 0 | Verified empty package init |
| 34 | `packages\infohub\infohub\ui\main_window.py` | 1,507 | 60,883 | Line-by-line full read (PySide6 `MainWindow`, `ListRow`, HTML chat renderer, topbar, tray) |
| 35 | `packages\infohub\infohub\ui\settings.py` | 655 | 27,628 | Line-by-line full read (PySide6 `SettingsDialog` tabs, groupboxes, controls, status labels) |
| 36 | `packages\infohub\infohub\ui\agent_dialog.py` | 130 | 4,875 | Line-by-line full read (PySide6 `AgentDialog` pipeline viewer & inline styles) |
| 37 | `packages\infohub\infohub\ui\theme.py` | 53 | 3,602 | Line-by-line full read (PySide6 QSS stylesheet) |
| 38 | `packages\infohub\infohub\digest.py` | 699 | 27,025 | Scanned + read `L450-L699` (`to_html` rendered in `MainWindow.browser`) |
| 39 | `packages\infohub\infohub\daily.py` | 440 | 14,575 | Scanned + read `L390-L440` (`_to_html` email push HTML) |
| 40 | `packages\infohub\tests\test_theme.py` | 44 | 1,669 | Full read (contrast assertions on `theme.py`) |

*(Note: All other `.py` files in `packages\infohub\infohub\` were scanned for `PySide6|PyQt|tkinter|#[0-9a-fA-F]{6}|<html|<style|font-family|to_html`; outside `ui/*`, `digest.py`, and `daily.py`, `agent.py:368` (`digest_mod.to_html(d)`) and `cli.py:307` (`digest_mod.to_html(result)`) delegate HTML rendering directly to `digest.to_html` (audited in `UPG-INFO-DESIGN-001`), and `sources\media.py` imports `PySide6.QtGui.QImageReader` for headless image dimension probing with zero UI.)*

#### 5.3.1 Complete `packages\infohub\` Non-Test File Enumeration (30 / 30 Files — Verified 0 Unaudited UI Files)

| # | Relative Path | Lines | Bytes | Disposition |
|---:|---|---:|---:|---|
| 1 | `packages\infohub\.tmp-infohub-full.log` | 85 | 11,458 | Scanned (Runtime test log artifact; 0 UI) |
| 2 | `packages\infohub\README.md` | 551 | 39,831 | Scanned (Package documentation; 0 product UI) |
| 3 | `packages\infohub\infohub\__init__.py` | 5 | 158 | Scanned (Package version export; 0 UI) |
| 4 | `packages\infohub\infohub\__main__.py` | 4 | 79 | Scanned (CLI entrypoint wrapper; 0 UI) |
| 5 | `packages\infohub\infohub\agenda.py` | 690 | 26,341 | Scanned (Agenda extraction & scheduling engine; 0 UI) |
| 6 | `packages\infohub\infohub\agent.py` | 467 | 16,614 | Scanned (Agent pipeline runner; `L368` calls `digest_mod.to_html(d)` covered in `UPG-INFO-DESIGN-001`) |
| 7 | `packages\infohub\infohub\bridge.py` | 561 | 20,192 | Scanned (JSON-RPC stdio bridge for desktop host; 0 UI) |
| 8 | `packages\infohub\infohub\cli.py` | 704 | 29,552 | Scanned (CLI command handlers; `L307` calls `digest_mod.to_html(result)` covered in `UPG-INFO-DESIGN-001`) |
| 9 | `packages\infohub\infohub\config.py` | 543 | 16,814 | Scanned (TOML/JSON configuration schema & loader; 0 UI) |
| 10 | `packages\infohub\infohub\daily.py` | 440 | 14,575 | Audited / Inspected (`_to_html` `L423-L428` minimal structural HTML email body without hardcoded colors) |
| 11 | `packages\infohub\infohub\digest.py` | 699 | 27,025 | Audited / Inspected (`to_html` `L587-L629` audited in `UPG-INFO-DESIGN-001`) |
| 12 | `packages\infohub\infohub\kb.py` | 765 | 28,948 | Scanned (Knowledge base indexing & export; 0 UI) |
| 13 | `packages\infohub\infohub\llm.py` | 469 | 19,766 | Scanned (OpenAI-compatible LLM client; 0 UI) |
| 14 | `packages\infohub\infohub\models.py` | 53 | 1,283 | Scanned (Dataclass models; 0 UI) |
| 15 | `packages\infohub\infohub\push.py` | 184 | 7,576 | Scanned (SMTP / webhook push sender; 0 UI) |
| 16 | `packages\infohub\infohub\sources\__init__.py` | 0 | 0 | Scanned (Empty package init; 0 UI) |
| 17 | `packages\infohub\infohub\sources\media.py` | 178 | 6,477 | Scanned (Uses `QImageReader` for image dimensions only; 0 UI) |
| 18 | `packages\infohub\infohub\sources\qq_qce.py` | 419 | 15,119 | Scanned (QQ QCE data importer; 0 UI) |
| 19 | `packages\infohub\infohub\sources\qqnt.py` | 1,071 | 38,511 | Scanned (QQNT SQLite/msg parser; 0 UI) |
| 20 | `packages\infohub\infohub\sources\wechat.py` | 518 | 17,907 | Scanned (WeChat msg importer; 0 UI) |
| 21 | `packages\infohub\infohub\store.py` | 788 | 31,744 | Scanned (SQLite storage layer; 0 UI) |
| 22 | `packages\infohub\infohub\sync.py` | 86 | 3,639 | Scanned (Source sync orchestrator; 0 UI) |
| 23 | `packages\infohub\infohub\ui\__init__.py` | 0 | 0 | Audited / Inspected (Empty UI package init) |
| 24 | `packages\infohub\infohub\ui\agent_dialog.py` | 130 | 4,875 | Audited / Inspected (PySide6 `AgentDialog` — `UPG-INFO-BADGE/MOTION/BUTTON/DESIGN-001`) |
| 25 | `packages\infohub\infohub\ui\main_window.py` | 1,507 | 60,883 | Audited / Inspected (PySide6 `MainWindow` & `ListRow` — `UPG-INFO-*`) |
| 26 | `packages\infohub\infohub\ui\settings.py` | 655 | 27,628 | Audited / Inspected (PySide6 `SettingsDialog` — `UPG-INFO-*`) |
| 27 | `packages\infohub\infohub\ui\theme.py` | 53 | 3,602 | Audited / Inspected (PySide6 QSS theme — `UPG-INFO-*`) |
| 28 | `packages\infohub\infohub\voice.py` | 285 | 9,277 | Scanned (ASR/voice transcription helper; 0 UI) |
| 29 | `packages\infohub\infohub\wecom_bot.py` | 516 | 18,584 | Scanned (WeCom webhook/bot handler; 0 UI) |
| 30 | `packages\infohub\pyproject.toml` | 21 | 487 | Scanned (Python package metadata; 0 UI) |

### 5.4 `splash-pipa-workbench\` (6 inspected files + 5 media assets)
| # | Relative Path | Lines | Bytes | Role & Inspection Status |
|---:|---|---:|---:|---|
| 41 | `splash-pipa-workbench\HANDOFF.md` | 69 | 5,706 | Line-by-line full read |
| 42 | `splash-pipa-workbench\preview\splash-combined.html` | 579 | 3,026,439 | Inspected `L1-L200` + verified `L192-L579` via generator `build_preview.py` |
| 43 | `splash-pipa-workbench\scripts\build_preview.py` | 600 | 21,868 | Line-by-line full read (generates `splash-combined.html` + WebGL SDF player) |
| 44 | `splash-pipa-workbench\scripts\generate_gif_atlas.py` | 59 | 2,317 | Line-by-line full read (30-frame 1.6x super-res atlas builder) |
| 45 | `splash-pipa-workbench\scripts\generate_ink_texture.py` | 57 | 2,104 | Line-by-line full read |
| 46 | `splash-pipa-workbench\scripts\trace_svg.py` | 196 | 5,702 | Line-by-line full read |
| — | `splash-pipa-workbench\assets\Gemini_Generated_Gif_6mhucy6mhucy6mhu.gif` | binary | 2,798,804 | Inventoried (30-frame 360×640 source GIF) |
| — | `splash-pipa-workbench\assets\pipa-anim-atlas.png` | binary | 2,253,830 | Inventoried (6×5 grid 3456×5120 16-level ink atlas) |
| — | `splash-pipa-workbench\assets\pipa-girl-ink.png` | binary | 232,754 | Inventoried (static ink density map) |
| — | `splash-pipa-workbench\assets\pipa-girl.svg` | XML/SVG | 215,878 | Inventoried (static vector trace) |
| — | `splash-pipa-workbench\assets\source-pipa.jpg` | binary | 159,797 | Inventoried (765×1024 reference) |

### 5.5 `scripts\` Visual Asset & Audit Tooling (7 inspected files + full 41-file scan)
| # | Relative Path | Lines | Bytes | Role & Inspection Status |
|---:|---|---:|---:|---|
| 47 | `scripts\make-installer-assets.py` | 118 | 4,218 | Line-by-line full read (generates desktop `.ico` + NSIS `.bmp`s) |
| 48 | `scripts\make-setup-assets.py` | 127 | 4,579 | Line-by-line full read (generates setup `splash.bmp` + `.ico`) |
| 49 | `scripts\make-widget-tray-icon.mjs` | 113 | 3,915 | Line-by-line full read (generates `widget-tray.png`) |
| 50 | `scripts\design-audit.mjs` | 807 | 32,258 | Line-by-line full read (runtime CDP design gate) |
| 51 | `scripts\build-setup.mjs` | 292 | 12,642 | Line-by-line full read (portable setup packager) |
| 52 | `scripts\build-desktop.mjs` | 276 | 13,746 | Line-by-line full read (desktop NSIS packager) |
| 53 | `scripts\build-magpie-core.mjs` | 160 | 5,682 | Line-by-line full read (`-tags nogui` proof) |

**Total Shard 6 Files Inspected:** **53 text/source files** + **12 binary/media asset files** inventoried (**65 total files**, plus automated keyword/extension scan across all 41 `scripts/`, all 80 non-test `packages/desktop/` files incl. `module-fixture.test-helper.js`, all 26 non-test `packages/setup/`, and all 30 non-test `packages/infohub/` files).


---

## 第二部分：参考项目 `taste-skill-main` 权威视觉、交互与动效标准

# Taste Skill (`tasteskill 2.5.1`) — Authoritative Visual, UI, Interaction & Motion Specification

**Source Repository:** `D:\testprogram\taste-skill-main`  
**Survey Date:** 2026-11-22  
**Purpose:** Complete specification benchmark extracted from all docs, tokens, CSS/JS/HTML assets, components, UI fragments, effects, moments, scenes, and automated gates in `taste-skill-main` to guide the visual & interaction upgrade of `d:\Heming`.

---

## 1. Repository Inventory

Total files verified on disk: **1,663 files** (734 core/asset/script/test files + 929 demo icon files under `skills/taste-skill/assets/icons/demo/`).

| Directory / File | Count / Scope | Role in `taste-skill-main` |
|---|---|---|
| `README.md`, `CHANGELOG.md`, `install.sh`, `LICENSE` | 4 root docs | Project overview (`tasteskill 2.5.1`), v2.x–2.5 changelog, symlink installer, MIT license. |
| `.agents/`, `.claude-plugin/`, `.codex-plugin/`, `.github/` | 5 config files | Marketplace/plugin manifests and CI workflow (`check-skills.yml`). |
| `assets/`, `examples/v2/` | 18 media/doc files | README wordmarks, sponsor logos, v2 reference screenshots & `CREDITS.md`. |
| `skills/taste-skill/SKILL.md` | 1 file (381 lines) | Master skill spec: 9 House Rules, 6 Business Kinds, per-kind asset matrix, 7-step run workflow, 13-point checklist, Banned list. |
| `skills/taste-skill/references/*.md` | 22 markdown specs | Authoritative rules for `system.md`, `layout-v4.md`, `sections.md`, `sections-library.md`, `cards.md`, `motion.md`, `moments.md`, `icons.md`, `backgrounds.md`, `diagrams.md`, `effects-usage.md`, `effects-objects.md`, `effects-creative.md`, `perf.md`, `photos.md`, `scenes.md`, `gate.md`, `copy.md`, `copy-moves.md`, `copy-registers.md`, `copy-tells.md`, `copy-voice.md`. |
| `skills/taste-skill/library/` | 2 JSON libraries | `palettes.json` (64 trade-tagged palettes), `type.json` (39 curated Google Fonts pairings with tracking/scale/axes). |
| `skills/taste-skill/assets/starter.html`, `system.css`, `system.js` | 3 core files | Canonical HTML template (`starter.html`, 493 lines), design tokens & layout/component CSS (`system.css`, 1328 lines), runtime wiring/forms/peek/hours/actionbar (`system.js`). |
| `skills/taste-skill/assets/backgrounds/` | 7 files | 16 CSS-only section/page grounds (`backgrounds.css`, `backgrounds.js`, `index.json`, `pick.mjs`, `check.mjs`, `demo.html`, `check.html`). |
| `skills/taste-skill/assets/components/` | 84 files (20 `fx-*` folders + 4 shared) | `base.css` (`--cx-*` tokens), `shared.js` (`still`, `fill`, `windows`, `pauser`), `index.html`, `_lab.html`, plus 20 `fx-*` components: `fx-avatar`, `fx-band`, `fx-bars`, `fx-button`, `fx-chart`, `fx-dither-object`, `fx-feature-card`, `fx-globe`, `fx-headline`, `fx-icon-tiles`, `fx-logos`, `fx-map`, `fx-photo`, `fx-pricing`, `fx-progress`, `fx-prompt`, `fx-search`, `fx-spotlight`, `fx-stat`, `fx-tabs`. |
| `skills/taste-skill/assets/ui/` | 115 files (19 fragment folders + `icons/` + `_lab/`) | `base.css` (`--u-*` tokens), `cards.css`, `cards.html`, `ui.js`, `index.json`, `index.html`, plus 19 HTML/CSS/JS UI fragments: `apps`, `calendar`, `chat`, `checklist`, `code`, `cursor`, `diff-review`, `doc`, `files`, `integrations`, `notify`, `pipeline-board`, `search`, `slider`, `stat`, `terminal-run`, `toggles`, `voice`, `window`. |
| `skills/taste-skill/assets/motion/` | 5 files | Micro-interaction layer: `motion.css` (321 lines), `motion.js` (406 lines), `meta.json`, `demo.html`, `_hover-test.html`. |
| `skills/taste-skill/assets/moments/` | 85 files (18 moment folders + core + `_demo/`) | `moments.js`, `lib.js`, `gallery.html`, `index.json`, 13 active + 5 retired moment modules (`closing-lift`, `counter-rolls`, `cursor-spotlight`, `giant-type-pass`, `headline-arrives`, `iris-opens`, `letters-assemble`, `line-carries-colour`, `lines-rise`, `liquid-hover`, `liquid-type`, `marquee-row`, `photo-chapters`, `picture-develops`, `pinned-chapters`, `window-parallax`, `word-highlight`, `word-rotate`). |
| `skills/taste-skill/assets/effects/` | 56 files (25 effect folders + core) | WebGL/GLSL background & surface effects (`fx.js`, `pick.js`, `index.json`, `gallery.html`, `lab.html`, `README.md`, 25 shaders). |
| `skills/taste-skill/assets/icons/` | 932 files | `icon.css` (186 lines), `index.json`, `demo.html`, `demo/` (928 SVG brand/file/UI icons + `icons-credits.json`). |
| `skills/taste-skill/assets/layout/` | 40 files | `layout.css`, `layout.js`, `layout-check.js`, `check.mjs`, `deal.mjs`, `heroes.json`, 11 `hero-*.html` templates, `fonts.html`, 21 `img/` photos. |
| `skills/taste-skill/assets/diagrams/` | 6 files | `diagram.css`, `diagram.js`, `mount.js`, `presets.json`, `demo.html`, `lab.html`. |
| `skills/taste-skill/assets/objects/` | 111 files | 15 procedural 3D/print/shader object kits (`_print-core/`, `_scenes/`, `product-render/`, `photo-kit/`, etc.). |
| `skills/taste-skill/assets/scenes/` | 60 files (11 scenes + core + `_demo/`) | Full-screen scroll-driven tech/gaming scenes (`scenes.css`, `scenes.js`, `lib.js`, `print.js`, 11 scene modules). |
| `skills/taste-skill/assets/photos/` | 67 files | `photos.json` + 66 local Wikimedia/Unsplash `.webp` photos. |
| `skills/taste-skill/scripts/` | 12 Node 22+ scripts | Automated enforcement & dealing: `start.mjs`, `gate.mjs`, `consistency.mjs` (11,485 lines), `copy-lint.mjs` (463 lines), `perf.mjs`, `shoot.mjs`, `photos.mjs`, `icons.mjs`, `effects.mjs`, `moments.mjs`, `fx-gallery.template.html`, `fx-lab.template.html`. |
| `tests/` | 3 Node test suites | `frontmatter.mjs`, `kit-clean.mjs` (runs `consistency.mjs` & `layout/check.mjs` across all kit templates), `text-encoding.mjs`. |

---

## 2. Core Aesthetic & Visual Design Philosophy

The benchmark bar is explicitly **figma.com** and **x.ai** (`SKILL.md:26`, `cards.md:3-4`, `layout-v4.md:12`). Every decision follows a strict **"Anti-Slop / Real-Thing-First"** philosophy:

### 2.1 Business-Kind Gating (`SKILL.md:58-82`, `effects-usage.md:10-42`)
Pages are classified into 6 kinds across two regimes:
- **Tech (`software`, `gaming`, `tech` hardware):** Permitted to use subtle shader grounds (1 live effect max), card UI fragments, pulsing node-and-line diagrams, 1 timed loop, 1 count-up, dark heroes/grounds, and 1 big scroll scene.
- **Other (`product`, `service`, `place`):** Strictly flat CSS colors, real photographs, crisp typography, hero entrance, hover/press layer, and 1–2 calm photo/type-led moments. **Zero WebGL/shaders/gradients/glass/grain/loops.**

### 2.2 Color System & 3-Ground Hierarchy (`references/system.md:66-87`, `references/backgrounds.md:7-35`, `assets/system.css:9-31,136-160`)
1. **90–95% Neutral Interface:** Color comes from photography, real product UI, and full-color third-party brand icons (`system.md:68-73`). One near-black ink (`--p-ink`, often warm, never `#000`), one muted ink (`--p-muted`), hairlines at 11–15% ink (`--line: color-mix(in oklab, var(--ink) 11%, transparent)`).
2. **Three Flat Grounds Only:**
   - `--g-main` (`.ground-base`): White or low-saturation tint (lightness `0.80–0.97`, RGB channel spread `<= 0.12`, chroma `< 0.045` in `start.mjs:64,141`). Covers `>= 55%` of page height (`>= 60%` on software/product).
   - `--g-alt` (`.ground-surface`): Same hue (within `20°`), `0.06–0.15` darker, lightness `>= 0.70` (`backgrounds.md:19-20`). Used for cards, panels, tiles, and at most one full band.
   - `--g-dark` (`.ground-inverse`): Lightness `<= 0.05` (`#111`–`#1a1a1a` or deepest brand shade, never charcoal or violet). At most one dark body section (mid-page or later) + optional dark footer (`backgrounds.md:21-24`).
   - Optional `.ground-brand`: One brand-colored band in the second half on `product`/`place` (`system.css:1294-1297`), darkened until all text passes **7:1** contrast (`backgrounds.md:25-29`).
3. **Single Accent Budget:** One accent token (`--p-accent` / `--p-action`) used for the primary button (the only filled accent control), focus rings, links, active states in UI fragments, and small marks—kept **under 3% of screen area** (`system.md:74-77`).
4. **Lit Grounds (Tech Only):** `<html data-ground="sand|sky|sage|painting">` provides natural daylight surfaces (`--ground-bg`, `--ground-surface`, `--ground-ink`, `--ground-accent`) behind UI fragments so dark pages never stack four near-black layers (`cards.md:183-195`, `system.css:98-100`).
5. **Hard Violet/Lavender Ban:** Any OKLCH hue in `270°–330°` (`start.mjs:63`: `C > 0.05 && h > 275 && h < 330`) is banned from page palettes, grounds, gradients, and effects (`system.md:85-86`, `SKILL.md:373-374`). Third-party brand icons keep their authentic colors (`icons.md:62-71`).

### 2.3 Surface Hierarchy, Borders & Shadows (`cards.md:10-73`, `ui/base.css:45-60`, `ui/cards.css:10-29`, `components/base.css:6-33`)
- **Card-to-Page Separation:** Cards sit one clean step off the page (`#ffffff` on `#f3f3f1` light; `#151517` on `#070708` dark), with a `1px` border at `8–14%` ink (`--c-border: color-mix(in oklab, var(--ink) 8%, transparent)`), and in dark mode a `1px` inner top highlight (`5–7%` white via OKLCH relative color: `oklch(from var(--card) 1 0 0 / clamp(0, calc(0.09 - l * 0.09), 0.07))`, `ui/cards.css:17`).
- **Two-Level Nesting Cap:** Maximum `card > panel (lit picture) > UI fragment` (`cards.md:46-55`). Never a card inside a card, never a grid/dot pattern behind a UI card, never text in a box in a box.
- **No Blurred Card Shadows at Rest:** Cards use crisp 1px borders and subtle 1px hairline top highlights at rest (`ui/cards.css:23`). Soft blurred drop shadows (`0 14px 32px -18px ...`) appear **only on hover** (`motion.css:166-171`). Multi-layered elevation shadows (`--u-shadow` in `ui/base.css:50-55`) live exclusively on floating UI mock windows *inside* inset panels.
- **Zero Glassmorphism:** `backdrop-filter`, frosted glass pills, translucent sticky headers, and blurred nav curtains are explicitly banned (`effects-usage.md:18`, `backgrounds.md:40`, `system.css:811`).

### 2.4 Typography & Hierarchy (`system.md:43-64`, `layout-v4.md:246-273`, `system.css:66-134,179-201`)
- **Weights:** Display headlines use `400` on `product`/`service`/`place` and `500` on `tech`/`software`/`gaming`—carried by scale and tight negative tracking (`-0.025em` to `-0.045em`), never bold (`700`/`800`). Body text is `400`; labels, buttons, card titles, and `strong` are `500`. `600` is reserved solely for `.mark--initial` (`layout-v4.md:261-266`).
- **Type Scale & Floors:**
  - `h1`: `clamp(38px, 3.24vw + 25.4px, 72px)` (`line-height: 1.04`); `place`: `32px–48px` (`1.104`).
  - `h2`: `clamp(30px, 1.72vw + 23.3px, 48px)` (`line-height: 1.1`); `place`: `24px–32px` (`1.25`).
  - `h3` / quotes: `24px` (`28px` >= 1024px); `place`: `20px–24px`.
  - `lead` / `card` title: `18px` (`20px` >= 1024px).
  - `body`: **16px strict floor** (`line-height: 1.55`, card text `16px/24px` in 84% ink `--c-text`—never 14px/15px grey card text, `cards.md:38-40`).
  - `small`: `14px`; `label`: **13px absolute page floor** (`font-weight: 500`, sentence case, `letter-spacing: 0.01em`—never tracked all-caps/small-caps, `system.md:58-61`).
  - `stat`: `clamp(28px, .952vw + 24.29px, 38px)` (always `< h2` so figures never outgrow headings).
- **Readability Discipline:** Max line width `62ch` (`.measure`), `text-wrap: balance` on headings, `text-wrap: pretty` on paragraphs, `font-variant-numeric: tabular-nums` on numbers/stats/tables, `hyphens: auto; hyphenate-limit-chars: 10 4 4`. Two-tone headings separate two full sentences with a period before `<span class="muted">` (`system.md:52-53`).
- **Banned Fonts:** Never `Inter`, `Roboto`, `Open Sans`, `Lato`, `Montserrat`, `Poppins`, `Space Grotesk`, `Plus Jakarta Sans`, or generic system defaults (`layout-v4.md:259-260`).

### 2.5 Spacing, Grid & Section Rhythm (`system.md:10-41`, `layout-v4.md:22-96,211-244`, `system.css:39-65,203-393`)
- **4/8px Spacing Scale:** `--s-1: 4px` to `--s-10: 128px` (`4, 8, 12, 16, 24, 32, 48, 64, 96, 128`). Heading-to-content gap `--head-gap`: `48px` desktop / `32px` phone; card gap: `24px` desktop / `12px` phone.
- **Equal Edges & 12-Column Grid:** Single `.wrap` (`min(100% - 2*var(--gut), 1280px)`, `1200px` on `place`) used identically by header, every section, and footer. Gutters `--gut`: `80px` desktop (`120px` place), `48px` tablet (`640–1023px`), `24px` phone (`<640px`). Left and right content edges stay locked all the way down; at most 2 text start lines (left edge + split column start).
- **One Section Per Screen:** `main > section` and `footer.closing` are `height: calc(var(--h, 1) * 100svh)` (`--h: 1` or `2`), padded `--padt` (`120px`/`96px`) top and `--padb` (`72px`/`48px`) + `--bar` bottom. No neighbor headings peeking in, no vertical centering, no rules/shadows between sections—separation is purely via ground change or whitespace (`layout-v4.md:84-86`).

---

## 3. Component-Level Standards Mapped to Target Categories

### 3.1 UI 标志 (UI Badges / Icons / Status Tags / Logos / Indicators)

| Element | Standard & Token Spec | Source Citation |
|---|---|---|
| **Page Badges & Pills** | `.badge`: `height: 24px`, `padding: 0 12px`, `border-radius: 999px`, `background: var(--action)`, `color: var(--action-ink)`, `13px/500`. `.pill` (hero announcement): `height: 32px`, `padding: 0 12px`, `border-radius: 999px`, `border: 1px solid var(--line)`, `background: var(--card)`, `13px`. `.plan__badge` (cards.css): quiet ink chip (`height: 22px`, `padding: 0 8px`, `border-radius: 6px`, `7% ink` bg, `10% ink` inset border) when the featured plan already uses the accent border (`cards.md:290-292`). | `system.css:488-491,867-869`; `ui/cards.css:290`; `components/fx-pricing/component.css:25-28` |
| **Status Chips & Tags** | `.ui-chip`: `height: 22px`, `padding: 0 8px`, `border-radius: 6px`, `13px/500`, `background: var(--u-fill)`, `color: var(--u-muted)`, `box-shadow: inset 0 0 0 1px var(--u-line)`. Includes `6px` status dot `::before` at `0.55` opacity (hidden when containing an SVG or `.ui-chip--plain`). Active/accent variant `.ui-chip--accent`: `13%` accent tint bg (`--u-tint`), `22%` accent inset ring, `--u-accent-text`. Live pulse `.ui-chip--live::before` animates opacity `1 <-> 0.35` over `1.6s`. | `ui/base.css:126-141`; `ui/window/fragment.css:37-48`; `components/fx-tabs/component.css:39-40` |
| **Status Indicators & Life Signs** | `.ic-state`: `6px` circle dot + word (`--muted` default, `--ok: #2f9e5b` when `.ic-state--on`). `.panel__status`: `22px` quiet ink pill with static `6px` dot (`cards.css:118-125`). `.ui-pipe__ico`: `18px` step circle with `16px` ring (`30%` waiting, `70%` ink + animated `stroke-dashoffset` check when done, rotating `1.5px` accent arc around `3px` center dot at `1s linear` when running). `.cx-call__live`: `26px` pill with `6px` dot blinking `2.4s`. `.hours dt.is-today::after`: `6px` accent dot beside today's opening-hours row. | `icons/icon.css:115-118`; `ui/cards.css:118-125`; `ui/pipeline-board/fragment.css:49-77`; `components/fx-avatar/component.css:6-11`; `system.css:944` |
| **Brand Marks & Logos** | Real third-party brands use authentic full-color SVGs (`gilbarbara/logos` CC0 -> `simple-icons` CC0 fallback -> `@iconify-json/vscode-icons` MIT for file types), resolved locally via `icons.mjs` (never CDN, never redrawn look-alikes, never monochrome letters in circles). Displayed on light protective plates (`.ic-tile`: `--tile: 40px`, `border-radius: calc(var(--tile) * 0.28)`, `72%` white mix bg + `1px` `--line` inset + `0 1px 2px` shadow; on dark grounds `94%` ink light plate so brand colors stay legible). Shape classes `.ic-wide` (`>1.8:1`, 2.4x wide tile), `.ic-land` (`>1.25:1`, 70% width), `.ic-tall` (`<0.8:1`, 68% height). One-tone marks use `.ic-ink` (inverted on dark) or `.ic-paper`. | `icons.md:1-86`; `icons/icon.css:17-85`; `ui/base.css:190-204` |
| **Designed Client Marks & Agent Spark** | Fictional clients get designed geometric SVG mask marks `.mark[data-mark="dots|arc|ring|petal|leaf|stack"]` (`22x22px` in `--accent`) or `.mark--initial` (first letter in display `600` on rounded `--accent` square, `border-radius: calc(var(--r-sm) * 0.75)`). Assistant/bot icon `.ui-agent`: `24x24px` ink disc with masked 4-point spark (stays ink so fragment accent remains reserved for active state). | `system.css:648-664`; `ui/base.css:169-180` |
| **UI Line Glyphs & Avatars & Keycaps** | Interface glyphs strictly from `@iconify-json/lucide` (`ui:*`), `16–24px`, `stroke-width: 1.5`, `stroke-linecap: round; stroke-linejoin: round`, inheriting `currentColor`. Avatars `.ui-avatar`: `24px` (`--md: 32px`), 5 safe OKLCH hues (`40, 85, 150, 220, 20` — explicitly skipping violet `270–330°`). Keyboard hints `.ui-kbd` / `.cx-kbd`: `min-width: 20–22px`, `height: 20–22px`, `border-radius: 5px`, `inset 0 -1px 0` bottom key lip shadow. | `icons.md:17,55`; `ui/base.css:144-167`; `components/base.css:41-44` |

---

### 3.2 动画效果 (Animations / Transitions / Micro-interactions / Loading / Motion Curves / Durations)

| Aspect | Specification & Exact Values | Source Citation |
|---|---|---|
| **Duration Tokens** | `--m-in: 150ms` (hover in), `--m-out: 120ms` (hover out — asymmetrically snappier exit), `--m-press: 90ms`, `--m-panel: 200ms` (menu/sheet open), `--m-close: 120ms` (menu close), `--m-slide: 240ms` (tab indicator travel), `--m-image: 600ms` (photo zoom in), `--m-image-out: 400ms` (photo zoom out), `--m-cycle: 3.2s` (card loops, strictly bounded `2.5s–4s`). Tech loop tokens: `--m-roll: 700ms`, `--m-count: 1000ms` (max `1.2s`), `--m-level: 0.6s`, `--m-bob: 3.2s`. | `motion.md:51-53`; `motion.css:17-31` |
| **Easing Curves (Zero Bounce)** | `--ease` / `--m-ease` / `--u-ease`: `cubic-bezier(.2, .8, .2, 1)` (fast start, soft UI landing). `--m-ease-enter` / `--u-spring`: `cubic-bezier(.22, 1, .36, 1)` (long soft tail for entrances/settles, never overshoots). `--m-ease-io`: `cubic-bezier(.65, 0, .35, 1)` (indicator travel). `linear` for continuous spinners/loops. **No bounce, spring overshoot, or elastic curves anywhere.** | `motion.md:54-58`; `motion.css:26-28`; `system.css:90`; `ui/base.css:60-62` |
| **Property Whitelist** | Animates **only** `transform`, `scale`, `opacity`, and colors (`background-color`, `color`, `border-color`, `box-shadow`, `background-size` for underline draw). Never animates `width`, `height`, `top`, `left`, `margin`, or `padding` (exceptions inside dealt moments: `clip-path`, `filter`, `background-position` on text). | `motion.md:58-62,234` |
| **Layer 1: Hero Entrance (Once on Load)** | `html.m-enter` + `section.hero[data-enter]`. `h1` words wrapped temporarily in `.m-w > .m-w__in` rise out of clip masks (`700ms` each, `80ms` line stagger, `<=240ms` total spread); lead/buttons/facts fade up `12px` (`520ms`, `60ms` stagger). Hero photo settles from `scale: 1.05 -> 1` (`1100ms` `--m-ease-enter`) with `clip-path: inset(2.381%) -> inset(0)`; hero UI/collage settles from `scale: .98 -> 1` (`900ms`). Total ~1.1s, then `restore()` unwraps spans. `700ms` safety fallback timer (`m-enter-done`) fades in if JS lags; headless screenshots skip to rest unless `data-motion="live"`. | `motion.md:91-126`; `motion.css:257-299`; `motion.js:270-360` |
| **Layer 2: Dealt Moments (1–2 per Page)** | 13 active moments in `assets/moments/` (`moments.mjs pick`). Non-tech (`place`, `product`, `service`) limited to photo/type moments (`photo-chapters`, `pinned-chapters`, `picture-develops` film `1.6s–1.8s`, `word-highlight`). Scroll moments scrub natively via `position: sticky` inside 1H/2H section (`3H/4H` for `photo-chapters`), never moving cards/rows. | `moments.md:1-214`; `moments/index.json` |
| **Layer 3: Hover & Micro-Interactions** | Strictly gated behind `@media (hover: hover) and (pointer: fine)` (except keyboard `:focus-visible`). Linked cards lift `translateY(-2px)` (`180ms` in / `120ms` out) with border darkening `8% -> 16%` ink and hover-only soft shadow. Photos in links/cards scale `1.03` inside `overflow: clip` (`600ms` in / `400ms` out). Links draw a `1px` underline via `background-size` left-to-right (`150ms` in / `120ms` out). Focus rings (`2px solid --action`, `2px` offset) snap instantaneously (`transition-duration: 0s`). | `motion.md:66-86`; `motion.css:33-185`; `system.css:200` |
| **Card Visual Loops & Pause Disc** | At most 1 looping fragment per card group (`data-ui-loop`); others hold finished state and replay on pointer/focus enter. Cycle `2.5s–4s`, starts on finished state (`600ms` initial rest), ends with `10–15%` hold, resets cleanly without blanking. Anything moving `>5s` auto-receives a solid `32px` `.loop-pause` / `.ui-pause` / `.cx-pause` disc (`44px` hit target via `inset: -6px` pseudo-element) beside card title or `12px` from bottom-right corner. | `motion.md:128-184`; `cards.md:226-270`; `ui/base.css:234-262`; `motion.js:198-261` |
| **Loading & Async Feedback** | Zero full-page loaders or splash gates. Inline button/task spinners: `.ui-spin` (`12x12px`, `1.5px` border with `30%` track + `currentColor` top arc, `700ms linear infinite`). Async apply button `.ui-diff__apply.is-wait` swaps label opacity to `0` and runs 2-turn spinner (`800ms linear 2`). Upload row `.cx-upload__row.is-busy` animates `2px` accent bottom line via `transform: scaleX(var(--p))` + `20px` spinner (`900ms`). Form status shows `"Sending"` after `300ms` delay, then real endpoint confirmation. | `motion.md:150,176`; `system.md:185-190`; `ui/base.css:227-232`; `ui/diff-review/fragment.css:120-152`; `components/fx-progress/component.css:18-31` |
| **Reduced Motion & Phone Still** | Under `prefers-reduced-motion: reduce`: zero transforms/scales/keyframe loops; colors & opacity still transition; buttons press via deeper color mix (`74%` action / `86%` bg); tab indicators and switch knobs jump immediately; checkboxes appear at `scale(1)`; pause buttons hide. On phones (`<640px`), card loops and WebGL effects freeze on finished stills. | `motion.md:209-218`; `motion.css:300-321`; `system.css:1309-1313` |

---

### 3.3 选择选项 (Selects / Dropdowns / Radios / Checkboxes / Segmented Controls / Tabs / Switches / Option Pickers)

| Control Type | Standard & Implementation Spec | Source Citation |
|---|---|---|
| **Toggle Switches** | **Page Switch (`.m-switch`):** `<button class="m-switch" role="switch" aria-checked="false" aria-label="...">`, `40x24px` pill (`border-radius: 999px`), off track `48% ink + bg` (`>=3.3:1` contrast, `58%` on hover), on track `var(--action)`. `18x18px` knob (`::before`) slides `16px` via `transform` in `180ms --m-ease`, and stretches `scaleX(1.22)` (`+4px`) during `:active` press (`90ms`), keeping right edge anchored (`translateX(12px) scaleX(1.22)` when on). **UI Fragment Switch (`.ui-switch`):** `32x20px` pill with `16px` knob sliding `12px` in `300ms --u-spring`. | `motion.md:84`; `motion.css:198-217`; `motion.js:263-268`; `ui/toggles/fragment.css:10-25` |
| **Checkboxes & Checklists** | **Page Checkbox (`.m-check`):** `appearance: none`, `20x20px`, `border-radius: 6px`, `1px` border (`48% ink`, `64%` hover), `var(--action)` fill on `:checked`. Drawn CSS border checkmark (`::before`, `10x6px`, `-45deg`) animates `opacity: 0->1` (`100ms`) and `scale(.7)->scale(1)` (`160ms --m-ease`). **UI Checklist (`.ui-check`):** `18x18px` circular check (`1.5px` inset ring) filling to `--u-ink`, drawing SVG stroke (`stroke-dashoffset: 12->0` in `300ms`), popping `scale(1.12)` briefly (`.is-now`), and striking through label via `scaleX(0->1)`. | `motion.md:84`; `motion.css:218-232`; `ui/checklist/fragment.css:6-25` |
| **Tabs (Click-Only, Software Only)** | **System Tabs (`.tabs[role="tablist"]` + `motion.js`):** Flex row of `.tab` buttons (`height: var(--btn-h-sm)` `36px`, `border-radius: var(--r-btn)`). `motion.js` injects `.m-tab-ind` pill (`background: var(--ink)`) behind buttons and performs a FLIP transform (`translate(x,y) scale(oldW/newW, oldH/newH)` -> `scale(1)`) in `240ms --m-ease-io` (`--m-slide`), zero layout thrash. Selected tab text turns `var(--bg)`. Never auto-advancing/timed. **FX Pill Tabs (`.cx-tabs`):** `border-radius: 999px` bar with `4px` padding, `36px` pills, sliding `clip-path` indicator (`.42s cubic-bezier(.3,.9,.3,1)`), horizontal scroll fade mask on phones. | `motion.md:78`; `system.css:849-859`; `motion.css:135-149`; `motion.js:56-94`; `components/fx-tabs/component.css:1-64` |
| **Segmented Controls** | **`.ui-slider__seg`:** `display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px; padding: 2px; border-radius: 8px; background: var(--u-fill-2)`. Options `28px` tall, `border-radius: 6px`, active `.is-on` takes `var(--u-bg)`, `500` weight, `0 0 0 1px var(--u-line), 0 1px 2px rgb(0 0 0 /.1)`. | `ui/slider/fragment.css:23-25` |
| **Selects & Form Fields** | **`.field :is(input, select, textarea)`:** `height: var(--btn-h)` (`44px`, or `48px` per `system.md:172`), `padding: 0 12px`, `1px solid var(--line-strong)`, `border-radius: var(--r-sm)`, `16px` font (prevents iOS zoom). Hover deepens border to `48% ink` (`120ms`); focus snaps instantaneously (`0s`) to `border-color: var(--action)` + `box-shadow: 0 0 0 1px var(--action), 0 0 0 4px color-mix(in oklab, var(--action) 20%, transparent)`. | `system.css:1240-1244`; `motion.css:187-197`; `system.md:172-176` |
| **Search Pickers / Comboboxes / Command Bars** | **`fx-search` (`.cx-search`):** `52px` input bar (`border-radius: var(--r-md)`), focus elevates border to `55%` accent + `0 8px 28px -10px` shadow + optional `.cx-search__glow` (`opacity: 0->0.6`). Dropdown `.cx-search__list` (`top: calc(100% + 8px)`, `padding: 4px`, `--cx-shadow`) with `40px` option rows (`border-radius: var(--r-sm)`), `56px` mono category tag (`.cx-search__kind`), highlighted `[aria-selected="true"]` / hover fill, and `.cx-search__empty` state. **`.ui-search`:** Command palette with `1.5px` blinking caret, `kbd` badges, `40px` rows with `2px` left accent bar on `.is-sel`, and keyboard shortcut footer. **`.ui-stat__range`:** Compact `26px` range dropdown pill with chevron. | `components/fx-search/component.css:1-38`; `ui/search/fragment.css:1-30`; `ui/stat/fragment.css:10-11` |
| **Sliders & Color Swatches** | **`.ui-slider`:** `16px` track height with `4px` bar (`--u-fill-3` bg, `--u-ink` fill, switches to `--u-accent` while `.is-drag`), `16px` white thumb gaining `4px` `24%` accent halo during drag, tabular-nums `<output>` chip (`22px` tall, mono `13px`). **Product Color Swatches (`[data-product-swatch]`):** `<button>` or `<input type="radio">` options with `aria-pressed` that swap product imagery/renders in place; every offered color must be represented on the page. | `ui/slider/fragment.css:9-22`; `effects-objects.md:163-168`; `sections.md:228-234` |
| **Dropdown Mega-Menus & Peek Lists** | **`.nav__menu`:** Full-width flat opaque panel (`border-block: 1px solid var(--line)`, zero shadow on `other`), opens after `150ms` hover intent (`200ms` fade + `6px` drop), closes in `120ms`, swaps instantaneously (`.m-menu-open`) when sliding across nav items; chevron rotates `180°` on tech (`flips` on other). **`[data-peek]`:** List rows (`border-bottom: 1px solid var(--line)`) whose `.is-on` active row darkens hairline to `--ink` and shows `8px` `--accent` dot after title while swapping paired photograph. | `motion.md:76`; `motion.css:109-128`; `system.css:693-712,1203-1222` |

---

### 3.4 老式按钮 -> 现代按钮标准 (Buttons: Legacy vs. Modern Standard)

`taste-skill-main` defines **one strict unified button system** (`system.css:419-492`, `motion.css:33-76`, `system.md:94-102`).

| Dimension | Legacy / Banned Pattern | Modern `taste-skill` Standard | Source Citation |
|---|---|---|---|
| **Style System (`data-buttons`)** | Multiple ad-hoc button classes, gradients, 3D bevels, heavy drop shadows, ghost buttons everywhere, slanted shapes, or 3+ button variants on one page. | **Exactly one pair** per page (`.btn--primary` + `.btn--secondary`), controlled by `<html data-buttons="solid|pill|tonal|arrow|block">` without altering HTML markup:<br>• **`solid`** (default): `--action` filled primary + `--bg` outlined secondary (`--line-strong`), page `--r-btn` (`4/8/999px`).<br>• **`pill`**: `999px` radius, drawn chevron `::after` on primary, `8% ink` tinted secondary (no border).<br>• **`tonal`**: page radius, `8% ink` tinted secondary (no border).<br>• **`arrow`**: drawn arrow `::after` on primary, underlined text-link secondary (`no box`).<br>• **`block`**: `2px` near-square radius, `48px` tall, underlined text-link secondary (`shops/hotels/place`). | `system.css:419-461`; `system.md:94-100` |
| **Geometry & Hit Area** | Tiny `28–32px` web buttons, inconsistent header vs hero heights, narrow stacked mobile buttons, or padded wrappers that miss hit targets. | **`--btn-h: 44px`** (`48px` on `place`, `data-buttons="block"`, and mobile `.actionbar`), `padding: 0 24px`, `16px` (`--t-body`) font weight `500`, `line-height: 1`, `white-space: nowrap`. Header button keeps full `--btn-h` (`system.css:689`). Small variant `--btn-h-sm: 36px` (`44px` forced on `<640px` phone). `.btn--xl` (used once in closing CTA): `height: 64–72px` (`64–88px` for `.btn--wide`), `width: min(100%, 640px)` (or `100%`). On phones (`<640px`), `.btn-row` stacks full-width and demotes `.btn--secondary` to an underlined text link so two full-width boxes never clutter mobile. | `system.css:84-85,427-481,689,1043-1065`; `system.md:94-99` |
| **Hover & Tactile Press** | Abrupt color jump, glowing aura, shine sweep, magnetic cursor tracking, or static buttons with zero feedback. | **Fine-pointer hover (`150ms` in / `120ms` out):** Primary fill mixes `14–16%` toward `--ink` (or `12%` toward `--bg` on `.ground-brand`); secondary darkens `6–8%` toward `--ink` + border `32–35%` ink; box steps **up `1px`** (`translateY(-1px)`, `-2px` on `.btn--xl`; text-link secondaries stay flat).<br>**Active press (`90ms`):** Sinks **`translateY(1px) scale(.985)`** (or `scale(.985)` on text-link secondaries).<br>**Arrow (`svg.m-arrow`):** Stem scales in from `0.2 -> 1` and arrowhead shifts `3px` right on hover/focus (`150ms` in / `120ms` out). | `motion.md:71-74`; `motion.css:34-75`; `system.css:433-471` |
| **Focus & Accessibility** | `outline: none`, delayed focus rings, or animated outline expansion. | Instantaneous (`0s` transition) `2px solid var(--action)` outline with `2px` offset (`:focus-visible`). Icon-only buttons require `aria-label` in page language and `44x44px` tap target. | `system.md:199-208`; `motion.md:82`; `system.css:200` |
| **Special / Fragment / Async Buttons** | Generic disabled grey buttons or spinning full-screen overlays. | **`fx-button` (`.cx-fxbtn`):** Radial-masked still/hover WebGL grain inside primary fill or `1.5px` ring border, fading in over `.45s` on hover/focus (max 1 CTA per tech page).<br>**`.ui-btn` (inside UI mocks):** `28px` tall (`24px` `--sm`), `--u-ink` primary fill with `14%` top inner highlight, `.ui-btn--ghost` inset `1px` border, `.is-pressed` `scale(0.96)`.<br>**`.ui-diff__apply` (async micro-interaction):** Demonstrates modern button state machine: rest -> `.is-step` (`-1px` lift + `3px` soft ring) -> `.is-pressed` (`+1px` sink, `scale(0.96)`, inset shadow, `70ms`) -> `.is-wait` (full-strength ink fill, label fades out, `12px` spinner runs) -> `.is-done` (fades into green Applied pill without shifting layout).<br>**`.loop-pause`:** Solid `32px` circle with `44px` invisible hit area (`inset: -6px`). | `components/fx-button/component.css:1-26`; `ui/base.css:110-123,245-262`; `ui/diff-review/fragment.css:116-152` |
| **Button Copy & Action Count** | "Learn more", "Read more", "Discover", "Click here", "Submit", or 3+ competing CTAs in one view. | Verb + object (`1–5 words`), e.g., `"Request a table"`, `"Start a free trial"`. Max 2 buttons in `.btn-row` (1 on `place`). Primary CTA wording must match verbatim across nav, hero, close, and mobile `.actionbar`. | `copy.md:46-56`; `sections.md:49-51` |

---

### 3.5 UI 设计 (Overall Layout, Cards, Modals, Navigation, Forms, Tables, Empty States, Visual Hierarchy)

1. **Navigation (`header.nav`):**
   - Fixed, full-width, opaque ground (`--bg`), `72px` desktop / `56px` phone, `1px` bottom hairline from first paint, `z-index: 50`. Never transparent, never `backdrop-filter` blurred, never shrinks/hides on scroll, never a floating pill (`system.md:106-108`, `system.css:636-642`).
   - Variants: `nav` (`nav-mega` or `nav-cards`), `nav--centre`, `nav--split`, plus `nav--tone` (dark bar on light tech page).
   - `4–6` plain one-word nouns (`15px/500`), `aria-current="page"` shows a `2px` bar underneath. Skip link `.skip-link` is the first child inside `.wrap`, visually hidden until Tab focuses it over the logo.
   - Tablet (`640–1023px`): Keeps primary CTA beside `44x44` `.nav__toggle`. Phone (`<640px`): Full-screen drawer sheet with `56px` rows (`nav.is-open .nav__links`), plus optional fixed bottom `nav.actionbar` (`64px + safe-area`, `48px` buttons) that smartly hides when hero CTA or matching action is already visible on screen (`system.js`, `system.css:1268-1290`).
2. **Cards & Tiles (`ui/cards.css`, `system.css`):**
   - Feature cards `.card` (`padding: 32px` >=1024 / `28px` / `20px` phone, `--r-lg: 20px` soft / `18px` phone) or `.card--open` (text directly on page ground above rounded `.panel`).
   - `.panel` variants: default (runs off bottom), `.panel--inset` (`8px` gap, nested radius `20 - 8 = 12px`), `.panel--flush` (edge-to-edge), `.panel--top` (`1:1` or `4:3` on top), `.panel--device` (32px status row + screen). Cropped UI fragments use `.stage--fade-b/-r/-br` (`64px` or `40px` mask dissolve) placed **only over context**, never cropping the active row/button (`cards.md:152-165`).
   - Open tiles `.tile` for products/rooms/people (`--tile-ratio` `4/3`, `4/5`, `16/9`). List rows `.rows` for pricing/menus/specs with `1px` bottom hairlines (never cards for tabular price lists).
3. **Modals, Popups & Accordions (Banned / Replaced):**
   - **Zero modals/popups/chat widgets/cookie banners/scroll-to-top buttons** (`layout-v4.md:29-31`, `copy.md:181-182`).
   - **Zero FAQs in accordions:** `.faq` renders every question and answer open in full (`system.css:871-882`, `motion.md:87`).
   - Dialog-like components (`ui/cursor`) exist solely as live product previews inside `.at-over` card panels.
4. **Forms (`booking-form`, `system.md:163-194`, `system.css:1237-1257`):**
   - Max 6 fields, 2-col desktop / 1-col `<640px`. Every input/select (`44–48px` tall, `16px` text) has a visible `<label for>` above it (never placeholder-as-label).
   - Errors validate **on submit only** (never while typing), applying `aria-invalid="true"` (`2px solid var(--error)`), revealing `.field__error` (`!` badge + actionable fix text) linked via `aria-describedby`, focusing the first invalid field, and announcing count in `role="status"` `.form__status`.
   - Real `data-endpoint` POST shows `"Sending"` after `300ms` and `data-sent` confirmation only upon real response; without endpoint, uses `mailto:` `.example` stand-in with no fake "Thank you" script.
5. **Tables, Data Lists & App Windows:**
   - **`.ui-win` (App Queue):** Uses CSS Container Queries (`container: ui-win / inline-size`): full 5-column table >=540px -> stacked 2-line rows `<540px` -> sidebar hides & search collapses to icon `<420px` -> window dots hide `<300px` (`ui/window/fragment.css:65-88`).
   - **`.ui-diff` (Code Review):** Unified 2-gutter diff (`oklch(0.66 0.15 150)` add / `oklch(0.62 0.19 25)` del mixed into `--u-bg`), collapsing via container queries `<440px` to 1 gutter with hanging-indent wrapped code.
   - **`.ui-pipe` (CI Pipeline):** Vertical rail `<680px` upgrading to horizontal connected node graph + streaming log `>=680px`.
   - **`.cx-tabs__table`:** Borderless horizontal hairline rows (`border-top: 1px solid var(--cx-line)`), right-aligned numeric column, `13px/label` muted headers.
6. **Empty States & Guardrails:**
   - Every visual must render (`SKILL.md:36`); `.cx-search__empty` shows helpful muted message when search filters to zero; WebGL components always ship static `<img>` / SVG / CSS fallbacks; `system.js` outlines any leftover `[bracketed]` placeholder or `(sample)` text with `2px dashed #d92d20` (`system.css:1301`).
7. **Closing & Footer (`footer.closing`):**
   - Last screen combines CTA row (`.close--type` / `.close--photo` / `.close--word`) + `.closing__links` (brand/lede + `span-2` columns + `.footer__legal` + single expandable `<details class="credits">` line).

---

## 4. Concrete Implementation Rules & Measurable Tokens

### 4.1 Core CSS Custom Properties & Breakpoints
- **Breakpoints:** Phone `<640px` (also checked at `390x844` and `320px`); Tablet `640–1023px` (checked upright at `768x1024` and `820x1180`); Small Desktop `1024–1279px` (`span-4` panel cards go 2-up); Desktop `>=1280px` (checked at `1440x900`).
- **Radii (`<html data-radius>`):**
  - `sharp` (fintech/devtool): `--r-sm: 4px; --r-md: 6px; --r-lg: 8px; --r-btn: 4px;`
  - `soft` (default): `--r-sm: 8px; --r-md: 12px; --r-lg: 20px; --r-btn: 8px;`
  - `round` (consumer): `--r-sm: 10px; --r-md: 16px; --r-lg: 24px; --r-btn: 999px;`
  - `place` override: `--r-sm: 2px; --r-md: 0px; --r-lg: 0px; --r-btn: 2px;`
  - Nested panel radius rule: `panel radius = card radius - margin` (never `<6px` on rounded cards, `cards.md:61`).
- **UI Fragment Tokens (`ui/base.css:17-62`):** `--u-r: 12px`, `--u-r2: 8px`, `--u-r3: 6px`, `--u-line: 9% ink`, `--u-line-2: 15% ink`, `--u-border: 12% ink`, `--u-fill: 3.5% ink`, `--u-fill-2: 7% ink`, `--u-fill-3: 11% ink`, `--u-text-2: 80% ink`.

### 4.2 Accessibility & Contrast Thresholds
- **Text Contrast (`system.md:51-54`, `consistency.mjs:67`):** Body text `>= 7:1`; muted text/labels/captions `>= 4.5:1`; large display/muted half (`>=24px`) `>= 3:1`; UI controls & switch tracks `>= 3:1` (`motion.css:202`); button against ground `>= 1.3:1` (`consistency.mjs:106`); dark card panel vs card `>= 3:1` (`cards.md:184`).
- **Touch & Keyboard (`system.md:172,195-210`, `SKILL.md:357`):** All controls/links outside running prose `>= 44x44px` on mobile (FAIL if `<44px` and another target `<8px` away); form inputs `16px` font to block mobile auto-zoom; zero `tabindex > 0`; heading hierarchy strictly `h1 -> h2 -> h3`.

### 4.3 Performance & Asset Budgets (`references/perf.md:13-45`)
| Metric | WARN Threshold | FAIL Threshold |
|---|---|---|
| Gzipped text transfer | `> 1,500 KiB` | `> 3,000 KiB` |
| Images total / single max | `> 1,200 / 350 KiB` | `> 2,400 / 700 KiB` |
| Parsed JS / CSS | `> 450 / 120 KiB` | `> 900 / 250 KiB` |
| Requests | `> 60` | `> 110` |
| Font families / files / bytes | `> 2 / 4 / 160 KiB` | `> 3 / 6 / 320 KiB` |
| Live WebGL contexts at once | — | `> 4` (hard cap; `0` on `other`) |
| CLS (Layout Shift) | `> 0.1` | `> 0.25` |
| FCP / LCP (CPU Chrome) | `> 2.5s / 4.5s` | `> 4.5s / 8.0s` |

### 4.4 Automated Gate & Checkers (`gate.mjs`, `consistency.mjs`, `layout/check.mjs`, `copy-lint.mjs`)
- **`consistency.mjs`:** Renders over HTTP at `1440, 1024, 820, 768, 390` + `320` overflow walk + reduced-motion pass + WebGL-failure fallback pass + scripts-off check + slow-3G image check. Verifies hover state changes within `350ms` (`hover`), `0` horizontal overflow, section fill (`>50%`, warns `<65%` / `empty-area`), 1-or-2-screen alignment, contrast, and wiring.
- **`gate.mjs`:** Hard-blocks build completion (up to 3 fix rounds) on any `consistency.mjs`, `layout/check.mjs`, or `copy-lint.mjs` FAIL, plus `hero-enter` and `moment-none` WARNs, `kit-edited`, and `checker-gaming`.

---

## 5. Anti-Patterns / Banned Legacy Patterns

Explicitly prohibited across `SKILL.md`, `system.md`, `motion.md`, `cards.md`, `effects-usage.md`, `layout-v4.md`, `copy.md`, and `copy-tells.md`:

1. **Banned Visual & Surface Tropes:**
   - Violet or lavender anywhere in page palette, grounds, gradients, glows, or tints (`OKLCH h 270–330°`).
   - Glassmorphism, `backdrop-filter`, frosted/translucent navbars, floating pill navbars, navbars that shrink/hide/flip color on scroll.
   - 3+ nested boxes (`card > patterned panel > white UI card`), grid/dot patterns behind UI cards, blurred shadows on cards at rest, glossy 3D blobs, gradient/scrim overlays on photographs.
   - Generic fonts (`Inter`, `Roboto`, `Open Sans`, `Lato`, `Montserrat`, `Poppins`, `Space Grotesk`, `Plus Jakarta Sans`), `700/800` bold-and-big headlines, `<16px` card/body copy, `<13px` labels, tracked ALL-CAPS eyebrows.
   - Pure `#000000` ink, pure white cards on cream grounds, dark UI on dark grounds (`<3:1` separation).
2. **Banned Component & Interaction Patterns:**
   - Accordion FAQs (answers must stay open; zero height/max-height/padding animations).
   - Auto-advancing carousels, sliders, rotating notices, timed tabs, logo marquees.
   - Tilt/3D-perspective cards on hover, magnetic cursor buttons, custom cursors, cursor-following glows on non-tech cards, shine sweeps, bounce/overshoot easing.
   - Scroll-triggered card/tile/row fade-in or stagger reveals, scroll-jacking, smooth-scroll libraries (`Lenis`, `Locomotive`, `ScrollSmoother`), parallax on text.
   - Infinite loops `>5s` without a pause button; blinking/twinkling dots at random; spinners/carets left running inside still cards; full-screen preloaders/gates.
   - Modals, popups, newsletter overlays, floating chat bubbles, help pills, back-to-top buttons.
   - Drawn look-alike brand icons, monochrome letter-in-circle stand-ins for known tools, CDN icon calls, missing `label` using `placeholder` instead, live inline validation errors while typing, fake form "Thank you" messages without real submit.
3. **Banned Layout & Domain Mismatches:**
   - Shaders, WebGL, gradients, grain, UI fragments, or dark heroes on `place`/`product`/`service` (`other`) pages.
   - Captions/apologies under images (`"Representative image"`, `"Made in code"`), `[bracketed placeholders]`, `(sample)` tags, credit walls (`>1` footer credit line).
   - Split-screen heroes showing only an order form, product pages hiding the product or repeating the same product image >3 times, generic dashboards instead of domain-specific UI.
4. **Banned Copy Patterns (`copy-tells.md` & `copy-lint.mjs`):**
   - Slop words (`delve`, `tapestry`, `beacon`, `seamless`, `effortless`, `cutting-edge`, `elevate`, `unlock`, `empower`, `harness`, `supercharge`, `revolutionary`, `synergy`, `leverage`, `robust`, `next-generation`, etc.).
   - Stock phrases (`"In today's fast-paced world"`, `"Unlock the power of"`, `"It's not just X, it's Y"`), vague CTA labels (`"Learn more"`, `"Read more"`, `"Click here"`, `"Explore"`), em-dash spam, exclamation marks, invented stats/testimonials, default AI cast names (`Priya`, `Amara`, `Kestrel`, `Halcyon`, `Lumen`, `Nimbus`, `Acme`, `Apex`).

---

## 第三部分：五大升级类别跨模块总览与索引

| 升级类别（Category） | 类别代号 | Shard 1 (`CORE`+`SET`) | Shard 2 (`CHAT`) | Shard 3 (`MODEL`) | Shard 4 (`KNOW`) | Shard 5 (`PLG`+`TEAM`) | Shard 6 (`DESK`+`SETUP`+`INFO`+`SPLASH`) | **全量总计** |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| **UI 标志** | `BADGE` | 18 | 17 | 5 | 9 | 8 | 6 | **63** |
| **动画效果** | `MOTION` | 12 | 15 | 6 | 7 | 8 | 5 | **53** |
| **选择选项** | `SELECT` | 16 | 14 | 4 | 8 | 9 | 5 | **56** |
| **老式按钮** | `BUTTON` | 19 | 15 | 5 | 8 | 7 | 4 | **58** |
| **UI 设计** | `DESIGN` | 28 | 18 | 8 | 11 | 10 | 7 | **82** |
| **合计（Total）** | **All 5** | **93** | **79** | **28** | **43** | **42** | **27** | **312** |

---

## 第四部分：分片 1（Shard 1）全量升级规范 — Web 核心 Token、壳层、认证、首页、设置与诊断

# Milestone M1 — Shard 1 Audit Inventory: Core, Shell, Auth, Home, UX, Registry, Settings & Diagnostics (`UPG-CORE-*`, `UPG-SET-*`)

**Scope:** 81 non-test files across `packages/web` Core Tokens, Styling, Shell, Auth, Overlays, UI/Layout/A11y Primitives, Home, UX, Registry, Settings, Policy, Update & Diagnostics (100% read end-to-end; see `m1_coverage_checklist.md`)  
**Source Explorer Reports:**
- `C:\Users\ADMIN\.gemini\antigravity\brain\688cf963-886e-424a-99e4-e383fe9136d9\scratch\explorer_s1_core\report.md` (Shard 1A)
- `C:\Users\ADMIN\.gemini\antigravity\brain\849c3122-5fe0-4af4-b105-c3a030829588\scratch\explorer_s1_home_set\report.md` (Shard 1B)  
**Benchmark:** `taste_spec.md` (`D:\testprogram\taste-skill-main`, `tasteskill 2.5.1`) & `PROJECT.md § Interface Contracts`  
**Total Items:** **93** (`57 UPG-CORE-*` + `36 UPG-SET-*`)
- `UI 标志`: **18** (`11 CORE` + `7 SET`)
- `动画效果`: **12** (`8 CORE` + `4 SET`)
- `选择选项`: **16** (`8 CORE` + `8 SET`)
- `老式按钮`: **19** (`14 CORE` + `5 SET`)
- `UI 设计`: **28** (`16 CORE` + `12 SET`)

---

## Part 1: Core, Shell, Primitives, Home, UX & Registry (`UPG-CORE-*`)

### Category 1: UI 标志 (`UPG-CORE-BADGE-001` .. `011`)

#### `UPG-CORE-BADGE-001` — Unify Hand-Coded Icon Set & Eliminate Ad-Hoc Inline SVGs
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` — Core Icon Library & Global Overlays (`packages/web/src/components/icons.tsx`, `NotificationCenter`, `ErrorState`)
- **Source Location:**
  - `packages/web/src/components/icons.tsx`: `strokeFor`, `base`, and 53 exported icon components (`L8-L424`)
  - `packages/web/src/components/NotificationCenter.tsx`: inline bell `<svg>` (`L156-L169`)
  - `packages/web/src/components/ui/ErrorState.tsx`: inline alert circle `<svg>` (`L60-L64`)
- **Current Issue:** `packages/web/src/components/icons.tsx` hand-codes 53 SVG paths with inconsistent optical alignment/proportions (`SkillsIcon` `L260-L266` spans `x=4..17` instead of centered `24x24`; `TeamIcon` `L38-L45` mixes `r=3.2` and `r=2.4`; `GearIcon` `L131-L135` uses a rough polygon) and `strokeFor()` (`L8-L11`) jumps stroke width from `1.5` to `1.75` at `<=14px`. `packages/web/src/components/NotificationCenter.tsx:L156-L169` and `packages/web/src/components/ui/ErrorState.tsx:L60-L64` embed raw inline SVGs bypassing `packages/web/src/components/icons.tsx`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.1` ("UI Line Glyphs": `@iconify-json/lucide` `ui:*`, `16–24px`, `stroke-width: 1.5`, `stroke-linecap: round; stroke-linejoin: round`, `currentColor`; `icons.md:17,55`).
- **Concrete Upgrade Design:**
  - Align all `packages/web/src/components/icons.tsx` paths to canonical `@iconify-json/lucide` `24x24` geometries, optical centering, uniform `strokeWidth={1.5}` (`16/18/20/24px` standardized sizes), `round` caps/joins, and `stroke="currentColor"`.
  - Replace inline SVGs in `packages/web/src/components/NotificationCenter.tsx:L156-L169` (`<BellIcon width={16} height={16} />`) and `packages/web/src/components/ui/ErrorState.tsx:L60-L64` (`<AlertCircleIcon width={20} height={20} />` in `text-danger`).
  - **Light & Dark / Motion:** Inherits `currentColor` (`--ink`, `--muted`, `--danger`); static icon geometry (`transition: color 150ms cubic-bezier(.2,.8,.2,1)`).

#### `UPG-CORE-BADGE-002` — Standardize Avatars onto OKLCH Safe Hues & Remove `AccountMenu` Duplicate
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` — Identity & Avatar Primitive (`Avatar`, `AccountMenu`, `packages/web/src/index.css`)
- **Source Location:**
  - `packages/web/src/components/Avatar.tsx`: `AVATAR_COLORS` (`L9-L16`), `Avatar` (`L37-L100`, font size `L68, L79`)
  - `packages/web/src/components/AccountMenu.tsx`: duplicated inline avatar `<span>` (`L54-L60`)
  - `packages/web/src/index.css`: `--avatar-1..6` (`L248-L256`, `L349-L356`)
- **Current Issue:** `packages/web/src/components/Avatar.tsx:L79` drops fallback initial font size to **`11px`** (`size >= 26 ? 12 : 11`) and `L49` permits 9 fragmented sizes; `packages/web/src/components/AccountMenu.tsx:L54-L60` duplicates a manual `h-7 w-7 rounded-full` span without `onError` fallback; `--avatar-1..6` are static hexes lacking a `1px` inset perimeter hairline.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.1` ("Avatars": `ui-avatar` `24px` / `--md: 32px`, 5 safe OKLCH hues `40, 85, 150, 220, 20` skipping `270–330°`) & `§ 2.4` (`13px` label floor).
- **Concrete Upgrade Design:**
  - Replace `packages/web/src/components/AccountMenu.tsx:L54-L60` with `<Avatar user={user ?? { displayName }} size={28} />` (or `32`).
  - Consolidate `Avatar` sizes to `24` (`sm`), `32` (`md`), `40` (`lg`) (`12–14px` `font-weight: 500`), adding `ring-1 ring-inset ring-line` (`color-mix(in oklab, var(--ink) 10%, transparent)`).
  - Define `--avatar-1..5` via OKLCH safe hues (`40, 85, 150, 220, 20`): Light `oklch(0.56 0.13 <h>)` / `#ffffff`; Dark `oklch(0.76 0.11 <h>)` / `#101010`.

#### `UPG-CORE-BADGE-003` — Replace Boxy `rounded-sm` Tag Pills & Upgrade `.ui-chip` & Unread Badge
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` — Core Chips, `CommandPalette`, `NotificationCenter`
- **Source Location:**
  - `packages/web/src/index.css`: `.ui-chip` (`L861-L866`)
  - `packages/web/src/components/CommandPalette.tsx`: `"团队"` / `"本机"` / `"知识库"` tag `<span>`s (`L662-L672`)
  - `packages/web/src/components/NotificationCenter.tsx`: unread badge `<span>` (`L170-L177`), `KIND_LABEL` tag `<span>` (`L272-L274`)
- **Current Issue:** `packages/web/src/components/CommandPalette.tsx:L662-L672` and `packages/web/src/components/NotificationCenter.tsx:L272-L274` render boxy `rounded-sm` `12px` tags; `.ui-chip` (`packages/web/src/index.css:L861-L866`) is `20px`, `rounded-full`, `12px`, lacking `6px` dot / `--accent` / `--live` variants; `packages/web/src/components/NotificationCenter.tsx:L170-L177` uses `bg-ink text-accent-on` which becomes a stark white sticker in dark mode.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.1` (`.ui-chip`: `height: 22px`, `padding: 0 8px`, `border-radius: 6px`, `13px/500`, `inset 0 0 0 1px var(--u-line)`, `6px` status dot `::before`, `.ui-chip--accent`, `.ui-chip--live`).
- **Concrete Upgrade Design:**
  - Upgrade `.ui-chip` in `packages/web/src/index.css` to `height: 22px; padding: 0 8px; border-radius: 6px; font-size: 13px; font-weight: 500;` with `background: color-mix(in oklab, var(--ink) 4%, transparent)` and `box-shadow: inset 0 0 0 1px var(--line)`, plus `.ui-chip-dot`, `.ui-chip-accent`, and `.ui-chip-live` (`opacity 1 <-> 0.35`, `1.6s`, static under `prefers-reduced-motion: reduce`).
  - Replace all `rounded-sm border px-1` tags in `CommandPalette` and `NotificationCenter` with `.ui-chip`; replace unread counter with `min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--seal)] text-white ring-2 ring-[var(--surface)] text-[11px] font-semibold` (or `6px` `--seal` dot).

#### `UPG-CORE-BADGE-004` — Optical Stroke Compensation for `Wordmark` & Login Brand Lockup Contrast
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` — Brand Wordmark & Login Showcase (`Wordmark`, `WordmarkWrite`, `wordmarkGlyphs`, `TopBar`, `LoginPage`, `packages/web/src/index.css`)
- **Source Location:**
  - `packages/web/src/components/Wordmark.tsx`: `Wordmark` (`L18-L39`, `strokeWidth={3}` `L29`)
  - `packages/web/src/components/WordmarkWrite.tsx` (`WordmarkWrite`, `L1-L185`) & `packages/web/src/components/wordmarkGlyphs.ts` (`WORDMARK_STROKES`, `L1-L75`)
  - `packages/web/src/components/TopBar.tsx`: `<Wordmark width={78} />` (`L87`)
  - `packages/web/src/components/LoginPage.tsx`: `.ui-seal-stamp` lockup (`L73-L76`), right brand panel (`L172-L178`)
  - `packages/web/src/index.css`: `.ui-seal-stamp` (`L1219-L1232`)
- **Current Issue:** `packages/web/src/components/Wordmark.tsx:L29` fixes `strokeWidth={3}` in a `400x150` viewBox (`0.585px` rendered stroke at `width=78` in `TopBar`, spindly beside `1.5px` icons); `packages/web/src/components/LoginPage.tsx:L172-L178` paints 50% of the viewport with `bg-ink` (`var(--heming-accent)`), blowing the `<3%` accent budget and risking contrast failure on bright custom accents.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.2` ("Single Accent Budget < 3%", "--g-dark `#111–#1a1a1a`") & `§ 3.1` ("Brand Marks").
- **Concrete Upgrade Design:** Apply optical stroke compensation in `packages/web/src/components/Wordmark.tsx` (`width <= 96 ? 5.5 : width <= 160 ? 4 : 3`); switch `packages/web/src/components/LoginPage.tsx:L172` right brand panel to neutral dark ground (`bg-[#111214] text-[#f2f4f7]` Light / `bg-[#0c0d0f] text-[#f2f4f7]` Dark, `--ground-inverse`) so contrast always exceeds `12:1` and accent stays `<3%`.

#### `UPG-CORE-BADGE-005` — Tactile Keycap Lip Shadow & Sizing on `Kbd` Primitive
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` — Keyboard Hints (`ui/Kbd`, `CommandPalette`, `ShortcutsHelp`)
- **Source Location:**
  - `packages/web/src/components/ui/Kbd.tsx`: `Kbd` (`L21-L29`)
  - `packages/web/src/components/CommandPalette.tsx`: footer & option keycaps (`L659-L660`, `L719-L730`)
  - `packages/web/src/components/ShortcutsHelp.tsx`: `KeyCaps` (`L47-L55`)
- **Current Issue:** `packages/web/src/components/ui/Kbd.tsx:L24` renders a flat `h-5 min-w-5 rounded-[4px] border border-line-soft px-1 text-ui-xs text-muted` with no surface fill or bottom keycap lip shadow.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.1` ("Keycaps": `min-width: 20–22px`, `height: 20–22px`, `border-radius: 5px`, `inset 0 -1px 0` bottom key lip shadow).
- **Concrete Upgrade Design:** Update `packages/web/src/components/ui/Kbd.tsx:L24` to `inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-[5px] border border-line bg-subtle px-1.5 font-mono text-[12px] font-medium leading-none text-body shadow-[inset_0_-1px_0_var(--line-strong)]` (adapts automatically in Light & Dark).

#### `UPG-CORE-BADGE-006` — 「需要你处理」静态状态点与直角小计数框 (`NeedsAttention`)
- **Category:** `UI 标志` (Secondary: `UI 设计`)
- **Module / Surface:** `packages/web` · Home (`NeedsAttention`)
- **Source Location:** `packages/web/src/components/home/NeedsAttention.tsx` · `NeedsAttention` header · `L123-L127`
- **Current Issue:** Uses an inline-styled 6px circle (`L123-L125`) paired with a sharp `rounded-sm` (`2px`) `ui-micro` (`12px`) count badge (`L126`), mixing square badge geometry with `.ui-chip` and dropping below `13px`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (`.ui-chip` `22px`, `6px` radius, `13px/500`, `6px` dot `::before`, `.ui-chip--live::before` `1.6s` pulse).
- **Concrete Upgrade Design:** Replace separated dot + `rounded-sm` box with `.ui-chip.ui-chip--warn` (`22px`, `6px` radius, `13px/500`, `tabular-nums`): Light `color-mix(in oklab, var(--warn) 12%, var(--surface))` + `25%` `--warn` inset ring; Dark `var(--warn-soft)` (`#2a2418`) + `var(--warn-line)` (`#4a3a1c`) + `#f0b24a`. Apply `.ui-chip--live::before` (`1.6s`, static under `prefers-reduced-motion: reduce`) when `hitlPending` is active.

#### `UPG-CORE-BADGE-007` — 最近对话未读数使用危险红气泡 (`RecentConversations`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Home (`RecentConversations`)
- **Source Location:** `packages/web/src/components/home/RecentConversations.tsx` · `RecentConversations` unread pill · `L108-L112`
- **Current Issue:** Renders unread counts with `rounded-full bg-danger px-2 text-ui-xs font-semibold text-danger-on` (`12px`, `600` weight, full `--danger` red fill), falsely signaling error severity for normal unread messages.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (`.ui-chip--accent`), `§2.2` (`Single Accent Budget`).
- **Concrete Upgrade Design:** Upgrade to `.ui-chip.ui-chip--accent.ui-chip--plain` (`height: 22px`, `min-width: 22px`, `padding: 0 8px`, `border-radius: 6px`, `13px/500`, `tabular-nums`; `13%` `--heming-accent` tint + `22%` accent inset ring).

#### `UPG-CORE-BADGE-008` — 团队动向类型标签直角框 (`TeamActivityCard`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Home (`TeamActivityCard`)
- **Source Location:** `packages/web/src/components/home/TeamActivityCard.tsx` · `TeamActivityCard` kind tag · `L164-L166`
- **Current Issue:** Activity kind (`任务`, `AI`, `幕僚`, `日程`, `加入`) uses `<span className="shrink-0 rounded-sm border border-line px-1 text-ui-xs text-muted">` (`2px` corner, `12px`), clashing with `.ui-chip` and `<13px` floor.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (`.ui-chip`: `height: 22px`, `padding: 0 8px`, `border-radius: 6px`, `13px/500`).
- **Concrete Upgrade Design:** Replace with `.ui-chip.ui-chip--plain` (`22px`, `6px` radius, `13px/500`, `background: var(--subtle)`, `inset 0 0 0 1px var(--line)`, `color: var(--muted)`).

#### `UPG-CORE-BADGE-009` — 首跑引导步骤序号圆圈缺矢量勾选绘制 (`OnboardingCard`)
- **Category:** `UI 标志` (Secondary: `动画效果`)
- **Module / Surface:** `packages/web` · UX (`OnboardingCard`)
- **Source Location:** `packages/web/src/components/ux/OnboardingCard.tsx` · `OnboardingCard` step index circle & done badge · `L126-L141`
- **Current Issue:** Completed steps still show a plain digit inside a `20×20px` circle (`h-5 w-5 rounded-full text-ui-xs font-semibold`) beside a redundant `"已完成"` label (`L137-L141`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (`.ui-pipe__ico` `18px` circle + `stroke-dashoffset` check), `§3.3` (`.ui-check`).
- **Concrete Upgrade Design:** Replace digit on `step.done === true` with `18×18px` `.ui-pipe__ico.is-done` (`var(--success)` fill + `1.5px` Lucide check SVG drawing `stroke-dashoffset: 12 -> 0` in `240ms cubic-bezier(.22, 1, .36, 1)`, instant under `prefers-reduced-motion: reduce`); active `nextIndex` uses `1.5px` `--heming-accent` ring.

#### `UPG-CORE-BADGE-010` — 输入快捷键提示栏键帽与字号过小 (`ComposerHints`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · UX (`ComposerHints`)
- **Source Location:** `packages/web/src/components/ux/ComposerHints.tsx` · `ComposerHints` · `L11-L32`
- **Current Issue:** Renders `<p className="... text-ui-xs leading-4 text-muted">` (`12px`), below `13px` floor, without `.ui-kbd` key-lip geometry.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (`.ui-kbd`: `min-width: 20–22px`, `height: 20–22px`, `border-radius: 5px`, `inset 0 -1px 0` lip) & `§2.4` (`13px` floor).
- **Concrete Upgrade Design:** Bump hint text to `13px` (`--text-ui-sm`, `line-height: 20px`) and style `<Kbd>` with `.ui-kbd` bottom lip (`--surface` / `--subtle-3`, `inset 0 -1px 0 var(--line-strong)`).

#### `UPG-CORE-BADGE-011` — Registry 风险徽标直角与单字母灰度占位图标 (`RegistryPage`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Registry (`RegistryPage`)
- **Source Location:** `packages/web/src/components/RegistryPage.tsx` · `RegistryRow` risk badge (`L330-L346`) & `EntryIcon` (`L408-L422`)
- **Current Issue:** `L330-L346` places a `rounded-sm` `12px` risk tag directly beside a `rounded-full` `.ui-chip` (`已安装`), and `EntryIcon` (`L408-L422`) renders a `32×32px` monochrome grey letter box (`bg-subtle-2 text-muted`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (`.ic-tile`: `--tile: 40px`, `border-radius: 11px`, `72%` white light plate / `94%` ink dark plate + `1px` `--line` inset + `0 1px 2px` shadow; `.mark--initial` display `600`; `.ui-chip` `6px` radius).
- **Concrete Upgrade Design:** Upgrade `EntryIcon` to `40×40px` `.ic-tile` (`border-radius: 11px`) with protective light/dark plates for `iconUrl` and `.mark--initial` fallback; unify risk and `已安装` tags on `.ui-chip` (`22px`, `6px` radius, `13px/500`).

---

### Category 2: 动画效果 (`UPG-CORE-MOTION-001` .. `008`)

#### `UPG-CORE-MOTION-001` — Asymmetric Motion Tokens, Fine-Pointer Hover Gating & Reduced-Motion Preservation
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` — Global Motion System (`packages/web/src/index.css`, `Skeleton`, `Stat`)
- **Source Location:**
  - `packages/web/src/index.css`: motion tokens (`L118-L127`, `L274-L275`), `.ui-card-interactive` (`L399-L409`), `.ui-skeleton` (`L920-L928`, `L1074-L1077`), `.plugin-card` (`L953-L965`), `.ui-counter` (`L1250-L1263`), `@media (prefers-reduced-motion: reduce)` (`L1270-L1291`)
  - `packages/web/src/components/ui/Stat.tsx`: `.ui-counter` (`L40`)
- **Current Issue:** `packages/web/src/index.css:L118-L127` uses symmetric `120/180/280ms` lacking asymmetric exit (`150ms` in / `120ms` out), `90ms` press, `200ms/120ms` panel open/close, and `240ms` `--m-ease-io` indicator travel; `.ui-card-interactive:hover` (`L405-L409`) and `.plugin-card:hover` (`L961-L965`) lack `@media (hover: hover) and (pointer: fine)` gating; `L1281-L1286` strips *all* transitions (`transition: none !important`) on reduced motion; `packages/web/src/components/ui/Stat.tsx:L40` re-triggers `.ui-counter` on remount.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.2` ("Duration Tokens", "Easing Curves", "Layer 3", "Reduced Motion").
- **Concrete Upgrade Design:**
  - Define `--m-in: 150ms`, `--m-out: 120ms`, `--m-press: 90ms`, `--m-panel: 200ms`, `--m-close: 120ms`, `--m-slide: 240ms`, `--m-ease: cubic-bezier(0.2, 0.8, 0.2, 1)`, `--m-ease-enter: cubic-bezier(0.22, 1, 0.36, 1)`, `--m-ease-io: cubic-bezier(0.65, 0, 0.35, 1)`.
  - Gate card hover lifts (`translateY(-2px)` + `--shadow-interactive`) inside `@media (hover: hover) and (pointer: fine)` (`180ms` in / `120ms` out).
  - Under `@media (prefers-reduced-motion: reduce)`, suppress `animation` and `transform` while preserving `color`, `background-color`, `border-color`, and `opacity` transitions; add `once` flag to `<Stat>` `.ui-counter`.

#### `UPG-CORE-MOTION-002` — Add Entrance/Exit Motion to All Global Overlays & Popovers
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` — `Dialog`, `CommandPalette`, `NotificationCenter`, `AccountMenu`, `EmojiPicker`
- **Source Location:**
  - `packages/web/src/components/ui/Dialog.tsx`: backdrop + panel (`L86-L100`)
  - `packages/web/src/components/CommandPalette.tsx`: backdrop + panel (`L570-L591`)
  - `packages/web/src/components/NotificationCenter.tsx`: popover panel (`L187-L195`)
  - `packages/web/src/components/AccountMenu.tsx`: upward menu (`L63-L68`)
  - `packages/web/src/components/EmojiPicker.tsx`: upward grid (`L13-L16`)
- **Current Issue:** All five core overlays mount abruptly in 1 frame with zero scrim fade or panel/popover entrance motion despite `@keyframes ui-pop` existing in `packages/web/src/index.css:L1036-L1072`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.2` (`--m-panel: 200ms`, `--m-close: 120ms`, `--m-ease-enter: cubic-bezier(.22, 1, .36, 1)`).
- **Concrete Upgrade Design:** Apply `.ui-scrim-enter` (`opacity: 0->1`, `160ms var(--m-ease)`) + `.ui-panel-enter` (`200ms var(--m-ease-enter)`) to `Dialog` and `CommandPalette`; `.ui-popover-down` (`translateY(-6px)->0`, `200ms`) to `NotificationCenter`; `.ui-popover-up` (`translateY(6px)->0`, `200ms`) to `AccountMenu` and `EmojiPicker` (instant `opacity` only under `prefers-reduced-motion: reduce`).

#### `UPG-CORE-MOTION-003` — Replace `Switch` `transition-all` + `left` Layout Animation with GPU `transform` & Press Stretch
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` — `ui/Switch`
- **Source Location:** `packages/web/src/components/ui/Switch.tsx`: knob `<span>` (`L45-L50`)
- **Current Issue:** Knob uses `transition-all duration-fast` (`L47`) animating layout property `left` (`left-[16px]` vs `left-[2px]`, `L48`), violating GPU property whitelist, lacking `:active` stretch (`scaleX(1.22)`), and lacking `motion-reduce:transition-none`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.2` ("Property Whitelist") & `§ 3.3` ("Toggle Switches": `180ms --m-ease` `transform`, `scaleX(1.22)` `90ms` `:active`).
- **Concrete Upgrade Design:** Animate `transform: translateX(...)` (`180ms cubic-bezier(0.2, 0.8, 0.2, 1)`), add `scaleX(1.22)` on `:active:not(:disabled)` (`90ms`, anchored inside track), and `motion-reduce:transition-none`.

#### `UPG-CORE-MOTION-004` — FLIP Sliding Indicator for `PageTabs`
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` — `layout/PageTabs` & `lib/ui/tabStyles`
- **Source Location:**
  - `packages/web/src/components/layout/PageTabs.tsx`: `PageTabs` (`L56-L89`)
  - `packages/web/src/lib/ui/tabStyles.ts`: `PAGE_TAB`, `PAGE_TAB_ACTIVE` (`L15-L17`)
- **Current Issue:** Tab switching snaps the `2px` bottom border instantaneously (`border-b-ink` toggled with `transition-colors` only).
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.3` ("System Tabs": FLIP `transform` sliding indicator in `240ms --m-ease-io`, instant snap under `prefers-reduced-motion`).
- **Concrete Upgrade Design:** Render a single `2px` `<span aria-hidden="true">` indicator bar inside `PageTabs` sliding via FLIP `transform: translateX(...) scaleX(...)` (`240ms cubic-bezier(0.65, 0, 0.35, 1)`), instant under `prefers-reduced-motion: reduce`.

#### `UPG-CORE-MOTION-005` — Non-Blocking Fast Entrance for `BootWave` & Eliminate Generic `ease` / Inline `<style>` Injection
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` — Startup Reveal (`BootWave`, `WordmarkWrite`, `packages/web/src/App.tsx`)
- **Source Location:**
  - `packages/web/src/components/BootWave.tsx`: `SKIP_AFTER_MS` (`L34`), `STYLES` (`L87-L160`, `ease-out` `L141`), `hintRef` (`L313`), `<style>` (`L370`), `playSound` (`L412-L432`)
  - `packages/web/src/components/WordmarkWrite.tsx`: `STYLES` (`L85-L102`, `ease` `L90`), `<style>` (`L177`)
  - `packages/web/src/App.tsx`: `inert` lock on `AppShell` (`L235-L237`, `L251-L257`)
- **Current Issue:** `packages/web/src/components/BootWave.tsx` locks `AppShell` with `inert` (`packages/web/src/App.tsx:L236`) behind a `z-9999` curtain for up to `3000ms`/`7000ms`, auto-plays Web Audio sine oscillators (`L412-L432`) without user opt-in, uses generic `ease-out`/`ease` (`BootWave:141`, `WordmarkWrite:90`), and injects inline `<style>` tags (`L370`, `L177`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.2` ("Zero full-page loaders or splash gates", "Layer 1: Hero Entrance ~1.1s total, non-blocking", "`--m-ease-enter`").
- **Concrete Upgrade Design:** Replace blocking `inert` curtain on web launches with a non-blocking `<=900ms` hero entrance (`scale(0.985)->1`, `opacity 0->1`, `--m-ease-enter`); make desktop hand-off immediately interactive; move CSS into `packages/web/src/index.css` using `--m-ease-enter`; disable auto-played audio by default.

#### `UPG-CORE-MOTION-006` — Add Tactile Press (`:active`) & Fine-Pointer Lift to `Button`, `IconButton`, `SidebarNav`, `Stat`
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` — Core Interactive Primitives
- **Source Location:**
  - `packages/web/src/components/ui/Button.tsx` (`L49-L51`)
  - `packages/web/src/components/ui/IconButton.tsx` (`L39`)
  - `packages/web/src/components/SidebarNav.tsx`: `sidebarRowClass` (`L34-L38`)
  - `packages/web/src/components/ui/Stat.tsx` (`L40, L48-L57`)
- **Current Issue:** Core primitives declare only `transition-colors`, lacking `:active` press feedback and fine-pointer hover lift.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.4` (`150ms` in / `120ms` out, `-1px` hover lift, `90ms` `translateY(1px) scale(.985)` press).
- **Concrete Upgrade Design:** Add `@media (hover: hover) and (pointer: fine)` `-1px` lift (`150ms`/`120ms`) and `active:not(:disabled):translate-y-[1px] active:not(:disabled):scale-[0.985]` (`90ms`) on `Button` (`scale-[0.96]` on `IconButton`; zero transform under `prefers-reduced-motion: reduce`), plus `once` flag on `<Stat>` `.ui-counter`.

#### `UPG-CORE-MOTION-007` — Token 用量进度条直接修改 `width` 布局属性 (`UsageCard`)
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` · Home (`UsageCard`)
- **Source Location:** `packages/web/src/components/home/UsageCard.tsx` · `UsageCard` quota bar · `L107-L109`
- **Current Issue:** `<div className="h-full bg-ink" style={{ width: `${pct}%` }} />` mutates `width` directly without GPU `scaleX` or easing.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.2` (`Property Whitelist`: `transform: scaleX(...)` only; `--m-ease-enter: cubic-bezier(.22, 1, .36, 1)`).
- **Concrete Upgrade Design:** Use `w-full h-full origin-left bg-[var(--heming-accent)]` with `style={{ transform: \`scaleX(${pct / 100})\` }}` and `transition: transform 280ms cubic-bezier(.22, 1, .36, 1)` (`transition: none` under `prefers-reduced-motion: reduce`).

#### `UPG-CORE-MOTION-008` — 首页/团队/Registry 骨架屏与列表行缺少标准入场与细粒度悬停规则
- **Category:** `动画效果` (Secondary: `UI 设计`)
- **Module / Surface:** `packages/web` · Home & Registry (`HomeTeamUsage`, `TeamActivityCard`, `RegistryPage`)
- **Source Location:** `packages/web/src/components/HomeTeamUsage.tsx` (`L60-L68`), `packages/web/src/components/home/TeamActivityCard.tsx` (`L111-L115, L153`), `packages/web/src/components/RegistryPage.tsx` (`L253-L258`)
- **Current Issue:** Skeleton rows pulse infinitely even when stalled >5s; interactive rows apply `hover:bg-subtle` unconditionally without `@media (hover: hover) and (pointer: fine)` gating or `150ms/120ms` asymmetric timing.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.2` (`@media (hover: hover) and (pointer: fine)`, `150ms` in / `120ms` out, `90ms` press, `Card Visual Loops`).
- **Concrete Upgrade Design:** Gate row/card hover transitions under `@media (hover: hover) and (pointer: fine)` (`150ms` in / `120ms` out, `90ms` `:active` `var(--subtle-3)`), and stop skeleton shimmer gracefully after `5s` or under `prefers-reduced-motion: reduce`.

---

### Category 3: 选择选项 (`UPG-CORE-SELECT-001` .. `008`)

#### `UPG-CORE-SELECT-001` — Add Missing `Select`, `Checkbox`, `RadioGroup`, `SegmentedControl` & `Menu` UI Primitives
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` — `packages/web/src/components/ui/` & `packages/web/src/index.css`
- **Source Location:**
  - `packages/web/src/components/ui/` (13 existing files; missing `Select`, `Checkbox`, `RadioGroup`, `SegmentedControl`, `Menu`)
  - `packages/web/src/components/ui/Field.tsx`: `TextField`, `TextAreaField` (`L21-L116`)
  - `packages/web/src/index.css`: `.ui-input`, `.ui-textarea` (`L743-L778`, `h-8` = 32px)
- **Current Issue:** Core `components/ui/` lacks React primitives for `Select`, `Checkbox`, `RadioGroup`, `SegmentedControl`, and `Menu`, forcing feature shards into native OS `<select>`/`<input>` controls; `.ui-input` is `32px` (`h-8`), under the `40–44px` comfortable target.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.3` ("Selects & Form Fields", "Checkboxes & Checklists", "Segmented Controls", "Search Pickers / Comboboxes").
- **Concrete Upgrade Design:** Create 5 standardized primitives in `components/ui/` (`Select.tsx`, `Checkbox.tsx`, `RadioGroup.tsx`, `SegmentedControl.tsx`, `Menu.tsx`) aligned to Light/Dark `--surface`/`--panel` tokens, `20x20px` `.m-check`, `40–44px` inputs with `0s` focus ring, and `200ms`/`120ms` popover motion (`opacity`-only under `prefers-reduced-motion: reduce`).

#### `UPG-CORE-SELECT-002` — Fix `Switch` Off-Track Contrast Failure (`1.43:1` -> `>=3.3:1`) & Geometry
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` — `ui/Switch` & CSS Tokens
- **Source Location:**
  - `packages/web/src/components/ui/Switch.tsx`: `Switch` (`L31-L52`)
  - `packages/web/src/index.css`: `--switch-off`, `--switch-knob` (`L227-L228`, `L338-L339`)
- **Current Issue:** Light `--switch-off: #d8d8d8` on `#ffffff` yields **`1.43:1`** contrast (Dark `#3a3d43` on `#16171a` yields **`1.61:1`**)—failing WCAG 1.4.11 (`3:1`); track is undersized (`32x18px`) with fragile `::after` offsets and inline knob style (`L46`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.3` (`.m-switch`: `40x24px` pill, off-track `48% ink + bg` `>=3.3:1` contrast, `58%` hover, `18x18px` knob).
- **Concrete Upgrade Design:** Upgrade `packages/web/src/components/ui/Switch.tsx` track to `40x24px` (`h-6 w-10`, `min-h-[32px]`/`44px` hit area) with `18x18px` knob; set `--switch-off` to `color-mix(in oklab, var(--ink) 45%, var(--surface))` (`>=3.3:1` Light & Dark, `58%` hover); move knob color to CSS token class.

#### `UPG-CORE-SELECT-003` — Upgrade `AccountMenu`, `NotificationCenter` Filters & `EmojiPicker` Controls
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` — Global Popover Selectors
- **Source Location:**
  - `packages/web/src/components/AccountMenu.tsx`: menu popover (`L63-L92`)
  - `packages/web/src/components/NotificationCenter.tsx`: `FILTERS` (`L55-L60`) & filter bar (`L226-L249`)
  - `packages/web/src/components/EmojiPicker.tsx`: emoji grid (`L13-L28`)
- **Current Issue:** `AccountMenu:L64-L91` lacks arrow-key nav and uses `rounded-sm` rows; `NotificationCenter:L235-L246` renders `~20px` `rounded-sm` filter pills bypassing `.ui-filter-chip` and omits `automation`/`memory`/`workflow` filters; `EmojiPicker:L13-L28` renders `~24px` buttons lacking `role="grid"`, arrow navigation, and outside-click/Esc dismiss.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.3` & `§ 4.2` (`>=32px` desktop / `44px` mobile hit targets, keyboard navigation).
- **Concrete Upgrade Design:** Migrate `AccountMenu` to `<Menu>` (`36px` items, arrow roving); migrate `NotificationCenter` filters to `.ui-filter-chip` (`min-h-8`, `text-ui-sm`, all 6 kinds); upgrade `EmojiPicker` to `role="grid"` with `32x32px` buttons, 2D arrow navigation, and Esc/outside-click close.

#### `UPG-CORE-SELECT-004` — Consolidate 3 Competing Tab/Segment Styles (`tabStyles`, `.ui-segment`, `.plugin-segment`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` — Core Navigation Tabs & Segments
- **Source Location:**
  - `packages/web/src/lib/ui/tabStyles.ts` (`L12-L22`)
  - `packages/web/src/components/layout/PageTabs.tsx` (`L56-L89`)
  - `packages/web/src/index.css`: `.ui-segment-group`/`.ui-segment` (`L412-L440`), `.plugin-segment` (`L994-L1005`)
- **Current Issue:** Core CSS maintains two conflicting segmented controls (`.ui-segment` `min-h-8` `font-weight: 600` vs `.plugin-segment` `24px` `text-ui-xs`) alongside underline `PageTabs`; active `font-weight: 600` violates `500` weight spec.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.3` ("Tabs", "Segmented Controls": `.ui-slider__seg` `8px` track, `500` active weight).
- **Concrete Upgrade Design:** Remove `.plugin-segment` (`packages/web/src/index.css:L994-L1005`), standardize on `.ui-segment-group` (`rounded-[8px]`, `p-0.5`, `bg-subtle-3`) + `.ui-segment` (`min-h-8`, `rounded-[6px]`, `font-weight: 500` active with `--shadow-raised`), and refine `PageTabs` to `500` weight.

#### `UPG-CORE-SELECT-005` — Upgrade `CommandPalette` Search Bar & Selected Option Indicator
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` — `CommandPalette`
- **Source Location:** `packages/web/src/components/CommandPalette.tsx`: search `<input>` (`L592-L611`), `role="option"` row (`L629-L674`)
- **Current Issue:** Search input lacks leading `SearchIcon`, clear button, and comfortable vertical height (`py-2.5`); selected row (`L642`) relies solely on `bg-subtle-3` without a `2px` left accent bar and uses `rounded-sm` icon boxes (`L650`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.3` (`.cx-search` `52px` bar, `.ui-search` `40px` option rows with `2px` left accent bar on `.is-sel`).
- **Concrete Upgrade Design:** Wrap `<input>` in a `48–52px` search header with `<SearchIcon />` + clear `<IconButton />`; give option rows `min-h-[40px]` with a `2px` left `--heming-accent` bar on `aria-selected="true"` and `24x24px rounded-md` icon plates.

#### `UPG-CORE-SELECT-006` — Token 用量视图切换缺少 FLIP 滑动指示器与 `tablist` 语义 (`UsageCard`)
- **Category:** `选择选项` (Secondary: `动画效果`)
- **Module / Surface:** `packages/web` · Home (`UsageCard`)
- **Source Location:** `packages/web/src/components/home/UsageCard.tsx` · `UsageCard` view switcher · `L73-L94`
- **Current Issue:** Uses `role="group"` + `aria-pressed` with `.ui-segment` snapping background color only, lacking FLIP sliding pill motion and `tablist`/`tab` semantics.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (`Tabs`: `.m-tab-ind` FLIP `240ms cubic-bezier(.65, 0, .35, 1)`; `Segmented Controls`: `.ui-slider__seg`).
- **Concrete Upgrade Design:** Upgrade to `role="tablist"` / `role="tab"` (`aria-selected`) with a GPU-composited sliding `.m-tab-ind` thumb (`240ms cubic-bezier(.65, 0, .35, 1)`, instant under `prefers-reduced-motion: reduce`).

#### `UPG-CORE-SELECT-007` — 未绑定模型提示条使用原生 OS `<select>` 下拉框 (`UnboundModelNotice`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · UX (`UnboundModelNotice`)
- **Source Location:** `packages/web/src/components/ux/UnboundModelNotice.tsx` · `UnboundModelNotice` quick-bind `<select>` · `L79-L99`
- **Current Issue:** Renders a raw native `<select className="ui-input w-auto">` (`32px` height, `12px` font) with OS-native chevron and popup.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (`Selects & Form Fields`: `44px` height, `16px` mobile font, `0s` focus ring; `.cx-search` listbox).
- **Concrete Upgrade Design:** Replace with unified `<Select>` combobox/listbox (`36px` inline / `44px` form, `border-radius: 8px`, Lucide `ChevronDown` rotating `180deg` in `150ms`, `--panel` popover with `40px` rows, `200ms`/`120ms` open/close, `opacity` only under `prefers-reduced-motion: reduce`).

#### `UPG-CORE-SELECT-008` — Registry 筛选器误用主/幽灵按钮充当单选过滤栏 (`RegistryPage`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · Registry (`RegistryPage`)
- **Source Location:** `packages/web/src/components/RegistryPage.tsx` · `FILTERS` button group · `L192-L204`
- **Current Issue:** Renders `全部 / 远程 / 本地包 / 暂不支持` filter options using `<Button size="sm" variant={filter === f.id ? "primary" : "ghost"}>`, creating heavy solid rectangular buttons inside a search bar.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (`.cx-tabs` `999px` pill bar, `36px` pills), `§3.4` (no 3+ competing primary-styled buttons).
- **Concrete Upgrade Design:** Migrate to `.cx-tabs` / `.ui-filter-chip` pill bar (`min-height: 36px`, `13px/500`, active `var(--surface)` / `var(--subtle-4)` with `--shadow-raised`, `150ms` hover).

---

### Category 4: 老式按钮 (`UPG-CORE-BUTTON-001` .. `014`)

#### `UPG-CORE-BUTTON-001` — Replace `.ui-btn-primary` `opacity: 0.88` Hover, Upgrade Geometry & Add `Button.busy` Spinner
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` — `ui/Button` & `.ui-btn` / `.ui-link` CSS
- **Source Location:**
  - `packages/web/src/index.css`: `.ui-btn`, `.ui-btn-sm`, `.ui-btn-md`, `.ui-btn-primary`, `.ui-btn-ghost`, `.ui-btn-danger` (`L783-L832`), `.ui-link` (`L837-L853`)
  - `packages/web/src/components/ui/Button.tsx`: `Button` (`L33-L69`)
- **Current Issue:** `.ui-btn-primary:hover` (`L809-L811`) uses `opacity: 0.88`, `.ui-btn-danger:hover` (`L830-L832`) uses `brightness(0.92)`; `sm`/`md` are only `28px`/`32px` (no `36px`/`44px` tiers); zero `:active` sink or `-1px` lift; `Button.busy` (`L25-L26, L56-L66`) renders no spinner; `.ui-link` (`L838`) uses `rounded-sm`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.4` (`14–16%` `color-mix` hover, `-1px` lift, `90ms` `translateY(1px) scale(.985)` press, `36px`/`44px` geometry, `.ui-spin` `12x12px` `700ms linear infinite`).
- **Concrete Upgrade Design:** Replace `opacity: 0.88`/`brightness(0.92)` with `color-mix(in oklab, var(--heming-accent) 85%, var(--ink))` (Light) / `var(--surface)` (Dark) and `color-mix` danger; upgrade sizes `sm: 32px`, `md: 36px`, `lg: 44px` (`44px` on `<640px`/coarse pointer); add `@media (hover: hover)` `-1px` lift (`150ms`/`120ms`) and `90ms` `:active` sink (zero transform on `prefers-reduced-motion: reduce`); auto-render `.ui-spin` when `busy={true}`.

#### `UPG-CORE-BUTTON-002` — Replace Raw Undersized (`20–22px`) Icon Buttons in `Dialog` & `NotificationCenter` with `IconButton`
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` — `ui/IconButton`, `ui/Dialog`, `NotificationCenter`
- **Source Location:**
  - `packages/web/src/components/ui/IconButton.tsx`: `IconButton` (`L28-L47`)
  - `packages/web/src/components/ui/Dialog.tsx`: close `<button>` (`L112-L119`)
  - `packages/web/src/components/NotificationCenter.tsx`: bell `<button>` (`L141-L155`), close `<button>` (`L215-L222`), `"已读"` `<button>` (`L292-L299`), delete `<button>` (`L301-L308`)
- **Current Issue:** `NotificationCenter` close (`L215`) and delete (`L301`) buttons are `22x22px` without `.ui-hit`; `"已读"` (`L292`) is `~20px` tall; bell (`L141`) and `Dialog` close (`L112`) bypass `<IconButton />`; `IconButton` lacks `:active` `scale(0.96)` and `44px` touch target.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.4` & `§ 4.2` (`>=32px` desktop / `44x44px` mobile hit targets).
- **Concrete Upgrade Design:** Add `size="sm" | "md"` (`32px`/`36px`, `44x44px` coarse pointer) and `active:not(:disabled):scale-[0.96]` (`90ms`, none on reduced motion) to `packages/web/src/components/ui/IconButton.tsx`; migrate `Dialog` and `NotificationCenter` buttons onto `<IconButton />` and `<Button size="sm" variant="ghost">`.

#### `UPG-CORE-BUTTON-003` — Upgrade Shell Navigation & Account Buttons (`Sidebar`, `SidebarNav`, `AccountMenu`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` — Sidebar Shell Chrome
- **Source Location:**
  - `packages/web/src/components/Sidebar.tsx`: `CollapsedNav` buttons (`L49-L74`), footer settings button (`L257-L265`)
  - `packages/web/src/components/SidebarNav.tsx`: `sidebarRowClass` (`L34-L38`), nav buttons (`L51-L74`)
  - `packages/web/src/components/AccountMenu.tsx`: trigger button (`L45-L62`)
- **Current Issue:** `CollapsedNav` (`L49-L74`) stacks `32px` `.ui-hit` buttons with `4px` gap and no active indicator bar; `SidebarNav` (`L34-L38`) uses low-contrast `bg-subtle-3` active highlight without `font-medium` or left bar; `AccountMenu` trigger lacks `:active` press and `FOCUS_RING`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.4` (`90ms` `:active` press) & `§ 3.5` (clear active nav bar).
- **Concrete Upgrade Design:** Give `sidebarRowClass` `min-h-[36px]`, `aria-current="page"` `bg-subtle-3 font-medium text-ink` + `2px` left `--editorial-rule`/`--heming-accent` pill bar + `active:scale-[0.99]`; upgrade `CollapsedNav` to `36x36px` with `FOCUS_RING_TIGHT` + left active bar; add `FOCUS_RING_TIGHT` + `active:scale-[0.99]` to `AccountMenu` trigger.

#### `UPG-CORE-BUTTON-004` — Add Interaction Feedback to `TopBar` Home Wordmark Button & Guest Banner CTA
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` — `TopBar` & `App` Guest Banner
- **Source Location:**
  - `packages/web/src/components/TopBar.tsx`: home wordmark `<button>` (`L80-L88`)
  - `packages/web/src/App.tsx`: guest banner `"随时登录团队账号同步"` `<button className="ui-link ui-hit">` (`L601-L607`)
- **Current Issue:** `TopBar:L80-L88` has zero hover/active visual state; `packages/web/src/App.tsx:L601-L607` uses boxy `.ui-link` (`rounded-sm`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.4` (consistent hover/active/focus-visible states).
- **Concrete Upgrade Design:** Add `px-1.5 py-1 hover:bg-subtle-2 active:scale-[0.98] transition-[background-color,transform] duration-fast` to `packages/web/src/components/TopBar.tsx:L85`; style `packages/web/src/App.tsx:L603` as an underlined editorial text link (`min-h-[32px]`).

#### `UPG-CORE-BUTTON-005` — 首页页头、失败重试与页脚混用 24px/28px 微型按钮与裸链接按钮 (`HomePage`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Home (`HomePage`)
- **Source Location:** `packages/web/src/components/HomePage.tsx` · header actions (`L276-L284`), alert/footer retry (`L310, L410`), changelog link button (`L422-L424`)
- **Current Issue:** Header `新对话` is squeezed to `Button size="sm"` (`28px`), retry uses `size="sm" variant="ghost" className="ui-hit"`, and `更新日志` uses raw `<button className="ui-link ui-hit">` (`24px`), lacking lift/press feedback.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (`--btn-h-sm: 36px`, `44px` mobile, `150ms/120ms` `-1px` lift, `90ms` `translateY(1px) scale(.985)`).
- **Concrete Upgrade Design:** Upgrade `新对话` + `派任务` to `36px` (`44px` `<640px`, `14px/500`); upgrade `更新日志` to `13px/500` `.btn--text-link` with `1px` `background-size` underline draw (`150ms`/`120ms`) and `>=36px` hit area.

#### `UPG-CORE-BUTTON-006` — 「需要你处理」行内伪装链接标签与无触感反馈全宽按钮 (`NeedsAttention`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Home (`NeedsAttention`)
- **Source Location:** `packages/web/src/components/home/NeedsAttention.tsx` · `NeedsAttention` row `<button>` · `L131-L143`
- **Current Issue:** Full-width row `<button>` nests a decorative `<span className="shrink-0 ui-link">{row.actionLabel}</span>` with zero press feedback or arrow affordance.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (`svg.m-arrow` `3px` shift + stem scale `150ms`/`120ms`, `90ms` `:active`).
- **Concrete Upgrade Design:** Pair `row.actionLabel` (`13px/500`) with `svg.m-arrow` (`14×14px` translating `3px` right on fine-pointer hover), `min-height: 48px` row with `150ms/120ms` hover `var(--subtle)` and `90ms` `:active` `scale(.995)`.

#### `UPG-CORE-BUTTON-007` — 「最近对话」混用 24px 链接按钮与 28px 幽灵按钮 (`RecentConversations`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Home (`RecentConversations`)
- **Source Location:** `packages/web/src/components/home/RecentConversations.tsx` · `全部会话` (`L68-L70`), `去会话页` (`L77-L83`), conversation row (`L94-L114`)
- **Current Issue:** Mixes `24px` raw `.ui-link` with `28px` `Button size="sm"`; row buttons lack fine-pointer gating and press feedback.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (`--btn-h-sm: 36px`, `44px` mobile, `90ms` `:active`).
- **Concrete Upgrade Design:** Replace `.ui-link` with `.btn--text-link` (`13px/500`, animated underline + `m-arrow`); upgrade `去会话页` to `36px` (`44px` mobile) `Button`; add fine-pointer hover & `90ms` press on rows.

#### `UPG-CORE-BUTTON-008` — 用量卡「去配置模型 / 重试 / 团队页 / 查看」四处裸 `<button>` 无触控目标保障 (`UsageCard`, `HomeTeamUsage`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Home (`UsageCard`, `HomeTeamUsage`)
- **Source Location:** `packages/web/src/components/home/UsageCard.tsx` (`L58-L64, L164-L170`), `packages/web/src/components/HomeTeamUsage.tsx` (`L76-L83, L95-L101`)
- **Current Issue:** Four raw `<button>` elements bypass `<Button>`; `packages/web/src/components/home/UsageCard.tsx:L164-L170` (`查看`/`收起`) has neither `.ui-hit` nor `min-height` (`~16px` hit box inside `12px` cell).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4, §4.2` (`>=36px` desktop / `44x44px` mobile, `0s` `2px` focus ring, `90ms` press).
- **Concrete Upgrade Design:** Replace `去配置模型`, `重试`, `团队页` with `Button` / `.btn--text-link` (`13px/500`, `36px`/`44px` hit); upgrade `查看`/`收起` to `.ui-btn-inline` (`min-height: 32px` / `44px` mobile, `aria-expanded`, rotating chevron `90deg` in `150ms`).

#### `UPG-CORE-BUTTON-009` — 「团队动向」顶栏三按钮挤占点击区与自造带框链接重试按钮 (`TeamActivityCard`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Home (`TeamActivityCard`)
- **Source Location:** `packages/web/src/components/home/TeamActivityCard.tsx` · header (`L86-L106`), error retry (`L121-L127`), activity row (`L148-L176`)
- **Current Issue:** Packs three `.ui-link.ui-hit` buttons with `gap-2` (`8px` — risky pseudo-element overlap), and `L121-L127` invents `ui-link border border-line ui-hit`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (Unified button system, `>=8px` target separation).
- **Concrete Upgrade Design:** Replace `L121-L127` with `<Button variant="ghost" size="sm">` (`36px`, `13px/500`); make `刷新` a `36x36px` `<IconButton />` and space `任务看板` / `进入团队` with `gap-3` (`12px`) + `m-arrow`.

#### `UPG-CORE-BUTTON-010` — 首跑引导卡混合裸关闭按钮与负边距「怎么做」折叠按钮 (`OnboardingCard`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · UX (`OnboardingCard`)
- **Source Location:** `packages/web/src/components/ux/OnboardingCard.tsx` · `不再显示` (`L98-L106`), `怎么做` (`L151-L160`), step CTA (`L174-L184`)
- **Current Issue:** `怎么做` uses `-my-2 self-start rounded-sm py-2 ui-micro underline` (`12px`) and active next-step CTA has equal visual weight (`ghost`) to future steps.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (`--btn-h-sm: 36px`, `44px` mobile), `§2.4` (`13px` label floor).
- **Concrete Upgrade Design:** Upgrade `怎么做` to `13px/500` (`min-height: 36px`, zero negative margins) with rotating `ChevronDown` (`150ms`/`120ms`); promote active `index === nextIndex` CTA to `variant="primary"` (`36px`, `m-arrow`).

#### `UPG-CORE-BUTTON-011` — 对话空态示例胶囊缺少触感按压态与悬停门控 (`ChatEmptyState`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · UX (`ChatEmptyState`)
- **Source Location:** `packages/web/src/components/ux/ChatEmptyState.tsx` · example pill `<button>` · `L39-L45`
- **Current Issue:** Raw `<button>` (`34px`) transitions colors only, lacking fine-pointer hover lift (`-1px`), `:active` `90ms` press sink, and `@media (hover: hover)` gating.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (`150ms` in / `120ms` out `-1px` lift, `90ms` `translateY(1px) scale(.985)`, `44px` mobile tap height).
- **Concrete Upgrade Design:** Set `min-height: 36px` desktop / `44px` mobile, `14px/500`, `rounded-full`; fine-pointer hover `translateY(-1px)` + `border-line-strong` (`150ms`/`120ms`); `:active` `translateY(1px) scale(.985)` (`90ms`; static under `prefers-reduced-motion: reduce`).

#### `UPG-CORE-BUTTON-012` — 未绑定模型提示条使用 22px 高、2px 圆角的微型按钮 (`UnboundModelNotice`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · UX (`UnboundModelNotice`)
- **Source Location:** `packages/web/src/components/ux/UnboundModelNotice.tsx` · `onGoSettings` `<button>` · `L102-L108`
- **Current Issue:** Raw `<button className="... rounded-sm border border-warn-line px-2 py-0.5 text-ui-xs text-warn">` renders at `~22px` height with `2px` corners and `12px` text.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (`--btn-h-sm: 36px`, `44px` mobile, `--r-btn: 8px`, `13–14px/500`).
- **Concrete Upgrade Design:** Replace with `<Button size="sm" variant="ghost">` (`36px`/`44px`, `8px` radius, `13px/500`, `border-warn-line text-warn`, `90ms` press).

#### `UPG-CORE-BUTTON-013` — Registry 页面按钮尺寸混用与异步安装无内联 Spinner (`RegistryPage`)
- **Category:** `老式按钮` (Secondary: `动画效果`)
- **Module / Surface:** `packages/web` · Registry (`RegistryPage`)
- **Source Location:** `packages/web/src/components/RegistryPage.tsx` · header (`L158-L174`), retry (`L239-L245`), load more (`L286-L293`), row install (`L385-L402`)
- **Current Issue:** Mixes `size="md"` (`32px`) and `size="sm"` (`28px`); passes `<PlusIcon>` inline instead of `leadingIcon`; `installing` state shows static text without `.ui-spin`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.2, §3.4` (`.ui-spin` `12×12px` `700ms linear`, `.ui-diff__apply.is-wait`, `--btn-h: 44px` / `--btn-h-sm: 36px`).
- **Concrete Upgrade Design:** Standardize on `36px`/`44px` `<Button>`, pass `busy={installing}` and `leadingIcon={<PlusIcon />}`, and render `.ui-spin` (`12×12px`, `700ms linear infinite`, static fallback under `prefers-reduced-motion: reduce`).

#### `UPG-CORE-BUTTON-014` — Registry 安装确认框混用 `ghost + text-danger` 与 `disabled:opacity-40` (`RegistryInstallCard`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Registry (`RegistryInstallCard`)
- **Source Location:** `packages/web/src/components/RegistryInstallCard.tsx` · `RegistryInstallDialog` footer · `L79-L95`
- **Current Issue:** `取消安装` applies `variant="ghost" className="text-danger"` (making Cancel look destructive) while `确认安装` overrides disabled opacity with `disabled:opacity-40`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (Clean `btn--secondary` Cancel + `btn--primary` Confirm).
- **Concrete Upgrade Design:** Remove `text-danger` from `取消安装` and remove `disabled:opacity-40` override from `确认安装`, matching unified `40–44px` dialog footer button height.

---

### Category 5: UI 设计 (`UPG-CORE-DESIGN-001` .. `016`)

#### `UPG-CORE-DESIGN-001` — Remove Legacy `shadow-float` / `shadow-card` & `packages/web/src/lib/tokens.ts` Hardcoded Light Hexes; Establish 3-Ground Hierarchy + Dark Inner Highlight
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` — Design Tokens & Elevation System (`packages/web/tailwind.config.js`, `packages/web/src/lib/tokens.ts`, `packages/web/src/index.css`)
- **Source Location:**
  - `packages/web/tailwind.config.js`: `boxShadow.card`, `boxShadow.float` (`L79-L82`)
  - `packages/web/src/lib/tokens.ts`: `DESIGN_TOKENS` (`L1-L7`)
  - `packages/web/src/index.css`: 6 surface/subtle tokens (`L200-L205`), `--shadow-*` (`L268-L272`, `L364-L366`), `[data-theme="dark"] .shadow-card/.shadow-float` (`L1109-L1114`)
- **Current Issue:** Retains retro `shadow-float: "3px 3px 0 rgba(0, 0, 0, 0.08)"` hard-offset sticker shadow and `shadow-card`; `packages/web/src/lib/tokens.ts` exports light-only hexes; `packages/web/src/index.css` spreads 6 surface gray levels and lacks dark-mode `1px` inner top highlight on elevated cards/dialogs.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.2` ("Three Flat Grounds Only") & `§ 2.3` (`1px` `8–14%` ink borders, dark-mode `1px` top highlight `oklch(1 0 0 / 0.06)`, hover-only soft card shadow).
- **Concrete Upgrade Design:** Deprecate/remove `shadow-float` & `shadow-card`; consolidate onto 3 grounds (`--ground-base`, `--ground-surface`, `--ground-elevated`) with `color-mix(in oklab, var(--ink) 9%, transparent)` borders and dark-mode `inset 0 1px 0 oklch(1 0 0 / 0.06)` top highlight on cards/dialogs.

#### `UPG-CORE-DESIGN-002` — Fix Typography Floor (`<13px`), Eliminate Tracked ALL-CAPS Eyebrows & Normalize Font Weights
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` — Typography Scale (`packages/web/src/index.css`, `ShortcutsHelp`)
- **Source Location:**
  - `packages/web/src/index.css`: `@theme` scale (`L92-L101`), `.ui-section-title`/`.ui-micro` (`L656-L694`), `.ui-eyebrow, .ui-stat-label` (`L1185-L1198`)
  - `packages/web/src/components/ShortcutsHelp.tsx`: group `<h3>` (`L60`)
- **Current Issue:** `.ui-eyebrow, .ui-stat-label` (`L1185-L1194`) and `packages/web/src/components/ShortcutsHelp.tsx:L60` use tracked ALL-CAPS (`text-transform: uppercase; letter-spacing: 0.08em`) at `12px`; `--text-ui-xs`/`sm` keep body at `14–15px` and labels at `12px`; section titles use `600` weight.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.4` (`13px` label floor sentence case `0.01em`, never tracked ALL-CAPS; `16px` body floor; `400` body, `500` labels/titles, `600` solely for `.mark--initial`).
- **Concrete Upgrade Design:** Remove `uppercase` & `0.08em` tracking; set labels to `13px` `font-medium` sentence case (`0.01em`), `.ui-body` to `16px`, `.ui-body-sm` to `14px`, `.ui-caption` to `13px`, and section/block titles to `500` weight.

#### `UPG-CORE-DESIGN-003` — Decouple `.bg-ink` from `--heming-accent`, Guard Violet Hue Ban & Use `color-mix` Hairlines
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` — Color Architecture (`packages/web/src/index.css`, `packages/web/src/lib/theme.ts`, `packages/web/src/store/theme.ts`, `packages/web/src/components/LoginPage.tsx`)
- **Source Location:**
  - `packages/web/src/index.css`: `:root` / `[data-theme="dark"]` (`L195-L382`), `.bg-ink` (`L560-L576`), `[data-theme="dark"] .bg-white` (`L1097-L1099`)
  - `packages/web/src/lib/theme.ts`: `ACCENT_PRESETS` (`L15-L22`), `applyAccent` (`L74-L87`), `applyThemeMode` (`L176-L198`)
  - `packages/web/src/store/theme.ts` (`L1-L90`)
  - `packages/web/src/components/LoginPage.tsx`: right `bg-ink` pane (`L172`)
- **Current Issue:** `.bg-ink` follows `--heming-accent` (flooding `LoginPage` right pane when accent changes); `packages/web/src/lib/theme.ts` lacks OKLCH `270°–330°` violet hue guard; `--line`/`--line-soft`/`--heat-*` use hardcoded sRGB hexes; legacy `.bg-white` dark patch persists.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.2` (`<3%` accent budget, hard violet ban `270°–330°`, `color-mix` hairlines).
- **Concrete Upgrade Design:** Separate `.bg-ground-inverse` from `.bg-accent`; derive `--line`/`--line-soft` via `color-mix(in oklab, var(--ink) 10%, transparent)` and `6%`; add OKLCH hue guard in `packages/web/src/lib/theme.ts`.

#### `UPG-CORE-DESIGN-004` — Harmonize `TopBar` + `PageShell` Chrome Height, Gutters & Width Tiers
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` — App Shell & `PageShell` Layout (`TopBar`, `PageShell`, `viewport.ts`)
- **Source Location:**
  - `packages/web/src/components/TopBar.tsx`: `<header>` (`L61-L76`)
  - `packages/web/src/components/layout/PageShell.tsx`: `PageWidth` / `WIDTH_CLASS` (`L25-L41`), `<header>` (`L95-L109`), scroll container (`L117-L131`)
  - `packages/web/src/lib/viewport.ts`: `NARROW_BREAKPOINT = 1200` (`L16`)
- **Current Issue:** `TopBar` (`40px` `px-3`) + `PageShell` `<header>` (`~76px` `px-6`) + `PageTabs` (`~40px`) consume `~156px` with mismatched gutters; `WIDTH_CLASS` maintains 6 overlapping width tiers (`680/720/760`); `viewport.ts` only adapts at `<1200px`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.5` (consistent edge alignment) & `§ 4.1` (4 responsive breakpoints `<640`, `640–1023`, `1024–1279`, `>=1280`).
- **Concrete Upgrade Design:** Align `TopBar` & `PageShell` gutters (`px-4` `<640px` / `px-6` `>=640px`), streamline `PageShell` header `py-2.5`, consolidate `WIDTH_CLASS` to 4 distinct tiers (`full`, `wide: 1200`, `readable: 960`, `prose: 680`).

#### `UPG-CORE-DESIGN-005` — Upgrade `Dialog`, `ConfirmDialog` & `SectionCard` Geometry, Semantics & Surface Depth
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` — `ui/Dialog`, `ConfirmDialog`, `ui/SectionCard`
- **Source Location:**
  - `packages/web/src/components/ui/Dialog.tsx`: panel & title (`L91-L127`)
  - `packages/web/src/components/ConfirmDialog.tsx`: `ConfirmDialog` (`L28-L47`)
  - `packages/web/src/components/ui/SectionCard.tsx`: `SectionCard` (`L26-L49`)
- **Current Issue:** `packages/web/src/components/ui/Dialog.tsx:L109` uses `<span className="ui-section-title">` (no semantic `<h2>`/`aria-labelledby`), `rounded-xl` (`12px`), no dark-mode `1px` top highlight; `ConfirmDialog` defaults to `size="md"` (`560px`) for 2-line confirmations; `SectionCard` uses `p-4` (`16px`), `12px` radius, `14px/600` title.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.3`, `§ 2.4` (`18px/500` card title), `§ 3.5` (`20–24px` padding, `16–20px` radius).
- **Concrete Upgrade Design:** Upgrade `Dialog` title to `<h2 id={titleId}>` + `aria-labelledby`, `rounded-[16px]`, dark-mode `1px` top highlight, `--shadow-overlay`; default `ConfirmDialog` to `size="sm"` (`440–480px`); upgrade `SectionCard` to `p-5` (`p-4` mobile), `rounded-[16px]`, `16–18px` `font-medium` title.

#### `UPG-CORE-DESIGN-006` — Decouple `ErrorState` Icon Tile from Accent Hue Clash
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` — `ui/EmptyState`, `ui/ErrorState`
- **Source Location:**
  - `packages/web/src/components/ui/ErrorState.tsx`: icon tile (`L59-L65`), retry button (`L74-L78`)
  - `packages/web/src/components/ui/EmptyState.tsx`: icon tile (`L81-L83`)
- **Current Issue:** `packages/web/src/components/ui/ErrorState.tsx:L59` reuses `.ui-icon-tile` (`8% --heming-accent` bg) behind a `var(--danger)` icon, clashing whenever green/teal/copper/indigo theme accents are chosen; non-compact retry uses `size="sm"` (`28px`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.2` & `§ 3.5` ("Empty States & Guardrails").
- **Concrete Upgrade Design:** Give `packages/web/src/components/ui/ErrorState.tsx:L59` a semantic danger tile (`bg-danger-soft border border-danger-line text-danger rounded-xl h-10 w-10`) and default non-compact retry `<Button>` to `size="md"` (`36px`).

#### `UPG-CORE-DESIGN-007` — Remove Radial Glow Blur Orb from `BootWave`
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` — `BootWave`
- **Source Location:** `packages/web/src/components/BootWave.tsx`: `.boot-wave-front` (`L113-L122`, `L372`)
- **Current Issue:** `.boot-wave-front` draws a soft radial-gradient glow orb scaling across the viewport (AI-slop radial glow trope).
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 5.1` ("Banned Visual Tropes": no radial glow / blurred orbs).
- **Concrete Upgrade Design:** Remove `.boot-wave-front` (`L113-L122, L372`) and rely solely on crisp `1px` geometric ink rings or flat hero opacity reveal.

#### `UPG-CORE-DESIGN-008` — 首页问候副行与页脚使用 12px 字号及裸文本分隔点 (`HomePage`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Home (`HomePage`)
- **Source Location:** `packages/web/src/components/HomePage.tsx` · title date (`L261-L264`) & footer (`L405-L425`)
- **Current Issue:** `· {today}` (`L264`) uses `ui-caption` (`12px`), and footer (`L405-L425`) uses `.ui-micro` (`12px`) alongside `13px` inline error text, violating `13px` floor and mixing baselines.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.4` (`13px` label floor, `14px` small, `16px` body, `tabular-nums`).
- **Concrete Upgrade Design:** Elevate date metadata and footer status line to `13px` (`--text-ui-sm`, `line-height: 20px`) with `tabular-nums` on `{today}` and `{writeRootCount}`, and `aria-hidden="true"` ` · ` separators.

#### `UPG-CORE-DESIGN-009` — 首页卡片间距与内边距局促 (`HomePage`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Home (`HomePage`)
- **Source Location:** `packages/web/src/components/HomePage.tsx` · `PageShell` `bodyClassName` (`L268`), `home-focus` (`L294`), `home-secondary` (`L329-L333, L346`)
- **Current Issue:** Stacks cards with `gap-3` (`12px`) and `p-3` (`12px` inside home cards), producing a cramped dashboard instead of Editorial Ink's `24px` desktop gap and `20–24px` card padding.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.5` (`--s-5: 24px`, `--s-6: 32px`), `§3.5` (`.card` `padding: 28–32px` / `20px` phone).
- **Concrete Upgrade Design:** Increase `home-focus` to `home-secondary` gap to `32px` (`gap-8`), card grid gaps to `16–24px` (`gap-4 lg:gap-6`), and card internal padding to `20–24px` (`p-5 lg:p-6`, `border-radius: 16–20px`).

#### `UPG-CORE-DESIGN-010` — Token 用量卡与团队排行表缺失 `tabular-nums` 且行文字号偏小 (`UsageCard`, `HomeTeamUsage`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Home (`UsageCard`, `HomeTeamUsage`)
- **Source Location:** `packages/web/src/components/home/UsageCard.tsx` (`L124-L133, L149-L192`), `packages/web/src/components/HomeTeamUsage.tsx` (`L112-L136`)
- **Current Issue:** Per-model rows, daily ledger table, and team ranking list render at `12px` (`text-ui-xs`), and `UsageCard` omits `tabular-nums` on `n`, `row.day`, `row.total`, and percentages.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.4` (`tabular-nums`, `13px` label floor, `14px` small), `§3.5` (`.cx-tabs__table`: hairline rows, right-aligned numeric column).
- **Concrete Upgrade Design:** Bump rows/cells to `13px` (`--text-ui-sm`) / `14px`, apply `tabular-nums` + `text-right` on numeric columns, and unify dividers to `1px solid var(--line-soft)`.

#### `UPG-CORE-DESIGN-011` — 首跑引导卡存在「卡套卡」三层嵌套与 12px 步骤说明 (`OnboardingCard`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · UX (`OnboardingCard`)
- **Source Location:** `packages/web/src/components/ux/OnboardingCard.tsx` · `OnboardingCard` step grid · `L82-L189`
- **Current Issue:** Wraps three bordered `<li className="rounded-lg border ...">` sub-cards inside `<section className="ui-card p-4">` (`L84, L117`) and places `12px` how-to lists (`L164`) inside them.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.3` (`Two-Level Nesting Cap`), `§2.4` (`14–16px` readable copy).
- **Concrete Upgrade Design:** Flatten into hairline-divided columns (`divide-y min-[900px]:divide-y-0 min-[900px]:divide-x divide-line-soft`) or `card--open`, keeping only a `2px` accent rule on active `nextIndex` and raising step/how-to copy to `14px`.

#### `UPG-CORE-DESIGN-012` — 对话空态主标题字重过粗与引导句字号偏小 (`ChatEmptyState`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · UX (`ChatEmptyState`)
- **Source Location:** `packages/web/src/components/ux/ChatEmptyState.tsx` · `ChatEmptyState` heading & subcopy · `L28-L35`
- **Current Issue:** `<h2>` (`L28`) uses `text-ui-xl font-semibold` (`24px / 600` weight) and `L35` subcopy uses `13px` (`text-ui-sm`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.4` (`400`/`500` display weight with `-0.025em` tracking, `text-wrap: balance`, `14–16px` copy).
- **Concrete Upgrade Design:** Apply `font-display font-normal tracking-[-0.025em] text-[28px] leading-[1.2] text-balance` (`var(--ink)`) to `有什么可以帮你的？`, and elevate subcopy to `14–15px` (`var(--muted)`).

#### `UPG-CORE-DESIGN-013` — 未绑定模型提示条两套临时样式未收口 `.ui-alert` (`UnboundModelNotice`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · UX (`UnboundModelNotice`)
- **Source Location:** `packages/web/src/components/ux/UnboundModelNotice.tsx` · `variant` class selection · `L65-L75`
- **Current Issue:** Hand-rolls two ad-hoc warning boxes (`rounded-lg border` vs `border-l-2`) with mismatched padding instead of `.ui-alert.ui-alert-warn`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.3, §3.5` (unified surface & alert tokens).
- **Concrete Upgrade Design:** Standardize `card` on `.ui-alert.ui-alert-warn` (`padding: 10px 14px`, `10px` radius, `14px` text) and `inline` on a clean hairline bar (`border-y border-warn-line bg-warn-soft px-3 py-2`), adding `16×16px` Lucide `AlertTriangle`.

#### `UPG-CORE-DESIGN-014` — Registry 行外链硬编码亮色下划线 `decoration-[#ddd]` (`RegistryPage`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Registry (`RegistryPage`)
- **Source Location:** `packages/web/src/components/RegistryPage.tsx` · `官网` & `仓库` links · `L365-L384`
- **Current Issue:** Hardcodes **`decoration-[#ddd]`** with `12px` text and no hit padding—creating harsh bright-white underlines on dark `#16171a` surfaces.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.2` (zero hardcoded light hex), `§3.2` (`background-size` `1px` underline draw `150ms`/`120ms`), `§4.2` (`44px` mobile hit target).
- **Concrete Upgrade Design:** Remove `decoration-[#ddd]`; use `text-ui-sm` (`13px`), `min-h-9` (`44px` mobile) inline hit area, `color-mix(in oklab, currentColor 35%, transparent)` underline animating to `currentColor` on hover (`150ms`/`120ms`).

#### `UPG-CORE-DESIGN-015` — Registry 安装确认弹窗内存在三层卡片盒嵌套 (`RegistryInstallCard`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Registry (`RegistryInstallCard`)
- **Source Location:** `packages/web/src/components/RegistryInstallCard.tsx` · `RegistryInstallDialog` body · `L106-L152`
- **Current Issue:** Inside `ConfirmDialog`, wraps three separate `rounded-lg border` boxes (`preview.rows` `L107`, `risk` `L116`, `headerHints` `L130`), creating 3-level box-in-box clutter.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.3` (`Two-Level Nesting Cap`), `§3.5` (`.rows` hairline lists).
- **Concrete Upgrade Design:** Replace bordered wrappers on `preview.rows` (`L107`) and `headerHints` (`L130`) with `1px` hairline `.rows` sections (`border-t border-line-soft pt-3`), reserving a tinted strip solely for `RISK_STYLE` (`L116`).

#### `UPG-CORE-DESIGN-016` — Registry 安装请求头输入框绕过 `.ui-input` 且缺背景与焦点环变量 (`RegistryInstallCard`)
- **Category:** `UI 设计` (Secondary: `选择选项`)
- **Module / Surface:** `packages/web` · Registry (`RegistryInstallCard`)
- **Source Location:** `packages/web/src/components/RegistryInstallCard.tsx` · `headerHints` `<input>` · `L136-L147`
- **Current Issue:** Hardcodes `rounded-lg border border-line-strong px-3 py-2 font-mono text-ui-xs outline-hidden focus:border-ink`, omitting `bg-surface`, using `12px` font (`<16px` mobile zoom), and stripping focus halo.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (`44px` height, `16px` mobile font, `0s` `box-shadow` focus halo).
- **Concrete Upgrade Design:** Use unified `.ui-input` (`40–44px` height, `background-color: var(--surface)`, `14px`/`16px` mobile font, `0s` focus ring `var(--heming-accent)` + `4px` `20%` halo).

---

## Part 2: Settings, Policy, Update & Diagnostics (`UPG-SET-*`)

### Category 1: UI 标志 (`UPG-SET-BADGE-001` .. `007`)

#### `UPG-SET-BADGE-001` — Token 热力图方格尺寸过小、缺图例说明且用裸 `→` 字符 (`TokenHeatmap`)
- **Category:** `UI 标志` (Secondary: `UI 设计`)
- **Module / Surface:** `packages/web` · Diagnostics (`TokenHeatmap`)
- **Source Location:** `packages/web/src/components/TokenHeatmap.tsx` · heatmap cells (`L73-L90`) & timeline footer (`L95-L100`)
- **Current Issue:** Day cells (`L86`) are `14×14px` with `3px` gap; today's highlight (`L87`) relies only on `ring-1 ring-[color:var(--line-strong)]`; timeline footer (`L95-L100`) uses `ui-micro` (`12px`) and raw Unicode `<span aria-hidden="true">→</span>` (`L97`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (`@iconify-json/lucide` `1.5px` stroke), `§2.4` (`13px` label floor, `tabular-nums`), `§4.2` (`44×44px` interactive hit area).
- **Concrete Upgrade Design:** Enlarge cells to `16×16px` (`border-radius: 4px`, `gap: 4px`, expanded pointer target on mobile), mark today (`i === 29`) with `1.5px` `--heming-accent` ring + `2px` `--surface` offset, replace `→` with Lucide `ArrowRight` (`12×12px`, `strokeWidth: 1.5`), and raise footer dates to `13px` `tabular-nums`.

#### `UPG-SET-BADGE-002` — 设置页更新日志「当前」版本徽标使用 `12px` 裸边框胶囊 (`SettingsPage`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Settings (`SettingsPage`)
- **Source Location:** `packages/web/src/components/SettingsPage.tsx` · `AboutSection` changelog current pill · `L1002-L1006`
- **Current Issue:** Renders `<span className="rounded-full border border-line px-1.5 text-ui-xs text-muted">当前</span>` (`12px`), inconsistent with `.ui-chip--accent` and failing to highlight the active version.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (`.ui-chip--accent`: `height: 22px`, `border-radius: 6px`, `13px/500`, `13%` accent bg, `22%` accent ring).
- **Concrete Upgrade Design:** Replace with `.ui-chip.ui-chip--accent` (`6px` dot `::before`, `height: 22px`, `13px/500`) in Light/Dark accent tint.

#### `UPG-SET-BADGE-003` — 桌面小组件状态栏堆叠 5 枚同色灰胶囊无语义区分 (`WidgetSettingsCard`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Settings (`WidgetSettingsCard`)
- **Source Location:** `packages/web/src/components/settings/WidgetSettingsCard.tsx` · `WidgetBlock` header chips · `L255-L259`
- **Current Issue:** Places five identical neutral `.ui-chip` pills in one row (`v{version}`, `显示中/已隐藏`, `100%`, `鼠标穿透/可点击`, `已停用`), giving live active and error/disabled states the same muted grey pill as version metadata.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (`.ic-state--on` `--ok: #2f9e5b` dot, `.ui-chip--accent`, `.panel__status`).
- **Concrete Upgrade Design:** Convert `显示中 / 已隐藏` to `.ui-chip.ui-chip--live` (`6px` green `--success` dot when visible, muted dot when hidden), render `v{version}` + `{scale}` as plain `13px` `tabular-nums` muted text, and reserve `.ui-chip--warn` / `.ui-chip--danger` for `鼠标穿透` and `已停用`.

#### `UPG-SET-BADGE-004` — 更新动效层硬编码朱砂色 `#a63d2e` 与 `#f5f2ea`，暗色对比度跌破 3:1 (`UpdateMotion`)
- **Category:** `UI 标志` (Secondary: `UI 设计`)
- **Module / Surface:** `packages/web` · Update (`UpdateMotion`)
- **Source Location:** `packages/web/src/components/UpdateMotion.tsx` · `SEAL_COLOR` (`L23`), `.um-percent em` (`L60`), `.um-tip` (`L73`), `.um-seal` (`L78-L84`), `.um-installing p` (`L94`)
- **Current Issue:** Hardcodes `SEAL_COLOR = "#a63d2e"` (`L23`) and `color: #f5f2ea` (`L81`) inside `<style>{STYLES}</style>` instead of `var(--seal)` (dropping to **2.84:1** contrast on dark `#16171a`); `.um-percent em` (`L60`) uses `11px` and `.um-installing p` (`L94`) uses `12px`; `.um-seal` differs from `.ui-seal-stamp` (`packages/web/src/components/SettingsPage.tsx:929`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.2, §2.4` (`13px` label floor, theme-adapted tokens), `§3.1` (`Designed Client Marks`).
- **Concrete Upgrade Design:** Replace `SEAL_COLOR` with `var(--seal)` (`#a63d2e` light / `#e0785f` dark) and `#f5f2ea` with `#f7f6f2` light / `#16171a` dark (>5.5:1 contrast); raise `.um-percent em` & `.um-installing p` to `>=13px`; extract `<style>{STYLES}</style>` into `packages/web/src/index.css` aligned with `.ui-seal-stamp`.

#### `UPG-SET-BADGE-005` — 本机存储卡硬编码 `text-amber-700` 与内联自绘 `StorageIcon` (`StorageUsageCard`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Diagnostics (`StorageUsageCard`)
- **Source Location:** `packages/web/src/components/StorageUsageCard.tsx` · `encryptionStatusLine` (`L359`) & `StorageIcon` (`L363-L382`)
- **Current Issue:** `encryptionStatusLine` returns hardcoded `text-amber-700` (`L359`, failing contrast in dark mode), whereas `L576` uses `text-warn`; defines a one-off inline `StorageIcon` outside `packages/web/src/components/icons.tsx`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.2, §4.2` (`>=4.5:1` contrast via theme tokens), `§3.1` (`@iconify-json/lucide` `16–24px`, `stroke-width: 1.5`).
- **Concrete Upgrade Design:** Replace `text-amber-700` with `text-warn` (`#b45309` light / `#f0b24a` dark), and move `StorageIcon` (`Database` glyph, `16×16px`, `strokeWidth: 1.5`) into `packages/web/src/components/icons.tsx`.

#### `UPG-SET-BADGE-006` — HITL 策略规则与审计标签使用 `2px` 直角 12px 块 (`HitlPolicyCard`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Policy (`HitlPolicyCard`)
- **Source Location:** `packages/web/src/components/HitlPolicyCard.tsx` · rule effect badge (`L241-L249`) & `AuditRow` badge (`L390-L394`)
- **Current Issue:** Uses `rounded-sm px-1` (`2px` corner radius, `12px` font) for `拒绝`/`允许` and `已允许`/`已拒绝`, plus `L391` carries dead conflicting `text-muted`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (`.ui-chip`: `height: 22px`, `padding: 0 8px`, `border-radius: 6px`, `13px/500`).
- **Concrete Upgrade Design:** Replace with `.ui-chip.ui-chip--success` / `.ui-chip.ui-chip--danger` (`22px`, `6px` radius, `13px/500`, semantic soft bg + inset ring), removing redundant `text-muted`.

#### `UPG-SET-BADGE-007` — 密钥存储卡四处硬编码 `text-amber-700` 与内联 `LockIcon` (`KeyStorageCard`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Security (`KeyStorageCard`)
- **Source Location:** `packages/web/src/components/KeyStorageCard.tsx` · `LockIcon` (`L61-L79`) & `text-amber-700` usages (`L102, L105, L128, L134`)
- **Current Issue:** Four lines (`L102, L105, L128, L134`) hardcode `text-amber-700` (illegible on dark `#16171a`), and `LockIcon` (`L61-L79`) duplicates an inline SVG outside `packages/web/src/components/icons.tsx`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.2, §4.2` (`>=4.5:1` Dark/Light tokens), `§3.1` (`@iconify-json/lucide`).
- **Concrete Upgrade Design:** Replace all four `text-amber-700` classes with `text-warn` (or `.ui-alert.ui-alert-warn`) and import `LockIcon` from `packages/web/src/components/icons.tsx` (`16×16px`, `strokeWidth: 1.5`).

---

### Category 2: 动画效果 (`UPG-SET-MOTION-001` .. `004`)

#### `UPG-SET-MOTION-001` — 更新检测三点脉冲与下载 18 点波浪无限循环且无暂停控件 (`UpdateMotion`)
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` · Update (`UpdateMotion`)
- **Source Location:** `packages/web/src/components/UpdateMotion.tsx` · `.um-dots` (`L29-L40, L133-L139`) & `.um-wave` (`L43-L53, L144-L148`)
- **Current Issue:** `.um-dots` runs `um-pulse 1.05s ease-in-out infinite` (prohibited 3-dot loader) and `.um-wave` runs `1.15s ease-in-out infinite` across 18 dots during multi-minute downloads with **zero pause toggle** (`.loop-pause` / `.ui-pause`) for loops `>5s`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.2` (`Card Visual Loops & Pause Disc`: `32px` `.ui-pause` with `44px` hit target for `>5s` loops, `--m-bob: 3.2s`, `.ui-spin` `700ms linear`).
- **Concrete Upgrade Design:** Replace 3-dot `checking` loader with `.ui-spin` (`14×14px`, `1.5px` stroke, `700ms linear infinite`); calm `downloading` 18-dot wave to `2.4s cubic-bezier(.2, .8, .2, 1)` with a `32×32px` `.ui-pause` (`44×44px` hit via `inset: -6px`, `aria-pressed={paused}`), frozen cleanly at static rest under `prefers-reduced-motion: reduce`.

#### `UPG-SET-MOTION-002` — 更新进度条与朱砂笔尖通过 `width` 和 `left` 线性过渡 (`UpdateMotion`)
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` · Update (`UpdateMotion`)
- **Source Location:** `packages/web/src/components/UpdateMotion.tsx` · `.um-fill` (`L66-L69, L163`) & `.um-tip` (`L71-L75, L165`)
- **Current Issue:** `.um-fill` animates `transition: width 200ms linear` and `.um-tip` animates `transition: left 200ms linear`, mutating layout properties linearly every frame.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.2` (`Property Whitelist`: `transform` & `opacity` only; `.cx-upload__row`: `transform: scaleX(var(--p))`; `--m-ease-enter: cubic-bezier(.22, 1, .36, 1)`).
- **Concrete Upgrade Design:** Drive `.um-fill` via `width: 100%; transform-origin: left; transform: scaleX(${safePercent / 100})` with `transition: transform 200ms cubic-bezier(.22, 1, .36, 1)`; anchor `.um-tip` inside a container-query wrapper using `transform: translateX(calc(${safePercent}cqw - 2.5px))` (`transition: none` under `prefers-reduced-motion: reduce`).

#### `UPG-SET-MOTION-003` — 朱砂印章落章动画使用过冲弹跳曲线 `cubic-bezier(0.18, 0.9, 0.24, 1.2)` (`UpdateMotion`)
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` · Update (`UpdateMotion`)
- **Source Location:** `packages/web/src/components/UpdateMotion.tsx` · `.um-seal.stamped` & `@keyframes um-stamp` · `L85-L90`
- **Current Issue:** `animation: um-stamp 520ms cubic-bezier(0.18, 0.9, 0.24, 1.2) both` uses a `y2 = 1.2` overshoot bounce curve.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.2` (`Easing Curves (Zero Bounce)`: `--m-ease-enter: cubic-bezier(.22, 1, .36, 1)`).
- **Concrete Upgrade Design:** Change easing to `cubic-bezier(0.22, 1, 0.36, 1)` (`420ms`) settling smoothly from `scale(1.25) rotate(-11deg)` (`opacity: 0`) to `scale(1) rotate(-8deg)` (`opacity: 1`); static under `prefers-reduced-motion: reduce`.

#### `UPG-SET-MOTION-004` — 存储水位条使用 `width` 百分比而非 GPU `scaleX` (`StorageUsageCard`)
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` · Diagnostics (`StorageUsageCard`)
- **Source Location:** `packages/web/src/components/StorageUsageCard.tsx` · quota progress bar · `L661-L667`
- **Current Issue:** Updates `style={{ width: `${Math.min(100, Math.max(0, quota.percent))}%` }}` directly without GPU `scaleX`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.2` (`Property Whitelist`, `--m-ease-enter`).
- **Concrete Upgrade Design:** Use `w-full origin-left` + `style={{ transform: \`scaleX(${Math.min(1, Math.max(0, quota.percent / 100))})\` }}` with `transition: transform 280ms cubic-bezier(.22, 1, .36, 1)` (`transition: none` under `prefers-reduced-motion: reduce`).

---

### Category 3: 选择选项 (`UPG-SET-SELECT-001` .. `008`)

#### `UPG-SET-SELECT-001` — 设置页左侧分组栏与更新日志手风琴缺滑动指示器与平滑展开 (`SettingsPage`)
- **Category:** `选择选项` (Secondary: `动画效果`, `UI 设计`)
- **Module / Surface:** `packages/web` · Settings (`SettingsPage`)
- **Source Location:** `packages/web/src/components/SettingsPage.tsx` · `SETTINGS_TABS` `tablist` (`L347-L375`) & changelog version accordions (`L988-L1039`)
- **Current Issue:** `SETTINGS_TABS` switches via static `border-l-2 border-l-ink` / `pageTabClass` without sliding `.m-tab-ind`; changelog items (`L994-L1037`) render bare `<button aria-expanded>` accordions snapping open abruptly without chevrons.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (`Tabs`: `.m-tab-ind` FLIP `240ms --m-ease-io`), `§3.5` (open sections or unified `.ui-disclosure`).
- **Concrete Upgrade Design:** Add FLIP `.m-tab-ind` rail (`240ms cubic-bezier(.65, 0, .35, 1)`, instant under `prefers-reduced-motion: reduce`); unify changelog rows on `.ui-disclosure` / `.ui-list-row` with rotating `ChevronRight` (`150ms`) + `180ms` opacity fade or open latest 3 releases cleanly.

#### `UPG-SET-SELECT-002` — 主题模式三选一单选卡片缺选中指示标记与焦点环 (`ThemeModeCard`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · Settings (`ThemeModeCard`)
- **Source Location:** `packages/web/src/components/settings/ThemeModeCard.tsx` · `radiogroup` & `MODES` radio buttons · `L66-L94`
- **Current Issue:** Three `<button role="radio">` cards distinguish selection only via `border-ink bg-subtle-2`, lacking a radio/check indicator, explicit `FOCUS_RING`, fine-pointer hover gating, and `:active` press sink.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (`.ui-check` / radio indicator), `§3.4` (`0s` `2px` focus ring, `90ms` `:active`).
- **Concrete Upgrade Design:** Add an `18×18px` custom radio/check indicator (`--heming-accent` fill + inner dot/check when `aria-checked="true"`), `FOCUS_RING`, fine-pointer hover (`150ms`/`120ms`), and `:active` `scale(.99)` (`90ms`, none under reduced motion).

#### `UPG-SET-SELECT-003` — 记忆管理面板使用原生 `<input type="checkbox">`、原生 `<select>` 与手拼按钮 Tabs (`MemorySettingsPanel`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · Settings (`MemorySettingsPanel`)
- **Source Location:** `packages/web/src/components/settings/MemorySettingsPanel.tsx` · category `tablist` (`L201-L216`), workspace `<select>` (`L221-L233`), select-all `<input type="checkbox">` (`L285-L292`), row `<input type="checkbox">` (`L319-L325`)
- **Current Issue:** Category tabs (`L201-L216`) hand-roll `ui-btn ui-btn-sm rounded-md border`; workspace filter (`L221-L233`) renders native `<select>`; `全选` (`L285`) and every memory row (`L319`) render unstyled OS `<input type="checkbox">`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (`.m-check` `20×20px`, `6px` radius, `160ms --m-ease` check scale; `.m-tab-ind`; custom `<Select>`).
- **Concrete Upgrade Design:** Replace all `<input type="checkbox">` with `.m-check` (`20×20px`, `6px` radius, `44×44px` hit wrapper, `var(--heming-accent)` fill, `scale(0.7 -> 1)` `160ms` check, instant under reduced motion); upgrade `tablist` to `.ui-segment-group` + FLIP `.m-tab-ind` and workspace `<select>` to unified `<Select>`.

#### `UPG-SET-SELECT-004` — 小组件设置使用原生复选框冒充开关且硬编码缺失的 `--accent` 回退色 `#2f5bd7` (`WidgetSettingsCard`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · Settings (`WidgetSettingsCard`)
- **Source Location:** `packages/web/src/components/settings/WidgetSettingsCard.tsx` · `SettingRow` boolean (`L334-L342`), select (`L351-L362`), agent (`L372-L388`)
- **Current Issue:** Boolean field (`L334-L342`) renders a **raw `<input type="checkbox" role="switch" className="h-4 w-4 accent-[var(--accent,#2f5bd7)]" />`**—and `--accent` does not exist in `packages/web/src/index.css` (Heming uses `--heming-accent`), forcing hardcoded `#2f5bd7`; `select` and `agent` fields render native `<select>`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (`.m-switch` `40×24px`, `18×18px` knob, `transform` `180ms --m-ease`, `:active` `scaleX(1.22)`, `>=3.3:1` off-track contrast; custom `<Select>`).
- **Concrete Upgrade Design:** Replace fake checkbox switch with unified `.m-switch` (`40×24px`, `var(--heming-accent)` active track, `48%` ink off track, `translateX(16px)` + `scaleX(1.22)` press stretch, instant under reduced motion); replace both native `<select>`s with unified `<Select>`.

#### `UPG-SET-SELECT-005` — HITL 策略卡使用原生 `<input type="radio">` 与原生 `<select>` (`HitlPolicyCard`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · Policy (`HitlPolicyCard`)
- **Source Location:** `packages/web/src/components/HitlPolicyCard.tsx` · `免问下限` `<select>` (`L158-L173`) & `ModeRow` `<input type="radio">` (`L366-L373`)
- **Current Issue:** `ModeRow` (`L366-L373`) renders unstyled OS `<input type="radio">` and `免问下限` (`L158-L173`) renders native `<select>`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (Custom radios `20×20px` + `>=3:1` track contrast + `0s` focus ring + `<Select>`).
- **Concrete Upgrade Design:** Upgrade `ModeRow` radio to `appearance: none` `20×20px` circular control (`--heming-accent` border + `scale(0.5 -> 1)` inner dot in `150ms --m-ease`, `min-h-[44px]` row); replace native `<select>` with unified `<Select>` (`40–44px` tall).

#### `UPG-SET-SELECT-006` — 网络访问策略卡使用原生 `<input type="radio">` (`NetworkPolicyCard`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · Policy (`NetworkPolicyCard`)
- **Source Location:** `packages/web/src/components/NetworkPolicyCard.tsx` · `开放` / `仅允许列表里的域名` `<input type="radio">` · `L72-L99`
- **Current Issue:** Both mode options (`L74-L80`, `L87-L93`) use bare unstyled OS `<input type="radio">` controls with no custom ring, hover state, or `44px` row hit height.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (Custom radio geometry + `>=3:1` contrast + `0s` focus ring + `150ms` transition).
- **Concrete Upgrade Design:** Share `<RadioGroup>` / `.m-radio` (`20×20px` `appearance: none` circle, `--heming-accent` active fill/ring, `min-h-[44px]` row, `14px` title + `13px` description).

#### `UPG-SET-SELECT-007` — 后台任务模型使用原生 `<select>` 难以检索长模型列表 (`BackgroundModelCard`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · Settings (`BackgroundModelCard`)
- **Source Location:** `packages/web/src/components/BackgroundModelCard.tsx` · `BackgroundModelCard` `<select>` · `L30-L49`
- **Current Issue:** Native `<select className="ui-input mt-1">` (`32px`) clips long model IDs, provides no search/filtering, and opens an OS popup.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (`.cx-search` `44px` trigger + `40px` option rows with provider tag).
- **Concrete Upgrade Design:** Upgrade to searchable `<ModelCombobox>` / `<Select>` (`44px` height, `14px`/`16px` text, Lucide `ChevronDown`, `var(--panel)` popover with `--shadow-overlay`, `40px` rows with model + provider `.ui-chip` + inline `stale` badge).

#### `UPG-SET-SELECT-008` — 上下文预算开关 `<Switch>` 过小且用 `left` + `transition-all` 驱动滑块 (`ContextSettingsCard`)
- **Category:** `选择选项` (Secondary: `动画效果`)
- **Module / Surface:** `packages/web` · Settings (`ContextSettingsCard` & shared `ui/Switch`)
- **Source Location:** `packages/web/src/components/ContextSettingsCard.tsx` (`L81-L85, L134-L138`) backed by `packages/web/src/components/ui/Switch.tsx` (`L31-L52`)
- **Current Issue:** `<Switch>` measures `18×32px` (off track `1.43:1` contrast) and animates its knob via `left-[16px]`/`left-[2px]` with `transition-all`, missing `motion-reduce:transition-none` and `:active` stretch.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (`.m-switch` `40×24px`, `>=3.3:1` off-track, `18×18px` knob `transform` `180ms --m-ease`, `:active` `scaleX(1.22)` `90ms`), `§3.2`, `§4.2`.
- **Concrete Upgrade Design:** Upgrade shared `packages/web/src/components/ui/Switch.tsx` to `40×24px` pill, `48%` ink off track (`58%` hover), `--heming-accent` on track, `transform: translateX(0 <-> 16px)` (`180ms --m-ease`), `:active` `scaleX(1.22)` (`90ms`), and `motion-reduce:transition-none`.

---

### Category 4: 老式按钮 (`UPG-SET-BUTTON-001` .. `005`)

#### `UPG-SET-BUTTON-001` — 设置页混用 `<label class="ui-btn">`, 手写恢复默认按钮与不一致图标/尺寸按钮 (`SettingsPage`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Settings (`SettingsPage`)
- **Source Location:** `packages/web/src/components/SettingsPage.tsx` · `QuickAskShortcutCard` (`L185`), `ProfileSection` (`L563-L572, L577-L587, L604-L610`), `AppearanceTab` (`L673-L702`), `AppearanceSection` swatches (`L810-L828`) & reset (`L844-L855`), `AboutSection` (`L963-L976, L994-L1011, L1043-L1049`)
- **Current Issue:** `上传头像` (`L563`) puts `.ui-btn` on `<label>` wrapping `sr-only` `<input>` (no `:focus-within` visible ring); `恢复默认头像` (`L577`) is a raw `<button>` bypassing `<Button>`; sections/dialogs mix `28px`/`32px` buttons; swatches (`L810`) are `24×24px` lacking hover/press scale.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (`--btn-h: 44px`, `--btn-h-sm: 36px`, `:focus-visible` `0s` `2px` ring, `90ms` `:active`), `§3.3` (`Product Color Swatches`).
- **Concrete Upgrade Design:** Add `focus-within:outline-2 focus-within:outline-[var(--heming-accent)]` to `上传头像` (`36px`/`44px` mobile); unify `恢复默认头像` onto `<Button>`; upgrade form buttons to `44px`/`36px` with `150ms/120ms` lift & `90ms` press; enlarge swatches to `28×28px` (`44×44px` hit via `.ui-hit`, `scale(1.08)` hover, `scale(0.94)` `:active`, checkmark inside active swatch).

#### `UPG-SET-BUTTON-002` — 更新卡 `aria-label` 与文案错位且确认弹窗按钮高度不一致 (`UpdateCard`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Update (`UpdateCard`)
- **Source Location:** `packages/web/src/components/UpdateCard.tsx` · action button (`L186-L196`) & `ConfirmDialog` footer (`L202-L220`)
- **Current Issue:** Main action button (`L188`) hardcodes `aria-label="检查更新"` even when visible text is `"下载更新"` or `"重启并安装"`; high-stakes CTAs remain muted `ghost size="sm"` (`28px`); `ConfirmDialog` footer mixes `size="md" className="ui-caption"` (`32px`, `12px`) beside `size="sm" variant="primary"` (`28px`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (Matching `44px`/`36px` pair height, `btn--primary` for primary CTA, `§4.2` Label in Name).
- **Concrete Upgrade Design:** Remove hardcoded `aria-label="检查更新"`; promote `available`/`downloaded` CTAs to `variant="primary"`; equalize `ConfirmDialog` footer buttons to identical `size="md"` (`40–44px`, `14px/500`, no `ui-caption`).

#### `UPG-SET-BUTTON-003` — 本机存储卡 6 个危险按钮与刷新按钮尺寸混搭且弹窗按钮高度不齐 (`StorageUsageCard`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Diagnostics (`StorageUsageCard`)
- **Source Location:** `packages/web/src/components/StorageUsageCard.tsx` · clear buttons (`L732-L746`), refresh (`L747-L756`), `ConfirmDialog` footer (`L783-L800`)
- **Current Issue:** Places six `size="md" text-danger` (`32px`) buttons beside `size="sm"` (`28px` `刷新用量`) on one wrapping row; `ConfirmDialog` footer mixes `32px ui-caption` with `28px danger`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (Matching heights, clear hierarchy without 6 competing red buttons).
- **Concrete Upgrade Design:** Move per-category `清理` buttons inline to each clearable row in `snapshot.categories` (`32px` ghost danger hover), keep `刷新用量` as a single `36px` `ghost` button, and equalize `ConfirmDialog` buttons (`40–44px`, no `ui-caption`).

#### `UPG-SET-BUTTON-004` — HITL 策略卡同栏混用 `sm`/`md` 尺寸与弹窗按钮不对齐 (`HitlPolicyCard`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Policy (`HitlPolicyCard`)
- **Source Location:** `packages/web/src/components/HitlPolicyCard.tsx` · action bar (`L188-L206`), both `ConfirmDialog` footers (`L288-L307, L320-L335`)
- **Current Issue:** `清空本会话授权` (`size="sm"` `28px`) sits beside `清空记住的规则` (`size="md" text-danger` `32px`), and both `ConfirmDialog` footers mix `32px ui-caption` with `28px danger`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (Consistent row button heights, `90ms` tactile press).
- **Concrete Upgrade Design:** Equalize toolbar buttons to `36px` (`--btn-h-sm`, `44px` mobile) and `ConfirmDialog` footer buttons to `40–44px` (`14px/500`, no `ui-caption`).

#### `UPG-SET-BUTTON-005` — 人设卡按钮文案冗长且统一停在 28px 小尺寸 (`PersonaCard`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Settings (`PersonaCard`)
- **Source Location:** `packages/web/src/components/PersonaCard.tsx` · action bar · `L101-L132`
- **Current Issue:** All three action buttons use `size="sm"` (`28px`) with `填入内置人设（可改）` exceeding concise verb+object copy.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (`Button Copy`: `1–5` words, max 2 buttons in `.btn-row`; `--btn-h-sm: 36px` / `--btn-h: 44px`).
- **Concrete Upgrade Design:** Upgrade `保存` (`primary`) and `恢复内置人设` (`ghost`) to `36–40px` (`44px` mobile), tighten `填入内置人设（可改）` to `"载入默认模板"` text-link action, and add `tabular-nums` to `{draft.length} 字` (`L96`).

---

### Category 5: UI 设计 (`UPG-SET-DESIGN-001` .. `012`)

#### `UPG-SET-DESIGN-001` — Token 热力图时间轴字号过小且无今日显式标注 (`TokenHeatmap`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Diagnostics (`TokenHeatmap`)
- **Source Location:** `packages/web/src/components/TokenHeatmap.tsx` · timeline bar · `L95-L100`
- **Current Issue:** Timeline range uses `ui-micro` (`12px`), below `13px` floor, and omits `tabular-nums` on ISO date strings.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.4` (`13px` label floor, `tabular-nums`).
- **Concrete Upgrade Design:** Elevate timeline caption to `13px` (`--text-ui-sm`, `color: var(--muted)`, `tabular-nums`) and label final cell (`今天`) on hover/focus tooltip.

#### `UPG-SET-DESIGN-002` — 设置页快捷键输入框缺位令牌、更新日志嵌套小框、滚动忽略减弱动效 (`SettingsPage`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Settings (`SettingsPage`)
- **Source Location:** `packages/web/src/components/SettingsPage.tsx` · `QuickAskShortcutCard` input (`L172-L184`), `scrollIntoView` (`L237`), `AboutSection` changelog `<li>` boxes (`L993-L1038`)
- **Current Issue:** `QuickAskShortcutCard` (`L183`) uses raw input classes instead of `.ui-input`; `L237` calls `scrollIntoView({ behavior: "smooth" })` ignoring `prefers-reduced-motion: reduce`; `L993` wraps every changelog row in a `rounded-lg border` card inside `.ui-card`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.3` (`Two-Level Nesting Cap`), `§3.2` (`Reduced Motion`), `§3.3` (`Form Fields`), `§3.5` (`.rows` hairline dividers).
- **Concrete Upgrade Design:** Migrate input to `.ui-input` (`40–44px`, `font-mono`, `14px`/`16px` mobile); gate `scrollIntoView` via `matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"`; replace changelog boxes with `border-b border-line-soft last:border-b-0` hairline rows (`.ui-list-row`).

#### `UPG-SET-DESIGN-003` — 记忆管理面板多处输入框绕过 `.ui-input` 且条目嵌套边框盒 (`MemorySettingsPanel`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Settings (`MemorySettingsPanel`)
- **Source Location:** `packages/web/src/components/settings/MemorySettingsPanel.tsx` · search (`L237-L243`), add panel (`L261-L280`), inline edit (`L329-L338`), list rows (`L313-L378`)
- **Current Issue:** Four `<input>` fields bypass `.ui-input`, and every memory row (`L313-L317`) plus add panel (`L262`) draws nested `rounded-lg border` boxes inside `.ui-card`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.3` (`Two-Level Nesting Cap`), `§3.3` (`Form Fields`), `§3.5` (`.rows` hairline list).
- **Concrete Upgrade Design:** Apply unified `.ui-input` (`40–44px`, `0s` focus ring) to all four inputs, convert add-semantic panel to a `bg-subtle` hairline-separated strip (`border-y border-line-soft`), and render entries as `.ui-list-row` hairline items.

#### `UPG-SET-DESIGN-004` — 小组件设置多级框中框与硬编码回退色 `#2f5bd7` (`WidgetSettingsCard`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Settings (`WidgetSettingsCard`)
- **Source Location:** `packages/web/src/components/settings/WidgetSettingsCard.tsx` · `petHint` (`L185`), empty box (`L203`), `WidgetBlock` (`L252`), switch fallback (`L341`)
- **Current Issue:** Standalone mode nests `WidgetBlock` (`rounded-lg border` `L252`) and `petHint` (`L185`) inside `ui-card` (`L165`); `L341` hardcodes `#2f5bd7`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.3` (`Two-Level Nesting Cap`), `§2.2` (`Single Accent`).
- **Concrete Upgrade Design:** Replace `WidgetBlock`'s outer `rounded-lg border` with `border-t border-line-soft pt-4 first:border-t-0 first:pt-0`, convert `petHint` to `.ui-alert.ui-alert-info`, and eliminate `#2f5bd7` via `.m-switch` using `--heming-accent`.

#### `UPG-SET-DESIGN-005` — 本机存储卡类别行信息密集（12px）且字节数缺 `tabular-nums` (`StorageUsageCard`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Diagnostics (`StorageUsageCard`)
- **Source Location:** `packages/web/src/components/StorageUsageCard.tsx` · category list (`L698-L716`) & footer explanations (`L757-L766`)
- **Current Issue:** Category rows (`L700-L715`) cram fields at `12px` (`text-ui-xs`) with `ml-1` inline spacing and no `tabular-nums`, while boundary explanations (`L762-L766`) render at `12px` `ui-caption`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.4` (`tabular-nums`, `13px` label / `14–16px` body, `62ch` measure), `§3.5` (`.cx-tabs__table`).
- **Concrete Upgrade Design:** Format category breakdown as a 3-column hairline table (`类别 | 存储后端 · 键数 | 占用`, `13px`/`14px`, `tabular-nums` right-aligned byte column) and raise boundary copy (`L762-L766`) to `13–14px` `var(--muted)` with `max-w-[62ch]`.

#### `UPG-SET-DESIGN-006` — HITL 策略卡底部存在空分隔线 DOM 与直角嵌套行 (`HitlPolicyCard`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Policy (`HitlPolicyCard`)
- **Source Location:** `packages/web/src/components/HitlPolicyCard.tsx` · rule rows (`L239`), audit rows (`L388`), trailing empty divider (`L344-L345`)
- **Current Issue:** `L344-L345` renders an empty `<div className="mt-3 border-t border-line-soft pt-2 ui-caption"></div>` (dead orphan border), and rule/audit rows (`L239, L388`) draw `rounded-sm border` boxes (`12px`) inside `.ui-card`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.3` (`Two-Level Nesting Cap`), `§3.5` (hairline `.rows`).
- **Concrete Upgrade Design:** Delete dead empty `<div>` (`L344-L345`); convert rule and audit `<li>` elements to `border-b border-line-soft py-2 last:border-b-0` hairline rows (`13px`, `tabular-nums` timestamps).

#### `UPG-SET-DESIGN-007` — 网络访问策略卡把固定高度 `.ui-input`（32px）套在两行 `<textarea>` 上 (`NetworkPolicyCard`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Policy (`NetworkPolicyCard`)
- **Source Location:** `packages/web/src/components/NetworkPolicyCard.tsx` · domain `<textarea>` (`L140-L153`) & rule code tag (`L116`)
- **Current Issue:** `<textarea rows={2} className="ui-input min-w-0 flex-1">` applies `.ui-input` (`height: 2rem` / `32px` in `packages/web/src/index.css:L744`) onto a multi-line textarea, crushing it to single-line height and clipping pasted domains; `L116` uses `rounded-sm` (`12px`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (proper multiline textarea height, `16px` mobile floor, `0s` focus halo) & `.ui-textarea` (`packages/web/src/index.css:L765`).
- **Concrete Upgrade Design:** Switch `<textarea>` from `.ui-input` to `.ui-textarea` (`min-height: 76px`, `padding: 8px 12px`, `14px`/`16px` mobile text, `0s` focus halo), align `添加` button (`36–44px`), and render allowed domain items as `13px` mono `.ui-chip` / hairline list rows.

#### `UPG-SET-DESIGN-008` — 密钥存储卡安全告警缺 `.ui-alert` 语义容器与层级对齐 (`KeyStorageCard`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Security (`KeyStorageCard`)
- **Source Location:** `packages/web/src/components/KeyStorageCard.tsx` · card layout & warning lines · `L111-L139`
- **Current Issue:** Plaintext/undecryptable warnings (`L120, L127-L138`) render as plain inline `<div>` lines without `.ui-alert-warn` framing or separation from `<dl>` (`L121-L126`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.5` (`.rows` definition lists & explicit warning banner hierarchy), `§2.4` (`14–16px` copy).
- **Concrete Upgrade Design:** Wrap unencrypted/undecryptable states in `.ui-alert.ui-alert-warn` (`14px`, `var(--warn-soft)` bg, `var(--warn-line)` border, `var(--warn)` text), keeping `<dl>` clean below with `1px` hairline separators.

#### `UPG-SET-DESIGN-009` — 人设卡 `<textarea>` 绕过 `.ui-textarea` 且字数计数缺 `tabular-nums` (`PersonaCard`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Settings (`PersonaCard`)
- **Source Location:** `packages/web/src/components/PersonaCard.tsx` · `<textarea>` (`L78-L89`) & status/count line (`L91-L99`)
- **Current Issue:** `<textarea>` (`L88`) hand-rolls borders omitting `bg-surface` and `4px` focus halo, while character counts (`L93, L96`) omit `tabular-nums`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.4` (`tabular-nums`, `measure: 62ch`), `§3.3` (`0s` focus halo, `16px` mobile floor).
- **Concrete Upgrade Design:** Apply `.ui-textarea` (`min-height: 160px`, `background: var(--surface)`, `14px`/`16px` mobile, `line-height: 1.6`, `0s` focus ring) and add `tabular-nums` + `13px` to status/word-count bar.

#### `UPG-SET-DESIGN-010` — 后台任务模型卡标题字号与字重跟同组设置卡不统一 (`BackgroundModelCard` & Sibling Cards)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Settings (`BackgroundModelCard`, `NetworkPolicyCard`, `HitlPolicyCard`, `ContextSettingsCard`, `KeyStorageCard`, `StorageUsageCard`)
- **Source Location:** `packages/web/src/components/BackgroundModelCard.tsx` · card root & heading · `L22-L28`
- **Current Issue:** Card heading (`L24`) uses `text-ui-sm font-medium text-muted` (`13px` medium muted), whereas sibling cards in `SettingsPage` use `.ui-section-title` (`15px` semibold ink), creating uneven hierarchy down the settings column.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.4` (`card title`: unified `18px`/`20px` scale and `500` weight in `--ink`, zero sibling drift).
- **Concrete Upgrade Design:** Standardize ALL settings card titles on `<h2 className="ui-section-title">` (`16–18px`, `font-weight: 500`, `color: var(--ink)`) and replace hardcoded `mt-3` outer margins with parent `gap-4`/`gap-6` spacing.

#### `UPG-SET-DESIGN-011` — 上下文预算卡规则子框嵌套且公式说明使用 12px 字体 (`ContextSettingsCard`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Settings (`ContextSettingsCard`)
- **Source Location:** `packages/web/src/components/ContextSettingsCard.tsx` · budget spec box · `L92-L130`
- **Current Issue:** Wraps read-only budget metrics inside a `rounded-lg border border-line-soft bg-subtle p-3` sub-card inside `.ui-card`, and renders `<dl>` (`L101`) + formula caption (`L119-L122`) at `12px`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.3` (`Two-Level Nesting Cap`), `§2.4` (`13px` label floor, `14px` small, `tabular-nums`).
- **Concrete Upgrade Design:** Convert read-only spec box to a flat borderless `bg-subtle` inset band (`border-radius: 8px`, zero inner border) or hairline `<dl>` grid (`13px` labels + `14px` `tabular-nums` values), raising formula caption to `13px`.

#### `UPG-SET-DESIGN-012` — 可回滚列表使用 `2px` 直角灰底块且缺等宽数字对齐 (`RollbackList`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Diagnostics (`RollbackList`)
- **Source Location:** `packages/web/src/components/RollbackList.tsx` · heading (`L88`), backup `<li>` items (`L120-L140`)
- **Current Issue:** Backup rows render as `<li className="flex items-center gap-2 rounded-sm bg-subtle-2 px-2 py-1.5">` (`2px` sharp radius, tinted strip instead of `.ui-list-row`) and omit `tabular-nums` on timestamps (`L127`) and sizes (`L128`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.4` (`tabular-nums`), `§3.5` (`.rows` hairline lists with `1px` bottom dividers).
- **Concrete Upgrade Design:** Upgrade list items to `.ui-list-row` (`min-height: 48px`, `border-b border-line-soft last:border-b-0`, fine-pointer hover `var(--subtle)` `150ms`), add `tabular-nums` to timestamp and size columns, and pair `回滚` button (`36px` `--btn-h-sm`, `busy={busy}`) with `.ui-spin` feedback.


---

## 第五部分：分片 2（Shard 2）全量升级规范 — 会话工作台、智能体流、进度面板与图表

# Milestone M1 — Shard 2 Audit Inventory: Chat, Agent Stream, Progress & Charts (`UPG-CHAT-*`)

**Scope:** 50 non-test files across `packages/web/src/components/AssistantPage.tsx`, `packages/web/src/components/ChatPage.tsx`, `packages/web/src/components/chat/ChatPageRuntime.tsx` (7,475 lines read 100%), `components/chat/*`, `components/assistant/*`, `components/progress/*`, `packages/web/src/components/ChatChart.tsx`, `lib/charts/*` (8), `packages/web/src/lib/markdown/highlight.ts`, and 25 top-level chat/stream/progress/turn/approval components (see `m1_coverage_checklist.md`)  
**Source Explorer Reports:**
- `C:\Users\ADMIN\.gemini\antigravity\brain\ee33bcdb-19db-4551-9a7b-ad7997ab052f\scratch\explorer_s2_runtime\report.md` (Shard 2A)
- `C:\Users\ADMIN\.gemini\antigravity\brain\906c632d-2c19-494c-b3b2-4f0d1872831d\scratch\explorer_s2_chat_rest\report.md` (Shard 2B)  
**Benchmark:** `taste_spec.md` (`D:\testprogram\taste-skill-main`, `tasteskill 2.5.1`) & `PROJECT.md § Interface Contracts`  
**Total Items:** **79** (`UI 标志`: 17, `动画效果`: 15, `选择选项`: 14, `老式按钮`: 15, `UI 设计`: 18)

---

## Category 1: UI 标志 (`UPG-CHAT-BADGE-001` .. `017`)

### `UPG-CHAT-BADGE-001` — Composer Safety Scope Raw Unicode Glyphs (`⚠`, `⛨`, `▾`, `✓`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Composer Safety Scope Control
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `ChatPageRuntime` (`safetyOpen` trigger & menu items), `L7186-L7190`, `L7219-L7221`
- **Current Issue:** Trigger renders raw Unicode `"⚠"` / `"⛨"` (`L7186`) + `"▾"` (`L7188-L7190`); menu items render raw `"✓"` (`L7219-L7221`), causing color-emoji fallback and misaligned baselines across Windows/Electron fonts.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.1` (`@iconify-json/lucide`, `16–24px`, `stroke-width: 1.5`, `currentColor`; `icons.md:17,55`) & `§ 3.3` (chevron rotates `180°`).
- **Concrete Upgrade Design:** Replace `⚠`/`⛨` with `16×16px` Lucide `ShieldCheckIcon`/`AlertTriangleIcon` (`stroke-width: 1.5`), `▾` with `14×14px` `ChevronIcon` (`rotate-90`/`-rotate-90`), and `✓` with `14×14px` `CheckIcon`. Light/Dark inherits `currentColor` (`--muted` default, `--ink` hover, `--warn` when `full`). Motion: chevron `150ms cubic-bezier(.2, .8, .2, 1)` (`120ms` close), check scales `0.8 -> 1` (`160ms --m-ease`); instant under `prefers-reduced-motion: reduce`.

### `UPG-CHAT-BADGE-002` — Composer Plan Mode Raw Unicode Circle Glyphs (`◉` / `○`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Composer Plan Mode Toggle
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `ChatPageRuntime` (Plan Mode button), `L7246`
- **Current Issue:** Renders raw Unicode `"◉"` / `"○"` (`L7246`), whose alignment and stroke thickness vary across fallback fonts.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.1` (`.ic-state` `6px` solid dot `--muted`/`--ok` or `.ui-chip` `6px` dot `::before`, plus Lucide `16px` glyph).
- **Concrete Upgrade Design:** Replace with `16×16px` Lucide `ListChecks`/`Compass` icon (`stroke-width: 1.5`) + `6px` status dot: inactive `--muted` + `30%` ink outline dot; active (`aria-pressed="true"`) `--heming-accent` dot/text on `13%` accent tint + `22%` inset ring. Dot scales `0.85 -> 1` (`160ms --m-ease`; static under `prefers-reduced-motion: reduce`).

### `UPG-CHAT-BADGE-003` — Composer Model Switcher Trigger Raw `▾` Glyph
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Composer Model Switcher Trigger
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `ChatPageRuntime` (Model Switcher trigger), `L7262-L7264`
- **Current Issue:** Renders raw Unicode `<span aria-hidden="true" className="text-ui-xs text-muted">▾</span>` (`L7262-L7264`), mismatched with `ChevronIcon`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.1` (`16px` `stroke-width: 1.5` Lucide) & `§ 3.3` (unified chevron rotation).
- **Concrete Upgrade Design:** Replace with `<ChevronIcon width={14} height={14} />` (`rotate-90` closed -> `-rotate-90` open over `150ms`/`120ms`; `--muted` rest / `--ink` hover; pair `14px` `AlertIcon` in `--warn` if `unboundAgent`). Instant under `prefers-reduced-motion: reduce`.

### `UPG-CHAT-BADGE-004` — Message Branch Switcher Literal `&lt;` / `&gt;` Text Glyphs
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Message Branch Switcher
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `ChatPageRuntime` (`branch-switcher`), `L6446`, `L6461`
- **Current Issue:** Renders literal `&lt;` (`L6446`) and `&gt;` (`L6461`) text entities inside branch buttons, vertically misaligned against `1 / 2`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.1` (Lucide `16px` `stroke-width: 1.5`, `currentColor`).
- **Concrete Upgrade Design:** Replace with `<ChevronIcon width={14} height={14} className="rotate-180" />` and `<ChevronIcon width={14} height={14} />`, `tabular-nums` (`13px/500`) counter, `35%` opacity when disabled, `90ms` `:active scale(0.96)` (disabled under `prefers-reduced-motion: reduce`).

### `UPG-CHAT-BADGE-005` — Inline Ad-Hoc `<svg>` Send Arrow & CSS-Box Stop Mark
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Primary Send & Stop Icons
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `ChatPageRuntime` (Send/Stop primary CTA), `L7277`, `L7297-L7312`
- **Current Issue:** Send icon (`L7297-L7312`) is an inline ad-hoc `16×16` `<svg>` with `strokeWidth="1.6"`; Stop icon (`L7277`) is a CSS `<span>` square instead of a centralized SVG in `packages/web/src/components/icons.tsx`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.1` (strictly centralized `@iconify-json/lucide`, `stroke-width: 1.5`, `24×24` viewBox).
- **Concrete Upgrade Design:** Extract `ArrowUpIcon` (`24×24`, `strokeWidth={1.5}`) and `StopSquareIcon` (`14–16px` rounded square SVG) into `packages/web/src/components/icons.tsx`; Send inherits `--heming-on-accent`, Stop inherits `--ink` (`--danger` tint on hover); Send arrow shifts `translateY(-1px)` on fine-pointer hover (`150ms`/`120ms`, static under reduced motion).

### `UPG-CHAT-BADGE-006` — Header Realtime Channel Status Indicator (`12px` Text & Duplicate Recovery Span)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Header Realtime Channel Status
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `ChatPageRuntime` (`OrchestrationBar` `right` slot), `L6154-L6171`
- **Current Issue:** Channel status (`L6154-L6166`) is a bare `12px` `<span>` with static `6px` dot giving zero live pulse while `connecting`; recovery (`L6167-L6171`) renders a second loose `12px` green text span beside `"通道已连接"`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.1` (`.ui-chip`, `.ui-chip--live` `1.6s` pulse, `.ic-state`) & `§ 2.4` (`13px` label floor).
- **Concrete Upgrade Design:** Upgrade to `.ui-chip` / `.ic-state` pill (`24px` height, `6px` radius, `13px/500`, `1px --line-soft` on `--subtle-2`): `open` static `--success` dot; `connecting` `.ui-chip--live` `6px` `--muted` dot (`1.6s`, static under reduced motion); `closed` `--warn` dot + `--warn-soft`/`--warn-line`; `recovered` morphs the same chip briefly (`200ms --m-ease-enter`) instead of spawning a second label.

### `UPG-CHAT-BADGE-007` — My Tasks Count Badge Missing Ring Cutout & Recovered Draft Neutral Chip
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` My Tasks Count Badge & Recovered Draft Chip
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `ChatPageRuntime`, `L6182-L6192`, `L6508`
- **Current Issue:** `my-task-badge` (`L6182-L6192`) uses `12px font-semibold` without `tabular-nums` or `ring-2 ring-surface` cutout; `L6508` renders `"上次生成被中断"` as neutral `20px` `12px` `.ui-chip` without warning tone or dot.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.1` (`.ui-chip` `22px`, `6px` radius, `13px/500`, `6px` dot `::before`, semantic tint) & `§ 2.4` (`tabular-nums`, `500` badge weight).
- **Concrete Upgrade Design:** `my-task-badge`: `min-w-[18px] h-[18px] px-1 rounded-full bg-danger text-danger-on text-[11px] font-medium tabular-nums ring-2 ring-surface`; recovered draft chip (`L6508`): semantic warning chip (`22px`, `6px` radius, `13px/500`, `bg-warn-soft text-warn`, `inset 0 0 0 1px var(--warn-line)`, `6px` `--warn` dot).

### `UPG-CHAT-BADGE-008` — OrchestrationBar 编排计数胶囊与可聚焦装饰芯片 (`OrchestrationBar`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Chat Header (`OrchestrationBar`)
- **Source Location:** `packages/web/src/components/chat/OrchestrationBar.tsx` (`CHIP_CLASS`, `OrchestrationBar`), `L32-L33, L72-L77`
- **Current Issue:** Uses `20px` `rounded-full` `12px` `.ui-chip` lacking `tabular-nums` and status dot, and puts `tabIndex={0}` (`L72, L75`) on non-interactive `<span>`s; `tasksCount > 0` looks identical to `0`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (`.ui-chip` `22px`, `6px` radius, `13px/500`, `6px` dot, `.ui-chip--accent`/`.ui-chip--live`) & `§2.4` (`tabular-nums`).
- **Concrete Upgrade Design:** Upgrade to `22px`, `6px` radius, `13px/500` `tabular-nums` chips (`--subtle-2` + `inset 0 0 0 1px var(--line)`); switch `tasksCount > 0` to `.ui-chip--accent.ui-chip--live` (`13%` accent tint + `22%` ring + `6px` live dot, static under `prefers-reduced-motion: reduce`); remove `tabIndex={0}` from static `<span>`s.

### `UPG-CHAT-BADGE-009` — 会话左栏三态徽标同质化与自绘转圈 (`ConversationRail`, `RunningTurnBadge`, `UnfinishedTurnBadge`, `PendingJobBadge`)
- **Category:** `UI 标志` (secondary: `动画效果`)
- **Module / Surface:** `packages/web` · Assistant Rail
- **Source Location:** `packages/web/src/components/assistant/ConversationRail.tsx` (`L491-L501`), `packages/web/src/components/RunningTurnBadge.tsx` (`L20-L44`), `packages/web/src/components/UnfinishedTurnBadge.tsx` (`L15-L18`), `packages/web/src/components/PendingJobBadge.tsx` (`L31-L41`)
- **Current Issue:** `草稿`, `未跑完`, and `结论` share identical neutral `.ui-chip` styling (zero urgency distinction); `RunningTurnBadge` hand-codes a `14×14` `animate-spin` SVG instead of `.ui-pipe__ico` / `.ui-spin`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (`.ui-chip`, `.ui-chip--accent`, `.ui-pipe__ico` `18px` ring / `1.5px` arc / `3px` center dot) & `§3.2` (`.ui-spin` `700ms linear`).
- **Concrete Upgrade Design:** Differentiate `22px` `6px`-radius `13px/500` chips (`草稿`: `.ui-chip--plain`; `未跑完`: `--warn-soft` + `--warn-line` + `--warn` + `6px` dot; `结论`: `.ui-chip--accent` `13%` tint + `6px` dot); upgrade `RunningTurnBadge` to `16px` ring (`3px` `--heming-accent` center dot + `1.5px` `700ms linear infinite` arc, static `6px` accent dot under `prefers-reduced-motion: reduce`).

### `UPG-CHAT-BADGE-010` — ConversationRail “新建工作区”双图标硬叠加徽标 (`ConversationRail`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Assistant Rail Header (`ConversationRail`)
- **Source Location:** `packages/web/src/components/assistant/ConversationRail.tsx` (`ConversationRail`), `L764-L773`
- **Current Issue:** Composites a `12×12` `<PlusIcon>` over a `16×16` `<FolderIcon>` using `rounded-full bg-subtle`, creating an ugly patch mismatch on `hover:bg-subtle-2` and fuzzy `12px` strokes.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (single `@iconify-json/lucide` `16–24px` `stroke-width: 1.5` `currentColor` icon).
- **Concrete Upgrade Design:** Add canonical Lucide `folder-plus` (`18×18px`, `stroke-width: 1.5`, `currentColor`) to `packages/web/src/components/icons.tsx`, remove composite overlay, inherit `--muted`/`--ink` with `44×44px` hit target (`150ms`/`120ms`).

### `UPG-CHAT-BADGE-011` — 进度面板阶段徽标与节点状态点 (`ProgressPanel`, `FlowDiagram`, `StepsList`, `packages/web/src/components/progress/status.ts`)
- **Category:** `UI 标志` (secondary: `动画效果`)
- **Module / Surface:** `packages/web` · Progress Sidebar
- **Source Location:** `packages/web/src/components/progress/status.ts` (`L23-L61`), `packages/web/src/components/progress/FlowDiagram.tsx` (`L82-L94`), `packages/web/src/components/progress/StepsList.tsx` (`L26-L42`), `packages/web/src/components/ProgressPanel.tsx` (`L332-L336`)
- **Current Issue:** `ProgressPanel:333` uses `12px` `rounded-full` pill and `PHASE_TONES.acting` (`packages/web/src/components/progress/status.ts:57`) fills solid `bg-accent text-accent-on` (violating <3% accent budget); `StepStatusDot` (`FlowDiagram:82`) uses dashed border / `animate-pulse` instead of `.ui-pipe__ico`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.2` (<3% accent budget), `§3.1` (`.ui-chip` `22px/6px/13px`, `.ui-pipe__ico` `18px` step circle + `stroke-dashoffset` check).
- **Concrete Upgrade Design:** Upgrade `PHASE_TONES` to `22px` `6px`-radius `13px/500` `.ui-chip` (`acting` uses `.ui-chip--accent.ui-chip--live` `13%` tint + `22%` ring + `6px` pulse dot); upgrade `StepStatusDot` to `18×18px` `.ui-pipe__ico` (`waiting` `30%` ink ring, `running` `1.5px` `1s linear` arc + `3px` center dot, `ok` `--success` + `stroke-dashoffset: 12 -> 0` `300ms --m-ease`; static under `prefers-reduced-motion: reduce`).

### `UPG-CHAT-BADGE-012` — TodoPanel 裸 Unicode 状态字符（`✓`/`▸`/`○`/`▾`）与方形状态块 (`TodoPanel`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Chat Composer Area (`TodoPanel`)
- **Source Location:** `packages/web/src/components/TodoPanel.tsx` (`statusGlyph`, `TodoPanel`), `L21-L25, L57-L59, L66-L70, L90-L101`
- **Current Issue:** Renders raw Unicode `"✓"`/`"▸"`/`"○"` (`L21-L25`) and `"▾"`/`"▸"` (`L58`); `全部完成` (`L67`) uses `rounded-sm bg-success-soft px-1` without border or dot.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (`@iconify-json/lucide`, `.ui-chip`) & `§3.3` (`.ui-check` `18×18px` circular check + `300ms` stroke draw).
- **Concrete Upgrade Design:** Replace chevron with `14×14px` `ChevronIcon` (`rotate-90` `150ms --m-ease`); replace task glyphs with `18×18px` `.ui-check` SVG (`waiting` `30%` ink ring, `in_progress` accent ring + `4px` dot, `completed` `--success` fill + `stroke-dashoffset: 12 -> 0` `300ms`, instant under reduced motion); upgrade `全部完成` to `22px` `6px`-radius `.ui-chip` (`--success-soft` + `--success-line` + `6px` dot).

### `UPG-CHAT-BADGE-013` — TrajectoryView Unicode 折叠符（`⊞`/`⊟`）与 16px 小方框类型标签 (`TrajectoryView`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Chat Trajectory Tab (`TrajectoryView`)
- **Source Location:** `packages/web/src/components/chat/TrajectoryView.tsx` (`kindClass`, `TrajectoryView`), `L37-L42, L395, L452, L465, L483-L485`
- **Current Issue:** Toolbar (`L395`), group headers (`L452`), and collapse prompt (`L465`) render raw `"⊞"`/`"⊟"`; table kind badges (`L483-L485`) use `rounded border px-1 text-ui-xs leading-4` (`16px` tall, `12px` text).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (Lucide `16px` `stroke-width: 1.5`, `.ui-chip` `22px/6px/13px`) & `§2.4` (`13px` label floor).
- **Concrete Upgrade Design:** Replace `"⊞"`/`"⊟"` with `ChevronIcon` (`14px`) and Lucide `ChevronsUpDown`/`ChevronsDownUp`; upgrade kind badges to `22px` `6px`-radius `13px/500` semantic `.ui-chip`s (`user`: `13%` accent tint, `tool`: `--warn-soft`/`--warn-line`, others: `--subtle-2`/`--line`).

### `UPG-CHAT-BADGE-014` — AgentStreamBubble 状态点语义漂移与 PlanReadyBar `◉` 符号 (`AgentStreamBubble`, `PlanReadyBar`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Chat Stream & Composer Bars
- **Source Location:** `packages/web/src/components/AgentStreamBubble.tsx` (`L605-L626, L645-L662`), `packages/web/src/components/PlanReadyBar.tsx` (`L27-L29`)
- **Current Issue:** Semantic color drift: `AgentStreamBubble:648` colors `running` `bg-warn` (amber) while `packages/web/src/components/progress/status.ts:28` colors `running` `bg-accent`, and `L651-L653` colors `denied` `bg-danger` while `packages/web/src/components/progress/status.ts:34` uses `warn`; `RouteTraceLine:611` uses `rounded-sm` `12px` chips; `PlanReadyBar:28` uses raw Unicode `"◉"`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (unified `.ic-state` `6px` dot, `.ui-chip` `22px/6px/13px`, Lucide `16px` glyph).
- **Concrete Upgrade Design:** Unify status colors on `packages/web/src/components/progress/status.ts` contract (`running` -> `--heming-accent` `.ui-chip--live`, `ok` -> `--success`, `denied` -> `--warn`, `error` -> `--danger`); upgrade `RouteTraceLine` chips to `22px` `6px`-radius `13px/500` `.ui-chip`; replace `PlanReadyBar` `"◉"` with `16px` Lucide `CompassIcon`/`ListChecksIcon`.

### `UPG-CHAT-BADGE-015` — ToolApprovalModal 风险徽标（`只读`/`写入`/`危险`）规范化 (`ToolApprovalModal`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · HITL Approval Modal (`ToolApprovalModal`)
- **Source Location:** `packages/web/src/components/ToolApprovalModal.tsx` (`ToolApprovalModal`), `L245-L255`
- **Current Issue:** Risk badge uses `rounded-sm px-1 text-ui-xs` (`4px` corner, `12px`), and `danger` uses solid `bg-danger text-danger-on` on top of an already red-tinted `bg-danger-soft` card.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (`.ui-chip` `22px`, `6px` radius, `13px/500`, `1px` inset border + `6px` dot).
- **Concrete Upgrade Design:** Upgrade to `22px` `6px`-radius `13px/500` `.ui-chip` with `6px` dot (`danger`: Light `--danger-soft` + `--danger-line` + `--danger`, Dark `#2a1a1a` + `#5a2a2a` + `#ff8a80` >=4.5:1; `write`: `--warn-soft`/`--warn-line`/`--warn`; `read`: `--subtle-2`/`--line`/`--muted`).

### `UPG-CHAT-BADGE-016` — 多组件标签几何分裂 (`JobPanel`, `ArtifactPreviewPanel`, `FileEditCard`, `FileRefSuggestions`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Chat Sub-panels & Pickers
- **Source Location:** `packages/web/src/components/JobPanel.tsx` (`L76-L84`), `packages/web/src/components/chat/ArtifactPreviewPanel.tsx` (`L405`), `packages/web/src/components/FileEditCard.tsx` (`L337-L345`), `packages/web/src/components/FileRefPicker.tsx` (`L60-L68`)
- **Current Issue:** Four sibling components use 4 divergent tag shapes/paddings (`rounded-full px-1.5`, `rounded-sm bg-subtle-3 px-1 py-0.5`, `rounded-sm px-1`, `rounded border px-1 py-0.5`), all at `12px` (`text-ui-xs`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (`.ui-chip`: `22px`, `0 8px`, `6px` radius, `13px/500`, `inset 0 0 0 1px`).
- **Concrete Upgrade Design:** Unify all 4 onto shared `<StatusChip>` / `.ui-chip` (`22px`, `6px` radius, `13px/500`, `tabular-nums`, `1px` semantic inset ring; `JobPanel` running uses `.ui-chip--live`, `ArtifactPreviewPanel` uses `.ui-chip--plain`).

### `UPG-CHAT-BADGE-017` — TurnProgressLine 微小脉冲点与低对比模型徽标 (`TurnProgressLine`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` · Chat Progress Line (`TurnProgressLine`)
- **Source Location:** `packages/web/src/components/TurnProgressLine.tsx` (`TurnProgressLine`), `L45-L54`
- **Current Issue:** Status dot uses Tailwind `animate-pulse` (2s) and model name (`L51`) uses `text-ui-xs text-muted/80` (`12px` at 80% opacity, risking `<4.5:1` contrast).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.1` (`.ui-chip--live` `6px` dot `1.6s`) & `§4.2` (`>=4.5:1` muted contrast, `13px` label floor).
- **Concrete Upgrade Design:** Use controlled `1.6s` `opacity: 1 <-> 0.35` dot pulse (`1` static under `prefers-reduced-motion: reduce`), remove `/80` opacity attenuation, and render model tag as `13px` `.ui-chip--plain` (`>=4.5:1` in Light & Dark).

---

## Category 2: 动画效果 (`UPG-CHAT-MOTION-001` .. `015`)

### `UPG-CHAT-MOTION-001` — Messages Loading Skeleton (`animate-pulse` in `ChatPageRuntime`)
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Messages Loading Skeleton
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `ChatPageRuntime` (`messages-skeleton`), `L6387-L6399`
- **Current Issue:** Renders three uniform `w-[46%]` blocks with Tailwind `animate-pulse` (`L6396`) instead of `.ui-skeleton` (`1.4s var(--ease-out-soft)`), with zero stagger or length variety.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.2` ("Card Visual Loops & Reduced Motion": bounded quiet loops, `prefers-reduced-motion: reduce` stops keyframe loops).
- **Concrete Upgrade Design:** Replace `animate-pulse` with `.ui-skeleton` (`1.4s var(--ease-out-soft) infinite`, `opacity: 1 <-> 0.55`), varied widths (`w-[62%]`, `w-[38%]` right-aligned, `w-[54%]`), `120ms` stagger, `bg-subtle-2`/`bg-subtle-3`, static under `prefers-reduced-motion: reduce`.

### `UPG-CHAT-MOTION-002` — Instantaneous Unanimated Popovers (`voiceMenu`, `attachOpen`, `safetyOpen`, `EmojiPicker` in `ChatPageRuntime`)
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Composer Popovers
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `L6993-L7005` (`EmojiPicker`), `L7018-L7045` (`voiceMenu`), `L7069-L7166` (`attachOpen`), `L7192-L7234` (`safetyOpen`)
- **Current Issue:** All four composer popovers snap open/closed in 1 frame with zero entrance/exit motion.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.2` (`--m-panel: 200ms` `--m-ease-enter: cubic-bezier(.22, 1, .36, 1)`, `--m-close: 120ms`, `transform` + `opacity` only, zero bounce).
- **Concrete Upgrade Design:** Wrap in shared `PopoverPanel` transition (`opacity: 0->1, translateY(6px) scale(0.98) -> none` over `200ms cubic-bezier(.22, 1, .36, 1)` enter; `120ms` exit; `opacity`-only `120ms` under `prefers-reduced-motion: reduce`).

### `UPG-CHAT-MOTION-003` — Abrupt Mounts on Search Bar, Hit List, Floating `"新消息"` Pill & `ProgressPanel` (`ChatPageRuntime`)
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Search Bar, Floating Pill & `ProgressPanel`
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `L6253-L6337`, `L6574-L6584`, `L7425-L7452`
- **Current Issue:** `searchOpen` bar & `search-hit-list`, floating `newBelow` pill (`L6574`), and `ProgressPanel` (`L7425`) snap abruptly; `新消息` button lacks hover lift and press sink.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.2` (`--m-panel: 200ms`, `--m-close: 120ms`, `--m-in: 150ms`, `--m-out: 120ms`, `--m-press: 90ms`, fine-pointer gated).
- **Concrete Upgrade Design:** Search bar/hits: `opacity + translateY(-4px)->0` (`200ms`/`120ms`); `"新消息"` pill: `opacity + translateY(8px)->0` (`200ms`), fine-pointer hover `translateY(-1px)` (`150ms`/`120ms`), `:active` `translateY(1px) scale(.985)` (`90ms`); `ProgressPanel`: `translateX(12px)->0 + opacity` (`200ms`); `opacity`-only under `prefers-reduced-motion: reduce`.

### `UPG-CHAT-MOTION-004` — Static Recording/Listening/Uploading States & Abrupt Notice Banners (`ChatPageRuntime`)
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Status Banners & Recording States
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `L6167-L6171`, `L6245-L6252`, `L6623-L6694`
- **Current Issue:** `listening` (`L6623`) and `recording` (`L6631`) show static text with no live dot pulse; `uploading` (`L6647`) has no `.ui-spin`; notices (`L6655`) and banners (`L6245`) snap abruptly.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.1` (`.ui-chip--live` `1.6s`), `§ 3.2` (`.ui-spin` `12×12px` `1.5px` `700ms linear infinite`).
- **Concrete Upgrade Design:** Add `6px` `.ui-chip--live` dot (`1.6s`, `--heming-accent` listening / `--danger` recording), `12×12px` `.ui-spin` beside `"上传中…"`, and `ui-enter` (`opacity + translateY(4px)->0`, `180ms --m-ease-enter`) on banners/notices (static under `prefers-reduced-motion: reduce`).

### `UPG-CHAT-MOTION-005` — Composer & `AssistantPage` Buttons Lacking Asymmetric Hover & `90ms` Tactile Press
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` & `AssistantPage`
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx` (`L7053-L7314`) and `packages/web/src/components/AssistantPage.tsx` (`L114-L116`, `L143-L145`)
- **Current Issue:** Composer buttons use symmetric `transition-colors` (`180ms`) or `transition-opacity` (`L7295`) without fine-pointer lift (`-1px`) or `90ms` `:active` press; `AssistantPage:143` omits `busy={sending}`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.2` (`@media (hover: hover) and (pointer: fine)`, `150ms` in / `120ms` out, `90ms` press) & `§ 3.4` (`.ui-spin`).
- **Concrete Upgrade Design:** Add fine-pointer `150ms`/`120ms` hover (`14%` color-mix + `translateY(-1px)` on Send) and `90ms` `:active` (`translateY(1px) scale(0.985)` / `scale(0.96)` on pills); pass `busy={sending}` + `.ui-spin` to `AssistantPage:143`; zero transform under `prefers-reduced-motion: reduce`.

### `UPG-CHAT-MOTION-006` — `scrollToLatest` Ignoring Reduced Motion & Touch-Invisible Drag Handle (`ChatPageRuntime`)
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime`
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `scrollToLatest` (`L5971-L5978`), Composer shell (`L6704`), Drag handle (`L6962-L6973`)
- **Current Issue:** `scrollToLatest` (`L5972`) forces `behavior: "smooth"` without checking `prefers-reduced-motion`; drag handle (`L6966`) uses `opacity-0 hover:opacity-100` (invisible on touch); composer `:focus-within` delays `180ms`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.2` (`prefers-reduced-motion: reduce`, `@media (hover: hover) and (pointer: fine)`, `0s` focus snap).
- **Concrete Upgrade Design:** Compute `reduced ? "auto" : behavior` in `scrollToLatest`; keep drag handle `opacity-45` on `(hover: none)` and `opacity-35 -> 100` (`150ms`/`120ms`) on fine pointer + `focus-visible`; snap focus-within ring at `0s`.

### `UPG-CHAT-MOTION-007` — 图表动画过冲弹跳曲线（`1.3` overshoot）与气泡内图表零交互动效 (`ChatChart`, `lib/charts/*`)
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` · Charts (`packages/web/src/lib/charts/renderer.ts`, `packages/web/src/lib/charts/tokens.ts`, `packages/web/src/lib/charts/exportHtml.ts`, `packages/web/src/components/ChatChart.tsx`)
- **Source Location:** `packages/web/src/lib/charts/renderer.ts` (`L236-L240, L1328-L1338`), `packages/web/src/lib/charts/tokens.ts` (`L70-L80`), `packages/web/src/lib/charts/exportHtml.ts` (`L22, L37`), `packages/web/src/components/ChatChart.tsx` (`L70-L98`)
- **Current Issue:** `.pop` (`packages/web/src/lib/charts/renderer.ts:1329`) uses `cubic-bezier(.2,.7,.3,1.3)` bounce overshoot (`1.3`); `.fade` uses `0.9s` generic `ease`; `packages/web/src/lib/charts/renderer.ts` ignores `packages/web/src/lib/charts/tokens.ts` `MOTION`; SVG marks lack hover focus feedback.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.2` (`--m-ease-enter: cubic-bezier(.22, 1, .36, 1)`, zero bounce; `@media (hover: hover)` `150ms`/`120ms`).
- **Concrete Upgrade Design:** Rewrite `CHART_MOTION_CSS` with zero-bounce `cubic-bezier(.22, 1, .36, 1)` (`.pop` `360ms`, `.fade` `420ms`, `.draw` `520ms`); add fine-pointer SVG hover opacity isolation (`0.55` siblings, `150ms`); disable keyframes under `prefers-reduced-motion: reduce`.

### `UPG-CHAT-MOTION-008` — AgentStreamBubble 硬字符光标 `"▌"` 与瞬跳折叠面板 (`AgentStreamBubble`)
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` · Agent Stream (`AgentStreamBubble`)
- **Source Location:** `packages/web/src/components/AgentStreamBubble.tsx`, `L106, L169, L228-L246, L276-L300, L336-L351, L414-L520`
- **Current Issue:** Concatenates raw Unicode `"▌"` into Markdown text (breaking Markdown tokens at line ends); `MessageProcess`, `ReasoningBlock`, `ToolTraceGroup`, and `<details>` `ToolTraceList` snap open abruptly.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.2` (`--m-panel: 200ms`, `--m-close: 120ms`, `--m-ease-enter`) & `§3.3` (`1.5px` blinking caret).
- **Concrete Upgrade Design:** Replace `"▌"` with a semantic trailing `1.5px` / `6px` accent caret (`1s` opacity `1 <-> 0.25`, static under reduced motion); upgrade collapsible blocks with `ChevronIcon` (`150ms`/`120ms` `rotate(90deg)`) and `200ms` `opacity + translateY(-4px)->0` mount settle (never animating `height`).

### `UPG-CHAT-MOTION-009` — 进度条动画布局属性 `width` 与未对齐循环节拍 (`ProgressPanel`, `TodoPanel`, `ContextView`, `RunningTurnBadge`, `TurnProgressLine`, `packages/web/src/components/progress/status.ts`)
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` · Progress & Context Bars
- **Source Location:** `packages/web/src/components/ProgressPanel.tsx` (`L356`), `packages/web/src/components/TodoPanel.tsx` (`L76`), `packages/web/src/components/chat/ContextView.tsx` (`L401`), `packages/web/src/components/RunningTurnBadge.tsx` (`L34`), `packages/web/src/components/TurnProgressLine.tsx` (`L46`), `packages/web/src/components/progress/status.ts` (`L28`)
- **Current Issue:** Three progress bars (`ProgressPanel`, `TodoPanel`, `ContextView`) animate CSS `width`, causing layout thrash; spinner/pulse cadences (`1s` / `2s`) diverge from `700ms` / `1.6s` tokens.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.2` (`Property Whitelist`: `transform: scaleX(...)` only; `.ui-spin` `700ms linear`; `.ui-chip--live` `1.6s`).
- **Concrete Upgrade Design:** Convert all 3 progress bars to `w-full origin-left` + `transform: scaleX(ratio)` (`180–240ms cubic-bezier(.2, .8, .2, 1)`, `motion-reduce:transition-none`); standardize spinners to `700ms linear` and live dots to `1.6s` (`opacity` pulse, static under reduced motion).

### `UPG-CHAT-MOTION-010` — ConversationRail 侧栏 `width` 布局动画与无过渡弹层 (`ConversationRail`)
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` · Assistant Rail (`ConversationRail`)
- **Source Location:** `packages/web/src/components/assistant/ConversationRail.tsx`, `L520-L555, L670-L675, L704-L729, L795-L842, L847-L870`
- **Current Issue:** `<aside>` (`L673`) runs `transition-[width] ease-in-out` re-flowing the entire chat column every frame; workspace picker (`L705, L796`), row menu (`L521`), and search bar (`L848`) mount abruptly.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.2` (`Property Whitelist`: no `width` animation; `--m-panel: 200ms`, `--m-close: 120ms`, `--m-ease-enter`).
- **Concrete Upgrade Design:** Eliminate continuous `transition-[width]` reflow (instant width snap + `180ms` inner `opacity` fade, or drawer `translateX`); animate floating menus/search bar with `200ms cubic-bezier(.22, 1, .36, 1)` (`opacity + translateY(-6px) scale(0.98) -> none`) and `120ms` close (`opacity`-only under reduced motion).

### `UPG-CHAT-MOTION-011` — MessageRow 与 ConversationRail 悬停显隐缺少指针设备门控与非对称时长 (`MessageRow`, `ConversationRail`)
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` · Message Actions & Rail Actions
- **Source Location:** `packages/web/src/components/chat/MessageRow.tsx` (`L199, L209`), `packages/web/src/components/assistant/ConversationRail.tsx` (`L514-L516, L626`)
- **Current Issue:** Action buttons hide at `opacity-0` without `@media (hover: hover) and (pointer: fine)` gating (invisible on touch), lack `150ms` in / `120ms` out timing, and `ConversationRail:514` uses `focus:opacity-100` instead of `focus-visible:opacity-100`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.2` (`@media (hover: hover) and (pointer: fine)`, `150ms` in / `120ms` out).
- **Concrete Upgrade Design:** Keep visible (`opacity: 0.72`) on `(hover: none)` devices; gate `opacity: 0 -> 1` on fine pointers (`150ms` in / `120ms` out) + `focus-visible:opacity-100`.

### `UPG-CHAT-MOTION-012` — 聊天主区与侧栏页签切换缺乏 FLIP 滑块指示 (`OrchestrationBar`, `ProgressPanel`, `ArtifactPreviewPanel`)
- **Category:** `动画效果` (secondary: `选择选项`)
- **Module / Surface:** `packages/web` · Chat Tablists
- **Source Location:** `packages/web/src/components/chat/OrchestrationBar.tsx` (`L82-L101`), `packages/web/src/components/ProgressPanel.tsx` (`L278-L307`), `packages/web/src/components/chat/ArtifactPreviewPanel.tsx` (`L413-L432`)
- **Current Issue:** All three `role="tablist"` bars snap borders/backgrounds statically with zero indicator travel.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (`.m-tab-ind` FLIP `translate/scale` `240ms cubic-bezier(.65, 0, .35, 1)`).
- **Concrete Upgrade Design:** Add FLIP-computed sliding indicator (`240ms cubic-bezier(.65, 0, .35, 1)`, `0ms` under `prefers-reduced-motion: reduce`) to both underline tablists and `ArtifactPreviewPanel` segment bar.

### `UPG-CHAT-MOTION-013` — 缩略图、灯箱与输入补全浮层缺失入/退场微动效 (`ChatPrimitives`, `MarkdownMessage`, `FileRefPicker`, `SlashCommandMenu`)
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` · Lightboxes & Popovers
- **Source Location:** `packages/web/src/components/chat/ChatPrimitives.tsx` (`L178-L207`), `packages/web/src/components/MarkdownMessage.tsx` (`L185-L214`), `packages/web/src/components/FileRefPicker.tsx` (`L37-L84`), `packages/web/src/components/SlashCommandMenu.tsx` (`L21-L46`)
- **Current Issue:** Thumbnails lack hover zoom; lightboxes snap onto screen; `@` file suggestions and `/` slash command menus pop without motion.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.2` (photos inside `overflow: clip` scale `1.03` over `600ms`/`400ms`; `--m-panel: 200ms` `--m-ease-enter`).
- **Concrete Upgrade Design:** Wrap thumbnails in `overflow-hidden` with `scale(1.03)` (`600ms` in / `400ms` out, fine pointer); animate lightboxes (`opacity` + `scale(0.97)->1` `200ms`) and completion popovers (`translateY(6px)->0` `200ms`); `opacity`-only under reduced motion.

### `UPG-CHAT-MOTION-014` — MarkdownMessage 流式结束时代码块高亮硬闪烁 (`MarkdownMessage`)
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` · Markdown CodeBlock (`MarkdownMessage`, `packages/web/src/lib/markdown/highlight.ts`)
- **Source Location:** `packages/web/src/components/MarkdownMessage.tsx` (`CodeBlock`), `L31-L33, L64-L87, L151-L162` (and `packages/web/src/lib/markdown/highlight.ts`)
- **Current Issue:** When streaming ends, async Shiki swap causes color/padding jump (`L32` comment acknowledges flash); Copy button width jitters on text swap.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.2` (`150ms` `opacity` fade, zero CLS) & `§3.4` (state confirmation).
- **Concrete Upgrade Design:** Match plain `<pre>` and Shiki `[&_pre]` font metrics/padding identically, fade Shiki swap `opacity: 0.7 -> 1` (`150ms`), and transition Copy `CheckIcon` in-place with fixed button width.

### `UPG-CHAT-MOTION-015` — 异步提交按钮无固定宽度的加载态微交互 (`ContextView`, `TurnUndoBar`, `ChatChart`)
- **Category:** `动画效果` (secondary: `老式按钮`)
- **Module / Surface:** `packages/web` · Async Actions
- **Source Location:** `packages/web/src/components/chat/ContextView.tsx` (`L421-L430`), `packages/web/src/components/TurnUndoBar.tsx` (`L93-L95, L141-L144`), `packages/web/src/components/ChatChart.tsx` (`L83-L98`)
- **Current Issue:** Text-swapping (`"现在压缩"` -> `"压缩中…"`, `"撤回"` -> `"撤回中…"`) causes width jitter; `ChatChart` export buttons only dim without spinner.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.2, §3.4` (`.ui-spin` `12×12px` `700ms`, `.ui-diff__apply.is-wait` zero layout shift).
- **Concrete Upgrade Design:** Preserve label width (`opacity: 0` label + centered `12×12px` `.ui-spin` `700ms linear infinite`, static label fallback under `prefers-reduced-motion: reduce`), followed by brief confirmation check.

---

## Category 3: 选择选项 (`UPG-CHAT-SELECT-001` .. `014`)

### `UPG-CHAT-SELECT-001` — Hand-Rolled `fixed inset-0` Backdrop Menus & Double-Click Hidden Confirmation (`ChatPageRuntime`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Attach & Safety Scope Dropdown Menus
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `chooseSafetyScope` (`L2019-L2046`), `attachOpen` (`L7069-L7166`), `safetyOpen` (`L7192-L7234`)
- **Current Issue:** Hand-rolled `fixed inset-0` `<button>` backdrops swallow peer clicks, lack Escape/arrow-key roving nav, use `role="menuitem"` with `aria-checked` instead of `menuitemradio` (`L7210-L7230`), and hide `"full"` scope confirmation behind an invisible double-click (`safetyConfirmRef` `L2026-L2033`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.3` ("Selects & Form Fields" & "Dropdown Mega-Menus") & `§ 4.2` (accessible keyboard nav).
- **Concrete Upgrade Design:** Replace with shared `MenuPopover` (outside pointerdown + `Escape` focus return + `ArrowUp`/`ArrowDown`/`Home`/`End`), `role="menuitemradio"`, and an explicit inline confirmation row inside the menu for `"full"` scope; panel on `--panel`, `1px --line-soft`, `12px` radius, `36–40px` rows.

### `UPG-CHAT-SELECT-002` — Unenclosed `voiceMenu` Lacking ARIA Menu Roles & Outside-Click Close (`ChatPageRuntime`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Voice Mode Sub-Menu
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `ChatPageRuntime` (`voiceMenu`), `L7018-L7045`
- **Current Issue:** Floating `voiceMenu` `<div>` lacks `role="menu"`, `aria-label`, `role="menuitem"`, and outside-click dismissal, and places a stray `<p>` (`L7042`) for unsupported recorder notice.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.3` & `§ 4.2` (Accessibility).
- **Concrete Upgrade Design:** Unify on `MenuPopover` (`role="menu"`, `aria-label="语音输入方式"`, `role="menuitem"` with `MicIcon`, outside pointerdown + `Escape` + arrow nav) and inline disabled caption inside the menuitem (`aria-describedby`).

### `UPG-CHAT-SELECT-003` — Weak Active/Off Contrast on Plan Mode Toggle Option (`ChatPageRuntime`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Plan Mode Toggle Option
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `ChatPageRuntime`, `L7238-L7248`
- **Current Issue:** Uses `bg-subtle-3 text-accent` (`L7244`) with Unicode `◉`/`○` (`L7246`), lacking inset ring or clear active contrast in both themes.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.3` (`.ui-switch` `>=3.3:1` contrast) & `§ 3.1` (`.ui-chip--accent` `13%` tint + `22%` ring).
- **Concrete Upgrade Design:** Style as explicit toggle pill (`32px` desktop / `44px` coarse-pointer hit via `.ui-hit`, `999px` radius, `13px/500`): off `1px solid var(--line-soft)` + `text-muted`; on (`aria-pressed="true"`) `13%` `--heming-accent` tint + `28%` inset ring + solid `6px` accent dot (`180ms --m-ease`).

### `UPG-CHAT-SELECT-004` — Model Switcher Trigger Lacking ARIA Dialog Semantics & Frame Affordance (`ChatPageRuntime`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Model Switcher Trigger
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `ChatPageRuntime`, `L7250-L7265`
- **Current Issue:** Trigger `<button>` lacks `aria-haspopup="dialog"` and `aria-expanded={modelSwitcherOpen}`, and lacks a framed selector pill distinguishing it from plain muted text.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.3` (`.ui-stat__range` compact selector pill) & `§ 4.2`.
- **Concrete Upgrade Design:** Add `aria-haspopup="dialog"` + `aria-expanded`; frame as compact selector pill (`min-h-8`, `rounded-full`, `border-line-soft`, `bg-surface`, `px-2.5`, `13px/500`, rotating `ChevronIcon`; `border-warn-line bg-warn-soft text-warn` when `unboundAgent`).

### `UPG-CHAT-SELECT-005` — Context Fold Raw `<details>` Rendering Browser Default `▶` Triangle (`ChatPageRuntime`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Context Fold Disclosure
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `ChatPageRuntime` (`context-fold-marker`), `L6370-L6383`
- **Current Issue:** Raw `<details>` without `.ui-disclosure` renders ugly native `▶` triangle and `12px` text inside `bg-subtle/40`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.5` (clean disclosures), `§ 2.4` (`13px` floor), and `.ui-disclosure` (`packages/web/src/index.css:460-477`).
- **Concrete Upgrade Design:** Apply `.ui-disclosure rounded-lg border border-line-soft bg-panel px-3 py-2 text-ui-sm text-muted` + `<ChevronIcon className="ui-disclosure-chevron" />` (`120ms` rotate, `0ms` under reduced motion).

### `UPG-CHAT-SELECT-006` — In-Conversation Search Hit Picker Lacking Combobox/Listbox Navigation (`ChatPageRuntime`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` In-Conversation Search Bar & Hit Picker
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `L6253-L6337`
- **Current Issue:** `search-hit-list` (`L6305-L6336`) uses `12px` cramped `py-1` buttons with no `role="listbox"`/`role="option"`/`aria-selected`, no arrow-key stepping from input, and full-row `bg-warn-soft` active wash.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.3` (`.cx-search` `40px` rows + mono index tag; `.ui-search` `2px` left accent bar on `.is-sel`).
- **Concrete Upgrade Design:** Wire `role="combobox"` + `role="listbox"`/`role="option"` + `ArrowDown`/`ArrowUp`; upgrade rows to `min-h-[40px]`, `13px` excerpt, `13px` `tabular-nums` index tag, and `bg-subtle-2` + `2px` left `--heming-accent` bar on active hit.

### `UPG-CHAT-SELECT-007` — FileEditCard 原生 `<select>` 下拉框与错位控件高度 (`FileEditCard`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · File Permissions Card (`FileEditCard`)
- **Source Location:** `packages/web/src/components/FileEditCard.tsx`, `L219-L227, L256-L264, L291-L305`
- **Current Issue:** Three native `<select>` dropdowns (`读写模式`, `新根读写模式`, `越界处理`) render OS popups; `L223` (`~24px` tall) misaligns against `L260` (`.ui-input` `32px`); 2-way binary choices force extra dropdown clicks.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (`.ui-slider__seg` segmented controls; custom `<Select>` `40–44px` + `0s` focus ring).
- **Concrete Upgrade Design:** Convert 2-way options (`可写 | 只读`, `先问我 | 直接拒绝`) to `.ui-segment-group` (`32px` track, `--surface`/`--subtle-4` active pill + `--shadow-raised`); replace remaining dropdowns with custom ARIA `<Select>` (`36–40px`, `--panel` popover).

### `UPG-CHAT-SELECT-008` — FileRefPicker 与 ToolApprovalModal 原生浏览器复选框 (`FileRefPicker`, `ToolApprovalModal`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · File Picker & HITL Approval
- **Source Location:** `packages/web/src/components/FileRefPicker.tsx` (`L238-L244`), `packages/web/src/components/ToolApprovalModal.tsx` (`L231-L238, L334-L340`)
- **Current Issue:** Three unstyled OS `<input type="checkbox">` controls (`13×13px` blue Chromium square) clash with Editorial Ink dark/light grounds and offer tiny direct click targets.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (`.m-check` `appearance: none`, `20×20px`, `6px` radius, `48%` ink border, `--action` fill, `scale(.7)->1` `160ms --m-ease` check).
- **Concrete Upgrade Design:** Replace with shared `<Checkbox>` (`.m-check`: `20×20px` + `44×44px` hit box, `6px` radius, `--heming-accent` fill, `160ms` check scale, instant `scale(1)` under `prefers-reduced-motion: reduce`).

### `UPG-CHAT-SELECT-009` — ModelSwitcher 单选列表缺少 Radio 视觉控件与强选中锚点 (`ModelSwitcher`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · Model Switcher (`ModelSwitcher`)
- **Source Location:** `packages/web/src/components/ModelSwitcher.tsx`, `L74-L102`
- **Current Issue:** `role="radio"` options mark selection only with raw `"✓"` (`L91`) and `bg-subtle-2` (`L85`) — identical to hover `bg-subtle-2` (`L86`) on unselected rows!
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (`2px` left accent bar on `.is-sel` / radio dot + `.ui-chip` badge).
- **Concrete Upgrade Design:** Add `18×18px` custom radio ring/dot (or `2px` left `--heming-accent` bar + `--subtle-3` bg + `16px` `CheckIcon`), `min-h-11` (`44px`) rows, `8px` radius, and `0s` `2px` focus ring.

### `UPG-CHAT-SELECT-010` — 聊天页三套相互冲突的 Tab / 分段切换实现 (`OrchestrationBar`, `ProgressPanel`, `ArtifactPreviewPanel`)
- **Category:** `选择选项` (secondary: `UI 设计`)
- **Module / Surface:** `packages/web` · Chat Workspace Tabs
- **Source Location:** `packages/web/src/components/chat/OrchestrationBar.tsx` (`L82-L101`), `packages/web/src/components/ProgressPanel.tsx` (`L278-L307`), `packages/web/src/components/chat/ArtifactPreviewPanel.tsx` (`L413-L432`)
- **Current Issue:** Three mutually inconsistent tab/segment styles (`PAGE_TABLIST`, `ProgressPanel` `border-accent text-ui-xs` missing `FOCUS_RING`, and `ArtifactPreviewPanel` hand-rolled `rounded-sm` segmented pills bypassing `.ui-segment-group`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (unified `.tabs` + `.ui-slider__seg` `8px` track `28–32px` options).
- **Concrete Upgrade Design:** Standardize `OrchestrationBar` & `ProgressPanel` on `PAGE_TABLIST` (`36px`, `14px/500`, FLIP indicator); migrate `ArtifactPreviewPanel` `预览 | 源码` to `.ui-segment-group` / `.ui-segment`.

### `UPG-CHAT-SELECT-011` — TrajectoryView 将纯展示 `.ui-chip` 用作 `aria-pressed` 开关控件 (`TrajectoryView`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · Trajectory Toolbar (`TrajectoryView`)
- **Source Location:** `packages/web/src/components/chat/TrajectoryView.tsx`, `L369-L411`
- **Current Issue:** 4 toolbar toggle buttons misuse display-only `.ui-chip h-7` (`28px`), and `onlyFailed` / `equal` show zero background/border difference when `aria-pressed="true"`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` & `packages/web/src/index.css:L443-L457` (`.ui-filter-chip` `min-h-8` `[aria-pressed="true"]`).
- **Concrete Upgrade Design:** Migrate `仅看失败` to `.ui-filter-chip` (`32px`, `13px/500`, `[aria-pressed="true"]` `--heming-accent` fill), `等宽 / 时长` to 2-item `.ui-segment-group`, and search input (`L367`) to `36px` (`44px` mobile) with `SearchIcon` + clear button.

### `UPG-CHAT-SELECT-012` — FileRefSuggestions 与 SlashCommandMenu 补全列表缺乏选中锚点与键帽脚标 (`FileRefPicker`, `SlashCommandMenu`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · Composer Completion Menus
- **Source Location:** `packages/web/src/components/FileRefPicker.tsx` (`L37-L84`), `packages/web/src/components/SlashCommandMenu.tsx` (`L21-L46`)
- **Current Issue:** `FileRefSuggestions` uses Tailwind `shadow-xl` instead of `--shadow-overlay`, lacks `2px` left accent bar on active item, and mixes `"Esc 关闭补全"` into a clickable row (`L75-L82`); `SlashCommandMenu` rows are cramped (`py-1.5`) without shortcut footer.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (`.ui-search` `40px` rows, `2px` left accent bar on `.is-sel`, `.ui-kbd` shortcut footer) & `§3.1` (`.ui-kbd`).
- **Concrete Upgrade Design:** Unify both popovers on `bg-panel border-line ui-overlay-shadow rounded-xl p-1`, `min-h-10` (`40px`) `rounded-lg` rows, `2px` left `--heming-accent` indicator + `--subtle-3` on `activeIndex`, and a `.ui-kbd` keyboard hint footer (`↑` `↓` · `Enter` · `Esc`).

### `UPG-CHAT-SELECT-013` — ConversationRail 工作区选择菜单折叠态缺项与行操作菜单无障碍缺失 (`ConversationRail`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` · Assistant Rail Menus (`ConversationRail`)
- **Source Location:** `packages/web/src/components/assistant/ConversationRail.tsx`, `L520-L555, L683-L730, L795-L842`
- **Current Issue:** Collapsed picker (`L704-L729`) omits `"新对话建在"` header, `<CheckIcon>`, `"新建工作区…"`, and `data-workspace-picker` (`L683`); expanded menu (`L800`) overlaps trigger with `-mt-1`; row `role="menu"` items (`L524`) are `~28px` without `FOCUS_RING` or danger hover.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (`top: calc(100% + 8px)`, `40px` rows, `[aria-current]` active state).
- **Concrete Upgrade Design:** Extract shared `<WorkspacePickerMenu>` (`mt-1.5` offset, active `bg-subtle-3 font-medium text-ink` + accent check, unified options across collapsed/expanded); upgrade row menu items to `min-h-9` (`36px`) with `FOCUS_RING_TIGHT` and `hover:bg-danger-soft hover:text-danger` on `删除`.

### `UPG-CHAT-SELECT-014` — ArtifactPreviewPanel 产物列表与 ChangeDiffDialog 文件列表选态对比过弱 (`ArtifactPreviewPanel`, `ChangeDiffDialog`, `MyTasksDialog`)
- **Category:** `选择选项` (secondary: `UI 设计`)
- **Module / Surface:** `packages/web` · Side/Dialog Selectors
- **Source Location:** `packages/web/src/components/chat/ArtifactPreviewPanel.tsx` (`L390-L409`), `packages/web/src/components/ChangeDiffDialog.tsx` (`L168-L194`), `packages/web/src/components/MyTasksDialog.tsx` (`L111-L157`)
- **Current Issue:** `ChangeDiffDialog` selected item uses `bg-subtle-2` — identical to `hover:bg-subtle-2` on unselected rows; `ArtifactPreviewPanel` rows are `~26px` tall; `MyTasksDialog` rows lack border hover and use raw `"→"`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.3` (`[data-peek]` `.is-on` hairline + `8px` accent dot) & `§3.4` (`svg.m-arrow` `3px` shift).
- **Concrete Upgrade Design:** Standardize `ChangeDiffDialog` & `ArtifactPreviewPanel` rows to `min-h-10` (`40px`) with `bg-subtle-3 text-ink font-medium` + `2px` left `--heming-accent` bar (or `6px` dot); add `hover:border-line-strong` and animated `ArrowRightIcon` (`translateX(3px)` `150ms`/`120ms`) to `MyTasksDialog`.

---

## Category 4: 老式按钮 (`UPG-CHAT-BUTTON-001` .. `015`)

### `UPG-CHAT-BUTTON-001` — Message Branch Switcher & Edit-Resend Hit-Target Collision & Missing Primitives (`ChatPageRuntime`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Message Branch Switcher & Edit-Resend
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `ChatPageRuntime`, `L6436-L6473`
- **Current Issue:** Three raw `<button>`s (`L6436-L6447`, `L6451-L6462`, `L6465-L6473`) use `ui-hit rounded-sm px-1` without `FOCUS_RING_TIGHT` or disabled opacity; `L6435` uses `gap-1` (`4px`), causing `.ui-hit::after` (`32px`) hit targets to overlap (`packages/web/src/index.css:1163` violation).
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.4` (`>=36px`/`44px` hit target, `gap >= 8px`, explicit focus ring) & `§ 3.1` (zero `rounded-sm`).
- **Concrete Upgrade Design:** Upgrade `<` and `>` to `28×28px` (`gap-2` `8px` spacing) `rounded-md` icon buttons with `ChevronIcon`, `FOCUS_RING_TIGHT`, `disabled:opacity-35`, and `active:scale-[0.96]`; upgrade `"编辑重发"` to `min-h-7 px-2.5 rounded-md text-ui-sm` (`13px`) with `FOCUS_RING_TIGHT`.

### `UPG-CHAT-BUTTON-002` — Recovered Draft `"接着跑"` / `"丢弃这半截"` Variantless `h-6` Buttons (`ChatPageRuntime`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Recovered Interrupted-Draft Actions
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `ChatPageRuntime` (`live-draft-recovered`), `L6510-L6541`
- **Current Issue:** Raw `<button className="ui-btn h-6 px-2 text-ui-xs">` omits `.ui-btn-*` variants (primary and discard look identical), lacks `FOCUS_RING`, shrinks to `24px` (`12px` text), and uses colloquial copy.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.4` (`.btn--primary` + `.btn--secondary` pair, `--btn-h-sm: 36px`/`44px` mobile, verb+object copy).
- **Concrete Upgrade Design:** Replace with `<Button size="sm" variant="primary">继续生成</Button>` (`L6510`) and `<Button size="sm" variant="ghost">丢弃草稿</Button>` (`L6532`) (`32–36px` hit, `13px/500`, `FOCUS_RING`, hover/press states).

### `UPG-CHAT-BUTTON-003` — Composer Toolbar Action Buttons Inconsistent Hit Areas (`ChatPageRuntime`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Composer Toolbar Action Buttons
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `L7053-L7068` (`+`), `L7172-L7191` (`安全范围`), `L7238-L7248` (`计划`), `L7250-L7265` (`模型`)
- **Current Issue:** `安全范围` and `计划` apply `.ui-hit`, while `+` (`L7060`) and `模型` (`L7255`) omit `.ui-hit`; `gap-1.5` (`6px`) risks `.ui-hit` collision; hover/press feedback is flat.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.4` (`--btn-h-sm: 36px` / `44px` mobile, `translateY(-1px)` / `scale(.96)`).
- **Concrete Upgrade Design:** Standardize on shared `ComposerPillButton` / `IconButton` (`h-8` desktop / `44px` coarse pointer, `gap-2` `8px` spacing, `FOCUS_RING_TIGHT`, fine-pointer `150ms`/`120ms` hover, `90ms` `:active scale(0.96)`).

### `UPG-CHAT-BUTTON-004` — Composer Primary Send & Stop Buttons (`ChatPageRuntime`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Composer Primary Send & Stop Buttons
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `ChatPageRuntime`, `L7269-L7314`
- **Current Issue:** Raw `36×36px` `<button>`s (`<44px` mobile floor); Send (`L7295`) uses `bg-ink text-surface hover:opacity-90` opacity wash; Stop (`L7275`) uses `hover:bg-subtle-2` with weak contrast on dark action strip.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.4` (`40–44px` primary control, `14–16%` color-mix hover, `-1px` lift, `90ms` `:active` sink).
- **Concrete Upgrade Design:** Size to `40×40px` desktop (`44×44px` `<640px`/coarse pointer). Send enabled: `var(--heming-accent)` / `var(--heming-on-accent)`, hover `color-mix(in oklab, var(--heming-accent) 86%, var(--ink))` + `translateY(-1px)` (`150ms`), active `translateY(1px) scale(0.96)` (`90ms`). Stop: `border-line-strong bg-surface` + dark top highlight, hover `bg-danger-soft border-danger-line text-danger` + `translateY(-1px)` (static transform under `prefers-reduced-motion: reduce`).

### `UPG-CHAT-BUTTON-005` — Attachment & File-Reference Remove (`×`) Micro-Buttons (`ChatPageRuntime`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Attachment & File-Ref Remove Buttons
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `L6741-L6750`, `L6783-L6796`
- **Current Issue:** `pendingFiles` remove (`L6741`) is `24×24px`; `fileRefs` remove (`L6783`) has **no explicit dimensions** (`12×12px` visual box), `rounded-sm`, and missing `FOCUS_RING_TIGHT`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.4` (`2px` focus ring, `aria-label` + accessible hit area) & `§ 4.2` (`44×44px` touch floor).
- **Concrete Upgrade Design:** Standardize both to `h-6 w-6 rounded-full` + `.ui-hit` (`>=32px` desktop / `44px` coarse pointer), `FOCUS_RING_TIGHT`, `14×14px` `XIcon`, `hover:bg-subtle-4 hover:text-ink`, `active:scale-95` (`90ms`).

### `UPG-CHAT-BUTTON-006` — Inline Utility & Floating Scroll Micro-Buttons (`ChatPageRuntime`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Inline Utility & Floating Scroll Buttons
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `L6574-L6584` (`新消息`), `L6685-L6691` (`还有 N 条提示`), `L6819-L6825` (`取消`), `L7335-L7344` (`tokens`)
- **Current Issue:** `"新消息"` (`L6575`) lacks `FOCUS_RING`, lift, and press; `"还有 N 条提示"` (`L6685`) is `~20px` tall; steer `"取消"` (`L6819`) uses `rounded-sm text-ui-xs`; `"· N tokens"` (`L7335`) is `~16px` tall without `.ui-hit` (below WCAG 2.5.8 `24px`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.4` & `§ 4.2` (`>=24px` / `>=36–44px` hit target).
- **Concrete Upgrade Design:** `"新消息"`: `h-9 px-3.5 rounded-full bg-panel border-line --shadow-overlay`, `FOCUS_RING`, hover `-1px`, active `scale(.98)`; `"还有 N 条提示"` & `"· N tokens"`: `.ui-link` (`32px` vertical `.ui-hit`, `rounded-md`, `13px`, `FOCUS_RING_TIGHT`); steer `"取消"`: `<Button size="sm" variant="ghost">取消排队</Button>`.

### `UPG-CHAT-BUTTON-007` — `AssistantPage` Retry & Empty-State Submit Buttons
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Chat / `AssistantPage`
- **Source Location:** `packages/web/src/components/AssistantPage.tsx`, `L114-L116` (Retry), `L143-L145` (Submit)
- **Current Issue:** Both use `size="sm"` (`28px`); Submit (`L143`) omits `busy={sending}` (zero loading feedback) and diverges visually from `ChatPageRuntime`'s circular Send CTA (`L7280-L7314`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.4` (`40–44px` primary CTA, `.ui-spin` busy state, CTA parity).
- **Concrete Upgrade Design:** Upgrade Retry to `size="md"` (`36px`) with refresh `leadingIcon`; align Submit with `ChatPageRuntime`'s circular `40×40px` `ArrowUpIcon` button (or `36px` primary button with `busy={sending}` + `.ui-spin`).

### `UPG-CHAT-BUTTON-008` — 全域散落未走 `<Button>` 的微型 `20–24px` 碎片按钮 (`MessageRow`, `MarkdownMessage`, `ChatChart`, `ArtifactPreviewPanel`, `ToolApprovalModal`, `ChatPrimitives`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Chat Inline Controls
- **Source Location:** `packages/web/src/components/chat/MessageRow.tsx` (`L190-L214`), `packages/web/src/components/MarkdownMessage.tsx` (`L129-L148`), `packages/web/src/components/ChatChart.tsx` (`L83-L98`), `packages/web/src/components/chat/ArtifactPreviewPanel.tsx` (`L434-L450`), `packages/web/src/components/ToolApprovalModal.tsx` (`L207-L213`), `packages/web/src/components/chat/ChatPrimitives.tsx` (`L165-L171`)
- **Current Issue:** 10 inline buttons bypass `<Button>` with `rounded-sm border px-1.5 py-0.5 text-ui-xs` (`20–24px` tall), and `MarkdownMessage`, `ChatChart`, `ArtifactPreviewPanel`, and `ToolApprovalModal` omit even `.ui-hit`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (`--btn-h-sm: 36px` / `44px` mobile, `90ms` press, `150ms`/`120ms` hover).
- **Concrete Upgrade Design:** Migrate all 10 controls onto `<Button size="xs|sm" variant="tonal|secondary|ghost">` (`>=28px` visual + `36px`/`44px` `.ui-hit`, `>=13px/500`, `--r-btn` `8px`, fine-pointer `-1px` lift, `90ms` `translateY(1px) scale(.985)` press).

### `UPG-CHAT-BUTTON-009` — ContextView 混用三套淘汰按钮类名 (`ContextView`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Chat Context Tab (`ContextView`)
- **Source Location:** `packages/web/src/components/chat/ContextView.tsx` (`RecallActions`, `ContextView`), `L93-L118, L421-L430`
- **Current Issue:** Mixes `ui-btn ui-btn-sm underline` (`L93, L96` border + underline hybrid), `ui-btn bg-ink text-accent-on` (`L105`), `ui-btn bg-danger` (`L113`), and variantless `ui-btn mt-2 h-7` (`L426`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (one unified button primitive, zero ad-hoc button classes).
- **Concrete Upgrade Design:** Migrate completely to `<Button>`: `现在压缩` -> `variant="secondary" size="sm" busy={compacting}`; `编辑`/`保存` -> `primary`; `取消` -> `ghost`; `遗忘此条` -> `danger-tonal` (`--danger-soft` + `--danger` text).

### `UPG-CHAT-BUTTON-010` — FileEditCard 混用 `<Button>` 与手写小按钮 (`FileEditCard`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · File Permissions Card (`FileEditCard`)
- **Source Location:** `packages/web/src/components/FileEditCard.tsx`, `L228-L235, L313-L322, L350-L357`
- **Current Issue:** File already imports `<Button>`, yet list `删除` (`L228` `~24px` no `.ui-hit`), `全部清空` (`L313`), and `撤销` (`L350`) hand-roll raw `<button>` classes.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (Unified `<Button>`, `36–44px` hit target).
- **Concrete Upgrade Design:** Convert `删除`, `全部清空`, and `撤销` to `<Button size="sm" variant="ghost|danger">`, switching `clearArmed` to `variant="danger"` with `aria-live` announcement.

### `UPG-CHAT-BUTTON-011` — AgentStreamBubble 不可触达的 16px 纯文本下划线折叠按钮 (`AgentStreamBubble`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Agent Stream (`AgentStreamBubble`)
- **Source Location:** `packages/web/src/components/AgentStreamBubble.tsx`, `L221-L240, L269-L287, L304-L311, L329-L346, L385-L403, L446-L456, L550-L575`
- **Current Issue:** `展开全部`/`收起` (`L304, L550, L569`) are unpadded `12px` text links (`~16px` hit height); `定位` (`L446`) and `收起早先的调用` (`L396`) use `rounded-sm px-1 text-ui-xs` with zero hover bg.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` & `§4.2` (`>=36–44px` hit target, animated `1px` underline draw `150ms`/`120ms`).
- **Concrete Upgrade Design:** Upgrade text toggles to `13px/500` `.ui-hit` buttons (`>=32–36px` hit, `px-2 py-1`, `hover:bg-subtle-2` or `150ms` underline draw); upgrade `定位` to `28px` tonal secondary button with `14px` `FolderOpenIcon` + `.ui-hit`.

### `UPG-CHAT-BUTTON-012` — ConversationRail 图标按钮尺寸碎片化（22/24/28/32px）且绕过 `<IconButton>` (`ConversationRail`)
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Assistant Rail (`ConversationRail`)
- **Source Location:** `packages/web/src/components/assistant/ConversationRail.tsx`, `L508-L519, L620-L629, L684-L703, L737-L774`
- **Current Issue:** Four disparate hand-coded icon button sizes (`22px`, `24px`, `28px`, `32px`) bypass `<IconButton>`, and collapsed primary `+` (`L700`) uses `hover:opacity-90` with no `:active` press.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (`<IconButton>`, `44×44px` mobile hit, `color-mix` hover, `scale(.96)` press).
- **Concrete Upgrade Design:** Unify on `<IconButton>` (`28–32px` visual box + `44×44px` touch `.ui-hit`, `8px` radius, `150ms`/`120ms` bg transition, `90ms` `:active scale(0.96)`); replace `hover:opacity-90` with `color-mix(in oklab, var(--heming-accent) 86%, var(--ink))`.

### `UPG-CHAT-BUTTON-013` — 8 条输入区状态条的按钮主次倒置 / 扁平化（全 `ghost` 按钮）
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Chat Action Bars (`PlanReadyBar`, `JobReadyBar`, `ResumeBar`, `RoundLimitHint`, `TurnUndoBar`, `SessionChangesBar`, `GoalBar`, `JobPanel`, `SubagentRuns`)
- **Source Location:** `packages/web/src/components/PlanReadyBar.tsx` (`L32-L38`), `packages/web/src/components/JobReadyBar.tsx` (`L43-L49`), `packages/web/src/components/ResumeBar.tsx` (`L36-L42`), `packages/web/src/components/RoundLimitHint.tsx` (`L40-L46`), `packages/web/src/components/TurnUndoBar.tsx` (`L80-L96, L111-L144`), `packages/web/src/components/SessionChangesBar.tsx` (`L48-L50`), `packages/web/src/components/GoalBar.tsx` (`L35-L40`), `packages/web/src/components/JobPanel.tsx` (`L94-L101`), `packages/web/src/components/SubagentRuns.tsx` (`L70-L72`)
- **Current Issue:** Primary progression CTAs (`接受计划，开始执行`, `继续`, `继续再跑 20 轮`, `完成`) and dismiss actions (`继续讨论`, `收起`, `清除`) all render as identical `variant="ghost"` boxes, erasing visual hierarchy; `TurnUndoBar` file rows align 3 identical `ghost` buttons.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (`.btn--primary` + `.btn--secondary` pair, max 2 competing actions).
- **Concrete Upgrade Design:** Promote primary progression CTA per bar to `variant="primary"` (or high-contrast tonal accent), demote `收起`/`继续讨论`/`清除` to borderless `.btn--text-link` secondary actions, and distinguish `改动`/`定位` (text link) from `撤回` (tonal warning) in `TurnUndoBar`.

### `UPG-CHAT-BUTTON-014` — `<Button>` 基础交互反馈过平与 `ToolApprovalModal` 安全层级模糊
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Dialog & Row Buttons (`ToolApprovalModal`, `MessageRow`, `WorkspaceDialog`, `ModelSwitcher`, `packages/web/src/index.css`)
- **Source Location:** `packages/web/src/components/ToolApprovalModal.tsx` (`L170-L190`), `packages/web/src/components/chat/MessageRow.tsx` (`L226-L236`), `packages/web/src/components/assistant/WorkspaceDialog.tsx` (`L102-L125, L151`), `packages/web/src/components/ModelSwitcher.tsx` (`L60-L65`), `packages/web/src/index.css` (`L783-L832`)
- **Current Issue:** Underlying `.ui-btn` heights (`28/32px`), `opacity: 0.88` primary hover, and missing lift/press affect all dialog footers; `ToolApprovalModal` footer renders `全部拒绝` (`ghost`) identically to `本会话内允许所选` (`ghost`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` (`36/44px` height, `color-mix` hover, `-1px` lift, `90ms` `:active` sink).
- **Concrete Upgrade Design:** Upgrade `.ui-btn` globally (`32–36px` `sm`, `40–44px` `md`, `color-mix` hover, `-1px` lift, `90ms` `translateY(1px) scale(.985)`); in `ToolApprovalModal`, visually separate `全部拒绝` (left/tonal safety secondary) from `本会话内允许所选` (ghost outline) and `允许选中（N）` (primary).

### `UPG-CHAT-BUTTON-015` — TrajectoryView 嵌套点击陷阱与 ArtifactPreviewPanel 无边框微小操作
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` · Trajectory Table & Artifact Toolbar (`TrajectoryView`, `ArtifactPreviewPanel`)
- **Source Location:** `packages/web/src/components/chat/TrajectoryView.tsx` (`L476-L501`), `packages/web/src/components/chat/ArtifactPreviewPanel.tsx` (`L434-L450`)
- **Current Issue:** `TrajectoryView` nests `<button onClick={stopPropagation}>` inside clickable `<tr onClick>` (`L479, L489`), and the step button looks like plain text without chevron cue; `ArtifactPreviewPanel` `复制`/`下载` are `~20px` borderless buttons without `.ui-hit`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.4` & `§4.2` (no nested interactive controls, `>=36px` hit target, clear icon+verb affordance).
- **Concrete Upgrade Design:** Remove `<tr>`-level `onClick` and make step-name `<button>` (with rotating `14px` `ChevronIcon` or full-row `::after` hit area) the single row expand trigger; upgrade `复制`/`下载` to `28px` tonal/ghost buttons with `CopyIcon`/`DownloadIcon` + `.ui-hit` (`>=36px`).

---

## Category 5: UI 设计 (`UPG-CHAT-DESIGN-001` .. `018`)

### `UPG-CHAT-DESIGN-001` — Composer Container Hardcoded `rgba` Shadows & `rounded-[24px]` Radius (`ChatPageRuntime`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Composer Container Surface
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `ChatPageRuntime`, `L6704`, `L7051`
- **Current Issue:** Hardcodes `shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_18px_40px_-32px_rgba(0,0,0,0.55)]` (`L6704`, muddy smudge on light cards; `bg-surface` blends into dark `#16171a` surface) and `rounded-[24px]` instead of `--r-lg` (`20px`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.3` (`1px` `8–14%` ink border, zero resting blurred card shadow, dark-mode `1px` top inner highlight `oklch(1 0 0 / 0.06)`) & `§ 4.1` (`--r-lg: 20px`).
- **Concrete Upgrade Design:** `rounded-[20px]` shell; Light rest `var(--surface)` + `1px` `11%` ink border + `box-shadow: none`; Dark rest `var(--panel)` (`#1a1b1f`) + `1px` `12%` ink border + `inset 0 1px 0 oklch(1 0 0 / 0.06)`; `:focus-within` `border-color: var(--heming-accent)` + `0 0 0 1px var(--heming-accent), 0 0 0 4px color-mix(in oklab, var(--heming-accent) 14%, transparent)`.

### `UPG-CHAT-DESIGN-002` — Typography Scale Floor Violations (`12px` Labels & `15px` Inputs in `ChatPageRuntime`, `AssistantPage`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` & `AssistantPage`
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx` (`L6154, L6168, L6186, L6277, L6318, L6373, L6433, L6506, L6512, L6534, L6738, L6806, L6821, L7010, L7219, L7226, L7329`) and `packages/web/src/components/AssistantPage.tsx` (`L139, L142`)
- **Current Issue:** 17+ readable UI labels/hints/excerpts render at `text-ui-xs` (`12px`, `<13px` floor); both composer `<textarea>`s (`AssistantPage:139`, `ChatPageRuntime:7010`) use `15px` (`text-ui-base`, `<16px` mobile input floor).
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.4` (`16px` body floor, `14px` small, `13px` label floor, `tabular-nums`) & `§ 3.3` (`16px` form inputs).
- **Concrete Upgrade Design:** Raise `<textarea>` inputs to `16px` (`leading-6`); raise readable labels/hints/counts (`L6154`–`L7329`, `AssistantPage:142`) to `13px` (`--text-ui-sm`) with `tabular-nums` on counts/bytes/tokens.

### `UPG-CHAT-DESIGN-003` — `AssistantPage` (`600px`) vs `ChatPageRuntime` (`1080px`) Layout Jump & Heading Mismatch
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Chat / `AssistantPage` ↔ `ChatPageRuntime` Transition
- **Source Location:** `packages/web/src/components/AssistantPage.tsx` (`L104-L157`) vs `packages/web/src/components/chat/ChatPageRuntime.tsx` (`L6586-L6589`)
- **Current Issue:** `AssistantPage` (`max-w-[600px]`, `rounded-xl`, `size="sm"` text Send) jumps abruptly to `ChatPageRuntime` (`max-w-[1080px]`, `rounded-[24px]`, circular icon Send) upon first message.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.5` (Equal Edges across states) & `§ 4.2` (`h1 -> h2 -> h3`).
- **Concrete Upgrade Design:** Share a unified `ComposerShell` + `--chat-col-max` (`780–820px`) between `AssistantPage` and `ChatPageRuntime` for zero horizontal layout shift, and keep clean semantic `h1 -> h2` hierarchy.

### `UPG-CHAT-DESIGN-004` — Composer Two-Level Nesting Violation (`steer-pending` & 11 Stacked Sub-Bars in `ChatPageRuntime`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Composer Tray Nesting
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `L6704-L6960` (`L6726-L6752`, `L6777-L6798`, `L6812-L6827`)
- **Current Issue:** Up to 11 stacked sub-bars and bordered sub-cards mount inside the `rounded-[24px]` composer card, with `steer-pending` (`L6816`) rendering a bordered box inside the card.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.3` (`Two-Level Nesting Cap`: never a card inside a card).
- **Concrete Upgrade Design:** Move auxiliary action banners above the composer shell (`mb-2 space-y-1.5`); flatten `steer-pending` (`L6816`) to a hairline-separated status row (`border-b border-line-soft px-4 py-1.5 bg-subtle/50`); render `pendingFiles`/`fileRefs` as `.ui-chip` pills.

### `UPG-CHAT-DESIGN-005` — Gutter Misalignment (`mx-6`), Non-`.ui-alert` Banners & Wireframe Dashed Box (`ChatPageRuntime`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Banners
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `L6373`, `L6501-L6545`, `L6591-L6598`, `L6608-L6620`
- **Current Issue:** `L6594` (E2E banner) and `L6609` (`UnboundModelNotice`) add `mx-6` inside `px-chat-gutter` (double-indenting them) and hand-roll alert borders instead of `.ui-alert`; `L6504` (`live-draft-recovered`) uses a dashed wireframe border `bg-subtle/40`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.5` (Equal Edges) & `§ 2.2, § 2.3` (flat semantic grounds, crisp `1px` borders).
- **Concrete Upgrade Design:** Remove `mx-6` for flush edge alignment; use `.ui-alert.ui-alert-danger` on `L6592-L6597`; convert `live-draft-recovered` (`L6504`) to `.ui-card` (`bg-panel`, `1px var(--warn-line)`, `border-l-2 border-l-warn`).

### `UPG-CHAT-DESIGN-006` — Popover Surface Token (`bg-surface` vs `--panel`) & Responsive `ProgressPanel` Drawer (`ChatPageRuntime`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Overlays & Drawer
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `L7019`, `L7080`, `L7207`, `L7425-L7452`
- **Current Issue:** Floating menus use `bg-surface` (`#16171a` in Dark mode, vanishing into the composer) instead of `--panel` (`#1a1b1f`); `ProgressPanel` (`L7425`) crushes the chat column side-by-side on `<768px` screens.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.3` (floating surface elevation + dark top highlight) & `§ 3.5` (responsive sheet `<768px`).
- **Concrete Upgrade Design:** Switch floating menus to `bg-panel border-line-soft --shadow-overlay` + dark-mode `inset 0 1px 0 oklch(1 0 0 / 0.06)`; render `ProgressPanel` as an overlay drawer (`fixed inset-y-0 right-0 z-40 w-[min(100vw,360px)] bg-panel`) below `768px`.

### `UPG-CHAT-DESIGN-007` — Column Reading Measure (`1080px` Unbounded Prose Width in `ChatPageRuntime`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Chat / `ChatPageRuntime` Reading Measure
- **Source Location:** `packages/web/src/components/chat/ChatPageRuntime.tsx`, `L6355`, `L6589`, `L7359`, `L7371`
- **Current Issue:** Message stream (`L6355`) stretches prose to `1080px` (`~110–130ch` per line) on wide desktop displays while diverging from `AssistantPage`'s `600px`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.4` (`62ch` `.measure` max prose width, `text-wrap: pretty`) & `§ 2.5`.
- **Concrete Upgrade Design:** Unify chat/assistant column to `--chat-col-max` (`780–820px`) with `max-w-[66ch]` + `text-wrap: pretty` on prose paragraphs, keeping wide `max-w-[1040px]` solely for tabular trajectory/context panels.

### `UPG-CHAT-DESIGN-008` — 图表系统暗色模式失效（白纸卡片硬塞进暗色对话流）、禁用字体 Inter 与 800 字重违规 (`ChatChart`, `lib/charts/*`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Charts Subsystem (`ChatChart`, `lib/charts/{palette,tokens,renderer,exportHtml,spec}`)
- **Source Location:** `packages/web/src/components/ChatChart.tsx` (`L28-L34, L62-L81`), `packages/web/src/lib/charts/spec.ts` (`L140-L141`), `packages/web/src/lib/charts/palette.ts` (`L42-L103, L124-L158`), `packages/web/src/lib/charts/tokens.ts` (`L16-L67`), `packages/web/src/lib/charts/renderer.ts` (`L190-L199, L258-L291`), `packages/web/src/lib/charts/exportHtml.ts` (`L31-L34`)
- **Current Issue:** `ChatChart` calls `renderChart(spec)` without reading `[data-theme="dark"]` (`packages/web/src/lib/charts/spec.ts:141` defaults `dark: false`), rendering blinding `#F0EFEB`/`#F7F2EB` paper cards inside `#16171a` dark workspaces; `ChatChart:64` hardcodes `border-red-200 bg-red-50 text-red-700`; `packages/web/src/lib/charts/tokens.ts` specifies banned font `"Inter"`, `700/800` weights, and `5.5–9.5px` micro-text.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.2, §2.3` (Light/Dark surface alignment), `§2.4` (Bans `Inter`, `700/800` weights, `<13px` labels), `§5.1`.
- **Concrete Upgrade Design:** Sync `dark: theme === "dark"` from `<html data-theme>` into `renderChart`; align `packages/web/src/lib/charts/palette.ts` `darkPalette` with Editorial Ink (`#1a1b1f` / `#f2f4f7` / `#303339` / `#9aa0a8`); change `FONT.family` to `"Instrument Sans", 'PingFang SC', 'Microsoft YaHei', sans-serif` (`500`/`600` max weights, `tabular-nums`, `>=12–13px` viewBox-scaled labels); switch `ChatChart:64` to `.ui-alert.ui-alert-danger`; add `prefers-color-scheme: dark` to `packages/web/src/lib/charts/exportHtml.ts`.

### `UPG-CHAT-DESIGN-009` — 重复的 `bg-black/75` 简陋图片灯箱与图片加载布局抖动 (`ChatPrimitives`, `MarkdownMessage`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Image Attachments & Lightbox
- **Source Location:** `packages/web/src/components/chat/ChatPrimitives.tsx` (`L175-L208`), `packages/web/src/components/MarkdownMessage.tsx` (`L183-L216`)
- **Current Issue:** Duplicates `fixed inset-0 z-[60] bg-black/75` lightboxes bypassing `--scrim` (`packages/web/src/index.css:208`) without close `×` buttons; `AttachmentPreview` returns `null` while decrypting (`L175`), causing `160px` CLS jump.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §4.3` (`CLS <= 0.1`), `packages/web/src/index.css:206-208` (`--scrim`).
- **Concrete Upgrade Design:** Extract shared `<ImageLightbox>` using `bg-[var(--scrim)]`, top-right `44×44px` `<IconButton icon={<XIcon />} />`, and filename/size footer; render fixed-aspect `.ui-skeleton` placeholder (`h-28 w-44 rounded-lg`) while `!url && !failed`.

### `UPG-CHAT-DESIGN-010` — AudioBubble 裸原生 `<audio controls>` 播放器违和感 (`ChatPrimitives`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Voice / Audio Message (`ChatPrimitives`)
- **Source Location:** `packages/web/src/components/chat/ChatPrimitives.tsx` (`AudioBubble`), `L268-L277`
- **Current Issue:** Renders unstyled browser-native `<audio controls>` grey pill clashing with Editorial Ink light/dark surfaces.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.2` & `§1` (`ui/voice` custom player fragment using `--u-bg`, `--u-border`, `--u-ink`, `--u-accent`).
- **Concrete Upgrade Design:** Keep hidden `<audio className="sr-only">` for playback, wrapped in a `max-w-[300px] rounded-xl border-line bg-surface` Editorial Ink player (`36×36px` play/pause button + progress waveform track + `13px` `tabular-nums` duration).

### `UPG-CHAT-DESIGN-011` — ContextView 冗余双进度可视化、行内输入混排与硬编码 SVG 兜底色 (`ContextView`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Chat Context Tab (`ContextView`)
- **Source Location:** `packages/web/src/components/chat/ContextView.tsx`, `L81-L120, L186-L207, L362-L468, L524-L620`
- **Current Issue:** `ContextRing` (`L190, L193`) hardcodes `#d97706`/`#2563eb`/`#e5e7eb`; view repeats the same percentage 3 times (SVG ring + full-width bar + segmented bar); `RecallActions` mixes inline `<input>` at the end of memory text lines; list items use `12–13px` bordered boxes.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.3` (2-level cap), `§2.4` (`14–16px` readable copy, `tabular-nums`), `§3.5` (`.rows` hairline lists).
- **Concrete Upgrade Design:** Consolidate duplicate progress bars into the single segmented bar with `role="progressbar"`; use CSS token vars in `ContextRing`; convert turn/memory rows to `border-b border-line-soft` `.rows` (`14px` body / `13px` meta) with `RecallActions` in a clean separate row.

### `UPG-CHAT-DESIGN-012` — TrajectoryView 键盘不可达时间线、硬固定表列宽与高密度 12px 表格 (`TrajectoryView`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Chat Trajectory Tab (`TrajectoryView`)
- **Source Location:** `packages/web/src/components/chat/TrajectoryView.tsx`, `L220-L271, L421-L552`
- **Current Issue:** `Timeline` sets `aria-hidden="true"` and `tabIndex={-1}` (`L232, L244`), locking out keyboard/SR users; `table-fixed` hardcodes fixed column widths (`L426-L430`) that crush content `<500px`; cells use `12px` (`text-ui-xs`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §3.5` (`.ui-win` `@container` `<540px` 2-line row collapse, `.cx-tabs__table` horizontal hairlines) & `§2.4` (`13px` floor).
- **Concrete Upgrade Design:** Promote `Timeline` to keyboard-accessible `role="toolbar"` (`aria-pressed`, `FOCUS_RING_TIGHT`, `min-h-8`); add `@container` collapse `<540px` to stacked 2-line rows, `1px` horizontal hairlines only, and `>=13px` cells.

### `UPG-CHAT-DESIGN-013` — ProgressPanel 窄栏四层卡套卡与双份重复步骤视图 (`ProgressPanel`, `FlowDiagram`, `StepsList`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Progress Sidebar
- **Source Location:** `packages/web/src/components/ProgressPanel.tsx` (`L266-L275, L328-L397`), `packages/web/src/components/progress/FlowDiagram.tsx` (`L34-L70`), `packages/web/src/components/progress/StepsList.tsx` (`L18-L45`)
- **Current Issue:** Renders the same `progress.steps` array twice (`FlowDiagram` bordered card + `StepsList` bordered card) above bordered `ToolTraceList` cards inside a `280px` rail, using `12px` section headings.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.3` (`Two-Level Nesting Cap`), `§3.5` (`.ui-pipe`), `§2.4` (`13px` label floor).
- **Concrete Upgrade Design:** Merge `FlowDiagram` and `StepsList` into one expandable `.ui-pipe` timeline list; remove nested card borders in favor of `1px` `border-line-soft` dividers inside `bg-subtle`; raise headings to `13px/500`.

### `UPG-CHAT-DESIGN-014` — AgentStreamBubble & MessageRow 虚线框套框与斜体中文思考块 (`MessageRow`, `AgentStreamBubble`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Chat Bubbles
- **Source Location:** `packages/web/src/components/chat/MessageRow.tsx` (`L139-L181`), `packages/web/src/components/AgentStreamBubble.tsx` (`L117-L121, L268, L294, L328, L348, L387, L414, L472`)
- **Current Issue:** 4-level box nesting (`ReasoningBlock` / `ToolTraceGroup` `border-dashed` -> `ToolTraceList` card -> diff/param inset boxes); `ReasoningBlock` (`L294`) applies `italic` to CJK text; `MessageRow:151` uses `rounded-3xl`; `AgentStreamBubble:118` renders bare `text-warn` errors.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.3` (2-level nesting cap, zero dashed-box clutter) & `§2.4` (upright CJK typography).
- **Concrete Upgrade Design:** Replace dashed outer boxes with minimal `2px` left vertical hairline (`border-l-2 border-line`); remove `italic` (`14px` upright `--muted`/`--body`); keep tool cards `<=2` levels; wrap errors in `.ui-alert`; tighten user bubble to `rounded-2xl` (`16px`) with `1px border-line-soft`.

### `UPG-CHAT-DESIGN-015` — MarkdownMessage 标题字号倒挂与四边全格线老式表格 (`MarkdownMessage`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Markdown Body (`MarkdownMessage`, `packages/web/src/lib/markdown/highlight.ts`)
- **Source Location:** `packages/web/src/components/MarkdownMessage.tsx`, `L124-L162, L298-L324`
- **Current Issue:** Heading scale inverts (`p` `15px`, `h1` `18px`, `h2` `15px`, `h3` **`14px` < body!**) with `600` weight; GFM tables draw 4-sided grid borders (`border border-line-soft`); `CodeBlock` uses cramped `p-2` (`8px`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.4` (`500` weight headings carried by scale) & `§3.5` (`.cx-tabs__table` horizontal hairlines only).
- **Concrete Upgrade Design:** Re-scale headings (`h1` `22px/500`, `h2` `18px/500`, `h3` `16px/500`, body `15–16px/400`); convert tables to borderless horizontal hairlines (`th` `border-b border-line-strong text-ui-sm font-medium text-muted`, `td` `border-b border-line-soft`, zero vertical borders); upgrade `CodeBlock` to `rounded-xl p-3`.

### `UPG-CHAT-DESIGN-016` — ConversationRail 极窄 `268px` 拥挤行布局与栏头层级扁平 (`ConversationRail`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Assistant Rail (`ConversationRail`)
- **Source Location:** `packages/web/src/components/assistant/ConversationRail.tsx`, `L435, L476, L486-L506, L674, L733-L775, L920-L924`
- **Current Issue:** `ml-5` (`20px`) indent + `px-2.5` + `⋯` slot + badges + timestamp leave only `~120–140px` for titles inside `268px` rail; header `"工作区"` (`L736`) uses same `13px` muted style as group labels; collapse button (`L691`) uses `ChevronIcon` instead of `PanelLeftIcon`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.4, §2.5` (hierarchy & spacing) & `§3.1` (Lucide `panel-left`).
- **Concrete Upgrade Design:** Reduce indent from `ml-5` (`20px`) to `ml-2` (`8px` + vertical hairline), overlay `⋯` cleanly on timestamp on hover/focus (`+36px` title room), use `PanelLeftIcon` for sidebar toggle, and wrap footer error (`L921`) in `.ui-alert.ui-alert-danger`.

### `UPG-CHAT-DESIGN-017` — 10 条输入区上下通知条视觉碎片化 (`TurnUndoBar`, `SessionChangesBar`, `GoalBar`, `PlanReadyBar`, `JobReadyBar`, `JobPanel`, `SubagentRuns`, `ResumeBar`, `RoundLimitHint`, `TurnProgressLine`, `ContextMeter`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Chat Composer Banner Stack
- **Source Location:** `packages/web/src/components/TurnUndoBar.tsx:71`, `packages/web/src/components/SessionChangesBar.tsx:41`, `packages/web/src/components/GoalBar.tsx:29`, `packages/web/src/components/PlanReadyBar.tsx:25`, `packages/web/src/components/JobReadyBar.tsx:33`, `packages/web/src/components/JobPanel.tsx:66`, `packages/web/src/components/SubagentRuns.tsx:56`, `packages/web/src/components/ResumeBar.tsx:33`, `packages/web/src/components/RoundLimitHint.tsx:36`, `packages/web/src/components/TurnProgressLine.tsx:41-43`, `packages/web/src/components/ContextMeter.tsx:34-41`
- **Current Issue:** 11 adjacent composer banners hardcode mismatched margins (`mx-4`/`mx-3`), radii (`rounded-lg`/`rounded-md`), borders (`border-line`/`border-line-soft`/`border-subtle-3`), backgrounds, and font sizes (`text-ui-sm`/`text-ui-md`); `ContextMeter` lacks `tabular-nums`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.3, §2.5` (consistent surface hierarchy & `4/8px` scale).
- **Concrete Upgrade Design:** Unify into a single `<ComposerBanner tone="neutral|info|warn|accent">` (`rounded-lg`, `border-line-soft`, `bg-panel`/`bg-subtle-2`, `px-3 py-2`, `text-ui-sm` `13px`, `6px` semantic dot / `2px` left rule) and add `tabular-nums` to `ContextMeter`.

### `UPG-CHAT-DESIGN-018` — 对话框与配置卡内部多层嵌套盒、简陋 Diff 槽线与紧促控件高度 (`ToolApprovalModal`, `ChangeDiffDialog`, `FileEditCard`, `FileRefPicker`, `WorkspaceDialog`, `MyTasksDialog`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` · Modals & Settings Sub-cards
- **Source Location:** `packages/web/src/components/ToolApprovalModal.tsx` (`L225-L306, L413-L451`), `packages/web/src/components/ChangeDiffDialog.tsx` (`L115-L143, L167-L196`), `packages/web/src/components/FileEditCard.tsx` (`L153, L170-L239, L331-L360`), `packages/web/src/components/FileRefPicker.tsx` (`L205-L250`), `packages/web/src/components/assistant/WorkspaceDialog.tsx` (`L130-L155`), `packages/web/src/components/MyTasksDialog.tsx` (`L110-L160`)
- **Current Issue:** 3-level nested boxes inside modals/cards with `12px`/`16px`-leading diff blocks; `ChangeDiffDialog` (`L136-L139`) lacks `1px` vertical gutter divider and `<440px` 1-gutter collapse; `WorkspaceDialog` (`L148`) & `FileRefPicker` (`L211`) inputs are `32px` tall (`h-8`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md §2.3` (2-level cap), `§3.5` (`.ui-diff` 2-gutter collapsing `<440px` via `@container` to 1-gutter hanging-indent), `§3.3` (`40–44px` inputs).
- **Concrete Upgrade Design:** Standardize diffs on `.ui-diff` (`border-r border-line-soft` gutter divider, `13px` mono `leading-5`, `@container <440px` 1-gutter collapse); flatten `FileEditCard` inner borders into `bg-subtle` + `divide-y divide-line-soft`; raise modal inputs (`WorkspaceDialog`, `FileRefPicker`) to `36–40px` (`44px` mobile) with unified `.ui-input` focus halo.


---

## 第六部分：分片 3（Shard 3）全量升级规范 — 模型与网关路由管理中心

# Milestone M1 — Shard 3 Audit Inventory: Model & Gateway Admin (`UPG-MODEL-*`)

**Scope:** `packages/web/src/components/ModelPage.tsx`, `packages/web/src/components/ModelTraceView.tsx`, `packages/web/src/components/ModelUsageView.tsx`, and all 29 non-test files in `packages/web/src/components/model/` (**32 / 32 files, 10,867 lines, 100% read end-to-end**)  
**Source Explorer Report:** `C:\Users\ADMIN\.gemini\antigravity\brain\5f6aba36-147d-41ec-b8d8-60df68f4f70d\scratch\explorer_s3_model\report.md`  
**Benchmark:** `taste_spec.md` (`D:\testprogram\taste-skill-main`, `tasteskill 2.5.1`) & `PROJECT.md § Interface Contracts`  
**Total Items:** **28** (`UI 标志`: 5, `动画效果`: 6, `选择选项`: 4, `老式按钮`: 5, `UI 设计`: 8)

---

## Category 1: UI 标志 (`UPG-MODEL-BADGE-001` .. `005`)

### `UPG-MODEL-BADGE-001` — Monochrome Letter-in-Circle `Avatar` Stand-Ins for Known AI Vendors & Tools
- **Category:** `UI 标志` (Secondary: `UI 设计`)
- **Module / Surface:** `packages/web` — Model & Gateway Admin (`Avatar` shim + 9 consumers)
- **Source Location:**
  - `packages/web/src/components/model/Avatar.tsx` (`Avatar` re-export shim, `L1-L5`)
  - `packages/web/src/components/Avatar.tsx` (`Avatar` color-circle branch, `L18-L75`)
  - `packages/web/src/components/ModelTraceView.tsx` (`ModelTraceView`, `L323, L379, L429`)
  - `packages/web/src/components/ModelUsageView.tsx` (`ModelUsageView`, `L291`)
  - `packages/web/src/components/model/SourceSetupPanel.tsx` (`SourceSetupPanel`, `L323, L561`)
  - `packages/web/src/components/model/ProviderList.tsx` (`ProviderList`, `L406`)
  - `packages/web/src/components/model/SubscriptionRow.tsx` (`SubscriptionRow`, `L118`)
  - `packages/web/src/components/model/DomesticCard.tsx` (`DomesticCard`, `L59`)
  - `packages/web/src/components/model/AgentPanel.tsx` (`AgentPanel`, `L334`)
  - `packages/web/src/components/model/ModelCatalogPanel.tsx` (`ModelCatalogPanel`, `L379`)
  - `packages/web/src/components/model/QuotaTrend.tsx` (`QuotaTrend`, `L115`)
- **Current Issue:** Known third-party AI vendors/agents (`Claude`, `ChatGPT/Codex`, `Copilot/GitHub`, `Gemini`, `DeepSeek`, `Qwen`, `Zhipu`, `Trae`, `WorkBuddy`, `Qoder`, `MiniMax`) render via `<Avatar name={...} />` as plain solid colored circles (`rounded-full`, `24–28px`, hashed into `--avatar-1..6`) containing a single uppercase letter (`label.slice(0, 1).toUpperCase()`, `L72`). `packages/web/src/components/model/Avatar.tsx` also exists solely as a legacy compat shim.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.1` ("Brand Marks & Logos", `icons.md:1-86`, `icons/icon.css:17-85`, `ui/base.css:190-204`) & `§ 5.2` (bans "monochrome letter-in-circle stand-ins for known tools").
- **Concrete Upgrade Design:**
  - Introduce `<ProviderBrandMark brand={id} size={28|32|40} />` resolving local full-color SVGs (`simple-icons` / `gilbarbara/logos` bundled locally—never CDN) for all known AI vendors/agents.
  - **Light & Dark Plates:** Mount SVGs inside protective `.ic-tile` plates (`border-radius: calc(var(--tile) * 0.28)` e.g. `8px` on `28px` / `11px` on `40px`, `1px` `--line` inset border): Light mode uses `color-mix(in oklab, #fff 72%, var(--bg))`; Dark mode uses `color-mix(in oklab, var(--ink) 94%, transparent)` light plate or `.ic-paper` inverted single-tone SVG so brand colors stay crisp against `#151517` cards.
  - **Fallback & Cleanup:** Unknown custom relays use `1.5px`-stroke Lucide `ServerIcon`/`PlugIcon` inside `.ic-tile` (or `.mark--initial` rounded-square `calc(var(--r-sm) * 0.75)` for user-named relays). Remove `packages/web/src/components/model/Avatar.tsx` shim.

### `UPG-MODEL-BADGE-002` — Ad-Hoc Pill Markup Competing with Unified `.ui-chip` & `6px` Status Dot Grammar
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` — Model & Gateway Admin (Chips, Plan Badges, Quota Badges)
- **Source Location:**
  - `packages/web/src/components/model/SubscriptionRow.tsx` (`L144-L150`)
  - `packages/web/src/components/model/ProviderList.tsx` (`L410-L443`)
  - `packages/web/src/components/model/ModelCatalogPanel.tsx` (`L412-L421`)
  - `packages/web/src/components/model/SourceSetupPanel.tsx` (`L342-L346`)
  - `packages/web/src/components/ModelTraceView.tsx` (`L201-L206, L347-L349, L444-L446, L469-L473`)
  - `packages/web/src/components/model/modelPageBits.tsx` (`PLAN_BADGE`, `L280-L283`; `AgentQuotaChip`, `L290-L297`)
  - `packages/web/src/components/model/quotaBadge.ts` (`QUOTA_BADGE`, `L8-L13`)
  - `packages/web/src/components/model/MergedQuotaStrip.tsx` (`L27-L35`)
  - `packages/web/src/components/model/DomesticCard.tsx` (`L63-L81`)
  - `packages/web/src/components/model/QuotaCards.tsx` (`L51-L53`)
- **Current Issue:** Competing badge styles coexist (`.ui-chip` vs hand-rolled `inline-flex h-5 rounded-full px-2 text-ui-xs`). `ModelTraceView:347` fills `"待命/回答中"` with solid `bg-accent text-accent-on` even when idle (`待命`), consuming accent budget; `QuotaCards:51` separates the `6px` dot from its `.ui-chip` (`L53`); `text-ui-xs` (`12px`) violates the `13px` label floor.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.1` (`.ui-chip`, `.ui-chip--accent`, `.ui-chip--live`, `ui/base.css:126-141`), `§ 2.2` (<3% accent budget), `§ 2.4` (`13px` label floor).
- **Concrete Upgrade Design:**
  - Standardize `.ui-chip` to `height: 22px`, `padding: 0 8px`, `border-radius: 6px` (`--u-r3`), `font-size: 13px`, `font-weight: 500`, `background: var(--u-fill)`, `color: var(--u-muted)`, `box-shadow: inset 0 0 0 1px var(--u-line)` (Light & Dark via CSS tokens).
  - Embed a `6px` status dot (`::before` at `0.55` opacity) for semantic chips (`在用`, `已停用`, `已禁用`, `已过期`, quota tone); apply `.ui-chip--accent` (`13%` accent tint + `22%` inset ring) **only** to active states (`"回答中"`, `"在用"`, `"Coding Plan"`), keeping idle `"待命"` / `"普通地址"` in quiet ink chip styling.
  - Use `.ui-chip--live` (`opacity: 1 <-> 0.35` over `1.6s`, paused when `paused || reduced-motion`) solely for active live requests in `ModelTraceView`.

### `UPG-MODEL-BADGE-003` — Raw Chinese Glyph `"鸣"` in Bordered Circle as Central Hub Mark
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` — `ModelTraceView`
- **Source Location:** `packages/web/src/components/ModelTraceView.tsx` (`ModelTraceView` center hub card, `L332-L350`)
- **Current Issue:** Central Heming router node renders a `32x32px` circle (`bg-subtle-3` + `rta-live-dot border-info`) containing a plain character `<span className="relative text-ui-md font-semibold">鸣</span>` (`L344`) instead of a crafted brand/agent emblem.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.1` (`.ui-agent` `24x24px` ink disc with 4-point spark; `.mark[data-mark]` geometric SVG mask mark, `system.css:648-664`, `ui/base.css:169-180`).
- **Concrete Upgrade Design:** Replace `"鸣"` character circle with Heming's vector 4-point spark / geometric seal mark (`28x28px` `.ui-agent` ink disc `#111` light / `#eaeaea` dark with inverted `--bg` masked SVG spark, surrounded by a `1.5px` `--info` progress/pulse ring only while `stats.live > 0 && !paused`; static under `prefers-reduced-motion: reduce`).

### `UPG-MODEL-BADGE-004` — Color-Only / Unanchored Status Text for Dirty State, Console State & Connectivity Verdicts
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` — Model & Gateway Admin (`AgentPanel`, `ProviderList`, `ConsolePanel`, `modelPageBits`, `useModelPage`)
- **Source Location:**
  - `packages/web/src/components/model/AgentPanel.tsx` (`L287-L294, L420-L422, L505-L507`)
  - `packages/web/src/components/model/ProviderList.tsx` (`L468-L483`)
  - `packages/web/src/components/model/ConsolePanel.tsx` (`L115-L120`)
  - `packages/web/src/components/model/modelPageBits.tsx` (`RANK_TONE`, `L320-L324`)
  - `packages/web/src/components/model/useModelPage.ts` (`testProvider`, `L1725-L1739`)
- **Current Issue:** Unsaved visibility edits (`" · 改过没保存"`, `AgentPanel:421`), console run status (`"进行中…" / "已完成" / "失败"`, `ConsolePanel:118`), and provider test results (`"通过 · 1.2 秒" / "连不上"`, `ProviderList:472-L481`) communicate status solely through text color (`text-warn`, `text-success`, `text-danger`, `text-muted`) without `.ic-state` `6px` status dots, `.ui-spin` runners, or check/alert icons.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.1` (`.ic-state`, `.ui-pipe__ico`, `icons/icon.css:115-118`, `ui/pipeline-board/fragment.css:49-77`) & `§ 4.2` (non-color-only state cues).
- **Concrete Upgrade Design:**
  - Render `"改过没保存"` as a `.ui-chip--warn` pill with `6px` dot beside the disclosure summary.
  - Prefix `ConsolePanel` status and `ProviderList` `testState` lines with `.ic-state` (`12px` `.ui-spin` when `"running"`, `CheckIcon` `#2f9e5b` when `"ok"`/`"done"`, `AlertIcon` `--danger` when `"bad"`/`"error"`).

### `UPG-MODEL-BADGE-005` — Raw Text Arrows (`"←"`, `"→"`) & Em-Dash Sentinel (`"—"`)
- **Category:** `UI 标志`
- **Module / Surface:** `packages/web` — `ProviderList`, `useModelPage`
- **Source Location:**
  - `packages/web/src/components/model/ProviderList.tsx` (`L456, L465`)
  - `packages/web/src/components/model/useModelPage.ts` (`agentIsDefault`, `L1801-L1804`)
- **Current Issue:** `ProviderList:456` writes `"备用 {row.fallback.join(" → ")}"` and `L465` writes `"← {row.usedBy.join("、")}"` using plain text Unicode glyphs at `11–12px` (`ui-caption`), which render inconsistently across fonts and blur hierarchy.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.1` (`@iconify-json/lucide` `16px` `1.5px`-stroke UI glyphs, `icons.md:17,55`) & `§ 2.4` (`13px` label floor).
- **Concrete Upgrade Design:** Replace `"←"` and `"→"` text arrows with crisp `14px` `1.5px`-stroke Lucide glyphs (`ArrowRightIcon` / `CornerDownRightIcon`) paired with `13px` `.ui-chip` path pills for fallback chains and consuming agents.

---

## Category 2: 动画效果 (`UPG-MODEL-MOTION-001` .. `006`)

### `UPG-MODEL-MOTION-001` — Unpaused Continuous SVG `<animateMotion>` & `.rta-flow` Loops in `ModelTraceView`
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` — `ModelTraceView` (`packages/web/src/index.css` `.rta-flow`, `.rta-live-dot`)
- **Source Location:**
  - `packages/web/src/components/ModelTraceView.tsx` (`L76, L201-L206, L228-L230, L276-L307, L340-L343`)
  - `packages/web/src/index.css` (`@keyframes rta-flow`, `.rta-flow`, `@keyframes rta-live`, `.rta-live-dot`, `L1133-L1152, L1270-L1280`)
- **Current Issue:** Live trace edges simultaneously run CSS `.rta-flow` (`stroke-dashoffset: -22` linear infinite) and SVG SMIL `<animateMotion dur="1.6s" repeatCount="indefinite">` (`L301-L305`), while dots blink via `.rta-live-dot`. Clicking `"暂停"` (`L228`) only pauses `fetchTrace` polling—it does **not** stop `.rta-flow`, `<animateMotion>`, or hub `.rta-live-dot` (`L276` & `L299` only check `!reducedMotion`), leaving continuous loops running >5s with no pause control on mobile or paused state.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.2` ("Card Visual Loops & Pause Disc": cycle bounded `2.5s–4s`, anything moving `>5s` gets a `32px` `.loop-pause`/`.ui-pause` disc with `44px` hit target, auto-freeze on `<640px` phones; `motion.md:128-184`, `cards.md:226-270`, `ui/base.css:234-262`).
- **Concrete Upgrade Design:**
  - Gate `.rta-flow`, `<animateMotion>`, and `.rta-live-dot` behind `!paused && !reducedMotion && !isMobile` (`<640px` auto-freezes to clean static finished state).
  - Replace the `"暂停/继续"` text ghost button with a solid `32px` `.ui-pause` disc (`44px` invisible hit target via `inset: -6px`, `aria-pressed={paused}`, `aria-label="暂停实时动画"`) toggling both polling and SVG/CSS loop playback.
  - Set pulse cadence to `--m-cycle: 3.2s` (`2.4s–3.2s` range), keeping `.rta-flow` `linear` only while active requests are in flight.

### `UPG-MODEL-MOTION-002` — Generic `animate-pulse` Slab Skeletons in `BackupPanel` & `CloudSyncCard`
- **Category:** `动画效果` (Secondary: `UI 设计`)
- **Module / Surface:** `packages/web` — `BackupPanel`, `CloudSyncCard`
- **Source Location:**
  - `packages/web/src/components/model/BackupPanel.tsx` (`L152-L157`)
  - `packages/web/src/components/model/CloudSyncCard.tsx` (`L186-L188`)
- **Current Issue:** `BackupPanel:155` renders `<div className="h-12 animate-pulse rounded-xl bg-subtle-3" />` and `CloudSyncCard:187` renders `<div className="mt-2 h-10 animate-pulse rounded-xl bg-subtle-3" />`—generic pulsing slabs that mismatch loaded DOM structure and cause layout jump.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.2` ("Loading & Async Feedback": shape-matched structural placeholders, zero generic pulsing blobs; `motion.md:150,176`, `ui/base.css:227-232`).
- **Concrete Upgrade Design:** Replace `animate-pulse` blocks with shape-matched `.ui-skeleton` rows (`BackupPanel`: 2 hairline-separated rows matching `py-2` file name + metadata line + right action slot; `CloudSyncCard`: status line + `40px` control bar) with `1.8s` shimmer disabled under `prefers-reduced-motion: reduce`.

### `UPG-MODEL-MOTION-003` — Abrupt Unanimated `<details>` Panel Snap Across 17+ Disclosures
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` — Model & Gateway Admin (`GlobalModelSettings`, `ImageModelSettings`, `SearchProviderSettings`, `SubscriptionRow`, `AgentPanel`, `MorePanel`, `RoutingPanel`, `ModelCatalogPanel`, `ProviderList`)
- **Source Location:**
  - `packages/web/src/components/model/GlobalModelSettings.tsx` (`L60-L64`)
  - `packages/web/src/components/model/ImageModelSettings.tsx` (`L83-L87`)
  - `packages/web/src/components/model/SearchProviderSettings.tsx` (`L57-L61`)
  - `packages/web/src/components/model/SubscriptionRow.tsx` (`L171-L176`)
  - `packages/web/src/components/model/AgentPanel.tsx` (`L416-L423`)
  - `packages/web/src/components/model/MorePanel.tsx` (`L261-L264, L338, L413, L439, L490`)
  - `packages/web/src/components/model/RoutingPanel.tsx` (`L261-L262`)
  - `packages/web/src/components/model/ModelCatalogPanel.tsx` (`L616-L620`)
  - `packages/web/src/components/model/ProviderList.tsx` (`L749-L760, L868, L930, L987, L1045`)
- **Current Issue:** `ui-disclosure` only animates `.ui-disclosure-chevron` (`rotate(90deg)` in `packages/web/src/index.css:472-477`); the revealed body snaps open instantaneously with zero `opacity`/`transform` settle.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.2` (`--m-panel: 200ms`, `--m-close: 120ms`, `--m-ease: cubic-bezier(.2, .8, .2, 1)`, property whitelist: `transform` & `opacity` only—no `height`/`max-height`/`padding` animation, `motion.md:51-62,234`).
- **Concrete Upgrade Design:** Animate disclosure content wrapper on open with `opacity: 0 -> 1` and `transform: translateY(-4px) -> translateY(0)` over `200ms cubic-bezier(.2, .8, .2, 1)` (zero `height`/`padding` animation), and under `prefers-reduced-motion: reduce` snap transform and transition opacity only (`120ms`).

### `UPG-MODEL-MOTION-004` — Full-Tree Remount Entrance (`key={tab}` + `300ms rta-enter`) & Polled Node Re-Entry Flicker
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` — `ModelPage`, `ModelTraceView`, Inline Editors/Alerts
- **Source Location:**
  - `packages/web/src/components/ModelPage.tsx` (`L120, L138-L143, L184`)
  - `packages/web/src/components/ModelTraceView.tsx` (`L317, L365`)
  - `packages/web/src/components/model/SourceSetupPanel.tsx` (`L338`)
  - `packages/web/src/components/model/ProviderList.tsx` (`L290, L532`)
  - `packages/web/src/components/model/AgentPanel.tsx` (`L538`)
  - `packages/web/src/components/model/BackupPanel.tsx` (`L185`)
  - `packages/web/src/components/model/ConsolePanel.tsx` (`L113`)
- **Current Issue:** (1) `ModelPage:138` puts `key={tab}` + `className="rta-enter"` (`300ms`) on the entire `<div role="tabpanel">`, forcing full DOM unmount/remount on every tab switch; (2) `ModelTraceView:317,365` attaches `rta-enter` to dynamically mapped `agents`/`accounts` `<button>`s during 2.5s live polling; (3) inline trays reuse `300ms` `.rta-enter` instead of `200ms` `--m-panel`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.2` (`--m-panel: 200ms`, `--m-slide: 240ms --m-ease-io`, `motion.md:51-58`) & `§ 3.3` (`.m-tab-ind` FLIP sliding tab indicator).
- **Concrete Upgrade Design:**
  - Replace `key={tab}` whole-panel remount with FLIP tab indicator (`240ms cubic-bezier(.65, 0, .35, 1)`) and crisp `150ms` opacity cross-fade.
  - Introduce `.ui-panel-enter` (`200ms cubic-bezier(.2, .8, .2, 1)`, `opacity: 0->1` + `translateY(6px)->0`) for inline editors/alerts, and remove `rta-enter` from polled `ModelTraceView` nodes.

### `UPG-MODEL-MOTION-005` — Un-Gated Hover Lift on Touch, Missing Tactile Press, and Instantaneous Progress Bar Jumps
- **Category:** `动画效果`
- **Module / Surface:** `packages/web` — Interactive Cards (`SourceSetupPanel`, `DomesticCard`, `ModelTraceView`) & Progress/Quota Bars (`WindowBar`, `ModelUsageView`)
- **Source Location:**
  - `packages/web/src/components/model/SourceSetupPanel.tsx` (`L312, L555`)
  - `packages/web/src/components/model/DomesticCard.tsx` (`L54`)
  - `packages/web/src/components/ModelTraceView.tsx` (`L317, L365`)
  - `packages/web/src/components/model/WindowBar.tsx` (`L59`)
  - `packages/web/src/components/ModelUsageView.tsx` (`L226-L234, L301-L305`)
  - `packages/web/src/index.css` (`.ui-card-interactive`, `L399-L409`)
- **Current Issue:** `.ui-card-interactive` is not scoped inside `@media (hover: hover) and (pointer: fine)` (leaving sticky hover lift on touch), lifts only `-1px` symmetrically, and has zero `:active` press (`translateY(1px) scale(.985)`). Meanwhile `WindowBar:59` and `ModelUsageView:304` mutate `width: ${percent}%` without smooth `scaleX` transition.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.2` ("Layer 3: Hover & Micro-Interactions": `@media (hover: hover) and (pointer: fine)`, `-2px` lift `180ms` in / `120ms` out, `90ms` `:active` sink, `motion.md:66-86`, `motion.css:33-185`).
- **Concrete Upgrade Design:**
  - Wrap `.ui-card-interactive:hover` in `@media (hover: hover) and (pointer: fine)` with `transform: translateY(-2px)` (`180ms` in / `120ms` out, `--m-ease`) and hover-only soft shadow (`0 14px 32px -18px ...`); add `:active` `transform: translateY(1px) scale(.985)` (`90ms`).
  - Animate `WindowBar` and `ModelUsageView` breakdown bars via `transform: scaleX(var(--ratio))` (`transform-origin: left`, `400ms cubic-bezier(.22, 1, .36, 1)`), zero layout `width` animation (`transition: none` under `prefers-reduced-motion: reduce`).

### `UPG-MODEL-MOTION-006` — Missing Fixed-Width Async State Machine (`.ui-spin` -> `is-done`) on CLI Save/Test Buttons
- **Category:** `动画效果` (Secondary: `老式按钮`)
- **Module / Surface:** `packages/web` — `ModelCatalogPanel`, `ProviderList`, `SourceSetupPanel`, `GlobalModelSettings`, `ImageModelSettings`, `SearchProviderSettings`, `useModelPage`
- **Source Location:**
  - `packages/web/src/components/model/ModelCatalogPanel.tsx` (`L423-L432, L556-L588`)
  - `packages/web/src/components/model/ProviderList.tsx` (`L494-L502, L564-L575, L847-L863`)
  - `packages/web/src/components/model/SourceSetupPanel.tsx` (`L405-L413`)
  - `packages/web/src/components/model/GlobalModelSettings.tsx` (`L87-L99, L128-L146, L160-L171`)
  - `packages/web/src/components/model/ImageModelSettings.tsx` (`L171-L179`)
  - `packages/web/src/components/model/SearchProviderSettings.tsx` (`L70-L135`)
  - `packages/web/src/components/model/useModelPage.ts` (`L1604-L1648, L1725-L1766`)
- **Current Issue:** Async buttons swap label strings (`"保存"` -> `"保存中…"`, `"测试"` -> `"测试中…"`), causing horizontal width jitter in toolbars, or display no inline busy/saved feedback at all (`SourceSetupPanel`, `SearchProviderSettings`, `ProviderList` `"保存请求设置"`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.2` & `§ 3.4` (`.ui-spin` `12x12px` `700ms`, `.ui-diff__apply` state machine: `is-wait` fades label to `opacity: 0` with centered spinner -> `is-done` green `Applied` state with zero layout shift; `ui/diff-review/fragment.css:116-152`).
- **Concrete Upgrade Design:** Standardize `Button` `busy` / `done` states to preserve button width (`label` `opacity: 0` over centered `12px` `.ui-spin` `700ms linear infinite`, transitioning cleanly to a `1.2s` `"已保存"` `CheckIcon` confirmation state before returning to idle; static label under `prefers-reduced-motion: reduce`).

---

## Category 3: 选择选项 (`UPG-MODEL-SELECT-001` .. `004`)

### `UPG-MODEL-SELECT-001` — 32+ Native Unstyled OS `<select>` Controls Across 12 Model & Gateway Admin Files
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` — Model & Gateway Admin (12 components)
- **Source Location (All 32+ `<select>` instances verified):**
  1. `packages/web/src/components/model/ProviderList.tsx`: `L579-L590` (`providerForm.routing`), `L775-L796` (`HEADER_PRESETS`), `L835-L843` (`providerForm.errors`), `L881-L893` (`SOURCE_TUNE_FIELDS`), `L943-L955` (`SOURCE_MODELS_FIELDS`), `L1000-L1012` (`SOURCE_PROFILE_FIELDS`), `L1056-L1068` (`SOURCE_WIRE_FIELDS` — 3 selects: `userAgent`, `search`, `compaction`).
  2. `packages/web/src/components/model/QuotaReminder.tsx`: `L77-L90` (`usageAlert`), `L94-L107` (`resetReminder`), `L111-L124` (`balanceAlert`), `L130-L143` (`resetLead`).
  3. `packages/web/src/components/model/SearchProviderSettings.tsx`: `L70-L87` (`searcher`), `L95-L111` (`searchFirst`), `L119-L135` (`searcherEffort`).
  4. `packages/web/src/components/model/ImageModelSettings.tsx`: `L92-L109` (`vision`), `L114-L130` (`visionEffort`), `L140-L156` (`imageGen`).
  5. `packages/web/src/components/model/ModelCatalogPanel.tsx`: `L334-L346` (`provider` filter), `L511-L523` (`draft.api`), `L528-L541` (`draft.tier`).
  6. `packages/web/src/components/model/AgentPanel.tsx`: `L298-L319` (`bulkModel` w/ `<optgroup>`), `L350-L373` (`agent` model w/ `<optgroup>` + `AGENT_CUSTOM`).
  7. `packages/web/src/components/model/CloudSyncCard.tsx`: `L198-L211` (`cloud-sync-auto`), `L269-L282` (`cloud-sync-kind`).
  8. `packages/web/src/components/model/GlobalModelSettings.tsx`: `L73-L86` (`suffixMode`), `L108-L120` (`compactMode`).
  9. `packages/web/src/components/model/RoutingPanel.tsx`: `L278-L288` (`groupForm.routing`), `L386-L400` (`GROUP_SETTING_FIELDS`).
  10. `packages/web/src/components/model/SubscriptionRow.tsx`: `L182-L195` (`autoReset`), `L203-L216` (`cap`).
  11. `packages/web/src/components/model/MorePanel.tsx`: `L500-L510` (`proxyMode`).
  12. `packages/web/src/components/model/QuotaTrendCard.tsx`: `L58-L69` (`TREND_DAY_CHOICES`).
  *(Supporting labels in `packages/web/src/components/model/modelPageBits.tsx`, `L269, L305-L317, L326-L338`.)*
- **Current Issue:** Every dropdown is a raw `<select className="ui-input ...">` (`h-8` `32px` tall, `12px` text, browser-default chevron and native OS popup menu), bypassing Light/Dark Editorial Ink surface tokens, clipping verbose options, lacking search across grouped models in `AgentPanel`, and forcing a `__custom__` sentinel option (`AgentPanel:372`).
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.3` ("Selects & Form Fields" `44px` height, `16px` font, `0s` focus ring `0 0 0 1px var(--action), 0 0 0 4px 20% --action`; "Search Pickers / Comboboxes" `.cx-search` with `40px` option rows & mono `.cx-search__kind` tags; "Segmented Controls" `.ui-slider__seg`; `system.css:1240-1244`, `motion.css:187-197`, `components/fx-search/component.css:1-38`, `ui/slider/fragment.css:23-25`).
- **Concrete Upgrade Design:**
  - **Tier A — Searchable Model Combobox (`AgentPanel`, `ImageModelSettings` vision/imageGen, `SearchProviderSettings` searcher):** Custom `.cx-search`-aligned Combobox (`40–44px` trigger, `--panel` popover `8px` below trigger with `1px --line-strong` border and `--shadow-overlay`, live keyword filter, `40px` option rows showing provider brand mark + display name + mono model ID + capability tag, keyboard `↑/↓/Enter/Esc`, built-in `"使用自定义模型 ID…"` inline footer input).
  - **Tier B — Editorial Custom Select (`ProviderList`, `QuotaReminder`, `ModelCatalogPanel`, `RoutingPanel`, `SubscriptionRow`, `GlobalModelSettings`, `CloudSyncCard` auto-interval):** Custom ARIA `role="combobox"` + `role="listbox"` popover (`40–44px` trigger, `14px` desktop / `16px` mobile font, Lucide `ChevronIcon` rotating `180°` in `150ms`, `200ms --m-panel` open / `120ms` close, instant `0s` focus halo, rich 2-line option rows).
  - **Tier C — Inline Segmented Control (`.ui-segment-group` / `.ui-slider__seg`) for 2–4 option enums:** Convert `QuotaTrendCard` (`7天 | 14天 | 30天`), `CloudSyncCard` kind (`WebDAV | S3 桶 | GitHub 仓库`), `MorePanel` proxy (`跟随系统 | 直连 | 自定义`), `ProviderList` error mode (`默认 | 统一处理 | 原样透传`), and `GlobalModelSettings` suffix/compact modes to tactile segmented pills (`32–36px`, `13px/500`, FLIP sliding indicator; instant snap under `prefers-reduced-motion: reduce`).

### `UPG-MODEL-SELECT-002` — 7 Native OS `<input type="checkbox">` Controls (2 Missing `accent-brand`)
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` — `ModelUsageView`, `BackupPanel`, `AgentPanel`, `ModelCatalogPanel`, `MorePanel`
- **Source Location:**
  - `packages/web/src/components/ModelUsageView.tsx` (`L324-L330` — `onlyProblems`)
  - `packages/web/src/components/model/BackupPanel.tsx` (`L129-L138` — `backupParts`, `L195-L203` — `restoreParts`)
  - `packages/web/src/components/model/AgentPanel.tsx` (`L431-L447` — `visibleOptionsOf`, `L454-L466` — `pickedOnly`)
  - `packages/web/src/components/model/ModelCatalogPanel.tsx` (`L545-L552` — `draft.vision`, missing `accent-brand`)
  - `packages/web/src/components/model/MorePanel.tsx` (`L351-L355` — `gatewayKeyForm.readOnly`, missing `accent-brand`)
- **Current Issue:** All 7 checkbox usages render native `13x13px` OS `<input type="checkbox">` elements; two (`ModelCatalogPanel:545`, `MorePanel:351`) omit even `accent-brand`, falling back to default OS blue.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.3` (`.m-check` `20x20px`, `6px` radius, `1px` `48% ink` border, animated CSS checkmark `scale(.7)->1` in `160ms --m-ease`; `.m-switch` `40x24px` pill with `18x18px` knob stretching `scaleX(1.22)` on `:active`, `motion.css:198-232`).
- **Concrete Upgrade Design:**
  - Multi-option checklists (`BackupPanel` parts, `AgentPanel` visible sources): replace with shared `<Checkbox>` (`.m-check`: `20x20px`, `6px` radius, `44px` label hit area, `var(--action)` checked fill, drawn `-45deg` checkmark scaling in `160ms`, instant at `scale(1)` under `prefers-reduced-motion: reduce`).
  - Boolean toggles (`onlyProblems`, `readOnly`, `draft.vision`, `pickedOnly`): upgrade to shared `<Switch>` (`.m-switch`: `40x24px` pill, `>= 3.3:1` off-track contrast, `18x18px` knob sliding `16px` in `180ms --m-ease` with `90ms` `:active` stretch).

### `UPG-MODEL-SELECT-003` — Four Divergent Filter, Segment & In-Page Anchor Selection Patterns
- **Category:** `选择选项` (Secondary: `UI 设计`)
- **Module / Surface:** `packages/web` — `AccountFilterRow`, `ModelTraceView`, `ModelUsageView`, `SourceSetupPanel`, `RunPanel`
- **Source Location:**
  - `packages/web/src/components/model/AccountFilterRow.tsx` (`L28-L45`)
  - `packages/web/src/components/ModelTraceView.tsx` (`L217-L227`)
  - `packages/web/src/components/ModelUsageView.tsx` (`L116-L128, L198-L210, L272-L284`)
  - `packages/web/src/components/model/SourceSetupPanel.tsx` (`L273-L286, L360-L376`)
  - `packages/web/src/components/model/RunPanel.tsx` (`L268-L279`)
- **Current Issue:** (1) `AccountFilterRow:34-43` uses `<Button variant={selected ? "primary" : "ghost"}>` for status filtering whereas `ModelTraceView:218-226` uses `.ui-filter-chip`; (2) `SourceSetupPanel:275-284` renders jump-anchors as `<Button size="sm" variant="ghost">` (`28px`) whereas `RunPanel:270-277` renders hand-rolled `rounded-full border px-2 py-0.5 text-ui-xs` (`~22px`); (3) `ModelUsageView:204,278` overrides `.ui-segment` with `px-2.5 py-0.5 text-ui-xs`, shrinking below `32px` and `13px`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.3` (`.tabs` with `.m-tab-ind` FLIP indicator `240ms --m-ease-io`, `.cx-tabs`, `.ui-slider__seg`, `motion.js:56-94`, `ui/slider/fragment.css:23-25`), `§ 4.2` (`>=44x44px` mobile / `>=32px` desktop hit targets).
- **Concrete Upgrade Design:** Standardize `AccountFilterRow` and `ModelTraceView` on `.ui-filter-chip` (`min-h-8` desktop / `44px` mobile, `13px/500`, `tabular-nums` count badge); remove `px-2.5 py-0.5 text-ui-xs` overrides from `ModelUsageView` (`L204, L278`) and add FLIP sliding pill motion (`240ms --m-ease-io`); unify `SourceSetupPanel` & `RunPanel` anchor navs into a shared `<AnchorRail>` (`min-h-8`, `13px/500`, `IntersectionObserver` active highlight).

### `UPG-MODEL-SELECT-004` — Raw Comma-Separated Model ID & Effort String Inputs Without Picker Assistance
- **Category:** `选择选项`
- **Module / Surface:** `packages/web` — `RoutingPanel`, `ProviderList`, `ModelCatalogPanel`
- **Source Location:**
  - `packages/web/src/components/model/RoutingPanel.tsx` (`groupForm.models`, `L270-L275`; `ruleForm.use`, `L451-L456`)
  - `packages/web/src/components/model/ProviderList.tsx` (`custom.models`, `L328-L334`; `providerForm.fallback`, `L708-L713`)
  - `packages/web/src/components/model/ModelCatalogPanel.tsx` (`draft.efforts`, `L477-L483`)
- **Current Issue:** Users must memorize and hand-type `provider/model1,provider/model2` into plain text fields even though `modelRows` is already fetched in `useModelPage`.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.3` (`.cx-search` multi-option picker & token chips, `components/fx-search/component.css:1-38`).
- **Concrete Upgrade Design:** Pair `groupForm.models`, `ruleForm.use`, and `providerForm.fallback` with an autocomplete/token-chip picker backed by `modelRows`, retaining free-text fallback for custom/unlisted IDs.

---

## Category 4: 老式按钮 (`UPG-MODEL-BUTTON-001` .. `005`)

### `UPG-MODEL-BUTTON-001` — Raw `"×"` Text Remove Button Inside `ProviderList` Model Chips
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` — `ProviderList`
- **Source Location:** `packages/web/src/components/model/ProviderList.tsx` (`L650-L664`)
- **Current Issue:** Exposed-model pills render `<button type="button" className="text-muted hover:text-danger disabled:opacity-40" aria-label={...}>×</button>`—a raw Unicode `"×"` text button (`~12x16px` hit target, zero padding/hit-area expansion, no hover surface, no press feedback).
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.1` (Lucide `1.5px` stroke) & `§ 3.4` (`44x44px` touch target / `.ui-hit`, tactile press, `system.md:199-208`).
- **Concrete Upgrade Design:** Replace `"×"` with a `12px` Lucide `XIcon` (`stroke-width: 1.75`) inside a `22px` circular button with `.ui-hit` (`32px` desktop / `44px` touch target), `hover:bg-danger-soft hover:text-danger`, and `90ms` `:active` `scale(.95)` (`none` under `prefers-reduced-motion: reduce`).

### `UPG-MODEL-BUTTON-002` — Raw `<button className="ui-btn ...">` & Unpadded Underline/Row Buttons Bypassing Primitives
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` — `ModelCatalogPanel`, `ModelTraceView`
- **Source Location:**
  - `packages/web/src/components/model/ModelCatalogPanel.tsx` (`L317-L324` raw `<button className="ui-btn ui-btn-ghost">`, `L364-L373` raw `<button className="ml-1 underline underline-offset-2">`)
  - `packages/web/src/components/ModelTraceView.tsx` (`L462-L468` `-mx-1 flex w-full ... px-1 py-1`)
- **Current Issue:** `ModelCatalogPanel:317` omits `<Button>` and `ui-btn-md`/`ui-btn-sm`, causing height mismatch next to `TextField`; `L364` uses a bare `underline` `<button>` without `.ui-link` `32px` hit area; `ModelTraceView:464` uses an unstandardized `py-1` button row.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.4` (One strict unified button & link system, `system.css:419-481`, `system.md:94-102`).
- **Concrete Upgrade Design:** Replace `L317` with `<Button size="md" variant="ghost">`, replace `L364` with `.ui-link` (`min-h-8` + `150ms` underline draw), and convert `ModelTraceView:462-468` to `.ui-list-row` (`min-h-12`).

### `UPG-MODEL-BUTTON-003` — Undersized `28–32px` Legacy `.ui-btn` Geometry, Missing Tactile Lift/Press, and `mt-5` Alignment Hacks
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` — All action buttons across Shard 3 (`ModelPage`, `ModelTraceView`, `ModelUsageView`, `SourceSetupPanel`, `ProviderList`, `AgentPanel`, `RoutingPanel`, `MorePanel`, `ModelCatalogPanel`, `BackupPanel`, `CloudSyncCard`, `ConsolePanel`, `SubscriptionRow`, `QuotaTrendCard`, `GlobalModelSettings`, `ImageModelSettings`)
- **Source Location:**
  - `packages/web/src/index.css` (`.ui-btn`, `.ui-btn-sm`, `.ui-btn-md`, `.ui-btn-primary`, `.ui-btn-ghost`, `.ui-btn-danger`, `L783-L832`)
  - Brittle `mt-5` alignment hacks: `packages/web/src/components/model/SourceSetupPanel.tsx:408`, `ProviderList.tsx:566,684`, `packages/web/src/components/model/MorePanel.tsx:454`
  - Representative Shard 3 button rows: `ModelPage.tsx:73,130,156,163,195`; `ProviderList.tsx:266,275,341,349,485-529,606-638,715-746,811,847,913,970,1032,1080`; `AgentPanel.tsx:278,320,385,398,471-504,551-571`; `RoutingPanel.tsx:292-344,354-368,417-435,483-505`
- **Current Issue:** `.ui-btn` uses `h-7` (`28px`) for `sm` and `h-8` (`32px`) for `md`, animates only `transition-colors` (zero `-1px` hover lift, zero `translateY(1px) scale(.985)` `:active` press), relies on `opacity: 0.88` on primary hover and `filter: brightness(0.92)` on danger hover instead of OKLCH `color-mix`, and forces form buttons to hardcode `mt-5` to align with neighboring `<TextField>` inputs.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.4` (`--btn-h: 44px`, `--btn-h-sm: 36px` (`44px` on `<640px`), `color-mix` hover `150ms` in / `120ms` out, `translateY(-1px)` hover, `translateY(1px) scale(.985)` `90ms` press, `0s` `2px solid --action` focus outline, `system.css:419-492`, `motion.css:34-75`).
- **Concrete Upgrade Design:**
  - Upgrade `.ui-btn-sm` -> `36px` (`44px` `<640px`), `.ui-btn-md` -> `40–44px` (`14–16px` font weight `500`), matching upgraded `.ui-input` height (`40–44px`).
  - Replace `opacity: 0.88` / `brightness(0.92)` with `color-mix(in oklab, var(--heming-accent) 85%, var(--ink))` (Light & Dark safe), `-1px` fine-pointer hover lift (`150ms` in / `120ms` out), and `90ms` `:active` `translateY(1px) scale(.985)` (zero transform under `prefers-reduced-motion: reduce`).
  - Eliminate `mt-5` hacks by placing inline `Field + Action` pairs in `items-end` flex/grid rows.

### `UPG-MODEL-BUTTON-004` — Overcrowded Action Rows (3–5 Competing Buttons + Mixed Inputs on One Line)
- **Category:** `老式按钮` (Secondary: `UI 设计`)
- **Module / Surface:** `packages/web` — `ProviderList`, `ModelCatalogPanel`, `RoutingPanel`, `MorePanel`
- **Source Location:**
  - `packages/web/src/components/model/ProviderList.tsx` (`L485-L529` 4 inline buttons per row; `L604-L638` 4 consecutive ghost buttons)
  - `packages/web/src/components/model/ModelCatalogPanel.tsx` (`L422-L450` 3 ghost buttons per row; `L556-L604` 5 buttons spanning primary + 2x ghost + danger + ghost)
  - `packages/web/src/components/model/RoutingPanel.tsx` (`L291-L345` primary + ghost + TextField + ghost + danger in one flex row)
  - `packages/web/src/components/model/MorePanel.tsx` (`L298-L335` 3 buttons; `L371-L410` ghost + TextField + ghost + danger)
- **Current Issue:** Single rows mix create, inspect, and destructive actions (`RoutingPanel:291-345`, `MorePanel:371-410`), and list rows pack 3–4 adjacent buttons (`ProviderList:485-529`, `ModelCatalogPanel:422-450`), causing wrapping clutter and blurred button hierarchy.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.4` ("Max 2 buttons in `.btn-row`" — 1 primary + 1 secondary pair, `copy.md:46-56`, `sections.md:49-51`).
- **Concrete Upgrade Design:** Separate "Add/Save" (`primary` + `ghost` pair) from "Manage Existing Target" (`TextField` + inspect/danger row); collapse secondary provider/model row actions (`启用/停用`, `按 Codex/Claude Code 测试`, `删除`) into a clean overflow menu (`MoreHorizontal` `44px` hit target) leaving at most 2 visible primary/secondary row controls (`测试`, `高级/编辑`).

### `UPG-MODEL-BUTTON-005` — Destructive Action (`"移除"`) Disguised as Muted `.ui-link` & Static Retry Links
- **Category:** `老式按钮`
- **Module / Surface:** `packages/web` — `SubscriptionRow`, `ProviderList`, `SourceSetupPanel`, `AgentPanel`
- **Source Location:**
  - `packages/web/src/components/model/SubscriptionRow.tsx` (`L223-L228` `"改名"` & `"移除"`)
  - `packages/web/src/components/model/ProviderList.tsx` (`L1107-L1114, L1128-L1135`)
  - `packages/web/src/components/model/SourceSetupPanel.tsx` (`L513-L520, L534-L540, L662-L669`)
  - `packages/web/src/components/model/AgentPanel.tsx` (`L521-L528`)
- **Current Issue:** In `SubscriptionRow:226`, destructive `"移除"` (forgetting an account) uses the same muted `.ui-link` styling as `"改名"` with zero destructive visual cue, and `.ui-link` lacks the smooth underline draw.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.2` (`1px` `background-size` underline draw `150ms` in / `120ms` out, `motion.css:76-88`) & `§ 3.4` (semantic danger styling).
- **Concrete Upgrade Design:** Upgrade `.ui-link` with `150ms` left-to-right `1px` underline draw, give `"移除"` a dedicated `.ui-link-danger` (`text-danger hover:bg-danger-soft`) treatment, and pair `"重新读一次"` / `"重新检测"` links with `14px` `RefreshIcon`.

---

## Category 5: UI 设计 (`UPG-MODEL-DESIGN-001` .. `008`)

### `UPG-MODEL-DESIGN-001` — Duplicate `SectionCard` Component (`packages/web/src/components/model/SectionCard.tsx` vs `packages/web/src/components/ui/SectionCard.tsx`)
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` — `model/SectionCard`, `BackupPanel`, `CloudSyncCard`
- **Source Location:**
  - `packages/web/src/components/model/SectionCard.tsx` (`L1-L43`)
  - `packages/web/src/components/ui/SectionCard.tsx` (`L1-L49`)
  - Consumers: `packages/web/src/components/model/BackupPanel.tsx` (`L15, L99`), `packages/web/src/components/model/CloudSyncCard.tsx` (`L19, L156`)
- **Current Issue:** Two near-identical `SectionCard` components exist in `packages/web/src/components/model/SectionCard.tsx` and `packages/web/src/components/ui/SectionCard.tsx` with identical props and DOM structure, violating single-source-of-truth design primitives.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.3` & `§ 3.5.2` (Unified card/section primitive).
- **Concrete Upgrade Design:** Delete `packages/web/src/components/model/SectionCard.tsx`, point `BackupPanel` and `CloudSyncCard` to `packages/web/src/components/ui/SectionCard.tsx`, and upgrade `ui/SectionCard` with `taste-skill` card surface hierarchy (`24px` padding desktop / `20px` phone, `--r-lg` / `--r-md` radius, `1px` `--line-soft` border, dark-mode `1px` top inner highlight `oklch(from var(--surface) 1 0 0 / 0.06)`).

### `UPG-MODEL-DESIGN-002` — 3–4 Levels of Nested Bordered Boxes & Nested `<details>` Accordions
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` — `SourceSetupPanel`, `ProviderList`, `DomesticCard`, `MorePanel`, `BackupPanel`, `ConsolePanel`, `AgentPanel`
- **Source Location:**
  - `packages/web/src/components/model/SourceSetupPanel.tsx` (`L434` `.ui-card` -> `L545` `rounded-xl border bg-subtle` -> `L579` `rounded-xl border bg-subtle` -> `L613` `DomesticCard` `.ui-card` -> `L645` `ProviderList`)
  - `packages/web/src/components/model/ProviderList.tsx` (`L404` -> `L532` `rounded-lg border bg-subtle` -> `L749` `details.ui-disclosure rounded-lg border bg-subtle` -> `L760/868/930/987/1045` nested `details.ui-disclosure`)
  - `packages/web/src/components/model/MorePanel.tsx` (`L261` `details.ui-disclosure.ui-card` -> `L264, L338, L413, L439, L490` nested `details.ui-disclosure` + `SearchProviderSettings` `L57`)
  - `packages/web/src/components/model/BackupPanel.tsx` (`L99` `.ui-card` -> `L124` `rounded-lg border bg-subtle` / `L233` `ConsolePanel` `L113`)
  - `packages/web/src/components/model/AgentPanel.tsx` (`L275` `.ui-card` -> `L296` `rounded-xl border bg-subtle` / `L424` `rounded-lg border bg-subtle`)
- **Current Issue:** `SourceSetupPanel` stacks **4 levels of bordered boxes**; `ProviderList` and `MorePanel` stack **nested `<details>` accordions inside bordered inset boxes inside `.ui-card`**.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.3` ("Two-Level Nesting Cap: Maximum `card > panel > UI fragment`. Never a card inside a card, never text in a box in a box", `cards.md:46-55`) & `§ 5.1`.
- **Concrete Upgrade Design:**
  - Split `#source-subs` into flat peer sections (`订阅账号`, `借用本机登录 & 国产智能体`, `已添加来源`) separated by whitespace/hairlines.
  - Replace nested `<details>` inside `ProviderList` (`L749–L1092`) and `MorePanel` (`L261–L552`) with a single-level **vertical-rail or pill-tabbed Inspector** (`请求 | 调流 | 清单 | 画像 | 开关` in `ProviderList`; `资源与搜索 | 网关密钥 | 会话 | 高级终端 | 代理` in `MorePanel`).

### `UPG-MODEL-DESIGN-003` — 1,935-Line `packages/web/src/components/model/useModelPage.ts` God-Hook & 150-Prop Boilerplate Destructuring Across 8 Panels
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` — `useModelPage`, `ModelPage`, `modelPageBits`, `SourceSetupPanel`, `RunPanel`, `ProviderList`, `AgentPanel`, `RoutingPanel`, `MorePanel`, `ModelTracePanel`, `ModelUsagePanel`
- **Source Location:**
  - `packages/web/src/components/model/useModelPage.ts` (`L1-L1935`, incl. stale `setProviderForm({ ...providerForm, ... })` closures `L492-L517`)
  - Identical 214-line imports + 40-line 150-prop destructuring in: `packages/web/src/components/ModelPage.tsx:26-66`, `packages/web/src/components/model/SourceSetupPanel.tsx:219-259`, `packages/web/src/components/model/RunPanel.tsx:223-263`, `packages/web/src/components/model/ProviderList.tsx:219-259`, `packages/web/src/components/model/AgentPanel.tsx:219-259`, `packages/web/src/components/model/RoutingPanel.tsx:219-259`, `packages/web/src/components/model/MorePanel.tsx:219-259`, `packages/web/src/components/model/ModelTracePanel.tsx:219-259`, `packages/web/src/components/model/ModelUsagePanel.tsx:219-259`
- **Current Issue:** `ModelTracePanel` (`265` lines) renders `<ModelTraceView />` (zero props) yet imports 100+ symbols and destructures 150 unused fields from `model`. `packages/web/src/components/model/useModelPage.ts` mixes UI form drafts, CLI transport, and domain state in one 1,935-line hook, and `providerForm` setters (`L492-L517`) spread stale closures.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.5` (Modular domain UI architecture, clean state boundaries).
- **Concrete Upgrade Design:** Decompose `packages/web/src/components/model/useModelPage.ts` into scoped domain hooks (`useSources`, `useAccounts`, `useAgents`, `useRouting`, `useGatewayAdmin`), pass minimal slice props per panel, fix functional state updaters in `providerForm` setters, and unify loading/error boundaries with `AsyncBoundary`.

### `UPG-MODEL-DESIGN-004` — Fixed `960px` `zoom: fit` Canvas, Dead Focusable Agent Nodes & Bottom-Pinned Details in `ModelTraceView`
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` — `ModelTraceView`
- **Source Location:** `packages/web/src/components/ModelTraceView.tsx` (`L39-L48, L87-L102, L241-L395, L494-L529`)
- **Current Issue:** (1) Hardcodes `W = 960` absolute pixel positions scaled via CSS `zoom: fit` (`L257`, floor `0.72`) + `overflow-x-auto` (`L241`), causing blurry scaling and horizontal overflow `<690px`; (2) left-column `agents` `<button>`s (`L314-L330`) handle only `onMouseEnter`/`onMouseLeave` (no `onClick`), creating dead focusable controls; (3) request details (`L494-L529`) sit at the very bottom far from clicked nodes.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 3.5.5` (`.ui-pipe` responsive vertical rail `<680px` -> horizontal graph `>=680px`, `ui/pipeline-board/fragment.css`) & `§ 4.2` (`0` horizontal overflow at `320px–1440px`).
- **Concrete Upgrade Design:** Replace `zoom: fit` with responsive CSS Grid / percentage SVG coordinate layout `>=680px` and collapse to a vertical connected pipeline rail `<680px` (`0` horizontal overflow); wire left-column agent nodes `onClick` to filter/select their latest route; dock request inspection into a `.panel--inset` inspector panel directly adjacent to the trace list/graph with `tabular-nums`.

### `UPG-MODEL-DESIGN-005` — Plain Un-Interactive SVG Bar Chart, Duplicate `SummaryCard` & Sub-Floor `11–12px` Table Cells in `ModelUsageView`
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` — `ModelUsageView`
- **Source Location:** `packages/web/src/components/ModelUsageView.tsx` (`L171-L193, L212-L267, L343-L388, L398-L415`)
- **Current Issue:** (1) `SummaryCard` (`L398-L415`) duplicates `packages/web/src/components/ui/Stat.tsx`; (2) daily bar chart (`L212-L251`) has no Y-axis gridlines/scale and relies on native `<title>` tooltips; (3) `.ui-table` (`L343-L388`) uses `ui-micro` (`10–11px`) in table cells (`L365, L375`) and footer (`L254`)—below the `13px` label floor—and lacks `<540px` container-query row stacking.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.4` (`13px` label floor, `stat < h2`, `tabular-nums`), `§ 3.5.5` (`.ui-win` container-query table collapse `<540px` + `.cx-tabs__table` borderless hairline rows).
- **Concrete Upgrade Design:** Adopt shared `<Stat />` component (`value` `< h2`, `tabular-nums`); add 2 subtle dashed horizontal reference lines (`max`, `50%`) + interactive hover/focus floating value callout above active bars; lift table/caption typography to `>= 13px` (`tabular-nums`) and apply `@container (max-width: 540px)` 2-line row stacking to `.ui-table`.

### `UPG-MODEL-DESIGN-006` — Muted `"ok"` Quota Bars, Cramped `24px` Sparklines & Nested Quota Cards
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` — `WindowBar`, `QuotaCards`, `QuotaTrend`, `QuotaTrendCard`
- **Source Location:**
  - `packages/web/src/components/model/WindowBar.tsx` (`L21-L25, L44-L65`)
  - `packages/web/src/components/model/QuotaCards.tsx` (`L46-L75`)
  - `packages/web/src/components/model/QuotaTrend.tsx` (`L62-L91, L108-L159`)
  - `packages/web/src/components/model/QuotaTrendCard.tsx` (`L45-L94`)
- **Current Issue:** `WindowBar:22` colors normal quota usage (`ok`) as `bg-muted` (indistinguishable from inactive tracks); `w-14`/`pl-16` fixed label widths clip longer window names; `QuotaTrend:63` squashes sparklines into `h-6` (`24px`) with no terminal dot marker; `QuotaCards`/`QuotaTrend` wrap items in `rounded-xl border bg-subtle` inside outer `.ui-card` containers.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.3` (2-level nesting cap), `§ 2.4` (`tabular-nums`), `§ 3.5.2` (`.rows` hairline list items).
- **Concrete Upgrade Design:** Render `QuotaCards` and `QuotaTrend` rows as hairline-separated `.rows` items inside their parent `SectionCard`; color `WindowBar` `ok` fill with `--ink` (or `--info`) over `bg-subtle-3`; expand `QuotaTrend` sparklines to `36px` height with subtle `8%` gradient-free tint fill or crisp `2.5px` terminal endpoint dot and `tabular-nums` percentage column.

### `UPG-MODEL-DESIGN-007` — Dual Terminal Panels Lacking Dark-Mode Separation & Bottom-of-Page `output` Dump
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` — `ConsolePanel`, `MorePanel`, `ModelPage`
- **Source Location:**
  - `packages/web/src/components/model/ConsolePanel.tsx` (`L112-L166`)
  - `packages/web/src/components/model/MorePanel.tsx` (`L439-L488`)
  - `packages/web/src/components/ModelPage.tsx` (`L181-L201`)
- **Current Issue:** (1) `ConsolePanel` and `MorePanel` duplicate terminal UI markup; in Dark Mode (`--console-bg: #0c0d0f` inside `#151517` card), the inset `<pre>` lacks a crisp `1px` border or `oklch` inner top highlight (`>= 3:1` separation rule) and lacks a Copy Output button; (2) `ModelPage:181-201` appends command `output` at the very bottom of the entire page as an oversized `<pre>` alert far from the triggering action.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.3` (dark panel separation `>= 3:1` + `1px` top highlight, `cards.md:183-195`) & `§ 3.5.5` (`ui/terminal-run` pattern).
- **Concrete Upgrade Design:** Unify `ConsolePanel` and `MorePanel` on a single `TerminalRunPanel` (`ui/terminal-run` style: status header + copy button + crisp `1px` bordered dark console surface with subtle top highlight), and render `output` in a dismissible bottom-docked drawer or inline beside the triggering section.

### `UPG-MODEL-DESIGN-008` — Orphaned Grid Column in `RunPanel` & Unbounded Full-Width / Long-Scroll Layouts
- **Category:** `UI 设计`
- **Module / Surface:** `packages/web` — `ModelPage`, `RunPanel`, `SourceSetupPanel`, `ModelUsagePanel`, `MorePanel`
- **Source Location:**
  - `packages/web/src/components/ModelPage.tsx` (`width="full"`, `L68-L71`)
  - `packages/web/src/components/model/RunPanel.tsx` (`L282-L291`)
  - `packages/web/src/components/model/ModelUsagePanel.tsx` (`L264-L268`)
  - `packages/web/src/components/model/MorePanel.tsx` (`L261`)
  - `packages/web/src/components/model/SourceSetupPanel.tsx` (`L261-L755`)
- **Current Issue:** (1) `RunPanel:282-291` places `ModelUsagePanel` (col 1), `#run-backup` (col 2), and `MorePanel` (col 1, row 3) inside `lg:grid-cols-2`, leaving row 3 col 2 as a large dead void (`empty-area`); (2) `ModelPage:71` uses `width="full"`, letting multi-line descriptions exceed `62ch` measure; (3) `SourceSetupPanel` stacks 4 giant sections + 721-line catalog + 2 settings disclosures in a single 3,000px column.
- **Taste-Skill Benchmark Reference:** `taste_spec.md § 2.4` (`62ch` `.measure` max line length), `§ 2.5` (`1280px` `.wrap` equal edges, balanced grid), `§ 4.4` (`empty-area` gate).
- **Concrete Upgrade Design:** Cap `ModelPage` `.wrap` to `1280px` (`max-w-[1280px] mx-auto`) with `max-w-[62ch]` on explanatory paragraphs; fix `RunPanel` `lg:grid-cols-2` (`ModelUsagePanel` `lg:col-span-2`, `BackupPanel` & `CloudSyncCard` side-by-side `lg:grid-cols-2`, `MorePanel` `lg:col-span-2`); split `SourceSetupPanel` into clean sub-views (`来源配置` | `可用模型与全局设置`) or sticky `.AnchorRail` with zero nested-box bloat.


---

## 第七部分：分片 4（Shard 4）全量升级规范 — 知识库与 Wiki 图谱工作台

# M2 Shard 4 Visual & UI Upgrade Audit — Knowledge Vault & Wiki (Normalized)

**Auditor:** Explorer 1 (Milestone M2 — Shard 4)  
**Scope:** `packages/web/src/components/knowledge/**` + `WikiPanel.tsx`, `WikiGraphView.tsx`, `graphViewport.ts`  
**Benchmark:** `taste_spec.md` (`D:\testprogram\taste-skill-main`) & `packages/web/src/index.css` / `tailwind.config.js`  
**Audit Date:** 2026-11-22  

---

## Summary & Entry Counts

| Category (五类归属) | Prefix | Entry Count |
|---|---|---|
| `UI 标志` | `UPG-KNOW-BADGE-001` – `009` | 9 |
| `动画效果` | `UPG-KNOW-MOTION-001` – `007` | 7 |
| `选择选项` | `UPG-KNOW-SELECT-001` – `008` | 8 |
| `老式按钮` | `UPG-KNOW-BUTTON-001` – `008` | 8 |
| `UI 设计` | `UPG-KNOW-DESIGN-001` – `011` | 11 |
| **Total** | **`UPG-KNOW-*`** | **43** |

---

## Per-File Coverage Checklist

Total files enumerated on disk: **44 files** (41 under `packages/web/src/components/knowledge/` + 3 under `packages/web/src/components/`).  
- **Non-test files inspected in full (100% line coverage):** **27 files**  
- **Test files (`*.test.*`) excluded from visual audit:** **17 files**

### A. Non-Test Files Inspected in Full (27 / 27)

| # | Relative Path (from `d:\Heming`) | Lines | Role | Audit Status |
|---|---|---|---|---|
| 1 | `packages/web/src/components/knowledge/KnowledgePage.tsx` | 1568 | Three-pane Knowledge Vault workbench | Audited (14 entries) |
| 2 | `packages/web/src/components/knowledge/FileTree.tsx` | 416 | Collapsible file tree & context menu | Audited (6 entries) |
| 3 | `packages/web/src/components/knowledge/EditorPane.tsx` | 230 | Markdown editor / split preview host | Audited (3 entries) |
| 4 | `packages/web/src/components/knowledge/editorCodeMirror.ts` | 160 | Lazy CodeMirror 6 theme & highlight | Audited (1 entry) |
| 5 | `packages/web/src/components/knowledge/PreviewPane.tsx` | 456 | Markdown + wikilink + embed preview | Audited (4 entries) |
| 6 | `packages/web/src/components/knowledge/BacklinkPane.tsx` | 272 | 5-tab right inspector (links/outline/props) | Audited (4 entries) |
| 7 | `packages/web/src/components/knowledge/GraphPane.tsx` | 133 | Vault graph scope/depth wrapper | Audited (1 entry) |
| 8 | `packages/web/src/components/knowledge/SearchPanel.tsx` | 203 | Obsidian-subset search & syntax hints | Audited (5 entries) |
| 9 | `packages/web/src/components/knowledge/TagPanel.tsx` | 107 | Tag count & filter panel | Audited (3 entries) |
| 10 | `packages/web/src/components/knowledge/TeamKnowledgeView.tsx` | 150 | Team read-only knowledge browser | Audited (4 entries) |
| 11 | `packages/web/src/components/knowledge/QuickOpen.tsx` | 167 | `Ctrl/Cmd+O` quick switcher modal | Audited (3 entries) |
| 12 | `packages/web/src/components/knowledge/NewNoteDialog.tsx` | 103 | New note + template dialog | Audited (2 entries) |
| 13 | `packages/web/src/components/knowledge/PromptDialog.tsx` | 87 | Single-line input prompt modal | Audited (1 entry) |
| 14 | `packages/web/src/components/knowledge/StandardCheckDialog.tsx` | 207 | Karpathy standard check & repair dialog | Audited (2 entries) |
| 15 | `packages/web/src/components/knowledge/VaultSettingsDialog.tsx` | 124 | Daily note folder/format/template dialog | Audited (2 entries) |
| 16 | `packages/web/src/components/knowledge/daily.ts` | 94 | Pure daily-note config & localStorage | Audited (pure logic, 0 UI defects) |
| 17 | `packages/web/src/components/knowledge/model.ts` | 90 | Pure tree/path utility functions | Audited (pure logic, 0 UI defects) |
| 18 | `packages/web/src/components/knowledge/quickOpenModel.ts` | 60 | Pure quick-open ranking adapter | Audited (pure logic, 0 UI defects) |
| 19 | `packages/web/src/components/knowledge/remarkWikiLinks.ts` | 108 | Pure remark mdast wikilink plugin | Audited (pure logic, 0 UI defects) |
| 20 | `packages/web/src/components/knowledge/wikilinks.ts` | 177 | Pure wikilink resolver & href codec | Audited (pure logic, 0 UI defects) |
| 21 | `packages/web/src/components/knowledge/testFixtures.ts` | 116 | Shared VaultIndex test fixtures | Audited (test helper, 0 UI defects) |
| 22 | `packages/web/src/components/knowledge/canvas/CanvasPane.tsx` | 677 | SVG Obsidian Canvas editor/viewer | Audited (4 entries) |
| 23 | `packages/web/src/components/knowledge/canvas/canvasModel.ts` | 604 | Pure `.canvas` JSON model & geometry | Audited (pure logic, 0 UI defects) |
| 24 | `packages/web/src/components/knowledge/canvas/index.ts` | 51 | Canvas barrel exports | Audited (exports only, 0 UI defects) |
| 25 | `packages/web/src/components/WikiPanel.tsx` | 409 | Personal LLM Wiki 3-view panel | Audited (7 entries) |
| 26 | `packages/web/src/components/WikiGraphView.tsx` | 398 | Interactive SVG force-graph canvas | Audited (4 entries) |
| 27 | `packages/web/src/components/graphViewport.ts` | 170 | Pure anchor-zoom viewport math | Audited (pure logic, 0 UI defects) |

### B. Test Files Excluded (`*.test.*`, 17 files)

| # | Relative Path (from `d:\Heming`) | Lines | Status |
|---|---|---|---|
| 1 | `packages/web/src/components/knowledge/BacklinkPane.test.tsx` | 143 | Excluded (`*.test.*`) |
| 2 | `packages/web/src/components/knowledge/daily.test.tsx` | 130 | Excluded (`*.test.*`) |
| 3 | `packages/web/src/components/knowledge/EditorPane.test.tsx` | 189 | Excluded (`*.test.*`) |
| 4 | `packages/web/src/components/knowledge/FileTree.test.tsx` | 176 | Excluded (`*.test.*`) |
| 5 | `packages/web/src/components/knowledge/GraphPane.test.tsx` | 66 | Excluded (`*.test.*`) |
| 6 | `packages/web/src/components/knowledge/KnowledgePage.test.tsx` | 589 | Excluded (`*.test.*`) |
| 7 | `packages/web/src/components/knowledge/KnowledgePagePublish.test.tsx` | 107 | Excluded (`*.test.*`) |
| 8 | `packages/web/src/components/knowledge/model.test.ts` | 97 | Excluded (`*.test.*`) |
| 9 | `packages/web/src/components/knowledge/PreviewPane.test.tsx` | 303 | Excluded (`*.test.*`) |
| 10 | `packages/web/src/components/knowledge/QuickOpen.test.tsx` | 83 | Excluded (`*.test.*`) |
| 11 | `packages/web/src/components/knowledge/SearchPanel.test.tsx` | 99 | Excluded (`*.test.*`) |
| 12 | `packages/web/src/components/knowledge/StandardCheckDialog.test.tsx` | 108 | Excluded (`*.test.*`) |
| 13 | `packages/web/src/components/knowledge/TagPanel.test.tsx` | 68 | Excluded (`*.test.*`) |
| 14 | `packages/web/src/components/knowledge/TeamKnowledgeView.test.tsx` | 110 | Excluded (`*.test.*`) |
| 15 | `packages/web/src/components/knowledge/wikilinks.test.ts` | 92 | Excluded (`*.test.*`) |
| 16 | `packages/web/src/components/knowledge/canvas/canvasModel.test.ts` | 407 | Excluded (`*.test.*`) |
| 17 | `packages/web/src/components/knowledge/canvas/CanvasPane.test.tsx` | 299 | Excluded (`*.test.*`) |

---

## 1. UI 标志 (`UPG-KNOW-BADGE-001` – `009`)

### UPG-KNOW-BADGE-001
- **Upgrade ID**: `UPG-KNOW-BADGE-001`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/web — Knowledge Vault (KnowledgePage Open File Tabs)`
- **Source Location**: `packages/web/src/components/knowledge/KnowledgePage.tsx` → `KnowledgePageShell` tab dirty marker `<span aria-label="未保存">●</span>` (`L1157-L1161`)
- **Current Issue**: Uses a literal Unicode black circle character (`●`) rendered as inline font glyph (`mr-1 text-warn`) to indicate unsaved files in tabs. Font glyph baseline/size varies across Windows/macOS CJK/Latin font fallbacks and visually mismatches `FileTree.tsx:231` (`h-1.5 w-1.5 rounded-full bg-warn`) and `.plugin-dot` (`index.css:981`).
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.1` ("Status Indicators & Life Signs" — `.ic-state` `6px` geometric circle dot, `.panel__status` `6px` dot; zero Unicode symbol stand-ins).
- **Concrete Upgrade Design**:
  - Replace `●` text character with a geometric CSS indicator `<span aria-label="未保存" className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-warn" />` (`6px × 6px` circle, vertically centered via flex `gap-1.5` inside the tab button).
  - Light & Dark: uses `--warn` (`#b45309` light / `#f0b24a` dark) with `>= 4.5:1` contrast against `--subtle-3` / `--surface`.
  - States: `default` static solid `6px` dot; `hover` parent tab text shifts to `--ink`; `active` (`aria-selected="true"`) dot remains `--warn` beside `500`-weight `--ink` label; `focus-visible` inherits `2px solid var(--focus-ring-color)` ring; `disabled`/`loading` N/A.
  - Motion: static indicator (no random twinkling per `taste_spec.md § 5.2`); `opacity` transition `150ms cubic-bezier(.2,.8,.2,1)` on mount; `prefers-reduced-motion: reduce` keeps instant `opacity: 1`.

### UPG-KNOW-BADGE-002
- **Upgrade ID**: `UPG-KNOW-BADGE-002`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/web — Knowledge Vault (KnowledgePage Tab Close & SearchPanel Clear)`
- **Source Location**:
  - `packages/web/src/components/knowledge/KnowledgePage.tsx` → `KnowledgePageShell` tab close button (`L1164-L1171`, literal `×`)
  - `packages/web/src/components/knowledge/SearchPanel.tsx` → `SearchPanel` clear search button (`L110-L119`, literal `×`)
- **Current Issue**: Both controls render raw Unicode multiplication sign `×` (`L1170` in `KnowledgePage.tsx`, `L117` in `SearchPanel.tsx`) instead of the unified `XIcon` SVG glyph (`icons.tsx`), resulting in inconsistent stroke weight, vertical centering drift, and non-uniform iconography next to `SearchIcon`, `PlusIcon`, and `MoreIcon`.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.1` ("UI Line Glyphs & Avatars & Keycaps" — strictly Lucide-style `16–24px` SVG glyphs, `stroke-width: 1.5`, `stroke-linecap: round; stroke-linejoin: round`, inheriting `currentColor`).
- **Concrete Upgrade Design**:
  - Replace literal `×` with `<XIcon width={14} height={14} aria-hidden="true" />` inside both buttons.
  - Light & Dark: `text-muted` (`#6f6f6f` light / `#9aa0a8` dark), shifting to `text-ink` (`#1a1a1a` / `#f2f4f7`) on hover.
  - States: `default` `opacity-75 text-muted`; `hover` `bg-subtle-4 text-ink opacity-100`; `active` `scale(0.96)`; `focus-visible` `2px solid var(--focus-ring-color)`; `disabled` hidden or `opacity-50`.
  - Motion: `color` and `background-color` transition `120ms cubic-bezier(.2,.8,.2,1)`, press `transform 90ms`; `prefers-reduced-motion: reduce` disables `transform`.

### UPG-KNOW-BADGE-003
- **Upgrade ID**: `UPG-KNOW-BADGE-003`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/web — Knowledge Vault (Read-Only Status Badges)`
- **Source Location**:
  - `packages/web/src/components/knowledge/KnowledgePage.tsx` → `KnowledgePageShell` `rawReadOnly` badge `<span className="rounded-sm bg-subtle-3 px-1.5 py-0.5 ui-body-sm text-ink">只读来源</span>` (`L1190-L1194`)
  - `packages/web/src/components/knowledge/canvas/CanvasPane.tsx` → `CanvasPane` `readOnly` badge `<span className="rounded-sm border border-line px-2 py-1 text-ui-xs leading-4 text-muted">只读</span>` (`L458-L462`)
- **Current Issue**: Two ad-hoc read-only badges in the same Knowledge module use legacy `rounded-sm` (`4px`, flagged in `index.css:862` as the rogue 4th radius tier), mismatched font sizes (`14px` `ui-body-sm` in `KnowledgePage` vs `12px` `text-ui-xs` in `CanvasPane`), mismatched padding/borders, and lack `.ui-chip` structure or a semantic status dot/lock glyph.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.1` ("Status Chips & Tags" — `.ui-chip` `22px` height, `6px`/`999px` radius, `13px/500`, `1px` inset ring, `6px` status dot `::before` or SVG icon) & `index.css:861-866` (`.ui-chip`).
- **Concrete Upgrade Design**:
  - Unify both onto `.ui-chip` (`h-[22px] rounded-md px-2.5 text-ui-sm font-medium inline-flex items-center gap-1.5`, using `6px` `rounded-md` radius for status/tag chips per `taste_spec.md § 3.1`):
    - `KnowledgePage` `只读来源`: `.ui-chip` with `6px` amber/copper dot (`bg-editorial-rule`) or `14×14px` lock glyph + label `只读来源`, `border-line bg-subtle text-ink`.
    - `CanvasPane` `只读`: `.ui-chip` with `6px` muted dot (`bg-muted`) + `只读`, `border-line bg-subtle text-muted`.
  - Light & Dark: `background-color: var(--subtle)`, `border-color: var(--line)`, foreground `var(--ink)` / `var(--muted)`.
  - States: non-interactive display badge (`pointer-events-none`, no hover/active); `focus-visible`/`disabled`/`loading` N/A.
  - Motion: static display badge (none); `prefers-reduced-motion: reduce` maintains static rendering with zero animation.

### UPG-KNOW-BADGE-004
- **Upgrade ID**: `UPG-KNOW-BADGE-004`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/web — Knowledge Vault (KnowledgePage Header Status)`
- **Source Location**: `packages/web/src/components/knowledge/KnowledgePage.tsx` → `KnowledgePageShell` `actions` indexing/ready indicator (`L964-L970`)
- **Current Issue**: Renders `正在建索引 {Math.round(store.indexProgress * 100)}%` and `{store.index ? store.index.pages.size : 0} 篇笔记` as bare `.ui-caption` spans without `tabular-nums` (`font-variant-numeric: tabular-nums`), causing horizontal jitter as progress digits change (`9%` -> `10%` -> `100%`), and lacks an active spinner/status dot to distinguish live indexing from idle count.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 2.4` (`font-variant-numeric: tabular-nums`), `§ 3.1` (`.ui-chip--live`, `.ui-chip`), `§ 3.2` (`.ui-spin` `12x12px` `1.5px` border spinner).
- **Concrete Upgrade Design**:
  - Wrap indexing state in `.ui-chip` (`h-[22px] rounded-full px-2.5 gap-1.5 tabular-nums`) containing a `12×12px` `.ui-spin` arc (`border-[1.5px] border-line-strong border-t-ink rounded-full`) + `索引中 {pct}%`.
  - Wrap ready state in `.ui-chip` with a `6px` `--success` dot (`bg-success`) + `<span className="tabular-nums">{count}</span> 篇笔记`.
  - Light & Dark: `bg-subtle border-line text-muted`, count in `text-ink`, dot in `var(--success)` (`#1d6b3a` light / `#6bd08a` dark).
  - States: `loading` shows `.ui-spin`; `default` (ready) static chip; non-interactive.
  - Motion: `.ui-spin` `transform: rotate(360deg)` `700ms linear infinite`; under `prefers-reduced-motion: reduce`, stop rotation and show static `6px` pulsing-off `--warn` dot.

### UPG-KNOW-BADGE-005
- **Upgrade ID**: `UPG-KNOW-BADGE-005`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/web — Team Knowledge (TeamKnowledgeView)`
- **Source Location**: `packages/web/src/components/knowledge/TeamKnowledgeView.tsx` → `TeamKnowledgeView` doc row pinned marker `{doc.pinned ? "📌 " : ""}` (`L104-L104`)
- **Current Issue**: Renders a raw OS-dependent Unicode pushpin emoji `"📌 "` inline before the document title. Emoji rendering differs wildly across Windows Segoe UI Emoji / macOS Apple Color Emoji / Linux Noto Color Emoji, injects jarring red/yellow 3D color into the monochrome Editorial Ink sidebar, and breaks optical alignment.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.1` ("UI Line Glyphs" — monochrome Lucide SVG `16–24px` `stroke-width: 1.5` inheriting `currentColor`, never OS emoji UI icons) & `§ 2.2` (90–95% neutral interface).
- **Concrete Upgrade Design**:
  - Replace `"📌 "` with a `14×14px` monochrome SVG pin icon (`stroke-width: 1.5`, `aria-hidden="true"`, `text-editorial-rule`) or a compact `.ui-chip` badge `置顶` styled in `--editorial-rule` / `--editorial-surface` (`border-editorial-rule/30 text-editorial-rule`).
  - Light & Dark: copper anchor `--editorial-rule` (`#9a5a33` light / `#d99a6c` dark), `>= 4.5:1` against `--panel`.
  - States: inherits row `hover` (`bg-subtle-3`) and active (`bg-subtle-2 font-medium text-ink`).
  - Motion: static icon/badge; `prefers-reduced-motion: reduce` maintains static non-animated rendering.

### UPG-KNOW-BADGE-006
- **Upgrade ID**: `UPG-KNOW-BADGE-006`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/web — Knowledge Vault (PreviewPane WikiChip & Embed/Image Chips)`
- **Source Location**: `packages/web/src/components/knowledge/PreviewPane.tsx` → `WikiChip` (`L83-L125`), `AsyncNoteEmbed` (`L163-L167`), `VaultImage` (`L211-L215`), image fallback (`L336-L347`)
- **Current Issue**: `WikiChip` uses `rounded-sm border px-1 py-0 text-ui-sm` (`4px` radius, cramped `px-1` with zero horizontal breathing room, dashed borders for `unresolved`/`ambiguous`/`anchorMiss` without semantic status dots or link icons). Inline embed/image loading and failure badges use `.ui-chip` without semantic tone border/color variants (`.ui-alert-danger` / `.plugin-tone-*` equivalents) or loading spinner.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.1` ("Status Chips & Tags" — `.ui-chip` `6px` dot `::before`, `6px`/`999px` radius, `8px` horizontal padding, accent/tint ring tokens).
- **Concrete Upgrade Design**:
  - Upgrade `WikiChip` to `rounded-md px-1.5 py-0.5 inline-flex items-center gap-1 text-ui-sm font-medium`:
    - Resolved: `border-info-line bg-info-soft text-info` with `6px` solid `--info` dot (`hover:bg-info-line/40`).
    - Anchor-miss / Ambiguous: `border-warn-line bg-warn-soft text-warn` with `6px` hollow/ring `--warn` dot + `.ui-chip` suffix `锚点未命中` / `有歧义`.
    - Unresolved: `border-dashed border-line-strong bg-subtle text-muted` with `6px` muted dot + `未创建` tag (`hover:border-ink hover:text-ink`).
  - Failed `AsyncNoteEmbed` / `VaultImage`: use danger/warn chip styling (`border-danger-line bg-danger-soft text-danger`) instead of neutral `.ui-chip`.
  - States: `default`, `hover` (`border-info` / `border-ink`, `bg-subtle-3`), `active` (`scale(0.985)`), `focus-visible` (`2px solid var(--focus-ring-color)`).
  - Motion: `background-color, border-color, color 150ms cubic-bezier(.2,.8,.2,1)`; `prefers-reduced-motion: reduce` disables `transform`.
  - Light & Dark: `--info-soft`/`--info-line`/`--info`, `--warn-soft`/`--warn-line`/`--warn`, `--danger-soft`/`--danger-line`/`--danger`, and `--subtle`/`--line-strong` adapt automatically across Light and Dark surfaces.
### UPG-KNOW-BADGE-007
- **Upgrade ID**: `UPG-KNOW-BADGE-007`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/web — Knowledge Vault & Wiki (BacklinkPane & WikiPanel Tags)`
- **Source Location**:
  - `packages/web/src/components/knowledge/BacklinkPane.tsx` → tab count `<span className="ui-micro tabular-nums">{counts[item.id]}</span>` (`L133-L135`), outlink `meta` status (`L191-L202`)
  - `packages/web/src/components/WikiPanel.tsx` → index row tag pills `<span className="shrink-0 rounded-sm border border-line px-1 text-ui-xs text-muted">{t}</span>` (`L301-L305`)
- **Current Issue**: `BacklinkPane` tab count is unstyled raw text running directly into the tab label, and outlink status (`已解析` / `未解析` / `锚点未命中`) is raw plain text without badge affordance. `WikiPanel` index tags use `rounded-sm border border-line px-1` (`4px` square tags) instead of the canonical `.ui-chip` pill (`rounded-full px-2`).
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.1` (`.ui-chip` `6px` status/tag chip vs `999px` count pill, `.ic-state`) & `§ 2.4` (`13px` `text-ui-sm` label floor).
- **Concrete Upgrade Design**:
  - `BacklinkPane` tab counts: render inside a compact `20px` count pill (`inline-flex min-w-[20px] h-5 items-center justify-center rounded-full px-1.5 text-ui-sm tabular-nums bg-subtle-2 text-muted`; when tab active: `bg-surface text-ink`).
  - `BacklinkPane` outlink meta: render `.ui-chip` (`h-[22px] rounded-md px-2 text-ui-sm`: `已解析` neutral/success dot; `锚点未命中` warn tint; `未解析` dashed muted).
  - `WikiPanel` index tags: replace `rounded-sm border border-line px-1` with `.ui-chip` (`h-[22px] rounded-md px-2 bg-subtle border-line text-ui-sm`, aligning tag badges to `6px` `rounded-md` per `taste_spec.md § 3.1`).
  - Light & Dark: automatic via `--subtle`, `--subtle-2`, `--surface`, `--warn-soft`/`--warn`.
  - Motion: none (static badges); `prefers-reduced-motion: reduce` maintains static display.
  - States: `BacklinkPane` tab count pill reflects active/hover tab contrast; outlink status and `WikiPanel` tag chips are static display badges.
### UPG-KNOW-BADGE-008
- **Upgrade ID**: `UPG-KNOW-BADGE-008`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/web — Knowledge Vault (Keyboard Shortcut Badges)`
- **Source Location**:
  - `packages/web/src/components/knowledge/KnowledgePage.tsx` → footer shortcut string (`L1384-L1384`)
  - `packages/web/src/components/knowledge/EditorPane.tsx` → status bar shortcut string (`L217-L217`)
  - `packages/web/src/components/knowledge/QuickOpen.tsx` → footer shortcut hints (`L159-L163`)
  - `packages/web/src/components/knowledge/canvas/CanvasPane.tsx` → bottom hint bar (`L670-L674`)
- **Current Issue**: While `KnowledgePage.tsx:1296` uses `<Kbd>Ctrl+O</Kbd>`, all four status/footer bars render keyboard shortcuts (`Ctrl+S`, `Ctrl+F`, `Ctrl+O`, `↑↓`, `Enter`, `Esc`, `Delete`) as flat middot-separated strings (`Ctrl+S 保存 · Ctrl+F ...`), making shortcuts visually indistinguishable from prose.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.1` ("UI Line Glyphs & Avatars & Keycaps" — `.ui-kbd` / `.cx-kbd`: `min-width: 20–22px`, `height: 20–22px`, `border-radius: 5px`, `inset 0 -1px 0` bottom key lip shadow) & `§ 3.3` (`.ui-search` footer `kbd` badges).
- **Concrete Upgrade Design**:
  - Wrap key tokens (`Ctrl+S`, `Ctrl+F`, `Ctrl+O`, `↑↓`, `Enter`, `Esc`, `Delete`) in `<Kbd>` (`min-w-[22px] h-[22px] px-1.5 rounded-[5px] border border-line bg-subtle text-ui-sm font-mono text-ink shadow-[inset_0_-1px_0_var(--line-strong)]`, `13px` per `taste_spec.md § 2.4` floor).
  - Light & Dark: `bg-subtle` (`#f7f6f2` light / `#111214` dark), bottom key lip uses `--line-strong` (`#8c8c8c` / `#6b707a`).
  - States: non-interactive display keycap.
  - Motion: none (static keycap); `prefers-reduced-motion: reduce` maintains static rendering.

### UPG-KNOW-BADGE-009
- **Upgrade ID**: `UPG-KNOW-BADGE-009`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/web — Wiki & Vault Graph (WikiGraphView)`
- **Source Location**: `packages/web/src/components/WikiGraphView.tsx` → orphan counter (`L246-L248`) and zoom `+`/`-` button glyphs (`L363-L363`, `L378-L378`)
- **Current Issue**: `{orphans} 个孤儿页（无任何链接）` is bare `text-warn` prose with no status dot/chip framing; zoom controls use full-width Unicode `−` (`U+2212`) and `＋` (`U+FF0B`) characters which render at inconsistent optical widths and vertical offsets compared to Lucide SVG icons.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.1` (`.ui-chip`, `.ic-state`, and Lucide SVG `16px` `stroke-width: 1.5` line glyphs).
- **Concrete Upgrade Design**:
  - Orphan count: render as a `.ui-chip` with `6px` `--warn` status dot + `tabular-nums` count (`border-warn-line bg-warn-soft text-warn`).
  - Zoom glyphs: replace `−` and `＋` with crisp `14×14px` SVG `MinusIcon` and `PlusIcon` (`stroke-width: 1.5`, `stroke-linecap: round`, `aria-hidden="true"`).
  - Light & Dark: `--warn-soft`/`--warn-line`/`--warn` for orphan chip; `currentColor` (`--muted` -> `--ink` on hover) for icons.
  - States: `default`/`hover`/`focus-visible` via upgraded `<IconButton>` wrapper (see `UPG-KNOW-BUTTON-004`).
  - Motion: none for badge; `color 120ms cubic-bezier(.2,.8,.2,1)` for icon; `prefers-reduced-motion: reduce` disables transform and keeps instant color shift.

---

## 2. 动画效果 (`UPG-KNOW-MOTION-001` – `007`)

### UPG-KNOW-MOTION-001
- **Upgrade ID**: `UPG-KNOW-MOTION-001`
- **Category**: `动画效果`
- **Module / Surface**: `packages/web — Knowledge Vault (KnowledgePage Overflow Menu & FileTree Context Menu)`
- **Source Location**:
  - `packages/web/src/components/knowledge/KnowledgePage.tsx` → `moreOpen` menu container (`L882-L961`)
  - `packages/web/src/components/knowledge/FileTree.tsx` → `menu` context menu container (`L317-L356`)
- **Current Issue**: Both floating menus mount and unmount via `{open ? <div role="menu">...</div> : null}` with zero entrance or exit motion, popping in abruptly without spatial anchoring.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.2` ("Duration Tokens" — `--m-panel: 200ms`, `--m-close: 120ms`; "Easing Curves" — `--m-ease-enter: cubic-bezier(.22, 1, .36, 1)`; "Property Whitelist" — `transform, opacity` only) & `index.css:1036-1038` (`.plugin-dialog-pop` / `@keyframes ui-pop`).
- **Concrete Upgrade Design**:
  - Apply entrance animation (`transform: translateY(-4px) scale(0.98) -> translateY(0) scale(1)`, `opacity: 0 -> 1`, `transform-origin: top right` for overflow menu / `top left` for context menu).
  - Timing: `200ms cubic-bezier(0.22, 1, 0.36, 1)` on open; `120ms cubic-bezier(0.2, 0.8, 0.2, 1)` on close (if retained via mount-transition hook or CSS `@starting-style`).
  - Light & Dark: pairs with `bg-surface border-line-soft ui-overlay-shadow` (`--shadow-overlay`).
  - States: `open` animates in; `prefers-reduced-motion: reduce` sets `animation: none; transition: opacity 100ms linear`.

### UPG-KNOW-MOTION-002
- **Upgrade ID**: `UPG-KNOW-MOTION-002`
- **Category**: `动画效果`
- **Module / Surface**: `packages/web — Knowledge Vault (Backlink Drawer & QuickOpen Overlay)`
- **Source Location**:
  - `packages/web/src/components/knowledge/KnowledgePage.tsx` → `backlinkDrawerOpen` scrim & drawer (`L1344-L1368`)
  - `packages/web/src/components/knowledge/QuickOpen.tsx` → modal backdrop & panel (`L98-L112`)
- **Current Issue**: On `<1280px` viewports, `knowledge-backlink-drawer` snaps onto the right edge with zero slide-in or scrim fade. `QuickOpen` (`Ctrl+O`) mounts its centered `520px` panel instantaneously with zero `ui-pop` entrance.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.2` (`--m-panel: 200ms`, `--m-close: 120ms`, `--m-ease-enter: cubic-bezier(.22, 1, .36, 1)`, zero bounce) & `index.css:1063-1072` (`@keyframes ui-pop`).
- **Concrete Upgrade Design**:
  - Backlink drawer: scrim fades `opacity: 0 -> 1` (`180ms`), `<aside>` slides `transform: translateX(24px) -> translateX(0)` + `opacity: 0 -> 1` (`200ms cubic-bezier(0.22, 1, 0.36, 1)`).
  - `QuickOpen`: backdrop `opacity: 0 -> 1` (`150ms`), dialog panel uses `.plugin-dialog-pop` (`translateY(10px) scale(0.992) -> none`, `opacity: 0 -> 1`, `180ms cubic-bezier(0.22, 1, 0.36, 1)`).
  - `prefers-reduced-motion: reduce`: disables `translateX` / `translateY` / `scale`, keeping `animation: none` (instant appear or `opacity` only).
  - Light & Dark: scrim uses `--scrim` (`rgb(0 0 0 / 0.20)` light / `0.55` dark); drawer and dialog panels use `--surface` + `--line-soft` + `--shadow-overlay`.
  - States: closed -> opening -> open; `Esc` or scrim click dismisses and restores focus to the trigger control.
### UPG-KNOW-MOTION-003
- **Upgrade ID**: `UPG-KNOW-MOTION-003`
- **Category**: `动画效果`
- **Module / Surface**: `packages/web — Knowledge Vault (Chevron Toggle & Folder Expand Transitions)`
- **Source Location**:
  - `packages/web/src/components/knowledge/KnowledgePage.tsx` → right panel toggle `ChevronIcon` (`L870-L870`, `className={rightOpen ? "rotate-180" : ""}`)
  - `packages/web/src/components/knowledge/FileTree.tsx` → folder `ChevronIcon` (`L217-L221`, `className="... transition-transform ..."`)
- **Current Issue**: `KnowledgePage` right-panel toggle chevron has NO `transition-transform`, snapping 180° in 1 frame. `FileTree` folder chevron uses Tailwind default `transition-transform` (`180ms`) without `duration-fast` (`120ms`) and without `motion-reduce:transition-none` (inconsistent with `.ui-disclosure-chevron` in `index.css:472-477`).
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.2` (`--m-in: 150ms`, `--m-out: 120ms`, `--m-ease: cubic-bezier(.2,.8,.2,1)`) & `index.css:472-477` (`.ui-disclosure-chevron` `transition-transform duration-fast` + `prefers-reduced-motion: reduce`).
- **Concrete Upgrade Design**:
  - Add `transition-transform duration-fast ease-[var(--ease-out-soft)] motion-reduce:transition-none` (`120ms`) to both `ChevronIcon` elements.
  - States: collapsed `rotate(0deg)` -> expanded `rotate(90deg)` (FileTree) / `rotate(180deg)` (KnowledgePage panel toggle).
  - `prefers-reduced-motion: reduce`: `transition: none` (snaps state cleanly without motion).
  - Light & Dark: chevron icon inherits `--muted` (`#6f6f6f` light / `#9aa0a8` dark) shifting to `--ink` on hover.
### UPG-KNOW-MOTION-004
- **Upgrade ID**: `UPG-KNOW-MOTION-004`
- **Category**: `动画效果`
- **Module / Surface**: `packages/web — Knowledge Vault & Wiki (Tab & Segmented Indicator Travel)`
- **Source Location**:
  - `packages/web/src/components/knowledge/KnowledgePage.tsx` → left sidebar tabs (`L1024-L1040`), open file tabs (`L1130-L1176`), editor mode buttons (`L1196-L1214`)
  - `packages/web/src/components/knowledge/BacklinkPane.tsx` → 5-tab `role="tablist"` (`L110-L139`)
  - `packages/web/src/components/knowledge/GraphPane.tsx` → scope/depth switchers (`L79-L114`)
  - `packages/web/src/components/WikiPanel.tsx` → view switcher (`L212-L228`)
- **Current Issue**: All six tab/mode switchers jump between active/inactive backgrounds instantaneously (`bg-subtle-3` or `bg-ink`) with zero indicator travel or active-bar transition, feeling static and disconnected compared to `taste_spec`'s FLIP indicator and `ui-segment` spec.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.2 & § 3.3` ("System Tabs" — `.m-tab-ind` FLIP transform `translate(x,y) scale(...) -> scale(1)` in `--m-slide: 240ms` `--m-ease-io: cubic-bezier(.65, 0, .35, 1)`).
- **Concrete Upgrade Design**:
  - Implement a shared sliding indicator (or FLIP pill / `2px` bottom ink bar for `openFiles` tabs) that translates smoothly (`transform` only, `240ms cubic-bezier(0.65, 0, 0.35, 1)` for tab switches; `180ms cubic-bezier(0.22, 0.61, 0.36, 1)` for `.ui-segment` active pill).
  - Light & Dark: sliding pill uses `--surface` (`--subtle-4` in dark) + `--shadow-raised`; file-tab underline uses `2px` `--heming-accent`.
  - `prefers-reduced-motion: reduce`: indicator jumps instantaneously (`transition-duration: 0ms`), preserving only `color`/`background-color` change.
  - States: `default` (`text-muted`), `hover` (`text-ink`), `selected` (`font-medium`/`font-semibold text-ink` with sliding indicator), `focus-visible` (`2px` accent ring), `disabled` (`opacity-45`).
### UPG-KNOW-MOTION-005
- **Upgrade ID**: `UPG-KNOW-MOTION-005`
- **Category**: `动画效果`
- **Module / Surface**: `packages/web — Knowledge Vault (Async Loading & Skeleton Feedback)`
- **Source Location**:
  - `packages/web/src/components/knowledge/EditorPane.tsx` → `"编辑器加载中…"` (`L183-L187`)
  - `packages/web/src/components/knowledge/PreviewPane.tsx` → `AsyncNoteEmbed` `"嵌入加载中"` (`L163-L167`), `VaultImage` `"图片加载中"` (`L211-L215`)
  - `packages/web/src/components/knowledge/SearchPanel.tsx` → `"正在搜索…"` (`L156-L157`)
  - `packages/web/src/components/knowledge/TeamKnowledgeView.tsx` → `"正在拉文档…"` (`L83-L83`)
  - `packages/web/src/components/knowledge/StandardCheckDialog.tsx` → `"正在检查…"` (`L155-L155`)
- **Current Issue**: Every async loading state in Shard 4 renders static plain text (`编辑器加载中…`, `正在搜索…`, etc.) with zero visual motion signifier (no `.ui-spin` inline spinner and no `.ui-skeleton` content placeholder), leaving users unsure whether work is actively running or hung.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.2` ("Loading & Async Feedback" — `.ui-spin` `12x12px`, `1.5px` border, `30%` track + `currentColor` top arc, `700ms linear infinite`) & `index.css:920-928` (`.ui-skeleton` `ui-skeleton-pulse 1.4s`).
- **Concrete Upgrade Design**:
  - `EditorPane`, `TeamKnowledgeView`, `StandardCheckDialog`: replace static centered/flat text with 3-line `.ui-skeleton` blocks (`h-4 w-3/4`, `h-3 w-full`, `h-3 w-5/6`) + optional `.ui-spin` spinner arc beside `"编辑器加载中"` / `"正在检查"`.
  - `PreviewPane` (`AsyncNoteEmbed` / `VaultImage`) & `SearchPanel` (`busy`): prepend a `.ui-spin` spinner arc (`w-3 h-3 border-[1.5px] border-line-strong border-t-current rounded-full animate-spin [animation-duration:700ms]`) inside the loading chip/row.
  - Motion & `prefers-reduced-motion: reduce`: `.ui-skeleton` `animation: none`; `.ui-spin` stops spinning and switches to static `opacity: 0.7` status dot.
  - Light & Dark: skeleton shimmer uses `--subtle-2` / `--subtle-3`; inline `.ui-spin` uses `--line-strong` track + `currentColor` arc.
  - States: `loading` (`aria-busy="true"`, spinner/skeleton visible) -> `loaded` or `error` (`.ui-alert`).
### UPG-KNOW-MOTION-006
- **Upgrade ID**: `UPG-KNOW-MOTION-006`
- **Category**: `动画效果`
- **Module / Surface**: `packages/web — Wiki & Vault Graph (WikiGraphView)`
- **Source Location**: `packages/web/src/components/WikiGraphView.tsx` → `hover` state (`L82-L82`), `<g transform>` transition (`L283-L283`), node `<g>` interaction (`L306-L350`)
- **Current Issue**:
  1. `L283` sets `style={{ transition: animate ? "transform .15s ease" : "none" }}`, using browser default `ease` and hardcoded `.15s` instead of `--ease-out-soft` / `--m-ease`.
  2. `L82` declares `const [hover, setHover] = useState<string | null>(null)` and `L291`/`L309` read `hover`, **but `setHover` is never called anywhere in the file**! Hovering over a graph node produces zero visual feedback—no node highlight, no connected-edge illumination, and zero transition.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.2` ("Easing Curves" — `cubic-bezier(.2, .8, .2, 1)`, `--m-in: 150ms`, `--m-out: 120ms`, zero default `ease`; "Hover & Micro-Interactions" gated to fine pointer + keyboard focus).
- **Concrete Upgrade Design**:
  - Wire `onPointerEnter={() => setHover(node.id)}`, `onPointerLeave={() => setHover((prev) => (prev === node.id ? null : prev))}`, `onFocus={() => setHover(node.id)}`, `onBlur={() => setHover((prev) => (prev === node.id ? null : prev))}` on each node `<g>`.
  - Replace `transform .15s ease` with `transform var(--transition-duration-fast) var(--ease-out-soft)` (`120ms cubic-bezier(0.22, 0.61, 0.36, 1)`).
  - Light & Dark: node fills use `--surface` / `--ink` with `--heming-accent` (`#a63d2e` light / `#e0785f` dark) hover ring and `--line-strong` -> `--ink` connected edges across Light & Dark themes.
  - States: `default` (resting node & muted edges), `hover` / `focus-visible` (`scale(1.12)` node, connected edges illuminated in `--ink`, `2px` focus halo), `active` / `selected` (`--heming-accent` stroke), `disabled` (N/A).
  - Motion: smooth `fill, stroke, opacity` transitions (`150ms` in / `120ms` out) on node `<circle>` and connected `<line>` elements plus hovered `<circle>` `transform: scale(1.12)` under `@media (hover: hover) and (pointer: fine)`; `prefers-reduced-motion: reduce` disables `<g transform>` and circle `scale` transitions, retaining instant color/stroke highlighting.

### UPG-KNOW-MOTION-007
- **Upgrade ID**: `UPG-KNOW-MOTION-007`
- **Category**: `动画效果`
- **Module / Surface**: `packages/web — Knowledge Vault (PreviewPane Links, SearchPanel Hints & CanvasPane Nodes)`
- **Source Location**:
  - `packages/web/src/components/knowledge/PreviewPane.tsx` → external `<a>` (`L322-L329`)
  - `packages/web/src/components/knowledge/SearchPanel.tsx` → `focusedHint` bar (`L122-L147`)
  - `packages/web/src/components/knowledge/canvas/CanvasPane.tsx` → `data-testid="canvas-node"` (`L546-L573`)
- **Current Issue**:
  - `PreviewPane` external links have `className="text-info underline underline-offset-2 hover:text-info"` — identical resting and hover colors, zero transition!
  - `SearchPanel` syntax hint bar snaps open/closed without fade/slide.
  - `CanvasPane` nodes have zero hover border darkening or active transition (`--line-strong` -> `--ink` / `--heming-accent`).
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.2` ("Layer 3: Hover & Micro-Interactions" — links draw `1px` underline via `background-size` in `150ms` in / `120ms` out; border darkening on hover; fine-pointer gated).
- **Concrete Upgrade Design**:
  - `PreviewPane` external links: animate `1px` underline via `background-image: linear-gradient(currentColor, currentColor)` (`background-size: 100% 1px` -> `hover` opacity/color shift `--info` -> `color-mix(in oklab, var(--info) 80%, var(--ink))`, `150ms` in / `120ms` out).
  - `SearchPanel` syntax hint bar: fade/reveal (`opacity 150ms --ease-out-soft`).
  - `CanvasPane` nodes: add `transition-[stroke,stroke-width] duration-fast` on non-dragged nodes so hover/selection crisply highlights stroke (`--line-strong` -> `--ink` on hover, `--heming-accent` on select).
  - Light & Dark: links use `--info` (`#2f6feb` light / `#8db4ff` dark); syntax hint bar uses `--subtle-2` / `--ink`; canvas nodes use `--surface` fill with `--line-strong` -> `--ink` hover stroke and `--heming-accent` selected stroke.
  - States: `default`, `hover` (`1px` underline draw on links; `--ink` stroke on canvas nodes), `active` (`scale(0.985)` on hint chips; selected `--heming-accent` stroke on canvas nodes), `focus-visible` (`2px solid var(--focus-ring-color)`).
  - Motion: `150ms` in / `120ms` out `cubic-bezier(.2,.8,.2,1)`; `prefers-reduced-motion: reduce` limits all transitions to color/opacity (`transform: none`).

---

## 3. 选择选项 (`UPG-KNOW-SELECT-001` – `008`)

### UPG-KNOW-SELECT-001
- **Upgrade ID**: `UPG-KNOW-SELECT-001`
- **Category**: `选择选项`
- **Module / Surface**: `packages/web — Knowledge Vault (KnowledgePage Vault Switcher & Team Publish Select)`
- **Source Location**:
  - `packages/web/src/components/knowledge/KnowledgePage.tsx` → `<select aria-label="切换知识库">` (`L712-L732` team view, `L823-L845` main view)
  - `packages/web/src/components/knowledge/KnowledgePage.tsx` → `<select aria-label="选择发布到的团队">` (`L1501-L1510`)
- **Current Issue**: Uses raw HTML `<select className="ui-input w-[168px]">` (32px tall) with `<optgroup>` and `<option>`. Native `<select>` renders OS-default dropdown chrome, default system caret, unstyled popup menus on Windows/Electron that clash with Editorial Ink Light/Dark surfaces, and lacks keyboard typeahead/active-row styling.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.3` ("Selects & Form Fields" + "Search Pickers / Comboboxes": `44px` or compact `36px` trigger, `1px solid var(--line-strong)`, `--r-sm` radius, `2px` `--action` focus halo, custom popover listbox with `40px`/`36px` option rows, `--shadow-overlay`, `200ms`/`120ms` open/close).
- **Concrete Upgrade Design**:
  - Replace native `<select>` with a custom accessible Combobox/Select (`<button role="combobox" aria-expanded aria-haspopup="listbox">` + `<ul role="listbox">` popover).
  - Trigger: `h-8` (`32px` compact header) / `h-10` (`40px` dialog), `rounded-md border border-line-strong bg-surface px-3 text-ui-sm text-ink`, trailing `ChevronIcon` (`14px`, rotates `180°` in `120ms` when open).
  - Popover: `rounded-xl border border-line-soft bg-surface p-1 ui-overlay-shadow`, grouped section headers (`个人知识库`, `团队知识库`) in `ui-micro` muted labels, option rows `min-h-8 rounded-md px-2.5 text-ui-sm` with `CheckIcon` on `[aria-selected="true"]`.
  - Light & Dark: `bg-surface` (`#ffffff` / `#16171a`), hover/active row `bg-subtle-3`, focus ring `2px solid var(--focus-ring-color)` at `0s`.
  - States: `default` (`border-line-strong`), `hover` (`border-ink/50`), `open` (`border-ink` + rotated chevron), `focus-visible` (`2px solid var(--focus-ring-color)` at `0s`), `disabled` (`bg-subtle text-muted cursor-not-allowed`).
  - Motion: `ui-pop` `200ms cubic-bezier(0.22, 1, 0.36, 1)` open; `120ms` close; `prefers-reduced-motion: reduce` disables transform.

### UPG-KNOW-SELECT-002
- **Upgrade ID**: `UPG-KNOW-SELECT-002`
- **Category**: `选择选项`
- **Module / Surface**: `packages/web — Knowledge Vault & Wiki (Template & Category Native Selects)`
- **Source Location**:
  - `packages/web/src/components/knowledge/NewNoteDialog.tsx` → `<select aria-label="模板" className="ui-input">` (`L79-L91`)
  - `packages/web/src/components/knowledge/VaultSettingsDialog.tsx` → `<select aria-label="日记模板" className="ui-input">` (`L96-L108`)
  - `packages/web/src/components/WikiPanel.tsx` → `<select aria-label="页面类别" className="ui-input w-auto">` (`L330-L341`)
- **Current Issue**: Three more raw native `<select>` dropdowns across dialogs and `WikiPanel`, with `WikiPanel` using `w-auto` while dialogs use `w-full` (`h-8`), rendering unstyled native OS dropdown menus and default browser chevrons.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.3` ("Selects & Form Fields" — unified custom select/listbox pattern with token-styled popover, `1px` `--line-strong` -> `48% ink` hover -> `--action` focus halo).
- **Concrete Upgrade Design**:
  - Migrate all three to the shared custom Select primitive (same component as `UPG-KNOW-SELECT-001`), supporting `disabled`/empty-templates helper states and `w-full` in dialogs / `min-w-[108px]` in `WikiPanel`.
  - Light & Dark: `bg-surface text-ink border-line-strong`, selected option marked with `CheckIcon` + `font-medium bg-subtle-2`.
  - States: `default`, `hover` (`border-ink/50`), `open` (`border-ink`), `focus-visible` (`2px solid var(--focus-ring-color)`), `disabled` (`bg-subtle text-muted cursor-not-allowed`).
  - Motion: `200ms` open / `120ms` close `opacity + translateY(-4px)->0`; `prefers-reduced-motion: reduce` skips `translateY`.

### UPG-KNOW-SELECT-003
- **Upgrade ID**: `UPG-KNOW-SELECT-003`
- **Category**: `选择选项`
- **Module / Surface**: `packages/web — Knowledge Vault (Editor Mode & Graph Scope/Depth Segmented Controls)`
- **Source Location**:
  - `packages/web/src/components/knowledge/KnowledgePage.tsx` → `role="group" aria-label="编辑模式"` 3 `<Button size="sm">` buttons (`L1196-L1214`)
  - `packages/web/src/components/knowledge/GraphPane.tsx` → `aria-label="图谱范围"` & `aria-label="局部跳数"` 4 `<Button size="sm">` buttons (`L79-L114`)
- **Current Issue**: Exclusive mode/scope/depth selections are rendered as 2–4 standalone `Button` boxes (`28px` tall `h-7`) toggling between `variant="primary"` (solid accent fill) and `variant="ghost"` (outlined box). In `GraphPane`, up to 4 competing rectangular buttons sit side-by-side in one toolbar, breaking `taste_spec`'s single-accent CTA budget and segmented control grammar.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.3` ("Segmented Controls" — `.ui-slider__seg`: `2px` padded `8px`-radius track, `28–32px` options, active `.is-on` raised `var(--u-bg)` + `500` weight + `1px` border + subtle shadow; NOT competing primary CTA buttons) & `index.css:412-440` (`.ui-segment-group` / `.ui-segment`).
- **Concrete Upgrade Design**:
  - Replace standalone `<Button>` groups with `.ui-segment-group` (`inline-flex items-center gap-1 rounded-full p-1 bg-subtle-3`) and `.ui-segment` (`min-h-8 rounded-full px-3 py-1 text-ui-sm text-muted`, `aria-pressed={active}`):
    - `KnowledgePage`: `[ 源码 | 分栏 | 阅读 ]` single pill track.
    - `GraphPane`: `[ 全库 | 局部 ]` track + conditional `[ 1 跳 | 2 跳 ]` track separated by `gap-2`.
  - Light & Dark: track `--subtle-3`; active pill `--surface` (light) / `--subtle-4` (dark) with `--shadow-raised` and `font-semibold text-ink`.
  - States: `default` `text-muted`; `hover` `text-ink`; `active` (`aria-pressed="true"`) raised pill; `focus-visible` `2px solid var(--focus-ring-color)`; `disabled` (`局部` when no `activeRel`) `opacity-45 cursor-not-allowed`.
  - Motion: `180ms cubic-bezier(0.22, 0.61, 0.36, 1)` background/color + pill travel; `prefers-reduced-motion: reduce` keeps instant state swap.

### UPG-KNOW-SELECT-004
- **Upgrade ID**: `UPG-KNOW-SELECT-004`
- **Category**: `选择选项`
- **Module / Surface**: `packages/web — Knowledge Vault (KnowledgePage Left Sidebar Tabs)`
- **Source Location**: `packages/web/src/components/knowledge/KnowledgePage.tsx` → left sidebar switcher (`files` / `search` / `tags`, `L1024-L1040`)
- **Current Issue**: Uses `<button aria-pressed={leftTab === tab}>` with `rounded-sm` (`4px`), `ui-hit` in a `gap-0.5` (`2px`) flex container (causing hit targets to overlap adjacent tabs, explicitly warned against in `index.css:1163`), and lacks `role="tablist"` / `role="tab"` / `aria-selected` + Left/Right arrow keyboard semantics.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.3` ("Tabs" — `role="tablist"` + `role="tab"` + `aria-selected`, sliding indicator, non-overlapping buttons) & `index.css:412-440,1163`.
- **Concrete Upgrade Design**:
  - Convert container to `role="tablist" aria-label="侧栏视图"` using `.ui-segment-group w-full` (or equal-width `flex-1` `.ui-segment` tabs with `min-h-8` so no `.ui-hit` pseudo-element overlap occurs).
  - Add `role="tab"`, `aria-selected={leftTab === tab}`, roving `tabIndex`, and `ArrowLeft`/`ArrowRight` keyboard switching.
  - Light & Dark: `--subtle-3` track, active tab `--surface` (light) / `--subtle-4` (dark) + `--shadow-raised`.
  - States: `default`, `hover` (`text-ink`), `selected` (`font-semibold text-ink`), `focus-visible` (`2px` accent ring).
  - Motion: `240ms cubic-bezier(0.65, 0, 0.35, 1)` indicator slide; `prefers-reduced-motion: reduce` disables slide.

### UPG-KNOW-SELECT-005
- **Upgrade ID**: `UPG-KNOW-SELECT-005`
- **Category**: `选择选项`
- **Module / Surface**: `packages/web — Wiki & Knowledge Vault (WikiPanel View Tabs & BacklinkPane 5-Tab Bar)`
- **Source Location**:
  - `packages/web/src/components/WikiPanel.tsx` → `role="tablist" aria-label="知识库视图"` (`L212-L228`)
  - `packages/web/src/components/knowledge/BacklinkPane.tsx` → `role="tablist" aria-label="笔记结构与链接"` (`L110-L139`)
- **Current Issue**:
  - `WikiPanel` builds an old-school boxed border group (`rounded-lg border border-line` with `border-l` dividers and solid `bg-ink` active fill) that conflicts with `.ui-segment-group`.
  - `BacklinkPane` squeezes 5 `rounded-sm` `12px` tabs + counts (`反链`, `出链`, `未解析`, `大纲`, `属性`) into a `264px`-wide panel (`px-1.5 py-1`, ~24px height, no `min-h-8`, no `overflow-x-auto` fade mask on overflow, causing cramped labels).
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.3` ("Tabs" — `.ui-segment-group` / `.cx-tabs` with horizontal scroll fade mask on narrow containers, `min-h-8` targets, FLIP/sliding indicator).
- **Concrete Upgrade Design**:
  - `WikiPanel`: migrate to `.ui-segment-group` + `.ui-segment` (`图谱`, `目录`, `页面`), `min-h-8`, sliding raised active pill (`--surface` / `--subtle-4`).
  - `BacklinkPane`: give tablist `overflow-x-auto` with subtle horizontal edge fade (`mask-image`) and `min-h-8` `px-2.5` `rounded-md` tab items with a `2px` bottom `--heming-accent` active underline indicator (so all 5 tabs remain legible without vertical wrapping inside `264px`).
  - States: `default`, `hover` (`bg-subtle-2 text-ink`), `selected` (`text-ink font-medium` + active indicator), `focus-visible`.
  - Motion: `240ms cubic-bezier(0.65, 0, 0.35, 1)` indicator travel; `prefers-reduced-motion: reduce` jumps instantly.
  - Light & Dark: `--subtle-3` track with `--surface` (light) / `--subtle-4` (dark) active pill in `WikiPanel`; `2px` `--heming-accent` bottom indicator on `--surface` in `BacklinkPane`.
### UPG-KNOW-SELECT-006
- **Upgrade ID**: `UPG-KNOW-SELECT-006`
- **Category**: `选择选项`
- **Module / Surface**: `packages/web — Knowledge Vault (QuickOpen Combobox Picker)`
- **Source Location**: `packages/web/src/components/knowledge/QuickOpen.tsx` → listbox options (`L125-L158`)
- **Current Issue**: Option rows (`py-1.5`, ~32px tall) highlight active item only with a flat `bg-subtle-3` fill; lacks the `2px` left accent bar (`.ui-search .is-sel`), lacks `rounded-md` row inset padding, and renders `matchKindLabel` (`标题`/`别名`/`路径`) as plain muted text rather than a crisp mono/tag badge.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.3` ("Search Pickers / Comboboxes / Command Bars" — `.ui-search` `40px` option rows with `2px` left accent bar on active row, `.cx-search__kind` mono tag).
- **Concrete Upgrade Design**:
  - Set `mx-1.5 rounded-md min-h-9 px-2.5 py-1.5` (`36px` height) on each `[role="option"]`.
  - Active option (`i === cursor`): `bg-subtle-3 text-ink relative before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-0.5 before:rounded-full before:bg-accent`.
  - Format `matchKindLabel` as `.ui-chip` (`标题`/`别名`/`路径`/`最近打开`) beside `note.dir || "库根"`.
  - Light & Dark: popover uses `--surface` (`#ffffff` light / `#16171a` dark) with `--line-soft` border; active option uses `--subtle-3` fill, `--ink` text, and `2px` `--heming-accent` left indicator bar.
  - States: `default`, `hover`/`aria-selected="true"`, `focus-visible`.
  - Motion: `background-color 120ms cubic-bezier(.2,.8,.2,1)`; `prefers-reduced-motion: reduce` preserves instant highlight.

### UPG-KNOW-SELECT-007
- **Upgrade ID**: `UPG-KNOW-SELECT-007`
- **Category**: `选择选项`
- **Module / Surface**: `packages/web — Knowledge Vault (SearchPanel Syntax Filter Pickers)`
- **Source Location**: `packages/web/src/components/knowledge/SearchPanel.tsx` → `SYNTAX_HINTS` `<button className="ui-chip cursor-pointer ...">` (`L122-L147`)
- **Current Issue**: Interactive syntax insertion buttons (`tag:`, `path:`, `file:`, `line:`, `"短语"`, `-排除`) misuse `.ui-chip` (`h-5` = **20px height**, explicitly documented at `index.css:860` as `胶囊/徽标（展示件，不承载点击）`) without `.ui-hit`, violating WCAG 2.5.8 (`>=24px`) and Heming `32px` target size standards.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.3 & § 4.2` (interactive filter chips `>=32px` height / touch floor `44px` on mobile) & `index.css:442-457` (`.ui-filter-chip` `min-h-8` `32px`).
- **Concrete Upgrade Design**:
  - Replace clickable `.ui-chip` with `.ui-filter-chip` (`min-h-8` `32px` or `min-h-7` `28px` + `gap-1.5` so rows stay compact in `248px` sidebar while passing WCAG 24px floor), using `font-mono text-ui-sm` (`13px`, `taste_spec.md § 2.4` floor) for the syntax token (`tag:`) and subtle hover border (`border-line-strong`).
  - Light & Dark: `bg-subtle-2 border-line text-muted`, hover `bg-subtle-3 text-ink`.
  - States: `default`, `hover`, `active` (`scale(0.97)`), `focus-visible` (`2px` accent ring).
  - Motion: `background-color, color 120ms cubic-bezier(.2,.8,.2,1)`; `prefers-reduced-motion: reduce` disables press scale.

### UPG-KNOW-SELECT-008
- **Upgrade ID**: `UPG-KNOW-SELECT-008`
- **Category**: `选择选项`
- **Module / Surface**: `packages/web — Knowledge Vault (FileTree Rows, TagPanel Rows & Tag-Filtered Rows)`
- **Source Location**:
  - `packages/web/src/components/knowledge/FileTree.tsx` → `[role="treeitem"]` (`L197-L234`)
  - `packages/web/src/components/knowledge/TagPanel.tsx` → tag filter row `<button>` (`L86-L101`)
  - `packages/web/src/components/knowledge/KnowledgePage.tsx` → `tagFilteredRels` row `<button>` (`L1060-L1073`)
- **Current Issue**: `FileTree` rows are `min-h-[26px]` with `rounded-sm` (`4px`); `TagPanel` rows are `~28px` with `rounded-sm`; `tagFilteredRels` rows are `py-[3px]` (`~24px`) with `rounded-sm` and zero transition. None meet `.ui-list-row-dense` (`36px` / `min-h-9`) or `32px` (`min-h-8`) target ergonomics.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.3 & § 4.2` (selection list rows `>= 32–40px`, `6–8px` radius, clear active indicator) & `index.css:898-900` (`.ui-list-row-dense` `min-h-9`).
- **Concrete Upgrade Design**:
  - Standardize tree/tag/filtered-note option rows to `min-h-8` (`32px`, `rounded-md` `6px` radius, `transition-colors duration-fast`).
  - Active row (`aria-current="page"` / `aria-pressed="true"`): `bg-subtle-2 font-medium text-ink` + `2px` left `--heming-accent` indicator pill (`before:w-0.5 before:bg-accent`).
  - `TagPanel` count badge: right-aligned `.ui-chip` / `tabular-nums` pill.
  - States: `default`, `hover` (`bg-subtle-3 text-ink`), `selected`, `focus-visible` (`2px` accent ring).
  - Motion: `background-color, color 120ms cubic-bezier(.2,.8,.2,1)`; `prefers-reduced-motion: reduce` preserves instant background/color highlight without transform.
  - Light & Dark: `--subtle-2` active fill, `--subtle-3` hover fill, `--ink` active label, and `2px` `--heming-accent` left indicator across both themes.
---

## 4. 老式按钮 (`UPG-KNOW-BUTTON-001` – `008`)

### UPG-KNOW-BUTTON-001
- **Upgrade ID**: `UPG-KNOW-BUTTON-001`
- **Category**: `老式按钮`
- **Module / Surface**: `packages/web — Knowledge Vault (CanvasPane Floating Toolbar Buttons)`
- **Source Location**: `packages/web/src/components/knowledge/canvas/CanvasPane.tsx` → `toolbarButton` constant (`L125-L126`) and 5 `<button className={toolbarButton}>` controls (`L426-L457`: `新建文本节点`, `删除选中`, `缩小`, `放大`, `复位`)
- **Current Issue**: Hand-rolls `toolbarButton = "rounded-sm border border-line px-2 py-1 text-ui-xs leading-4 ..."` (~26px tall, `4px` `rounded-sm`, `12px` text, `opacity-40` disabled), completely bypassing `<Button>` / `<IconButton>` primitives. Lacks `aria-label` on zoom/reset buttons, lacks active press micro-feedback, and sits below Heming's `32px` hit target floor.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.4` ("Geometry & Hit Area" & "Hover & Tactile Press" — unified button primitives, `>=32–44px` hit target, `150ms/120ms` hover darkening + `-1px` subtle lift or surface shift, `90ms` `scale(.985)` press, `2px` instant focus ring) & `Button.tsx` / `IconButton.tsx`.
- **Concrete Upgrade Design**:
  - Replace `新建文本节点` and `删除选中` with `<Button size="sm" variant="ghost">` (or `variant="primary"` for `新建文本节点` when canvas empty; `min-h-8` `32px` hit area via `.ui-btn-sm::after`, `rounded-md`, `PlusIcon`/`TrashIcon` `leadingIcon`).
  - Replace `缩小`, `放大`, `复位` with `<IconButton label="缩小画布" ... />`, `<IconButton label="放大画布" ... />`, and `<Button size="sm" variant="ghost">复位</Button>` (`32×32px` icon buttons with Lucide `Minus`/`Plus` icons).
  - Light & Dark: `--surface` / `--subtle-2` hover, `--ink` foreground, `--line` border.
  - States: `default`, `hover` (`bg-subtle-2 border-line-strong`), `active` (`scale(0.985)` `90ms`), `focus-visible` (`2px solid var(--focus-ring-color)` at `0s`), `disabled` (`opacity-50 cursor-not-allowed`).
  - Motion: `background-color, border-color 120ms`, `transform 90ms`; `prefers-reduced-motion: reduce` disables `transform`.

### UPG-KNOW-BUTTON-002
- **Upgrade ID**: `UPG-KNOW-BUTTON-002`
- **Category**: `老式按钮`
- **Module / Surface**: `packages/web — Wiki (WikiPanel Ad-Hoc Create Kind Buttons)`
- **Source Location**: `packages/web/src/components/WikiPanel.tsx` → `WIKI_KINDS.map` `<button className="ui-hit inline-flex items-center gap-1 ${btnGhost}">` (`L236-L247`) and `const btnGhost` (`L408-L409`)
- **Current Issue**: Defines an ad-hoc module-level `btnGhost = "rounded-lg border border-line px-2 py-1 ui-caption hover:bg-subtle-2"` (~28px tall) right next to `<Button size="md" variant="ghost">规约</Button>` (`L233`, `32px` tall `rounded-md`)! Furthermore, attaches `.ui-hit` to buttons spaced `gap-1.5` (`6px`) apart, causing invisible `32px` hit pseudo-elements to overlap neighbor buttons (`index.css:1163`).
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.4` ("Style System" — zero ad-hoc button classes; uniform button system) & `Button.tsx` (`size="sm"`/`size="md"`, `leadingIcon`).
- **Concrete Upgrade Design**:
  - Delete `const btnGhost` (`L408-L409`) and render all `WIKI_KINDS` actions using `<Button size="md" variant="ghost" leadingIcon={<PlusIcon width={14} height={14} />}>` (matching `规约` `size="md"` `32px` height cleanly without `.ui-hit` overlap; or pack secondary kinds into a single `+ 新建` dropdown menu to eliminate 5 competing header buttons).
  - Light & Dark: `.ui-btn-ghost` (`bg-surface border-line text-ink hover:bg-subtle-2`).
  - States: `default`, `hover`, `active` (`scale(0.985)`), `focus-visible`, `disabled`.
  - Motion: `120ms` color/border transition, `90ms` press; `prefers-reduced-motion: reduce` disables `transform`.

### UPG-KNOW-BUTTON-003
- **Upgrade ID**: `UPG-KNOW-BUTTON-003`
- **Category**: `老式按钮`
- **Module / Surface**: `packages/web — Wiki (WikiPanel Mismatched Delete & Modal Footer Buttons)`
- **Source Location**: `packages/web/src/components/WikiPanel.tsx` → page editor delete button (`L345-L354`, `size="md" variant="ghost"`) and delete confirmation footer (`L383-L396`, `取消` `size="md"` vs `删除` `size="sm" variant="danger"`)
- **Current Issue**: In the delete confirmation dialog footer (`L383-L396`), `取消` is `size="md"` (`32px`) while `删除` is `size="sm"` (`28px`), producing visually uneven buttons side-by-side in the same modal footer! Also, the page-editor delete button (`L346`) uses `variant="ghost"` with zero destructive visual cue.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.4` ("Geometry & Hit Area" — consistent button height within every `.btn-row`; semantic destructive action hierarchy).
- **Concrete Upgrade Design**:
  - Align both footer buttons to `size="md"` (`32px`, or `44px` in upgraded dialog footer spec): `<Button size="md" variant="ghost">取消</Button>` + `<Button size="md" variant="danger">删除</Button>`.
  - Style page editor `删除` button (`L346`) with subtle destructive intent (`variant="ghost"` + `text-danger hover:bg-danger-soft hover:border-danger-line` or `variant="danger"`).
  - Light & Dark: `--danger` / `--danger-on` (`#b42318`/`#ffffff` light; `#ff8a80`/`#2a0f0f` dark).
  - States: `default`, `hover` (`color-mix(in oklab, var(--danger) 85%, var(--ink))` on danger, matching `UPG-PLG-BUTTON-001`), `active` (`scale(0.985)`), `focus-visible`, `disabled={busy}`.
  - Motion: `120ms` color/background-color transition, `90ms` press; `prefers-reduced-motion: reduce` disables `transform`.

### UPG-KNOW-BUTTON-004
- **Upgrade ID**: `UPG-KNOW-BUTTON-004`
- **Category**: `老式按钮`
- **Module / Surface**: `packages/web — Wiki & Vault Graph (WikiGraphView Floating Zoom Controls)`
- **Source Location**: `packages/web/src/components/WikiGraphView.tsx` → zoom out, zoom in, reset buttons (`L356-L388`)
- **Current Issue**: Three bare `<button>` elements (`className="rounded-sm px-1.5 py-0.5 text-ui-sm ..."` and `text-ui-xs`) sit at **~24px height** without `.ui-hit`, without `<IconButton>`/`<Button>`, using `rounded-sm` (`4px`) and literal `−` / `＋` characters.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.4` (`>= 32–44px` interactive controls, `.ui-btn`, tactile press, instant focus ring) & `IconButton.tsx` (`32×32px`).
- **Concrete Upgrade Design**:
  - Replace `−` and `＋` with `<IconButton label="缩小图谱" className="h-7 w-7 sm:h-8 sm:w-8" ... />` (`MinusIcon` / `PlusIcon` 14px) and replace `重置` with `<Button size="sm" variant="ghost" className="border-0">重置</Button>` inside a floating pill bar (`rounded-xl border border-line bg-surface p-1 ui-overlay-shadow`).
  - Light & Dark: `bg-surface` pill with `text-muted` -> `hover:bg-subtle-2 hover:text-ink`.
  - States: `default`, `hover`, `active` (`scale(0.97)`), `focus-visible` (`2px solid var(--focus-ring-color)`), `disabled` (at `MIN_ZOOM`/`MAX_ZOOM` bounds!).
  - Motion: `120ms` color/bg transition, `90ms` press; `prefers-reduced-motion: reduce` disables `transform`.

### UPG-KNOW-BUTTON-005
- **Upgrade ID**: `UPG-KNOW-BUTTON-005`
- **Category**: `老式按钮`
- **Module / Surface**: `packages/web — Knowledge Vault (FileTree Inline Action & Header Add Buttons)`
- **Source Location**:
  - `packages/web/src/components/knowledge/FileTree.tsx` → inline row `"更多操作"` button (`L236-L247`, `h-5 w-5`)
  - `packages/web/src/components/knowledge/FileTree.tsx` → header `"新建笔记（库根）"` button (`L283-L291`, `h-6 w-6 ui-hit`)
- **Current Issue**: Inline row `"更多操作"` button is **`h-5 w-5` (`20×20px`)**—violating WCAG 2.5.8 (`24px` minimum) and Heming's `32px` floor—and uses `hidden ... group-hover:flex focus:flex`, making it completely invisible/unreachable on touch/coarse pointers! Header `+` button (`h-6 w-6` + `ui-hit`) bypasses `<IconButton>`.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.4 & § 4.2` ("Touch & Keyboard" — all controls outside prose `>= 32–44px`; hover reveal gated only on `@media (hover: hover) and (pointer: fine)`, always visible on coarse/touch) & `IconButton.tsx`.
- **Concrete Upgrade Design**:
  - Row `"更多操作"`: resize to `h-7 w-7` (`28px` visual) with `min-h-8 min-w-8` (`32px`) hit area via `rounded-md`, visible by default on `(hover: none)` / touch devices and `opacity-0 group-hover:opacity-100 focus-visible:opacity-100` on `(hover: hover)` (using opacity rather than `display: none` so keyboard Tab order remains predictable!).
  - Header `"新建笔记（库根）"`: replace raw `<button className="ui-hit h-6 w-6">` with `<IconButton label="新建笔记（库根）" icon={<PlusIcon width={14} height={14} />} />`.
  - Light & Dark: `text-muted hover:bg-subtle-3 hover:text-ink`.
  - States: `default`, `hover`, `active`, `focus-visible` (`2px solid var(--focus-ring-color)`).
  - Motion: `opacity, background-color, color 120ms cubic-bezier(.2,.8,.2,1)`; `prefers-reduced-motion: reduce` disables transform and uses instant opacity/color swap.

### UPG-KNOW-BUTTON-006
- **Upgrade ID**: `UPG-KNOW-BUTTON-006`
- **Category**: `老式按钮`
- **Module / Surface**: `packages/web — Knowledge Vault (KnowledgePage Header/Inline Ad-Hoc & Height-Mismatched Buttons)`
- **Source Location**:
  - `packages/web/src/components/knowledge/KnowledgePage.tsx` → header `<Button size="sm" variant="primary">新建笔记</Button>` (`L846-L853`) beside `32px` `<select>` & `<IconButton>`s
  - `packages/web/src/components/knowledge/KnowledgePage.tsx` (`L1048-L1054`) & `packages/web/src/components/knowledge/TagPanel.tsx` (`L46-L53`) → `<button className="ui-link h-5 ui-hit">` (`h-5` = 20px override)
  - `packages/web/src/components/knowledge/KnowledgePage.tsx` (`L1164-L1171`) → tab close button (`h-6 w-5 ui-hit`)
  - `packages/web/src/components/knowledge/KnowledgePage.tsx` (`L1322-L1332`) → floating backlink drawer button (`h-8 w-8 rounded-lg ... shadow-sm`)
- **Current Issue**:
  - Header primary CTA `"新建笔记"` is `size="sm"` (`28px`) directly next to `32px` `<select>` (`h-8`) and `32px` `<IconButton>`s (`h-8 w-8`), breaking baseline/height alignment (`taste_spec.md § 3.4`: header CTA matches bar control height).
  - `清除` / `清除过滤` buttons override `.ui-link` height down to `h-5` (`20px`).
  - Tab close button is `20×24px` (`w-5 h-6`) with `.ui-hit` overlapping the tab label inside `gap-0.5`.
  - Narrow-screen drawer trigger reimplements an icon button with Tailwind `shadow-sm` instead of `<IconButton>` + `--shadow-raised`.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.4` ("Geometry & Hit Area" — header CTA matches control height; zero ad-hoc icon buttons; non-overlapping hit targets).
- **Concrete Upgrade Design**:
  - Header `"新建笔记"`: upgrade to `size="md"` (`h-8` `32px`) to align flush with `32px` Vault Select and `IconButton`s.
  - `清除` / `清除过滤`: remove `h-5` override, use standard `.ui-link` (`h-6` with `32px` vertical `.ui-link::after` hit area).
  - Tab close button: resize to `h-6 w-6 rounded-md` (`24×24px` direct hit without overlapping sibling tab label, `XIcon` `14×14px`) with `mr-1`.
  - Backlink drawer trigger: use `<IconButton label="打开反链面板" className="absolute right-2 top-2 z-20 border border-line-soft bg-surface shadow-[var(--shadow-raised)] min-[1280px]:hidden" icon={<BookIcon width={16} height={16} />} />`.
  - States: `default`, `hover` (`bg-subtle-2 text-ink`), `active` (`scale(0.985)` `90ms`), `focus-visible` (`2px solid var(--focus-ring-color)` at `0s`), `disabled` (`opacity-50 cursor-not-allowed`).
  - Motion: unified `120ms` color/bg transitions, `90ms` press `scale(0.985)`, `0s` focus ring; `prefers-reduced-motion: reduce` disables `transform`.
  - Light & Dark: primary CTA uses `--heming-accent` / `--heming-on-accent`; icon and link controls use `--surface` / `--subtle-2` hover and `--ink` foreground.
### UPG-KNOW-BUTTON-007
- **Upgrade ID**: `UPG-KNOW-BUTTON-007`
- **Category**: `老式按钮`
- **Module / Surface**: `packages/web — Knowledge Vault (SearchPanel Inline Clear Button)`
- **Source Location**: `packages/web/src/components/knowledge/SearchPanel.tsx` → clear search `<button>` (`L110-L119`, `h-7 w-7 rounded-sm`)
- **Current Issue**: Renders an ad-hoc `28×28px` (`h-7 w-7`) `rounded-sm` button with raw `×` character beside the search box, below `32px` control height and bypassing `<IconButton>`.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.4` (`IconButton` `32×32px` or inside-input `28px` with `32px` hit area + SVG icon) & `IconButton.tsx`.
- **Concrete Upgrade Design**:
  - Replace with `<IconButton label="清空搜索" icon={<XIcon width={14} height={14} />} onClick={...} />` (`32×32px` matching upgraded `h-8` search input, or placed inside input wrapper right slot).
  - Light & Dark: `text-muted hover:bg-subtle-2 hover:text-ink`.
  - States: `default`, `hover`, `active` (`scale(0.96)`), `focus-visible` (`2px` accent ring).
  - Motion: `120ms` color/bg transition; `prefers-reduced-motion: reduce` disables press scale.

### UPG-KNOW-BUTTON-008
- **Upgrade ID**: `UPG-KNOW-BUTTON-008`
- **Category**: `老式按钮`
- **Module / Surface**: `packages/web — Knowledge Vault (Overflow & Context Menu Item Buttons)`
- **Source Location**:
  - `packages/web/src/components/knowledge/KnowledgePage.tsx` → `role="menuitem"` buttons (`L888-L959`, `ui-hit ... rounded-sm px-2 py-1.5`)
  - `packages/web/src/components/knowledge/FileTree.tsx` → `menuItem` `<button role="menuitem">` (`L256-L277`, `rounded-sm px-2.5 py-1`)
- **Current Issue**:
  - `KnowledgePage` attaches `.ui-hit` (`32px`) onto full-width menu buttons in a stack with zero vertical gap, causing adjacent `.ui-hit::after` pseudo-elements to overlap!
  - `FileTree` menu items are `py-1` (~26px tall, zero `transition-colors`) with `rounded-sm` (`4px`).
  - Neither menu supports `ArrowUp`/`ArrowDown`/`Home`/`End` roving keyboard focus (`FileTree` only focuses the first item on open; `KnowledgePage` doesn't even focus the first item on open!), and neither includes leading Lucide icons (`14–16px`).
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.3 & § 3.4` ("Dropdown Mega-Menus" / menu items `32–36px` tall, `--r-sm` `6–8px` radius, clear hover/focus states, full keyboard navigation).
- **Concrete Upgrade Design**:
  - Unify menu item styling into `flex min-h-8 w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-ui-sm text-body transition-colors hover:bg-subtle-3 hover:text-ink focus-visible:bg-subtle-3 focus-visible:text-ink` (remove redundant `.ui-hit` since `min-h-8` `32px` direct height suffices).
  - Add leading `14px` Lucide icons (`Calendar`, `CheckCircle`, `Gear`, `FolderOpen`, `Share`, `Trash` for destructive item in `text-danger hover:bg-danger-soft`).
  - Add `ArrowUp`/`ArrowDown` keyboard handler and auto-focus first enabled item on open.
  - Light & Dark: `--surface` menu, `--subtle-3` hover, `--danger-soft`/`--danger` destructive hover.
  - States: `default` (`text-body`), `hover` (`bg-subtle-3 text-ink`; destructive: `bg-danger-soft text-danger`), `active` (`scale(0.99)`), `focus-visible` (`bg-subtle-3 text-ink` + `2px` inset focus ring), `disabled` (`opacity-45 pointer-events-none`).
  - Motion: `background-color, color 120ms cubic-bezier(.2,.8,.2,1)`; `prefers-reduced-motion: reduce` disables transform and keeps instant color shift.

---

## 5. UI 设计 (`UPG-KNOW-DESIGN-001` – `011`)

### UPG-KNOW-DESIGN-001
- **Upgrade ID**: `UPG-KNOW-DESIGN-001`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web — Knowledge Vault & Wiki (Empty States Across 6 Views)`
- **Source Location**:
  - `packages/web/src/components/knowledge/KnowledgePage.tsx` → empty editor (`L1291-L1315`)
  - `packages/web/src/components/knowledge/FileTree.tsx` → empty tree (`L301-L311`, `text-center`)
  - `packages/web/src/components/knowledge/PreviewPane.tsx` → empty note (`L437-L443`, `items-center justify-center`)
  - `packages/web/src/components/knowledge/TeamKnowledgeView.tsx` → empty selection (`L140-L145`, `items-center justify-center text-center`)
  - `packages/web/src/components/WikiPanel.tsx` → empty index/page (`L283-L286`, `L368-L371`)
- **Current Issue**: Four views (`FileTree`, `PreviewPane`, `TeamKnowledgeView`, `WikiPanel`) use centered single-line/generic empty states (`text-center` / `items-center justify-center`), directly violating `index.css:902-907` (`.ui-empty` editorial left-aligned standard) and `taste_spec.md § 2.5` (no vertical centering template slop). None use `.ui-icon-tile` (`40px` 8%-accent icon tile) + `.ui-empty-title` + `.ui-empty-desc` + `.ui-empty-actions`.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 2.5 & § 3.5` (left-aligned editorial layout, no vertical centering slop) & `index.css:511-515,902-917` (`.ui-icon-tile` + `.ui-empty`).
- **Concrete Upgrade Design**:
  - Standardize all 6 empty states onto `.ui-empty` (`flex flex-col items-start gap-2 px-6 py-10 text-left`) with a `40×40px` `.ui-icon-tile` (`BookIcon` / `FileIcon` / `FolderIcon`), `.ui-empty-title`, `.ui-empty-desc` (`max-w-[420px]`), and `.ui-empty-actions` (`Button size="md" variant="primary"` + `variant="ghost"`).
  - Light & Dark: `.ui-icon-tile` uses `color-mix(in srgb, var(--heming-accent) 8%, transparent)`; text uses `--ink` / `--muted`.
  - States: action buttons follow `Button` states; `disabled`/`loading` N/A.
  - Motion: optional single `ui-enter` (`280ms cubic-bezier(0.22, 0.61, 0.36, 1)`) on initial mount; `prefers-reduced-motion: reduce` sets `animation: none`.

### UPG-KNOW-DESIGN-002
- **Upgrade ID**: `UPG-KNOW-DESIGN-002`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web — Knowledge Vault (Search Inputs & QuickOpen Command Bar)`
- **Source Location**:
  - `packages/web/src/components/knowledge/SearchPanel.tsx` → `<input className="ui-input h-7 text-ui-md">` (`L98-L109`)
  - `packages/web/src/components/knowledge/TagPanel.tsx` → `<input className="ui-input h-7 text-ui-md">` (`L57-L63`)
  - `packages/web/src/components/knowledge/TeamKnowledgeView.tsx` → `<input className="ui-input h-7 w-full text-ui-md">` (`L74-L80`)
  - `packages/web/src/components/knowledge/QuickOpen.tsx` → bare `<input>` (`L113-L124`)
- **Current Issue**: Three sidebar search inputs override `.ui-input`'s `h-8` (`32px`) down to `h-7` (`28px`) and lack a leading `SearchIcon`, clear button (`TagPanel`, `TeamKnowledgeView`), and consistent `pl-8` search-bar affordance. `QuickOpen` uses a bare borderless `<input>` with `outline-hidden` and no `SearchIcon`, so keyboard focus inside the modal input gives zero visual focus indication.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.3` ("Search Pickers / Comboboxes / Command Bars" — `.fx-search` / `.ui-search` with leading search glyph, clear action, `1px` `--line-strong` -> `--action` focus ring).
- **Concrete Upgrade Design**:
  - Restore sidebar search inputs to standard `h-8` (`32px`, `36px` optional on wide panels) with a leading `14px` `SearchIcon` (`pl-8 pr-7`) and clear `IconButton` when non-empty.
  - In `QuickOpen`: add `SearchIcon` (`16px` `text-muted`) + `h-11` (`44px`) input header with `Esc` `<Kbd>` hint on the right and visible bottom border highlight on `:focus` (`focus-within:border-ink`).
  - Light & Dark: `bg-surface text-ink placeholder:text-placeholder border-line-strong`.
  - States: `default`, `hover` (`border-ink/50`), `focus` (`border-ink` / `2px` `--focus-ring-color`), `disabled` (`bg-subtle text-muted`).
  - Motion: `border-color 120ms cubic-bezier(.2,.8,.2,1)`; focus ring instantaneous (`0s`); `prefers-reduced-motion: reduce` keeps instant border-color and focus transitions.

### UPG-KNOW-DESIGN-003
- **Upgrade ID**: `UPG-KNOW-DESIGN-003`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web — Knowledge Vault (KnowledgePage 3-Pane Shell, Scrim & Duplicate Status Bar)`
- **Source Location**:
  - `packages/web/src/components/knowledge/KnowledgePage.tsx` → `w-[248px]` left aside (`L1017-L1020`), `w-[264px]` right aside (`L1335-L1341`), drawer scrim `bg-ink/30` (`L1349-L1349`), footer (`L1372-L1401`)
  - `packages/web/src/components/knowledge/EditorPane.tsx` → bottom status bar (`L213-L227`)
- **Current Issue**:
  1. `KnowledgePage` footer (`L1384`: `Ctrl+S 保存 · Ctrl+F 编辑器内搜索 · Ctrl+O 快速切换`) sits **directly beneath** `EditorPane` status bar (`L217`: `Ctrl+S 保存 · Ctrl+F 搜索`), rendering two stacked horizontal bars with duplicated dirty-state and duplicated shortcut text!
  2. Narrow-screen backlink drawer scrim (`L1349`) uses `bg-ink/30` instead of the semantic `--scrim` token (`index.css:208,321`: `rgb(0 0 0 / 0.20)` light, `rgb(0 0 0 / 0.55)` dark — in dark mode `bg-ink/30` turns the scrim into a **30% white/light haze** over dark UI!).
  3. Sidebars (`248px` / `264px`) have fixed widths with no drag-resize handle (`cursor-col-resize` `4px` sash).
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 2.2 & § 2.3` (clear surface hierarchy, single status/action bar without duplicate chrome, dark-mode contrast integrity) & `index.css:208,321` (`--scrim`).
- **Concrete Upgrade Design**:
  - Replace `bg-ink/30` (`L1349`) with `bg-scrim` (`--scrim`) immediately so dark mode renders a proper dark backdrop rather than a milky light haze!
  - Deduplicate the stacked bottom bars: keep `保存` button + live dirty indicator + cursor/line status in `EditorPane` status bar, and keep vault root path + `Ctrl+O` vault-level hint in `KnowledgePage` footer (removing redundant `Ctrl+S · Ctrl+F` copy from the outer footer).
  - Add an optional `4px` hover-highlighted resize sash (`hover:bg-line-strong transition-colors`) between left/center/right panes (`200–360px` clamped).
  - Light & Dark: `bg-panel` sidebars (`#fbfaf7` / `#1a1b1f`), `bg-surface` center editor (`#ffffff` / `#16171a`), `1px` `border-line-soft` hairlines.
  - States: `default` (resting `1px` `border-line-soft` hairlines), `hover`/`active` on resize sash (`bg-line-strong` / `bg-ink`), drawer `open`/`closed` (`aria-expanded`, `Esc`/scrim dismiss), `focus-visible` (`2px solid var(--focus-ring-color)`).
  - Motion: resize sash highlight `120ms`; drawer scrim `180ms` opacity fade (`prefers-reduced-motion: reduce` disables transform).

### UPG-KNOW-DESIGN-004
- **Upgrade ID**: `UPG-KNOW-DESIGN-004`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web — Knowledge Vault (CodeMirror 6 Editorial Typography & Search Highlight)`
- **Source Location**: `packages/web/src/components/knowledge/editorCodeMirror.ts` → `hemingHighlightStyle` (`L42-L81`), `EditorView.theme` `.cm-scroller` (`L89-L96`), `.cm-focused` (`L105-L105`), `.cm-searchMatch` (`L112-L114`)
- **Current Issue**:
  1. `tags.heading1`, `tags.heading2`, and `tags.strong` use `fontWeight: "700"` — explicitly banned by `taste_spec.md § 2.4` (`never bold 700/800`; `400/500/600` weight ceiling).
  2. `.cm-scroller` sets `fontSize: "13px"` for long-form Markdown authoring (below `14–16px` readability floor, whereas `PreviewPane` uses `text-ui-md` `14px`).
  3. `.cm-searchMatch` uses `var(--warn-soft, rgba(245, 158, 11, 0.25))` instead of the dedicated search highlight tokens `--mark-bg` / `--mark-ink` (`index.css:234-235,341-342`), making active matches faint in light/dark themes.
  4. `&.cm-focused { outline: "none" }` suppresses focus ring without container focus feedback.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 2.4` ("Weights" — max `600`, `body` `14–16px`, `line-height: 1.55–1.75`) & `index.css:234-235,341-342` (`--mark-bg`, `--mark-ink`).
- **Concrete Upgrade Design**:
  - Cap `heading1`, `heading2`, and `strong` `fontWeight` at `"600"` (using slight size step `1.25em`/`1.12em` + `--chart-1`/`--chart-2` for H1/H2 hierarchy instead of `700` weight).
  - Bump `.cm-scroller` `fontSize` from `13px` to `14px` (`var(--text-ui-md)`) with `lineHeight: "1.75"` (`var(--leading-reading)`).
  - Style `.cm-searchMatch` with `backgroundColor: "var(--mark-bg)", color: "var(--mark-ink)", borderRadius: "2px"` and `.cm-searchMatch-selected` with `outline: "1px solid var(--editorial-rule)"`.
  - Add `:focus-within` subtle top/left indicator or `ring-1 ring-inset ring-line-strong` on the editor host container.
  - Light & Dark: fully token-driven (`--surface`, `--ink`, `--mark-bg`, `--mark-ink`, `--chart-1..4`).
  - States: `default`, `hover` (`border-line-strong`), `focus-within` (`1px` `ring-line-strong` / `2px` focus indicator), `readOnly` (`bg-subtle cursor-default`).
  - Motion: `border-color 120ms cubic-bezier(.2,.8,.2,1)`; `prefers-reduced-motion: reduce` preserves instant focus highlight.
### UPG-KNOW-DESIGN-005
- **Upgrade ID**: `UPG-KNOW-DESIGN-005`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web — Knowledge Vault (PreviewPane Nested Embed Surface & Table)`
- **Source Location**: `packages/web/src/components/knowledge/PreviewPane.tsx` → `renderEmbedded` (`L239-L265`), `table`/`th`/`td` (`L391-L403`), `code` block (`L417-L420`)
- **Current Issue**:
  1. `renderEmbedded` uses `bg-subtle` inside `bg-surface`; inside an embedded note, fenced code blocks (`L417`) ALSO use `bg-subtle` (`#f7f6f2` on `#f7f6f2` light / `#111214` on `#111214` dark), creating a flat card-in-card surface collision!
  2. `table`/`th`/`td` hand-rolls per-cell grid borders (`border border-line-soft bg-subtle-2 px-1.5 py-1`) instead of Heming's `.ui-table` borderless horizontal hairline style (`index.css:869-883`).
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 2.3` ("Two-Level Nesting Cap" — crisp surface separation, never box-in-box with identical ground) & `§ 3.5` (`.cx-tabs__table` horizontal hairline rows) & `index.css:869-883` (`.ui-table`).
- **Concrete Upgrade Design**:
  - Give `renderEmbedded` a clean editorial callout/panel treatment (`border-l-2 border-editorial-rule bg-panel pl-3 pr-2.5 py-2 rounded-r-lg` or `bg-panel` vs code block `bg-subtle-2`) so embedded notes and inner code blocks never share the same background token.
  - Upgrade markdown `<table>` to `.ui-table` (`border-b border-line-soft` horizontal hairlines, `px-3 py-2` headers in `text-ui-sm font-medium text-muted` at the `13px` `taste_spec.md § 2.4` floor, `px-3 py-2.5` cells, hover row `bg-subtle`).
  - Light & Dark: `--panel` (`#fbfaf7` / `#1a1b1f`) embed vs `--subtle-2` (`#f7f7f7` / `#1b1c20`) code block.
  - States: `default` (resting callout and table rows), `hover` (table row `bg-subtle`), `focus-visible` (`2px` focus ring on interactive links/cells within embeds).
  - Motion: table row hover `background-color 120ms cubic-bezier(.2,.8,.2,1)`; `prefers-reduced-motion: reduce` preserves instant row highlight without transform.
### UPG-KNOW-DESIGN-006
- **Upgrade ID**: `UPG-KNOW-DESIGN-006`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web — Team Knowledge (TeamKnowledgeView Heading Hierarchy & Notice)`
- **Source Location**: `packages/web/src/components/knowledge/TeamKnowledgeView.tsx` → `<h1 className="truncate text-ui-xl font-semibold text-ink">` (`L116-L116`) and `favNotice` `<p className="ui-caption mt-1 text-muted">` (`L133-L133`)
- **Current Issue**: `TeamKnowledgeView` is rendered inside `<PageShell title="知识库">` (`KnowledgePage.tsx:706`), which already renders the page's `<h1>`. Adding a second `<h1>` at `L116` breaks document heading hierarchy (`h1 -> h2 -> h3`). Also `favNotice` (`L133`) renders success/error feedback (`已收藏到个人库` vs `收藏失败：...`) as identical muted `ui-caption` text with no `.ui-alert` semantic styling!
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 4.2` ("Touch & Keyboard" — heading hierarchy strictly `h1 -> h2 -> h3`) & `index.css:480-508` (`.ui-alert-*`).
- **Concrete Upgrade Design**:
  - Change `L116` from `<h1>` to `<h2>` (`text-ui-xl font-semibold text-ink` or `.ui-block-title`, preserving visual scale while fixing landmark hierarchy; adjust `L72` sidebar `<h2>` if needed to keep siblings clean).
  - Track `{ kind: "success" | "danger", text: string }` for `favNotice` and render via `.ui-alert ui-alert-success` / `.ui-alert ui-alert-danger` (`role="status"`).
  - Light & Dark: `--success-soft`/`--success` vs `--danger-soft`/`--danger`.
  - States: `favNotice` renders `success` (`.ui-alert-success`) or `danger` (`.ui-alert-danger`, `role="status"`) feedback; document heading is static.
  - Motion: `150ms` `opacity` fade-in on `favNotice` mount; `prefers-reduced-motion: reduce` renders immediately.
### UPG-KNOW-DESIGN-007
- **Upgrade ID**: `UPG-KNOW-DESIGN-007`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web — Knowledge Vault (CanvasPane Surfaces, Selection Token & Focus Suppression)`
- **Source Location**: `packages/web/src/components/knowledge/canvas/CanvasPane.tsx` → floating bars (`L425-L425`, `L445-L445`, `L670-L670`), node focus outline (`L557-L557`), node selection stroke (`L570-L570`), inline textarea outline (`L652-L652`)
- **Current Issue**:
  1. `L557` (`style={{ outline: "2px solid transparent" }}` on `<g role="button" tabIndex={0}>`) and `L652` (same on `<textarea>`) **actively hide focus outlines** for keyboard users!
  2. `L570` highlights selected nodes using `var(--heat-3)` (a heatmap chart blue, `#3b82f6`/`#2563eb`), rather than `--heming-accent` / `--info` semantic selection token.
  3. Floating toolbars (`L425`, `L445`) and bottom hint (`L670`) use `rounded-sm` (`4px`) `bg-panel` with zero elevation shadow (`--shadow-overlay` / `--shadow-raised`), blending flatly into nodes underneath.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.4 & § 4.2` (instantaneous `2px solid var(--action)` focus ring, never `outline: none`/`transparent`) & `§ 2.2` (single accent token for active/selected states, never random chart colors) & `index.css:268-271` (`--shadow-overlay` / `--shadow-raised`).
- **Concrete Upgrade Design**:
  - Remove `outline: "2px solid transparent"` from `L557` and `L652`; apply `.focus-visible:outline-2 focus-visible:outline-[var(--focus-ring-color)]` (or an outer dashed/solid `<rect>` focus halo on `:focus-visible` for SVG `<g>`).
  - Change selected node stroke (`L570`) from `var(--heat-3)` to `var(--heming-accent)` (or `var(--info)` with `2px` outer `var(--info-soft)` ring) so selection respects the active Editorial Ink theme in Light & Dark.
  - Upgrade floating toolbar shells & hint pill to **opaque** `rounded-xl border border-line-soft bg-surface p-1 ui-overlay-shadow` (per `taste_spec.md § 2.3` zero translucency/glass).
  - Light & Dark: floating bars use opaque `--surface` (`#ffffff` light / `#16171a` dark) with `--line-soft` border and `--shadow-overlay`; selected nodes use `--heming-accent` (`#a63d2e` light / `#e0785f` dark) stroke.
  - States: `default` (`border-line-strong` node), `hover` (`border-ink`), `selected` (`2px` `--heming-accent` stroke), `focus-visible` (`2px solid var(--focus-ring-color)` at `0s`, never transparent), `editing` (active textarea with visible focus ring).
  - Motion: non-dragged node stroke/outline highlight `120ms cubic-bezier(.2,.8,.2,1)`; focus ring snaps in `0s`; `prefers-reduced-motion: reduce` keeps instant color/stroke swap.
### UPG-KNOW-DESIGN-008
- **Upgrade ID**: `UPG-KNOW-DESIGN-008`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web — Knowledge Vault & Wiki (Alert Semantic Variants)`
- **Source Location**:
  - `packages/web/src/components/knowledge/StandardCheckDialog.tsx` → `report.complete` alert (`L159-L164`, always `ui-alert-muted`)
  - `packages/web/src/components/knowledge/VaultSettingsDialog.tsx` → `resolved.fallback` alert (`L116-L120`, `ui-alert-muted`)
  - `packages/web/src/components/WikiPanel.tsx` → `ephemeral` banner (`L252-L252`, `rounded-lg bg-warn-soft ...` missing border) and `msg` banner (`L263-L263`, bare `ui-caption`)
- **Current Issue**: Semantic alerts misuse `.ui-alert-muted` or hand-roll partial utility classes: `StandardCheckDialog` shows neutral grey even when all directories, root files, AND frontmatter pass; `VaultSettingsDialog` shows neutral grey for an invalid-config fallback warning; `WikiPanel` hand-rolls `bg-warn-soft` without `border-warn-line` and shows save/delete feedback (`msg`) as bare `ui-caption`.
- **Taste-Skill Benchmark Reference**: `index.css:480-508` (`.ui-alert` + `.ui-alert-{danger,warn,info,success,muted}` four-tone semantic banner standard) & `taste_spec.md § 3.5`.
- **Concrete Upgrade Design**:
  - `StandardCheckDialog`: use `ui-alert-success` + `CheckIcon` when `report.complete && report.frontmatterChecked`; use `ui-alert-warn` when `report.complete && !report.frontmatterChecked` (making the distinction between full pass and unindexed partial check unmistakable).
  - `VaultSettingsDialog`: change `resolved.fallback` banner to `ui-alert ui-alert-warn`.
  - `WikiPanel`: migrate `ephemeral` (`L252`) to `ui-alert ui-alert-warn`; migrate `msg` (`L263`) to `ui-alert ${msg.kind === "error" ? "ui-alert-danger" : "ui-alert-success"}`.
  - Light & Dark: `--success-soft`/`--success-line`/`--success`, `--warn-soft`/`--warn-line`/`--warn`, and `--danger-soft`/`--danger-line`/`--danger` tokens adapt automatically across Light and Dark themes.
  - States: static status banners (`role="status"` / `role="alert"`); dismissible variants support hover/focus-visible on close `IconButton`.
  - Motion: `150ms` `opacity` fade on reveal; `prefers-reduced-motion: reduce` shows instantaneously.
### UPG-KNOW-DESIGN-009
- **Upgrade ID**: `UPG-KNOW-DESIGN-009`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web — Knowledge Vault (Dialog Form Labels & Input Ergonomics)`
- **Source Location**:
  - `packages/web/src/components/knowledge/NewNoteDialog.tsx` → form fields (`L61-L99`)
  - `packages/web/src/components/knowledge/PromptDialog.tsx` → form field (`L72-L83`)
  - `packages/web/src/components/knowledge/VaultSettingsDialog.tsx` → form fields (`L65-L114`)
- **Current Issue**: Field labels across all three dialogs use `.ui-caption` (`13px` muted text), visually demoting the field name to the exact same size and color as the helper hint underneath it! Inputs remain at `h-8` (`32px`) with zero `aria-invalid` / inline error messaging on invalid submission attempt (only silent disabled button).
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 2.4 & § 3.5` ("Forms" — visible `500`-weight `<label for>` above `44–48px` or `36–40px` dialog inputs, `>=4.5:1` label contrast, clear visual separation between label and muted helper hint, submit-time `aria-invalid` feedback).
- **Concrete Upgrade Design**:
  - Upgrade field labels from `.ui-caption` to `text-ui-sm font-medium text-ink` (`13–14px`, weight `500`, high-contrast `--ink`), keeping helper text underneath in `.ui-caption` (`text-muted`).
  - Increase dialog `.ui-input` height to `h-9` (`36px`, `44px` on `<640px` touch viewports) with `text-ui-md` (`14px` desktop / `16px` mobile to prevent iOS zoom).
  - Show inline `.ui-alert-danger` / `aria-invalid="true"` message on invalid submit attempts (e.g., blank name when pressing Enter).
  - Light & Dark: field labels use `--ink` (`#1a1a1a` light / `#f2f4f7` dark), helper text uses `--muted`, inputs use `--surface` + `--line-strong`.
  - States: `default` (`border-line-strong`), `hover` (`border-ink/50`), `focus-visible` (`border-ink` + `2px solid var(--focus-ring-color)` at `0s`), `invalid` (`aria-invalid="true"` `border-danger` + inline `.ui-alert-danger`), `disabled` (`bg-subtle text-muted`).
  - Motion: input border/focus transitions `120ms`; focus ring snaps instantaneously (`0s`); `prefers-reduced-motion: reduce`: instant error reveal.
### UPG-KNOW-DESIGN-010
- **Upgrade ID**: `UPG-KNOW-DESIGN-010`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web — Knowledge Vault (BacklinkPane Properties Table)`
- **Source Location**: `packages/web/src/components/knowledge/BacklinkPane.tsx` → `tab === "properties"` `<table>` (`L253-L266`)
- **Current Issue**: Hand-rolls `<table className="w-full border-collapse text-ui-sm">` with manual `<th>`/`<td>` borders (`px-2 py-1`) instead of `.ui-table`, and concatenates frontmatter array values (`tags`, `aliases`) with `"、"` into a flat string (`Array.isArray(value) ? value.join("、") : value`).
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.1 & § 3.5` (`.ui-chip` for multi-value tags; borderless horizontal-hairline table rows) & `index.css:869-883` (`.ui-table`).
- **Concrete Upgrade Design**:
  - Apply `.ui-table` (`px-2.5 py-2` compact variant) for consistent borderless horizontal hairlines and hover highlight.
  - Render array frontmatter values as wrapping flex `.ui-chip` pills (`flex flex-wrap gap-1`) instead of `"、"`-joined plain text.
  - Light & Dark: `--line-soft` hairlines, `--muted` keys, `--ink` values, `--subtle` chips.
  - States: `default` (resting table row & static `.ui-chip` property pills), `hover` (table row `bg-subtle`), `focus-visible` (`2px` focus ring on interactive property values).
  - Motion: table row hover `background-color 120ms cubic-bezier(.2,.8,.2,1)`; `prefers-reduced-motion: reduce` keeps instant row background shift.
### UPG-KNOW-DESIGN-011
- **Upgrade ID**: `UPG-KNOW-DESIGN-011`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web — Knowledge Vault & Wiki (FileTree Menu Bounds & WikiPanel Textarea)`
- **Source Location**:
  - `packages/web/src/components/knowledge/FileTree.tsx` → fixed context menu `style={{ left: menu.x, top: menu.y }}` (`L317-L324`)
  - `packages/web/src/components/WikiPanel.tsx` → page body `<textarea>` (`L360-L366`)
- **Current Issue**:
  1. `FileTree` positions its `168px` fixed context menu directly at raw pointer coordinates `left: menu.x, top: menu.y` with zero viewport clamping—right-clicking near the bottom or right edge of the sidebar/window clips the menu off-screen!
  2. `WikiPanel` manually duplicates `.ui-textarea` utility classes (`rounded-lg border border-line-strong px-2.5 py-2 font-mono text-ui-sm leading-relaxed outline-hidden focus:border-ink`) instead of using `.ui-textarea`, causing radius (`rounded-lg` vs `rounded-md`) and disabled/background drift.
- **Taste-Skill Benchmark Reference**: `taste_spec.md § 3.5 & § 4.2` (`0` horizontal/viewport overflow at all breakpoints; single token-driven form field primitives) & `index.css:765-778` (`.ui-textarea`).
- **Concrete Upgrade Design**:
  - Clamp `FileTree` context menu coordinates against `window.innerWidth - menuWidth - 8` and `window.innerHeight - menuHeight - 8` (via `useLayoutEffect` measurement on `menuRef`) so the menu never overflows the viewport.
  - Replace `WikiPanel` textarea border/padding/focus classes with `ui-textarea min-h-0 flex-1 resize-none font-mono`.
  - Light & Dark: `FileTree` menu uses `--surface` + `--line-soft` + `--shadow-overlay`; `WikiPanel` textarea uses `--surface` + `--line-strong`.
  - States: context menu (`closed` -> `open` clamped within viewport bounds, menuitem `hover`/`focus-visible` `bg-subtle-3`); textarea (`default` `border-line-strong`, `hover` `border-ink/50`, `focus-visible` `border-ink` + `2px` focus ring, `disabled` `bg-subtle text-muted`).
  - Motion: `FileTree` menu opens with `200ms` `ui-pop` (`opacity` + `scale(0.98->1)`); textarea border transitions `120ms`; `prefers-reduced-motion: reduce` disables transform.

---

## 第八部分：分片 5（Shard 5）全量升级规范 — 插件宿主界面、技能中心、团队协作与 MCP 接口

# M2 Shard 5 Visual & UX Upgrade Audit: Plugins Host, Skills, Team, Interfaces & MCP (Normalized)

**Audit Date:** 2026-11-22  
**Milestone:** M2 (Explorer 2 — Shard 5)  
**Benchmark Spec:** `taste_spec.md` (`D:\testprogram\taste-skill-main`, `tasteskill 2.5.1`)  
**Workspace Root (Read-Only):** `d:\Heming`

---

## 1. Summary & Entry Counts

All **49 files** under Shard 5 (`components/plugins/`, `components/skills/`, `components/team/`, `components/mcp/`, and the 5 top-level pages) were enumerated; all **33 non-test files** (12,262 total lines across `5 + 1 + 20 + 1 + 6 = 33` non-test files) were read line-by-line in full, and **16 test files** (`1 + 12 + 1 + 2 = 16` test files) were recorded as excluded (plus verified domain/protocol non-UI helpers in `packages/web/src/lib/plugins/*`, `pluginPageFrame.ts`, `lib/pages/*`, `lib/ui/*`, and `lib/team/*`). A total of **42 upgrade entries** (`24 PLG` + `18 TEAM`) were identified across all 5 categories:

| Category (五类归属) | `PLG` Count | `TEAM` Count | Total |
|---|---:|---:|---:|
| `UI 标志` (`BADGE`) | 5 | 3 | **8** |
| `动画效果` (`MOTION`) | 5 | 3 | **8** |
| `选择选项` (`SELECT`) | 5 | 4 | **9** |
| `老式按钮` (`BUTTON`) | 4 | 3 | **7** |
| `UI 设计` (`DESIGN`) | 5 | 5 | **10** |
| **Total** | **24** | **18** | **42** |

---

## 2. Per-File Coverage Checklist (49 Files Enumerated: 33 Non-Test Audited, 16 Test Excluded)

| # | Relative Path (from `d:\Heming`) | Type | Lines | Audit Status | Notes |
|---|---|---|---:|---|---|
| 1 | `packages/web/src/components/PluginsPage.tsx` | Non-test | 852 | Audited (L1–L852) | Top-level Plugins/Capabilities host |
| 2 | `packages/web/src/components/SkillsPage.tsx` | Non-test | 1020 | Audited (L1–L1020) | `SkillsView` + legacy `SkillsPage` wrapper |
| 3 | `packages/web/src/components/InterfacesPage.tsx` | Non-test | 759 | Audited (L1–L759) | `InterfacesView` + legacy `InterfacesPage` wrapper |
| 4 | `packages/web/src/components/TeamPage.tsx` | Non-test | 954 | Audited (L1–L954) | Top-level Team page (workspace/feed/board) |
| 5 | `packages/web/src/components/TeamBoardPage.tsx` | Non-test | 312 | Audited (L1–L312) | Legacy activity board view (`TeamBoardView`) |
| 6 | `packages/web/src/components/mcp/SystemCapabilityStatus.tsx` | Non-test | 182 | Audited (L1–L182) | Built-in MCP capability status strip |
| 7 | `packages/web/src/components/mcp/SystemCapabilityStatus.test.tsx` | Test | 196 | Excluded (Test) | — |
| 8 | `packages/web/src/components/plugins/BundlePluginCard.tsx` | Non-test | 173 | Audited (L1–L173) | Bundle/widget plugin card |
| 9 | `packages/web/src/components/plugins/BundlePluginCard.test.tsx` | Test | 146 | Excluded (Test) | — |
| 10 | `packages/web/src/components/plugins/InstallDialog.tsx` | Non-test | 582 | Audited (L1–L582) | Plugin install/update & signature preview modal |
| 11 | `packages/web/src/components/plugins/InstallDialog.catalog.test.tsx` | Test | 121 | Excluded (Test) | — |
| 12 | `packages/web/src/components/plugins/OnlineCatalogPanel.tsx` | Non-test | 165 | Audited (L1–L165) | Inline cloud plugin catalog panel |
| 13 | `packages/web/src/components/plugins/OnlineCatalogPanel.test.tsx` | Test | 103 | Excluded (Test) | — |
| 14 | `packages/web/src/components/plugins/PluginBundlePage.tsx` | Non-test | 412 | Audited (L1–L412) | Sandboxed `widget://` iframe plugin page host |
| 15 | `packages/web/src/components/plugins/PluginBundlePage.test.tsx` | Test | 669 | Excluded (Test) | — |
| 16 | `packages/web/src/components/plugins/PluginCard.tsx` | Non-test | 197 | Audited (L1–L197) | Installed declarative plugin card |
| 17 | `packages/web/src/components/plugins/PluginDeclarativePage.tsx` | Non-test | 548 | Audited (L1–L548) | Declarative block-based plugin page host |
| 18 | `packages/web/src/components/plugins/PluginDeclarativePage.test.tsx` | Test | 315 | Excluded (Test) | — |
| 19 | `packages/web/src/components/plugins/PluginDetailDialog.tsx` | Non-test | 474 | Audited (L1–L474) | Plugin detail modal + kind toggles + tool packs |
| 20 | `packages/web/src/components/plugins/PluginDetailDialog.test.tsx` | Test | 93 | Excluded (Test) | — |
| 21 | `packages/web/src/components/plugins/PluginHomeCards.tsx` | Non-test | 127 | Audited (L1–L127) | Home plugin summary cards & quick actions |
| 22 | `packages/web/src/components/plugins/PluginHomeCards.test.tsx` | Test | 179 | Excluded (Test) | — |
| 23 | `packages/web/src/components/plugins/PluginPageHost.tsx` | Non-test | 38 | Audited (L1–L38) | Pure router wrapper (no direct visual defects) |
| 24 | `packages/web/src/components/plugins/PluginPageIcon.tsx` | Non-test | 70 | Audited (L1–L70) | Icon token mapper for declarative pages |
| 25 | `packages/web/src/components/plugins/PluginPermissionList.tsx` | Non-test | 74 | Audited (L1–L74) | Permission declaration summary box |
| 26 | `packages/web/src/components/plugins/PluginPermissionList.test.tsx` | Test | 63 | Excluded (Test) | — |
| 27 | `packages/web/src/components/plugins/PluginRepositoryDialog.tsx` | Non-test | 200 | Audited (L1–L200) | Cloud plugin repository search & install modal |
| 28 | `packages/web/src/components/plugins/PluginStats.tsx` | Non-test | 75 | Audited (L1–L75) | Capability overview stats strip |
| 29 | `packages/web/src/components/plugins/PluginToolPanel.tsx` | Non-test | 293 | Audited (L1–L293) | Tool catalog search, collapsible groups & packs |
| 30 | `packages/web/src/components/plugins/PluginToolPanel.test.tsx` | Test | 167 | Excluded (Test) | — |
| 31 | `packages/web/src/components/plugins/PluginsPage.capabilities.test.tsx` | Test | 1143 | Excluded (Test) | — |
| 32 | `packages/web/src/components/plugins/RemovePluginDialog.tsx` | Non-test | 49 | Audited (L1–L49) | Uses `ConfirmDialog` + `Button` (`size="md"`) |
| 33 | `packages/web/src/components/plugins/SystemPluginCard.tsx` | Non-test | 51 | Audited (L1–L51) | Built-in pinned read-only system plugin card |
| 34 | `packages/web/src/components/plugins/UnitDiagnostics.tsx` | Non-test | 133 | Audited (L1–L133) | Capability unit diagnostics panel |
| 35 | `packages/web/src/components/plugins/UnitListView.tsx` | Non-test | 468 | Audited (L1–L468) | Unified capability unit list & filters |
| 36 | `packages/web/src/components/plugins/UnitListView.test.tsx` | Test | 327 | Excluded (Test) | — |
| 37 | `packages/web/src/components/plugins/shared.tsx` | Non-test | 126 | Audited (L1–L126) | Shared styles, `Switch` re-export, `DiffChips` |
| 38 | `packages/web/src/components/plugins/viewModel.ts` | Non-test | 475 | Audited (L1–L475) | Pure view-model logic & label text formatting |
| 39 | `packages/web/src/components/plugins/viewModel.filter.test.ts` | Test | 99 | Excluded (Test) | — |
| 40 | `packages/web/src/components/skills/SkillHubPanel.tsx` | Non-test | 1410 | Audited (L1–L1410) | Community skill marketplace, key/preview/bulk modals |
| 41 | `packages/web/src/components/skills/SkillHubPanel.test.tsx` | Test | 679 | Excluded (Test) | — |
| 42 | `packages/web/src/components/team/TeamActivityPanel.tsx` | Non-test | 212 | Audited (L1–L212) | Workspace event timeline collapsible card |
| 43 | `packages/web/src/components/team/TeamPlanPanel.tsx` | Non-test | 341 | Audited (L1–L341) | Team plans & linked task progress card |
| 44 | `packages/web/src/components/team/TeamSchedulePanel.tsx` | Non-test | 115 | Audited (L1–L115) | Due-date schedule buckets collapsible card |
| 45 | `packages/web/src/components/team/TeamTaskBoard.tsx` | Non-test | 503 | Audited (L1–L503) | Drag-and-drop 5-column Kanban task board |
| 46 | `packages/web/src/components/team/TeamTaskBoard.test.tsx` | Test | 344 | Excluded (Test) | — |
| 47 | `packages/web/src/components/team/TeamTaskPanel.tsx` | Non-test | 1348 | Audited (L1–L1348) | Full task list, inline forms, comments, review |
| 48 | `packages/web/src/components/team/TeamWorkspace.tsx` | Non-test | 1260 | Audited (L1–L1260) | Team sidebar, summary, members, report/discover |
| 49 | `packages/web/src/components/team/TeamWorkspace.test.tsx` | Test | 1779 | Excluded (Test) | — |

*(Note: `PluginPageHost.tsx` and `viewModel.ts` contain pure routing/data logic with zero direct JSX/styling defects; `RemovePluginDialog.tsx` wraps `ConfirmDialog` cleanly aside from shared `Button` sizing covered in `UPG-PLG-BUTTON-001`.)*

---

## 3. Part A — Plugins Host, Skills, Interfaces & MCP (`UPG-PLG-*`)

### Category 1: UI 标志 (`BADGE`)

#### `UPG-PLG-BADGE-001`
- **Upgrade ID**: `UPG-PLG-BADGE-001`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/web` — Plugins Host (`PluginCard`, `BundlePluginCard`, `UnitRow`, `InstallDialog`, `SystemPluginCard`, `PluginBundlePage`)
- **Source Location**:
  - `packages/web/src/components/plugins/PluginCard.tsx` (`PluginCard` `.plugin-icon-tile`, `L70-L75`)
  - `packages/web/src/components/plugins/BundlePluginCard.tsx` (`BundlePluginCard` `.plugin-icon-tile`, `L86-L88`)
  - `packages/web/src/components/plugins/UnitListView.tsx` (`UnitRow` `.plugin-icon-tile`, `L188-L190`)
  - `packages/web/src/components/plugins/InstallDialog.tsx` (`InstallDialog` `.plugin-icon-tile`, `L368-L373`)
  - `packages/web/src/components/plugins/SystemPluginCard.tsx` (`SystemPluginCard` `.plugin-icon-tile`, `L21-L23`)
  - `packages/web/src/components/plugins/PluginBundlePage.tsx` (`PluginBundlePage` `.plugin-icon-tile`, `L333-L335`)
- **Current Issue**: Renders raw uppercase first-letter stand-ins (`Array.from(name)[0]?.toUpperCase()`) inside a `36px` (`h-9 w-9`) `.plugin-icon-tile` (`index.css:943-952`) using `8%` accent tint, and mixes `28px` (`h-7 w-7`), `32px` (`h-8 w-8`), and `36px` (`h-9 w-9`) tiles without dark-mode inner top highlights or designed SVG geometric marks.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.1` ("Brand Marks & Logos" `.ic-tile` `40px`, `border-radius: calc(var(--tile) * 0.28)` = `11.2px`, `72%` white mix + `1px` `--line` inset + `0 1px 2px` shadow; "Designed Client Marks" `.mark[data-mark]` or `.mark--initial` in display `600` on `--accent` rounded square `calc(var(--r-sm) * 0.75)`); `§5.2` (banned monochrome letter-in-circle stand-ins).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Standardize card tiles to `40x40px` (`--tile: 40px`, `border-radius: 11px`) for cards/dialogs and `32x32px` (`border-radius: 9px`) for compact headers (`PluginBundlePage`). When a plugin declares `contributions.page.icon` or matches a built-in mark, render `<PluginPageIcon>` inside `.ic-tile`; when fallback initial is needed, use `.mark--initial` (`--font-display` `600`, `--heming-accent` fill, `--heming-on-accent` glyph, `border-radius: 6px`).
  - **Light & Dark**: Light `.ic-tile` uses `background: color-mix(in oklab, var(--surface) 72%, var(--subtle))`, `border: 1px solid var(--line)`, `box-shadow: 0 1px 2px rgb(0 0 0 / 0.04)`. Dark `.ic-tile` uses `background: var(--panel)`, `1px` inner top highlight `inset 0 1px 0 oklch(1 0 0 / 0.06)`, `border: 1px solid var(--line)`.
  - **Interactive States & Motion**: Static decorative mark (`aria-hidden="true"`), no hover/press transform; `prefers-reduced-motion`: N/A.

#### `UPG-PLG-BADGE-002`
- **Upgrade ID**: `UPG-PLG-BADGE-002`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/web` — Plugins Host (`shared.tsx` Diff Badges)
- **Source Location**: `packages/web/src/components/plugins/shared.tsx` (`diffChipCls`, `diffTone`, `DiffChips`, `L41-L71`)
- **Current Issue**: Hardcodes Tailwind light-only palette literals (`border-emerald-200 bg-emerald-50 text-emerald-700`, `border-amber-200 bg-amber-50 text-amber-700`, `border-red-200 bg-red-50 text-red-700`) with `rounded-sm` (`2px`) and `text-ui-xs` (`12px`). In Dark Mode (`[data-theme="dark"]`), `bg-emerald-50` / `bg-amber-50` / `bg-red-50` render jarring bright pastel blocks that break surface hierarchy.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.1` (".ui-chip" `height: 22px`, `border-radius: 6px`, `13px/500`); `§3.5.5` (".ui-diff" OKLCH semantic mix tokens `oklch(0.66 0.15 150)` add / `oklch(0.62 0.19 25)` del mixed into `--u-bg`); `§2.2` (no hardcoded light colors).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Replace `diffChipCls` + `diffTone` with `.ui-chip` geometry (`height: 22px`, `padding: 0 8px`, `border-radius: 6px`, `13px`, `font-weight: 500`, tabular prefix `+` / `~` / `-`).
  - **Light & Dark**:
    - `add`: `background: color-mix(in oklab, var(--success) 12%, var(--surface))`, `color: var(--success)`, `box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--success) 28%, transparent)`.
    - `change`: `background: color-mix(in oklab, var(--warn) 12%, var(--surface))`, `color: var(--warn)`, `box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--warn) 28%, transparent)`.
    - `remove`: `background: var(--danger-soft)`, `color: var(--danger)`, `box-shadow: inset 0 0 0 1px var(--danger-line)`.
  - **Interactive States & Motion**: Non-interactive display chip (`default` only); `prefers-reduced-motion`: N/A.

#### `UPG-PLG-BADGE-003`
- **Upgrade ID**: `UPG-PLG-BADGE-003`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/web` — Plugins Host, MCP, Interfaces & Skills Hub (Status Pills & Chip Proliferation)
- **Source Location**:
  - `packages/web/src/components/mcp/SystemCapabilityStatus.tsx` (`STATE_CLASS`, `L39-L45`, `L126-L144`)
  - `packages/web/src/components/InterfacesPage.tsx` (`InterfacesView.renderServerCard`, `L335-L358`)
  - `packages/web/src/components/plugins/UnitListView.tsx` (`HealthBadge`, `L96-L111`; `UnitRow`, `L196-L201`, `L446-L451`)
  - `packages/web/src/components/plugins/UnitDiagnostics.tsx` (`UnitDiagnostics`, `L111-L113`)
  - `packages/web/src/components/skills/SkillHubPanel.tsx` (`BulkUpdateDialog`, `L638-L640`; skill cards, `L1258-L1279`)
  - `packages/web/src/components/plugins/PluginHomeCards.tsx` (`PluginHomeCardTile`, `L88-L92`)
- **Current Issue**: Three conflicting chip shapes exist: `rounded-full` borderless pills without status dots (`SystemCapabilityStatus:136`, `InterfacesPage:336`), `rounded-sm border` square badges (`UnitListView:106,197,447`, `UnitDiagnostics:111`, `SkillHubPanel:638`), and `ui-chip` (`20px`, `12px`). Furthermore, `SkillHubPanel:1258-1279` packs up to 9 identical `ui-chip` pills onto a single community skill card (version, status, official, installed, update, API key, categories, downloads, stars).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.1` ("Status Chips & Tags": `.ui-chip` `height: 22px`, `padding: 0 8px`, `border-radius: 6px`, `13px/500`, `inset 0 0 0 1px var(--u-line)`, `6px` status dot `::before` at `0.55` opacity, `.ui-chip--accent`, `.ui-chip--live`).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Unify all status chips onto `22px` tall, `6px`-radius `.ui-chip` (`13px` font, `500` weight, `inset 0 0 0 1px var(--line)`). Status chips (`已连接`/`连接中…`/`错误`/`生效`/`健康度`) include a `6px` circle dot `::before`. Metadata tags (categories, download/star counts in `SkillHubPanel`) demote to plain muted inline metadata (`13px` `text-muted` with `·` separator and `tabular-nums`), keeping `<= 2` status chips per card header.
  - **Light & Dark**: Neutral chip: `background: color-mix(in oklab, var(--ink) 4%, transparent)`, `color: var(--muted)`. Semantic ok/warn/danger/accent chips use `13%` color tint bg + `22%` inset ring in both themes.
  - **Interactive States & Motion**: `connecting` / `live` status dots use `.ui-chip--live::before` (`opacity: 1 <-> 0.35`, `1.6s ease-in-out infinite`); `prefers-reduced-motion: reduce` freezes dot at `opacity: 1`.

#### `UPG-PLG-BADGE-004`
- **Upgrade ID**: `UPG-PLG-BADGE-004`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/web` — Plugins Host (`PluginCard`, `BundlePluginCard`, `PluginPageIcon`, `PluginDeclarativePage`)
- **Source Location**:
  - `packages/web/src/components/plugins/PluginCard.tsx` (`PluginCard`, `L80-L88`)
  - `packages/web/src/components/plugins/BundlePluginCard.tsx` (`BundlePluginCard`, `L94-L102`)
  - `packages/web/src/components/plugins/PluginPageIcon.tsx` (`ICON_COMPONENTS`, `L32-L70`)
  - `packages/web/src/lib/pages/icons.ts` (`PLUGIN_PAGE_ICON_IDS`, `L9-L31`)
  - `packages/web/src/components/plugins/PluginDeclarativePage.tsx` (`DeclarativePageBody`, `L521-L524`)
- **Current Issue**: `.plugin-dot` renders a plain static `7px` circle beside `"已启用"`/`"已停用"` outside any `.ic-state` or `.ui-chip` token system, while `PluginPageIcon` maps 21 distinct semantic icon IDs (`activity`, `calendar`, `chart`, `globe`, `grid`, `hammer`, `key`, `list`, `play`, `terminal`, etc.) onto only 14 reused Heming icons with mixed sizes (`14/18/20px`) and inconsistent stroke weights (`icons.tsx` vs `1.5px` Lucide standard).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.1` ("Status Indicators & Life Signs": `.ic-state` `6px` dot + word with `--ok: #2f9e5b`; "UI Line Glyphs": `@iconify-json/lucide` `16–24px`, `stroke-width: 1.5`, `stroke-linecap: round; stroke-linejoin: round`, `currentColor`).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Replace `.plugin-dot` with `.ic-state` (`6px` dot + `13px/500` label, `gap: 6px`). Provide distinct 1:1 Lucide `stroke-width: 1.5` line glyphs for all 21 `PluginPageIconId` values at standardized sizes (`16px` nav/compact, `20px` page header).
  - **Light & Dark**: `.ic-state--on` dot uses `--success` (`#1d6b3a` light / `#6bd08a` dark); warn/partial uses `--warn`; off uses `--muted`.
  - **Interactive States & Motion**: Non-interactive indicator; `prefers-reduced-motion`: N/A.

#### `UPG-PLG-BADGE-005`
- **Upgrade ID**: `UPG-PLG-BADGE-005`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/web` — Plugins Host (`PluginStats`, `PluginBundlePage`, `InstallDialog`, `PluginsPage`)
- **Source Location**:
  - `packages/web/src/components/plugins/PluginStats.tsx` (`PluginStats` using `Stat`, `L52-L73`, `packages/web/src/components/ui/Stat.tsx` (`L39-L41`))
  - `packages/web/src/components/plugins/PluginBundlePage.tsx` (`PluginBundlePage`, `L340-L340`)
  - `packages/web/src/components/plugins/InstallDialog.tsx` (`InstallDialog`, `L306-L307`)
  - `packages/web/src/components/plugins/PluginHomeCards.tsx` (`PluginHomeCardTile` `.ui-micro` items/detail/pluginName, `L99-L107`)
  - `packages/web/src/components/PluginsPage.tsx` (`PluginsPage`, `L615-L617`, `L747-L749`)
- **Current Issue**: Uses `.ui-stat-label` (`12px` mono uppercase with `letter-spacing: 0.08em`) and `.ui-micro` (`12px` font) for labels, hints, and version markers across `PluginStats`, `PluginBundlePage`, `InstallDialog`, and `PluginsPage`.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §2.4` ("Type Scale & Floors": `label` `13px` absolute page floor, `font-weight: 500`, sentence case, `letter-spacing: 0.01em` — never tracked all-caps/small-caps; `stat` `clamp(28px, .952vw + 24.29px, 38px)`); `§5.1` (banned `<13px` labels and tracked ALL-CAPS eyebrows).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Replace `.ui-stat-label` uppercase tracked mono with sentence-case `13px` `font-weight: 500` `letter-spacing: 0.01em` in `--muted` (or subtle `--editorial-rule` copper tint without `text-transform: uppercase`). Upgrade `.ui-micro` usages carrying label/version/hint copy to `13px` (`--text-ui-sm`, `line-height: 1.45`), preserving `font-variant-numeric: tabular-nums` on version/stat numbers.
  - **Light & Dark**: `--muted` (`#6f6f6f` light / `#9aa0a8` dark, `>=4.5:1` contrast).
  - **Interactive States & Motion**: `Stat` number entrance `.ui-counter` runs once on initial mount (`280ms` `translateY(0.4em) -> 0`, `--m-ease-enter`); `prefers-reduced-motion: reduce` disables transform/animation immediately.

---

### Category 2: 动画效果 (`MOTION`)

#### `UPG-PLG-MOTION-001`
- **Upgrade ID**: `UPG-PLG-MOTION-001`
- **Category**: `动画效果`
- **Module / Surface**: `packages/web` — Plugins Host & Skills (`PluginCard`, `BundlePluginCard`, `SystemPluginCard`, `UnitRow`, `SkillsView`)
- **Source Location**:
  - `packages/web/src/components/plugins/PluginCard.tsx` (`PluginCard`, `L67-L67`)
  - `packages/web/src/components/plugins/BundlePluginCard.tsx` (`BundlePluginCard`, `L83-L83`)
  - `packages/web/src/components/plugins/SystemPluginCard.tsx` (`SystemPluginCard`, `L18-L18`)
  - `packages/web/src/components/plugins/UnitListView.tsx` (`UnitRow`, `L185-L185`)
  - `packages/web/src/components/SkillsPage.tsx` (`groupsPanel`, `L746-L746`, `L783-L783`)
- **Current Issue**: `.plugin-card` (`index.css:953-965`) triggers `transform: translateY(-1px)` and `--shadow-interactive` on hover even on non-interactive cards (`SystemPluginCard`, `UnitRow`), lacks `@media (hover: hover) and (pointer: fine)` gating (causing sticky hover states on touchscreens), uses symmetric `180ms` in/out duration, and `SkillsPage:783` dims card actions to `opacity-70` until hover (`opacity-100`).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.2` ("Duration Tokens": `--m-in: 150ms`, `--m-out: 120ms`; "Layer 3: Hover & Micro-Interactions": gated behind `@media (hover: hover) and (pointer: fine)`, only linked/interactive cards lift `translateY(-2px)` `180ms in / 120ms out` with hover-only soft shadow; static cards remain flat).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Remove `.plugin-card` lift from static cards (`SystemPluginCard`, `UnitRow`); keep hover border darkening (`8% -> 16%` ink) and `translateY(-2px)` + hover shadow exclusively on clickable cards (`PluginHomeCardTile`) inside `@media (hover: hover) and (pointer: fine)`. Remove `opacity-70` hiding on `SkillsPage:783` so action buttons stay crisp at `opacity: 1` at rest.
  - **Light & Dark**: Hover border `color-mix(in oklab, var(--ink) 16%, transparent)`, hover-only shadow `0 14px 32px -18px rgb(0 0 0 / 0.16)` (light) / `0 14px 32px -18px rgb(0 0 0 / 0.65)` (dark).
  - **Interactive States & Motion**: `transition: transform 180ms cubic-bezier(.22, 1, .36, 1), border-color 180ms cubic-bezier(.2, .8, .2, 1), box-shadow 180ms cubic-bezier(.2, .8, .2, 1)` on enter; `120ms` on leave. Under `prefers-reduced-motion: reduce`, `transform: none` and `transition: border-color 120ms ease`.

#### `UPG-PLG-MOTION-002`
- **Upgrade ID**: `UPG-PLG-MOTION-002`
- **Category**: `动画效果`
- **Module / Surface**: `packages/web` — Plugins Host & Skills (`UnitListView`, `PluginsPage`, `InstallDialog`, `SkillDetailDrawer`, `SkillHubPanel`)
- **Source Location**:
  - `packages/web/src/components/plugins/UnitListView.tsx` (`UnitListView`, `L433-L434`)
  - `packages/web/src/components/PluginsPage.tsx` (`PluginsPage`, `L566-L566`)
  - `packages/web/src/components/plugins/InstallDialog.tsx` (`InstallDialog`, `L366-L366`)
  - `packages/web/src/components/SkillsPage.tsx` (`SkillDetailDrawer`, `L415-L428`)
  - `packages/web/src/components/skills/SkillHubPanel.tsx` (`KeyDialog`, `L194-L200`; `InstallPreviewDialog`, `L486-L492`; `BulkUpdateDialog`, `L590-L596`)
- **Current Issue**: `UnitListView:433` applies `plugin-rise` with `animationDelay: Math.min(index, 8) * 28ms` stagger on list items (which re-fires whenever filters change or tabs mount), whereas `SkillDetailDrawer` and `SkillHubPanel`'s 3 overlay dialogs pop into view instantaneously with zero drawer/panel motion (`opacity`/`transform` jump).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.2` ("Duration Tokens": `--m-panel: 200ms` open, `--m-close: 120ms` close; `--m-ease-enter: cubic-bezier(.22, 1, .36, 1)`); `§5.2` ("Banned Component & Interaction Patterns": stagger reveals on list rows/cards).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Remove `animationDelay` stagger from `UnitListView` rows so filtering/tab-switching is instant and crisp (`0ms` delay, optional single subtle `opacity` settle `150ms` on initial view). Add slide-in panel animation (`translateX(16px) -> 0`, `opacity: 0 -> 1`, `200ms cubic-bezier(.22, 1, .36, 1)`) for `SkillDetailDrawer` and `200ms` scale/fade (`scale(0.985) -> 1`, `opacity: 0 -> 1`) for `Dialog` overlays + `120ms` backdrop scrim fade.
  - **Light & Dark**: Scrim transitions smoothly to `--scrim` (`rgb(0 0 0 / 0.20)` light / `0.55` dark).
  - **Interactive States & Motion**: `prefers-reduced-motion: reduce` sets `animation: none; transition: opacity 120ms linear` (zero translate/scale).

#### `UPG-PLG-MOTION-003`
- **Upgrade ID**: `UPG-PLG-MOTION-003`
- **Category**: `动画效果`
- **Module / Surface**: `packages/web` — Plugins Host, MCP, Interfaces & Skills Hub (Async Loading & Busy States)
- **Source Location**:
  - `packages/web/src/components/mcp/SystemCapabilityStatus.tsx` (`SystemCapabilityStatus`, `L135-L157`)
  - `packages/web/src/components/InterfacesPage.tsx` (`InterfacesView`, `L355-L382`, `L485-L486`)
  - `packages/web/src/components/plugins/PluginBundlePage.tsx` (`PluginBundlePage`, `L383-L387`)
  - `packages/web/src/components/plugins/OnlineCatalogPanel.tsx` (`OnlineCatalogPanel`, `L88-L88`, `L137-L137`)
  - `packages/web/src/components/plugins/InstallDialog.tsx` (`InstallDialog`, `L423-L423`)
  - `packages/web/src/components/skills/SkillHubPanel.tsx` (`SkillHubPanel`, `L1094-L1094`, `L1230-L1230`, `L1304-L1304`)
- **Current Issue**: All async states (reconnecting MCP servers, verifying plugin signatures, downloading bundles/manifests, loading sandboxed plugin iframe, executing test tool calls, fetching community skills) show plain text strings (`"连接中…"`, `"校验中…"`, `"下载中…"`, `"正在加载插件页面…"`) with no inline spinner or visual loading indicator, causing layout shift when label lengths change.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.2` ("Loading & Async Feedback": inline `.ui-spin` `12x12px`, `1.5px` border with `30%` track + `currentColor` top arc at `700ms linear infinite`; `.ui-diff__apply.is-wait` preserving button width without layout shift).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Introduce `<Spinner size={12} />` (`.ui-spin`: `12x12px`, `1.5px solid color-mix(in oklab, currentColor 30%, transparent)`, `border-top-color: currentColor`, `border-radius: 999px`) inside busy buttons (`min-width` preserved so text swap doesn't jump layout) and beside inline `"校验中"` / `"连接中"` indicators. Replace bare `"正在读取…"` text in `PluginBundlePage` / `OnlineCatalogPanel` / `SkillHubPanel` with `Skeleton` card/line blocks.
  - **Light & Dark**: `currentColor` adapts automatically to `--heming-on-accent` (primary), `--ink` (ghost), and `--warn`/`--muted` (status chips).
  - **Interactive States & Motion**: `disabled` / `aria-busy="true"` state spins at `700ms linear infinite`; `prefers-reduced-motion: reduce` replaces continuous rotation with static `0.75` opacity ring + `"…"`.

#### `UPG-PLG-MOTION-004`
- **Upgrade ID**: `UPG-PLG-MOTION-004`
- **Category**: `动画效果`
- **Module / Surface**: `packages/web` — Plugins Host & Skills (`PageTabs`, `SkillsView` Tablist, `PluginToolPanel`, `SkillHubPanel`)
- **Source Location**:
  - `packages/web/src/components/PluginsPage.tsx` (`PageTabs`, `L552-L558`, `packages/web/src/lib/ui/tabStyles.ts` (`L12-L22`))
  - `packages/web/src/components/SkillsPage.tsx` (`SkillsView` tablist, `L873-L905`)
  - `packages/web/src/components/plugins/PluginToolPanel.tsx` (`PluginToolPanel`, `L164-L180`)
  - `packages/web/src/components/skills/SkillHubPanel.tsx` (`HubDetailDialog`, `L454-L461`)
- **Current Issue**: `PageTabs` snaps a static `border-b-ink` line via `transition-colors` only; `SkillsView` tablist swaps `primary`/`ghost` button fills instantaneously; `PluginToolPanel` toggles group visibility with a plain text `"展开"/"收起"` button and zero chevron/motion; `HubDetailDialog` uses a raw unstyled `<details>` (`L455`) displaying the native browser disclosure triangle instead of `.ui-disclosure`.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.3` ("Tabs": `.m-tab-ind` FLIP transform indicator sliding in `240ms --m-ease-io`, zero layout thrash); `index.css:459-477` (`.ui-disclosure` + `.ui-disclosure-chevron` `90deg` rotation in `120ms`).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Upgrade `PageTabs` and `SkillsView` tab indicators to track active tab bounds via FLIP `transform: translateX(...) scaleX(...)` (`240ms cubic-bezier(.65, 0, .35, 1)`). Convert `PluginToolPanel` collapse toggle to include `.ui-disclosure-chevron` (`14px` rotated `90deg` when open) and convert `HubDetailDialog`'s `<details>` (`L455`) to `.ui-disclosure`.
  - **Light & Dark**: Active indicator uses `--heming-accent` (underline/pill); chevron uses `--muted` -> `--ink` on hover.
  - **Interactive States & Motion**: Tab indicator slides only on click (never auto-timed); `prefers-reduced-motion: reduce` snaps indicator and chevron rotation in `0ms`.

#### `UPG-PLG-MOTION-005`
- **Upgrade ID**: `UPG-PLG-MOTION-005`
- **Category**: `动画效果`
- **Module / Surface**: `packages/web` — Plugins Host (`UnitListView`, `PluginCard`, `InstallDialog`)
- **Source Location**:
  - `packages/web/src/components/plugins/UnitListView.tsx` (`UnitListView`, `L279-L285`, `L434-L437`)
  - `packages/web/src/components/plugins/PluginCard.tsx` (`PluginCard`, `L67-L67`)
  - `packages/web/src/components/plugins/InstallDialog.tsx` (`InstallDialog` dropzone, `L299-L303`)
- **Current Issue**: `UnitListView:434` animates `outline` highlight via `transition-shadow` over `180ms`, `PluginCard:67` snaps `ring-2 ring-ink/25` without focus/attention cue, and `InstallDialog:299` drag-over dropzone only switches `border-color`/`background-color` without clear drop-target readiness feedback. Additionally, Tailwind `transition-colors` defaults to `180ms` on focus rings where `taste_spec.md` mandates `0s` snap.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.2` ("Focus rings (`2px solid --action`, `2px` offset) snap instantaneously (`transition-duration: 0s`)"; `--m-in: 150ms`, `--m-out: 120ms`).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Keep `:focus-visible` outline (`2px solid var(--heming-accent)`, `2px` offset) at `transition-duration: 0s`. For command-palette locate highlights (`UnitListView` / `PluginCard`), pulse border/accent hairline cleanly via `border-color` + `box-shadow: 0 0 0 2px color-mix(in oklab, var(--heming-accent) 30%, transparent)` (`150ms in / 300ms fade-out`). For `InstallDialog` dropzone, transition `border-color` and `background-color` in `150ms --m-ease`.
  - **Light & Dark**: Accent focus/locate ring adapts via `--heming-accent` (`#1a1a1a` light / `#e8eaed` dark or user accent).
  - **Interactive States & Motion**: `prefers-reduced-motion: reduce`: instant `0ms` highlight swap without box-shadow fade.

---

### Category 3: 选择选项 (`SELECT`)

#### `UPG-PLG-SELECT-001`
- **Upgrade ID**: `UPG-PLG-SELECT-001`
- **Category**: `选择选项`
- **Module / Surface**: `packages/web` — Plugins Host & Skills (`PluginCard`, `BundlePluginCard`, `PluginToolPanel`, `PluginDetailDialog`, `SkillsView`, `shared.tsx`)
- **Source Location**:
  - `packages/web/src/components/plugins/shared.tsx` (`Switch`, `L39-L39` -> `packages/web/src/components/ui/Switch.tsx` (`L31-L52`))
  - `packages/web/src/components/plugins/PluginCard.tsx` (`L101-L105`)
  - `packages/web/src/components/plugins/BundlePluginCard.tsx` (`L112-L117`)
  - `packages/web/src/components/plugins/PluginToolPanel.tsx` (`L201-L205`)
  - `packages/web/src/components/plugins/PluginDetailDialog.tsx` (`L192-L197`, `L337-L349`, `L365-L370`)
  - `packages/web/src/components/SkillsPage.tsx` (`L768-L772`)
- **Current Issue**: `Switch` renders a tiny `32x18px` pill with `14px` knob, animates `left-[2px]` / `left-[16px]` (`transition-all` — layout property!), relies on `--switch-off: #d8d8d8` (insufficient contrast against `#ffffff` surface: `1.44:1` vs WCAG `>=3:1`!), and lacks tactile `:active` stretch.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.3` ("Toggle Switches" `.m-switch`: `40x24px` pill, `border-radius: 999px`, off track `48% ink + bg` `>=3.3:1` contrast / `58%` hover, on track `var(--action)`, `18x18px` knob translating `16px` via `transform` in `180ms --m-ease`, `:active` `scaleX(1.22)` press in `90ms`).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Upgrade shared `Switch` to `40x24px` (`border-radius: 999px`), `18x18px` knob positioned at `top: 3px; left: 3px` translating `transform: translateX(16px)` when `aria-checked="true"`. Replace `transition-all` + `left-*` with `transition: transform 180ms cubic-bezier(.2, .8, .2, 1), background-color 150ms ease`.
  - **Light & Dark**: Off track uses `color-mix(in oklab, var(--ink) 48%, var(--surface))` (`>=3.3:1` contrast in both Light and Dark; `58%` on hover); on track uses `--heming-accent`; knob uses `--surface` (off) / `--heming-on-accent` (on).
  - **Interactive States & Motion**: `active:not(:disabled)` stretches knob `scaleX(1.22)` (`90ms`, anchored to right edge via `translateX(12px) scaleX(1.22)` when checked); `focus-visible` `2px` `--heming-accent` ring (`0s`); `disabled` `opacity: 0.45`, `cursor: not-allowed`; `prefers-reduced-motion: reduce`: knob jumps immediately with `0ms` transition.

#### `UPG-PLG-SELECT-002`
- **Upgrade ID**: `UPG-PLG-SELECT-002`
- **Category**: `选择选项`
- **Module / Surface**: `packages/web` — Plugins Host & Interfaces (`InstallDialog`, `InterfacesView`)
- **Source Location**:
  - `packages/web/src/components/plugins/InstallDialog.tsx` (`trustAcked`, `trustPublisher`, `ackKeyChange` checkboxes, `L526-L531`, `L551-L556`, `L562-L567`)
  - `packages/web/src/components/InterfacesPage.tsx` (`参与对话` checkbox `L364-L372`, per-tool enable checkbox `L438-L445`)
- **Current Issue**: Renders raw OS-default `<input type="checkbox">` (~`13x13px` box) without `.m-check` styling, without `44px` hit wrapper on table cells (`InterfacesPage:438`), and without focus/hover/checked checkmark geometry or animation.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.3` ("Checkboxes & Checklists" `.m-check`: `appearance: none`, `20x20px`, `border-radius: 6px`, `1px` border `48% ink` / `64%` hover, `--action` fill on `:checked`, drawn `10x6px` `-45deg` checkmark animating `opacity: 0->1` `100ms` and `scale(.7)->1` `160ms --m-ease`).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Introduce shared `Checkbox` (`.m-check`): `appearance: none`, `20x20px`, `border-radius: 6px`, wrapped in a `min-h-[44px]` or `.ui-hit` click target in `InterfacesPage` table rows and `InstallDialog` confirmation boxes. Checked state draws `::before` `10x6px` `2px` border checkmark at `-45deg`.
  - **Light & Dark**: Unchecked border `color-mix(in oklab, var(--ink) 48%, transparent)` (`64%` hover), surface fill `--surface`; checked fill `--heming-accent`, checkmark `--heming-on-accent`.
  - **Interactive States & Motion**: Hover darkens border (`120ms`); checked checkmark animates `opacity 100ms` + `scale(0.7 -> 1) 160ms cubic-bezier(.2, .8, .2, 1)`; `focus-visible` snaps `2px` ring (`0s`); `prefers-reduced-motion: reduce`: checkmark renders at `scale(1)` immediately.

#### `UPG-PLG-SELECT-003`
- **Upgrade ID**: `UPG-PLG-SELECT-003`
- **Category**: `选择选项`
- **Module / Surface**: `packages/web` — Interfaces & Skills Hub (`InterfacesView`, `SkillHubPanel`)
- **Source Location**:
  - `packages/web/src/components/InterfacesPage.tsx` (`transport` `<select>`, `L585-L593`)
  - `packages/web/src/components/skills/SkillHubPanel.tsx` (`sort` `<select>`, `L1176-L1185`)
- **Current Issue**: Uses native `<select>` styled with `ui-input` (`32px` height in `InterfacesPage`, shrunk further to `h-7` = `28px` in `SkillHubPanel:1180` with `13px` text), displaying unstyled OS dropdown menus and lacking custom chevron, `44px` height, `16px` mobile-safe text, and focus halo.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.3` ("Selects & Form Fields": `height: 44px`, `padding: 0 12px`, `1px solid var(--line-strong)`, `16px` font, hover `48% ink` `120ms`, focus `0s` `border-color: var(--action)` + `4px` `20%` halo; or custom dropdown `.ui-stat__range` / `.cx-search__list`).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Replace raw `<select>` with a custom accessible `Select` listbox/combobox (or styled `36px` compact toolbar / `44px` form field with custom `14px` Lucide `ChevronDown` icon and `16px` / `14px` text). Dropdown menu renders `.ui-overlay-shadow`, `border: 1px solid var(--line)`, `border-radius: 10px`, `padding: 4px`, with `36–40px` option rows (`border-radius: 6px`).
  - **Light & Dark**: Trigger uses `--surface`, border `color-mix(in oklab, var(--ink) 22%, transparent)` (`48%` hover); open menu uses `--panel` (`#fbfaf7` light / `#1a1b1f` dark) with `--subtle-2` hovered/selected option fill.
  - **Interactive States & Motion**: Menu opens in `160ms` (`opacity: 0->1, translateY(-4px)->0` `--m-ease-enter`) and closes in `120ms`; `focus-visible` snaps `2px` `--heming-accent` ring (`0s`); `prefers-reduced-motion: reduce` disables translate.

#### `UPG-PLG-SELECT-004`
- **Upgrade ID**: `UPG-PLG-SELECT-004`
- **Category**: `选择选项`
- **Module / Surface**: `packages/web` — Skills (`SkillsView`, `SkillHubPanel`) & Plugins (`UnitListView`)
- **Source Location**:
  - `packages/web/src/components/SkillsPage.tsx` (`SkillsView` `role="tablist"` `L873-L905`; `SKILL_TEMPLATES` `role="group"` `L237-L250`)
  - `packages/web/src/components/skills/SkillHubPanel.tsx` (`categories` `role="group"` `L1192-L1214`)
  - `packages/web/src/components/plugins/UnitListView.tsx` (`.ui-segment-group` `L358-L391`)
- **Current Issue**: `SkillsView` (`L873-L905`) builds its primary view switcher (`本机技能` / `社区`) out of `Button size="sm" variant="primary" | "ghost"` (visually colliding with CTA buttons like `"新建技能"` directly below it!), and both `SkillCreateDialog` (`L238-L249`) and `SkillHubPanel` (`L1193-L1213`) use `Button size="sm" variant="primary" | "ghost"` for option pickers and category filters instead of `.ui-segment-group` / `.ui-filter-chip` / `.cx-tabs`.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.3` ("Tabs" `.tabs[role="tablist"]` / `.cx-tabs` `36px` pills; "Segmented Controls" `.ui-slider__seg` `padding: 2px`, `border-radius: 8px`, `28px` active option with `--u-bg` + shadow).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Convert `SkillsView` `本机技能` / `社区` `tablist` to `.ui-segment-group` (or `PageTabs` secondary underline bar) so it never competes with primary CTA buttons. Convert `SkillHubPanel` category bar (`L1192`) to `.ui-filter-chip` (`min-h-8` / `36px` pill rail with horizontal scroll mask on narrow screens) and `SkillCreateDialog` template selector (`L237`) to segmented/radio option cards.
  - **Light & Dark**: Active segment uses `--surface` (light) / `--subtle-4` (dark) + `--shadow-raised`; active filter chip uses `--heming-accent` + `--heming-on-accent`.
  - **Interactive States & Motion**: `aria-selected`/`aria-pressed` indicator slides via `240ms cubic-bezier(.65, 0, .35, 1)`; `prefers-reduced-motion: reduce`: instant state swap.

#### `UPG-PLG-SELECT-005`
- **Upgrade ID**: `UPG-PLG-SELECT-005`
- **Category**: `选择选项`
- **Module / Surface**: `packages/web` — Plugins Host, Repository, Tools, Skills & Hub (Search Pickers)
- **Source Location**:
  - `packages/web/src/components/plugins/UnitListView.tsx` (`L348-L354`)
  - `packages/web/src/components/plugins/PluginToolPanel.tsx` (`L103-L110`)
  - `packages/web/src/components/plugins/PluginRepositoryDialog.tsx` (`L128-L134`)
  - `packages/web/src/components/SkillsPage.tsx` (`L911-L917`)
  - `packages/web/src/components/skills/SkillHubPanel.tsx` (`L1167-L1173`)
- **Current Issue**: Search inputs across all 5 modules use `32px`-tall `.ui-input` (`13px` font, `PluginToolPanel` / `SkillsPage` / `SkillHubPanel` even omit the `SearchIcon` prefix!), omit an inline clear button (`×` inside right slot), and lack `taste_spec.md` focus elevation & `>=36px` (`--btn-h-sm`) / `44px` (`--btn-h`) geometry.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.3` ("Search Pickers / Comboboxes": `.cx-search` `border-radius: var(--r-md)`, focus border `55%` accent + soft shadow `0 8px 28px -10px`; ".field input": `44px` height, `16px` font, `4px` `20%` accent focus ring).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Standardize onto a shared `SearchInput` primitive (`height: 36px` compact toolbar / `44px` primary search, `border-radius: 8px`, leading `16px` `SearchIcon`, trailing `32x32px` clear `IconButton` when non-empty, `14px` desktop / `16px` `<640px` text).
  - **Light & Dark**: `--surface` bg, border `--line-strong` (`48% ink` hover), focus `border-color: var(--heming-accent)` + `box-shadow: 0 0 0 3px color-mix(in oklab, var(--heming-accent) 18%, transparent)`.
  - **Interactive States & Motion**: Border/halo transition `120ms` on hover, `0s` snap on `:focus-visible`; `prefers-reduced-motion: reduce`: instant color swap.

---

### Category 4: 老式按钮 (`BUTTON`)

#### `UPG-PLG-BUTTON-001`
- **Upgrade ID**: `UPG-PLG-BUTTON-001`
- **Category**: `老式按钮`
- **Module / Surface**: `packages/web` — Plugins Host, MCP, Interfaces, Skills & Hub (`Button` `ui-btn-sm` / `ui-btn-md`)
- **Source Location**:
  - `packages/web/src/components/PluginsPage.tsx` (`L603-L614`, `L631-L646`)
  - `packages/web/src/components/plugins/PluginCard.tsx` (`L150-L192`)
  - `packages/web/src/components/plugins/BundlePluginCard.tsx` (`L122-L139`)
  - `packages/web/src/components/plugins/PluginDetailDialog.tsx` (`L209-L216`, `L351-L353`, `L383-L385`, `L414-L432`, `L441-L457`)
  - `packages/web/src/components/plugins/OnlineCatalogPanel.tsx` (`L79-L84`, `L130-L138`)
  - `packages/web/src/components/mcp/SystemCapabilityStatus.tsx` (`L148-L157`)
  - `packages/web/src/components/InterfacesPage.tsx` (`L375-L391`, `L449-L460`, `L532-L552`)
  - `packages/web/src/components/SkillsPage.tsx` (`L693-L715`, `L784-L804`)
  - `packages/web/src/components/skills/SkillHubPanel.tsx` (`L1136-L1141`, `L1281-L1306`)
- **Current Issue**: Every `<Button size="sm">` renders a `28px` (`h-7`) legacy micro-button (`13px` text) and `<Button size="md">` renders `32px` (`h-8`, `14px` text). Worse, `.ui-btn-primary:hover` (`index.css:810`) uses `opacity: 0.88` (washing out contrast), `.ui-btn-danger:hover` uses `filter: brightness(0.92)`, and buttons have zero tactile hover lift (`translateY(-1px)`) or active press (`translateY(1px) scale(.985)`).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.4` ("Geometry & Hit Area": `--btn-h: 44px`, `--btn-h-sm: 36px` / `44px` on `<640px`, `font-weight: 500`; "Hover & Tactile Press": `150ms` in / `120ms` out, `color-mix` darken `14–16%`, `translateY(-1px)` hover, `90ms` `translateY(1px) scale(.985)` press).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Upgrade `.ui-btn-sm` to `36px` (`44px` on `<640px` touch) and `.ui-btn-md` to `40–44px`, `border-radius: 8px`, `font-weight: 500`, `padding: 0 14px` (`sm`) / `0 20px` (`md`).
  - **Light & Dark**: Replace `opacity: 0.88` on primary hover with `background-color: color-mix(in oklab, var(--heming-accent) 85%, var(--ink))` (light) / `color-mix(in oklab, var(--heming-accent) 86%, var(--surface))` (dark); ghost hover darkens border `color-mix(in oklab, var(--ink) 32%, transparent)` + `6%` ink bg tint; danger hover uses `color-mix(in oklab, var(--danger) 85%, var(--ink))`.
  - **Interactive States & Motion**: Fine-pointer hover lifts `translateY(-1px)` (`150ms cubic-bezier(.2, .8, .2, 1)` in / `120ms` out); `:active` sinks `translateY(1px) scale(0.985)` (`90ms`); `:focus-visible` snaps `2px solid var(--heming-accent)` `0s`; `disabled` `opacity: 0.45`, `transform: none`. `prefers-reduced-motion: reduce`: disables `translateY`/`scale`, uses color-mix darkening only (`74%` action / `86%` bg).

#### `UPG-PLG-BUTTON-002`
- **Upgrade ID**: `UPG-PLG-BUTTON-002`
- **Category**: `老式按钮`
- **Module / Surface**: `packages/web` — Plugins Home Cards, Skills & Interfaces (`PluginHomeCards`, `SkillsView`, `InterfacesView`)
- **Source Location**:
  - `packages/web/src/components/plugins/PluginHomeCards.tsx` (`PluginHomeCardTile` actions, `L112-L121`)
  - `packages/web/src/components/SkillsPage.tsx` (`PluginSourceChip`, `L359-L368`)
  - `packages/web/src/components/InterfacesPage.tsx` (`renderServerCard` plugin chip button, `L321-L332`)
- **Current Issue**: Interactive `<button>` elements are styled directly with `className="ui-chip"` (`20px` height, `12px` text, zero `.ui-hit` expansion, zero button affordance), mixing non-clickable status badges with clickable navigation buttons and failing `>=32px`/`44px` hit-target rules.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.4` (`--btn-h-sm: 36px`, `44px` mobile hit area, clear visual distinction between interactive `.btn--secondary`/`.ui-link` and static `.ui-chip`); `§4.2` (`>=44x44px` mobile touch targets).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Replace clickable `ui-chip` buttons in `PluginHomeCards` with `.ui-btn-sm` tonal secondary pills (`min-height: 32px` desktop / `44px` touch hit target, `border-radius: 999px`, `13px/500`). Convert `PluginSourceChip` (`SkillsPage:359`) and plugin origin link (`InterfacesPage:321`) into subtle inline link buttons (`.ui-link` with `min-h-8` / `.ui-hit`, leading `12px` `PackageIcon` + trailing chevron) clearly distinct from static `.ui-chip` badges.
  - **Light & Dark**: Subtle `color-mix(in oklab, var(--ink) 6%, transparent)` hover fill, text `--muted` -> `--ink`.
  - **Interactive States & Motion**: `150ms in / 120ms out` background/color transition, `90ms` `scale(0.985)` active press, `0s` `2px` focus ring; `prefers-reduced-motion: reduce`: no scale.

#### `UPG-PLG-BUTTON-003`
- **Upgrade ID**: `UPG-PLG-BUTTON-003`
- **Category**: `老式按钮`
- **Module / Surface**: `packages/web` — Plugins Host & Skills Hub (`InstallDialog`, `PluginToolPanel`, `PluginCard`, `SkillHubPanel`)
- **Source Location**:
  - `packages/web/src/components/plugins/InstallDialog.tsx` (`<label htmlFor="plugin-file-input" className="cursor-pointer ui-btn ui-btn-sm ui-btn-ghost">`, `L317-L319`)
  - `packages/web/src/components/plugins/PluginToolPanel.tsx` (`LINK_BUTTON`, `L45-L46`, `L116-L173`)
  - `packages/web/src/components/plugins/PluginCard.tsx` (`L150-L192` — 5 competing ghost buttons in one footer)
  - `packages/web/src/components/plugins/PluginRepositoryDialog.tsx` (`L153-L155`)
  - `packages/web/src/components/skills/SkillHubPanel.tsx` (`KeyDialog` `L204-L211`, `InstallPreviewDialog` `L496-L503`, `BulkUpdateDialog` `L600-L608`, retry links `L443-L443`, `L1103-L1103`, `L1225-L1225`)
- **Current Issue**: (a) `InstallDialog:317` styles a `<label>` as `.ui-btn` instead of using a real focusable `<Button>` triggering `inputRef.current?.click()` (keyboard Tab skips `hidden` file input and `<label>` has no `focus-visible` ring!); (b) `SkillHubPanel` hand-rolls 3 `22x22px` close buttons (`p-1` `<XIcon>`) instead of `<IconButton>`; (c) `PluginCard` lines up 5 identical `variant="ghost"` buttons in a row (`打开页面`, `详情`, `查看 MCP 服务`, `查看技能`, `卸载`), creating action overload.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.4` ("Button Copy & Action Count": max 2 primary/secondary actions in a row, clear action hierarchy; "Focus & Accessibility": keyboard-focusable buttons, `44x44px` icon-only targets).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Replace `<label className="ui-btn">` in `InstallDialog` with `<Button size="sm" variant="ghost">` invoking `fileInputRef.current?.click()`. Replace raw close buttons in `SkillHubPanel` with `<IconButton>` (`36px` visual / `44px` hit target). In `PluginCard`, keep at most 2 visible buttons (`打开页面` / `详情` as primary/secondary) and group `查看 MCP 服务`, `查看技能`, `卸载` into a clean `"更多"` overflow menu or detail drawer so cards stay uncluttered.
  - **Light & Dark**: Overflow/secondary actions use `--surface` / `--subtle-2`, destructive `"卸载"` separated by divider in `--danger`.
  - **Interactive States & Motion**: `150ms in / 120ms out` hover, `90ms` active press, `0s` focus ring; `prefers-reduced-motion: reduce`: no transform.

#### `UPG-PLG-BUTTON-004`
- **Upgrade ID**: `UPG-PLG-BUTTON-004`
- **Category**: `老式按钮`
- **Module / Surface**: `packages/web` — Skills & Plugins Detail (`SkillsView`, `SkillCreateDialog`, `PluginDetailDialog`)
- **Source Location**:
  - `packages/web/src/components/SkillsPage.tsx` (`toolbar`, `L693-L715`; `localPanel` `EmptyState`, `L825-L844`; `SkillCreateDialog`, `L225-L230`)
  - `packages/web/src/components/plugins/PluginDetailDialog.tsx` (`footer` `L414-L432`; `ConfirmDialog` `L441-L457`)
- **Current Issue**: Adjacent buttons in the exact same horizontal row mix `size="sm"` (`28px` / `13px`) and `size="md"` (`32px` / `14px`): e.g., `SkillsView` toolbar has `新建技能` (`sm`, `28px`) next to `导入 SKILL.md` (`md`, `32px`) and `导出全部` (`md`, `32px`); `PluginDetailDialog:441-457` pairs `取消` (`md`, `32px`) with `启用`/`停用` (`sm`, `28px`).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.4` ("Geometry & Hit Area": uniform button height across `.btn-row`, `--btn-h: 44px` or `--btn-h-sm: 36px` consistently paired).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Enforce uniform `size` within every button row (`.btn-row`): `36px` (`sm`) across card/toolbar action rows and `40–44px` (`md`) across all dialog confirmation footers (`SkillCreateDialog`, `PluginDetailDialog`).
  - **Light & Dark**: Primary (`--heming-accent`) paired strictly with one secondary (`--surface` + `--line-strong` or tonal `--subtle-2`).
  - **Interactive States & Motion**: Synchronized `150ms in / 120ms out` hover, `90ms` `scale(.985)` press; `prefers-reduced-motion: reduce`: color-only feedback.

---

### Category 5: UI 设计 (`DESIGN`)

#### `UPG-PLG-DESIGN-001`
- **Upgrade ID**: `UPG-PLG-DESIGN-001`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web` — Plugins Host & Skills (`SkillsView`, `InstallDialog`, `OnlineCatalogPanel`, `PluginToolPanel`)
- **Source Location**:
  - `packages/web/src/components/SkillsPage.tsx` (`groupsPanel`, `L729-L808`)
  - `packages/web/src/components/plugins/InstallDialog.tsx` (`L292-L344`, `L366-L578`)
  - `packages/web/src/components/plugins/OnlineCatalogPanel.tsx` (`L69-L159`)
  - `packages/web/src/components/plugins/PluginToolPanel.tsx` (`L226-L266`)
- **Current Issue**: Violates the two-level surface nesting cap with 3–5 nested bordered boxes: (a) `SkillsPage` puts bordered skill cards (`rounded-lg border`) inside `.ui-card` group sections (`rounded-xl border`); (b) `InstallDialog` nests `Dialog` (`border`) > preview card (`rounded-xl border`) > trust box (`rounded-lg border bg-subtle-2`) > `PluginPermissionList` (`rounded-lg border bg-surface`) = 4 nested boxes; (c) `OnlineCatalogPanel` nests `Dialog` > `bg-subtle border` > `bg-surface border` catalog cards.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §2.3` ("Two-Level Nesting Cap: Maximum `card > panel > UI fragment`. Never a card inside a card, never text in a box in a box"; `§2.5` separation via whitespace/ground/hairlines rather than stacked boxes).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Flatten `SkillsView` group containers (`L729`) from `.ui-card` boxes into open page sections separated by `border-t border-line-soft pt-4` and `24px` vertical spacing, letting the skill cards themselves be the sole `.ui-card` level (`padding: 20px`, `border-radius: 14px`). Inside `InstallDialog` and `OnlineCatalogPanel`, replace nested inner bordered boxes (`PluginPermissionList`, trust summary, catalog container) with hairline-divided subsections (`border-t border-line-soft pt-3`, `background: transparent`).
  - **Light & Dark**: Page ground `--subtle` (`#f7f6f2` light / `#111214` dark), single card level `--surface` (`#ffffff` light / `#16171a` dark), `1px` border `--line-soft`.
  - **Interactive States & Motion**: `prefers-reduced-motion`: N/A (structural layout).

#### `UPG-PLG-DESIGN-002`
- **Upgrade ID**: `UPG-PLG-DESIGN-002`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web` — Skills, Hub & Interfaces (`SkillHubPanel`, `SkillsView`, `InterfacesView`)
- **Source Location**:
  - `packages/web/src/components/skills/SkillHubPanel.tsx` (`KeyDialog`, `L193-L311`; `InstallPreviewDialog`, `L485-L557`; `BulkUpdateDialog`, `L589-L676`)
  - `packages/web/src/components/SkillsPage.tsx` (`SkillDetailDrawer`, `L414-L490`)
  - `packages/web/src/components/InterfacesPage.tsx` (`discover` fixed overlay `L513-L524`)
- **Current Issue**: `SkillHubPanel` duplicates 3 hand-rolled `fixed inset-0 z-50 bg-scrim` modal shells (`520px`, `560px`, `620px`) bypassing `ui/Dialog.tsx`; `SkillDetailDrawer` hardcodes `w-[380px]` and renders skill instructions in `text-ui-xs` (`12px` font); `InterfacesPage:514` mounts `RegistryPage` in a `fixed inset-0 z-40` overlay covering the entire viewport and breaking shell chrome/navigation continuity.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.5.3` ("Modals, Popups & Accordions": eliminate ad-hoc popups/overlays in favor of inline/master-detail views or unified shell); `§2.4` (`16px` readable body / `14px` small floor).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Migrate `KeyDialog`, `InstallPreviewDialog`, and `BulkUpdateDialog` onto `ui/Dialog` (or inline expandable panels inside `SkillHubPanel`) using standardized `sm (480px)` / `md (560px)` sizes and `.ui-overlay-shadow`. Upgrade `SkillDetailDrawer` instructions block (`L467`) to `14px` (`text-ui-md leading-[1.6]`, max `62ch` measure). Convert `InterfacesPage` `discover` overlay (`L513`) from `fixed inset-0 z-40` into an in-flow view inside the MCP tab (preserving `PageShell` header and tabs).
  - **Light & Dark**: Unified `--surface` panels with `--line` borders and `--scrim` (`0.20` light / `0.55` dark).
  - **Interactive States & Motion**: Drawers/dialogs open in `200ms` `--m-ease-enter` and close in `120ms`; `prefers-reduced-motion: reduce`: fade-only `120ms`.

#### `UPG-PLG-DESIGN-003`
- **Upgrade ID**: `UPG-PLG-DESIGN-003`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web` — Plugins Host (`UnitListView`, `PluginsPage`, `index.css`)
- **Source Location**:
  - `packages/web/src/index.css` (`[aria-label="已安装能力单元"] > div:first-child`, `L1237-L1247`)
  - `packages/web/src/components/plugins/UnitListView.tsx` (`L339-L399`, `L440-L457`)
  - `packages/web/src/components/PluginsPage.tsx` (`L561-L725`)
- **Current Issue**: (a) `index.css:1240` patches `UnitListView.tsx:340`'s boxed toolbar (`rounded-xl border border-line-soft bg-surface p-2.5`) externally via an `[aria-label="已安装能力单元"]` attribute selector hack; (b) `UnitListView:444-455` renders a floating meta strip (`来源 + 状态 + 健康度 + 只读`) *above* `PluginCard` / `SystemPluginCard` / `BundlePluginCard`, duplicating version/status/built-in info already shown inside the card's own header!
- **Taste-Skill Benchmark Reference**: `taste_spec.md §2.3` ("Surface Hierarchy": single clean card header, zero redundant meta chrome); `§2.5` ("4/8px Spacing Scale": clean structural styling without external CSS hacks).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Remove the `[aria-label="已安装能力单元"]` selector hack in `index.css:1240` and bake the borderless bottom-hairline toolbar (`border-b border-line-soft pb-3 mb-4 bg-transparent`) directly into `UnitListView.tsx:340`. Merge the external `UnitListView:444-455` status/health/source strip *into* each card's unified header row (passing `unitStatus`, `health`, and `onRepair` as props to `PluginCard` / `SystemPluginCard` / `BundlePluginCard`) so every unit card has one single scannable header.
  - **Light & Dark**: Transparent toolbar over `--subtle` page ground; cards sit cleanly on `--surface`.
  - **Interactive States & Motion**: `prefers-reduced-motion`: N/A.

#### `UPG-PLG-DESIGN-004`
- **Upgrade ID**: `UPG-PLG-DESIGN-004`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web` — Plugins Host & Interfaces (`PluginDeclarativePage`, `InterfacesView`)
- **Source Location**:
  - `packages/web/src/components/plugins/PluginDeclarativePage.tsx` (`StatsBlock` `L250-L264`, `TableBlock` `L266-L301`)
  - `packages/web/src/components/InterfacesPage.tsx` (`renderServerCard` tool table `L417-L466`)
- **Current Issue**: `PluginDeclarativePage` `TableBlock` draws heavy 4-sided grid borders (`border border-line-soft px-2 py-1`) instead of horizontal hairline rows; `InterfacesPage:418` hardcodes `min-w-[560px]` on its MCP tool table, forcing horizontal scrollbars inside split/narrow windows instead of responsive stacked rows.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.5.5` ("Tables, Data Lists & App Windows": `.cx-tabs__table` borderless horizontal hairline rows `border-top: 1px solid var(--cx-line)`, `13px/label` muted headers; `.ui-win` container queries collapsing multi-column tables `<540px` to stacked 2-line rows).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Upgrade `TableBlock` to `.ui-table` horizontal-hairline-only rows (`border-b border-line-soft`, `px-3 py-2.5`, `13px` muted `th`, `14px` `td`, `tabular-nums`). Apply `@container` (`container-type: inline-size`) on `InterfacesPage`'s server tool list so `>=540px` renders the clean hairline table and `<540px` stacks each tool into a 2-line row (`tool.name` + toggle + test button on line 1, `tool.description` on line 2) with zero horizontal scroll.
  - **Light & Dark**: Header text `--muted`, row hover `--subtle`, hairlines `--line-soft`.
  - **Interactive States & Motion**: Row hover transitions `background-color` in `120ms ease`; `prefers-reduced-motion: reduce`: instant color swap.

#### `UPG-PLG-DESIGN-005`
- **Upgrade ID**: `UPG-PLG-DESIGN-005`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web` — Plugins Host, Skills, Hub, Interfaces & MCP (Ad-Hoc Alerts & Raw Text Loading States)
- **Source Location**:
  - `packages/web/src/components/PluginsPage.tsx` (`L563-L590`, `L620-L649`)
  - `packages/web/src/components/SkillsPage.tsx` (`L735-L738`, `L853-L856`, `L924-L928`)
  - `packages/web/src/components/skills/SkillHubPanel.tsx` (`L1091-L1108`, `L1149-L1164`, `L1216-L1231`)
  - `packages/web/src/components/InterfacesPage.tsx` (`L557-L568`)
  - `packages/web/src/components/mcp/SystemCapabilityStatus.tsx` (`L108-L118`)
  - `packages/web/src/components/plugins/PluginBundlePage.tsx` (`L292-L298`)
  - `packages/web/src/components/plugins/PluginRepositoryDialog.tsx` (`L150-L161`)
- **Current Issue**: Five inconsistent inline alert banner styles (`rounded-xl`, `rounded-lg`, unboxed `<div role="status">` in `SkillsPage:925`, custom borderless/dashed boxes) and unformatted `"正在读取…"` plain-text paragraphs for loading states instead of `.ui-alert` + `SkeletonCard` / `SkeletonLine`.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.5.6` ("Empty States & Guardrails") & `index.css:480-508` (`.ui-alert` unified `danger`/`warn`/`info`/`success`/`muted` banners).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Normalize all status/error/orphan banners to `.ui-alert` (`gap-2 rounded-lg border px-3 py-2.5 text-ui-sm`, leading `16px` Lucide status icon, optional `32x32px` dismiss `IconButton`). Replace all bare `"正在读取…"` / `"正在连接…"` loading states in `SkillHubPanel`, `PluginBundlePage`, `PluginRepositoryDialog` with `SkeletonCard` / `SkeletonLine` matching the target card/list layout.
  - **Light & Dark**: Uses `--danger-soft`/`--danger-line`, `--warn-soft`/`--warn-line`, `--success-soft`/`--success-line`, `--panel`/`--line-soft` tokens automatically.
  - **Interactive States & Motion**: `ui-skeleton` pulses at `1.4s ease-out infinite`; `prefers-reduced-motion: reduce`: static skeleton fill (`animation: none`).

---

## 4. Part B — Team (`UPG-TEAM-*`)

### Category 1: UI 标志 (`BADGE`)

#### `UPG-TEAM-BADGE-001`
- **Upgrade ID**: `UPG-TEAM-BADGE-001`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/web` — Team (`TeamTaskPanel`, `TeamPlanPanel`, `TeamTaskBoard`, `TeamActivityPanel`, `TeamSchedulePanel`, `TeamWorkspace`, `TeamPage`, `TeamBoardPage`)
- **Source Location**:
  - `packages/web/src/components/team/TeamTaskPanel.tsx` (`STATUS_STYLE` `L95-L100`, `L908-L937`, `L1104-L1143` full-width `rounded-full` notes, `L1165-L1169`)
  - `packages/web/src/components/team/TeamPlanPanel.tsx` (`STATUS_STYLE` `L28-L33`, `L260-L270`)
  - `packages/web/src/components/team/TeamTaskBoard.tsx` (`COLUMNS` `L29-L35`, `L344-L344`, `L373-L377`)
  - `packages/web/src/components/team/TeamActivityPanel.tsx` (`L189-L191`)
  - `packages/web/src/components/team/TeamSchedulePanel.tsx` (`L96-L96`)
  - `packages/web/src/components/team/TeamWorkspace.tsx` (`L717-L727`)
  - `packages/web/src/components/TeamPage.tsx` (`L659-L664`, `L859-L862`)
  - `packages/web/src/components/TeamBoardPage.tsx` (`L179-L184`, `L283-L283`)
- **Current Issue**: Mixes borderless `rounded-full` pills (`bg-danger-soft`, `bg-warn-soft`, `bg-success-soft`), `rounded-sm` square event tags (`TeamActivityPanel:189`), raw inline `"高"` text (`TeamSchedulePanel:96`), and—most critically—applies `w-full rounded-full bg-warn-soft px-1.5` (`TeamTaskPanel:1130, 1138`) to multi-word sentences (`nudgeNotes`, `returnNotes`), wrapping entire prose lines in giant pill capsules.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.1` ("Status Chips & Tags": `.ui-chip` `height: 22px`, `border-radius: 6px`, `13px/500`, `6px` dot `::before`, `inset 0 0 0 1px`; "Status Indicators": `.ic-state` `6px` dot).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Standardize all task/plan/review/priority/event-kind badges to `22px`-tall `6px`-radius `.ui-chip` (`13px/500`, `6px` semantic dot on status chips). Remove `rounded-full` from `TeamTaskPanel`'s full-width `nudgeNotes` and `returnNotes` (`L1130, L1138`), styling them instead as compact `.ui-alert-warn` / `border-l-2 border-warn pl-2.5 py-0.5 text-ui-sm` inline callouts. Upgrade `TeamSchedulePanel:96` `"高"` to a semantic danger `.ui-chip`.
  - **Light & Dark**: Neutral/info/ok/warn/danger chips use `12%` semantic tint + `26%` inset ring + `--ink`/`--info`/`--success`/`--warn`/`--danger` text across both themes.
  - **Interactive States & Motion**: Static indicators; `in-progress` (`doing`) status dot optionally pulses subtly (`2.4s`, disabled under `prefers-reduced-motion`).

#### `UPG-TEAM-BADGE-002`
- **Upgrade ID**: `UPG-TEAM-BADGE-002`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/web` — Team (`TeamPage`, `TeamBoardPage`, `TeamTaskBoard`, `TeamPlanPanel`, `TeamTaskPanel`, `TeamWorkspace`)
- **Source Location**:
  - `packages/web/src/components/TeamPage.tsx` (`ShareGlyph` `L110-L129`, `L521-L526`, `L581-L581`)
  - `packages/web/src/components/TeamBoardPage.tsx` (`L258-L258`, `L285-L285`)
  - `packages/web/src/components/team/TeamTaskBoard.tsx` (`L346-L346`)
  - `packages/web/src/components/team/TeamPlanPanel.tsx` (`L184-L184`)
  - `packages/web/src/components/team/TeamTaskPanel.tsx` (`L637-L637`)
  - `packages/web/src/components/team/TeamWorkspace.tsx` (`L578-L578`)
- **Current Issue**: `ShareGlyph` is a hand-coded inline SVG with `strokeWidth="1.6"` inside a `32x32px` box instead of standardized `icons.tsx` (`stroke-width: 1.5`), and section count indicators mismatch across panels (`TeamPage:581` uses `.ui-chip`, while `TeamPlanPanel:184`, `TeamTaskPanel:637`, `TeamWorkspace:578`, `TeamTaskBoard:346`, and `TeamBoardPage:258,285` use bare `12px` `.ui-micro` numbers).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.1` ("UI Line Glyphs": `@iconify-json/lucide`, `16–24px`, `stroke-width: 1.5`; ".ui-chip--plain" `22px` `13px/500` `tabular-nums`); `§2.4` (`font-variant-numeric: tabular-nums` on counts).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Align `ShareGlyph` to `strokeWidth="1.5"` (`18px` inside a `36x36px` `.ui-icon-tile`). Unify all section header count indicators onto `.ui-chip--plain` (`height: 22px`, `min-width: 24px`, `border-radius: 6px`, `13px/500`, `tabular-nums`).
  - **Light & Dark**: `background: color-mix(in oklab, var(--ink) 5%, transparent)`, `color: var(--muted)`.
  - **Interactive States & Motion**: Static; `prefers-reduced-motion`: N/A.

#### `UPG-TEAM-BADGE-003`
- **Upgrade ID**: `UPG-TEAM-BADGE-003`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/web` — Team (`TeamWorkspace` Member Chips)
- **Source Location**: `packages/web/src/components/team/TeamWorkspace.tsx` (`L818-L845`)
- **Current Issue**: Embeds two clickable `<button>` actions (`"转让"` and `"×"` raw character) inside a non-interactive `20px`-tall `<span className="ui-chip">`, creating `~14x16px` hit targets, using undefined/non-standard `hover:text-accent`, and violating badge vs. button separation.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.1` (non-interactive status/role chips); `§4.2` (`>=44x44px` mobile / `>=32px` desktop hit targets, zero nested controls inside chips); `§3.1` (`Avatar` `.ui-avatar` `24px`–`32px`).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Render each member as a clean compact row or `32px`-tall member pill (`Avatar` `24px` + displayName + `"队长"` `.ui-chip--accent`), separating `"转让队长"` and `"移除"` into a `32x32px` (`.ui-hit`) `<IconButton>` overflow menu or explicit trailing icon button with Lucide `XIcon` (`14px`) instead of raw `"×"`.
  - **Light & Dark**: Member pill `--surface` with `1px` `--line-soft`; hover action `--muted` -> `--ink` (transfer) / `--danger` (remove).
  - **Interactive States & Motion**: `120ms` color/bg transition; `0s` `2px` focus ring; `prefers-reduced-motion: reduce`: no transform.

---

### Category 2: 动画效果 (`MOTION`)

#### `UPG-TEAM-MOTION-001`
- **Upgrade ID**: `UPG-TEAM-MOTION-001`
- **Category**: `动画效果`
- **Module / Surface**: `packages/web` — Team (`TeamTaskBoard` Drag-and-Drop Feedback)
- **Source Location**: `packages/web/src/components/team/TeamTaskBoard.tsx` (`COLUMNS.map` `onDragOver` `L336-L341`, `article` `L354-L363`)
- **Current Issue**: Kanban columns (`L335`) and cards (`L354`) have zero drag-over highlight, zero active-drag state styling, and zero hover feedback on draggable cards—making drag-and-drop affordability invisible and blocked-column drops (`"done"`) look identical to valid drop targets.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.2` ("Layer 3: Hover & Micro-Interactions": `150ms` in / `120ms` out `--m-ease`, hover lift & border darkening on interactive cards).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Track `dragOverColumn: ColumnKey | null` and `draggingTaskId: string | null`. Valid drop columns transition to `border-color: var(--heming-accent)`, `background-color: color-mix(in oklab, var(--heming-accent) 4%, var(--subtle))`; invalid `"done"` column shows `border-dashed border-line-strong` + inline muted tooltip `"需组长验收"`. Draggable cards lift `translateY(-2px)` + `--shadow-interactive` on fine-pointer hover (`150ms in / 120ms out`).
  - **Light & Dark**: Uses `--heming-accent` / `--surface` / `--subtle` tokens cleanly in both themes.
  - **Interactive States & Motion**: `transition: transform 150ms cubic-bezier(.2, .8, .2, 1), border-color 150ms ease, background-color 150ms ease`; `prefers-reduced-motion: reduce` keeps border/bg highlight and disables `translateY`.

#### `UPG-TEAM-MOTION-002`
- **Upgrade ID**: `UPG-TEAM-MOTION-002`
- **Category**: `动画效果`
- **Module / Surface**: `packages/web` — Team (`TeamTaskPanel`, `TeamPlanPanel`, `TeamActivityPanel`, `TeamSchedulePanel`, `TeamWorkspace`, `TeamPage`)
- **Source Location**:
  - `packages/web/src/components/team/TeamTaskPanel.tsx` (`L746-L881`, `L1052-L1089`, `L1190-L1272`)
  - `packages/web/src/components/team/TeamPlanPanel.tsx` (`L210-L241`, `L289-L291`)
  - `packages/web/src/components/team/TeamActivityPanel.tsx` (`L135-L209`)
  - `packages/web/src/components/team/TeamSchedulePanel.tsx` (`L75-L112`)
  - `packages/web/src/components/team/TeamWorkspace.tsx` (`L598-L633`, `L670-L674`, `L775-L806`)
  - `packages/web/src/components/TeamPage.tsx` (`L855-L857`)
- **Current Issue**: Inline creation forms, return/progress/comment/history drawers, collapsible panels (`TeamSchedulePanel`, `TeamActivityPanel`), and `notice` banners mount/unmount abruptly with zero entrance/exit motion, and `TeamPlanPanel:290` animates/updates progress bar via layout `width: ${pct}%` instead of GPU-composited `transform: scaleX(...)`.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.2` ("Property Whitelist": animate only `transform`, `scale`, `opacity`, colors — never `width`/`height`; `--m-panel: 200ms`, `--m-close: 120ms`, `--m-ease-enter: cubic-bezier(.22, 1, .36, 1)`).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Add `200ms` (`opacity: 0->1, translateY(6px)->0`, `--m-ease-enter`) reveal on inline drawers/forms and `TeamWorkspace` flash notices; add `.ui-disclosure-chevron` (`120ms` `90deg` rotation) to `TeamSchedulePanel` & `TeamActivityPanel` toggle buttons. Convert `TeamPlanPanel:290` progress bar fill from `style={{ width: "${pct}%" }}` to `style={{ transform: "scaleX(...)" }}` with `transform-origin: left` and `transition: transform 300ms cubic-bezier(.22, 1, .36, 1)`.
  - **Light & Dark**: Progress bar track `--subtle-2`, fill `--success` (or `--danger` if overdue).
  - **Interactive States & Motion**: `prefers-reduced-motion: reduce` disables `translateY` and `scaleX` transition (`transition: none`).

#### `UPG-TEAM-MOTION-003`
- **Upgrade ID**: `UPG-TEAM-MOTION-003`
- **Category**: `动画效果`
- **Module / Surface**: `packages/web` — Team (`TeamPage`, `TeamPlanPanel`, `TeamTaskPanel`, `TeamActivityPanel`, `TeamWorkspace`)
- **Source Location**:
  - `packages/web/src/components/TeamPage.tsx` (`L533-L535`, `L909-L909`, `L941-L941`)
  - `packages/web/src/components/team/TeamPlanPanel.tsx` (`L238-L238`)
  - `packages/web/src/components/team/TeamTaskPanel.tsx` (`L865-L865`, `L878-L878`)
  - `packages/web/src/components/team/TeamActivityPanel.tsx` (`L137-L137`)
  - `packages/web/src/components/team/TeamWorkspace.tsx` (`L677-L679`, `L1202-L1202`)
- **Current Issue**: Sync status (`"正在首次同步…"`), async submits (`"保存中…"`, `"发布中…"`, `"清除中…"`), and load-more actions display static text strings without `.ui-spin` inline progress feedback or live dot indication.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.2` ("Loading & Async Feedback": `.ui-spin` `12x12px`, `1.5px` stroke, `700ms linear infinite`; `.ui-chip--live` `1.6s` pulse).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Render `.ui-spin` (`12x12px`) inside `Button` whenever `busy` is true (`Button.tsx` `busy` prop) and alongside `"正在首次同步"` / `"正在拉动态"` states.
  - **Light & Dark**: Inherits `currentColor` on primary/ghost/danger buttons and `--muted` on status strips.
  - **Interactive States & Motion**: `700ms linear infinite` rotation; `prefers-reduced-motion: reduce` freezes ring at `opacity: 0.75` (`animation: none`).

---

### Category 3: 选择选项 (`SELECT`)

#### `UPG-TEAM-SELECT-001`
- **Upgrade ID**: `UPG-TEAM-SELECT-001`
- **Category**: `选择选项`
- **Module / Surface**: `packages/web` — Team (`TeamPage`, `TeamTaskBoard`, `TeamTaskPanel`, `TeamWorkspace`)
- **Source Location**:
  - `packages/web/src/components/TeamPage.tsx` (`activeTeamId` `<select>`, `L486-L497`)
  - `packages/web/src/components/team/TeamTaskBoard.tsx` (`memberFilter` `<select>`, `L235-L247`; `planFilter` `<select>`, `L261-L274`)
  - `packages/web/src/components/team/TeamTaskPanel.tsx` (creation selects `L772-L840`; per-row priority & assignee `<select>`s `L939-L977`)
  - `packages/web/src/components/team/TeamWorkspace.tsx` (`reportDays` `<select>`, `L1118-L1130`)
- **Current Issue**: Uses 9 native `<select>` elements (`h-8`/`h-9`, `12px` `text-ui-xs` font in `TeamTaskBoard` & `TeamTaskPanel`), including **two** OS-native `<select>` dropdowns rendered on *every single task row* in `TeamTaskPanel` (`L939`, `L956`), creating heavy visual noise, `12px` text (below `16px` mobile / `13px` label floor), and inconsistent native popup chrome.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.3` ("Selects & Form Fields": `44px` height / custom `.ui-stat__range` `26–32px` compact trigger with chevron; "Search Pickers / Comboboxes": custom floating option list `40px` rows, `--cx-shadow`, `[aria-selected="true"]` fill).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Replace all 9 native `<select>` controls with a unified custom `Select` popover component (`36px` toolbar / `44px` form height, `14px` text, `16px` on `<640px`, custom `ChevronDown` icon). In `TeamTaskPanel` task rows (`L939-L977`), convert the heavy bordered `<select>` boxes into sleek borderless inline trigger pills (`32px` hit target, subtle hover fill) opening a floating `Select` menu.
  - **Light & Dark**: Trigger `--surface` + `--line-strong` (`48% ink` hover); floating menu `--panel` + `--shadow-overlay` + `--subtle-2` active row.
  - **Interactive States & Motion**: Menu opens `160ms --m-ease-enter`, closes `120ms`; `0s` `2px` `--heming-accent` focus ring; `prefers-reduced-motion: reduce`: instant open/close.

#### `UPG-TEAM-SELECT-002`
- **Upgrade ID**: `UPG-TEAM-SELECT-002`
- **Category**: `选择选项`
- **Module / Surface**: `packages/web` — Team (`TeamPage`, `TeamTaskPanel`)
- **Source Location**:
  - `packages/web/src/components/TeamPage.tsx` (`onlineOnly` checkbox, `L603-L608`)
  - `packages/web/src/components/team/TeamTaskPanel.tsx` (`dueAt` `datetime-local`, `L843-L849`)
- **Current Issue**: `TeamPage:604` renders a tiny `14x14px` (`h-3.5 w-3.5`) native `<input type="checkbox">` with `accent-ink`; `TeamTaskPanel:845` uses a raw `<input type="datetime-local">` whose OS-native spinbuttons and calendar icon look dated and clash in Dark Mode.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.3` ("Checkboxes & Checklists" `.m-check`: `20x20px`, `border-radius: 6px`, drawn checkmark animation; "Selects & Form Fields": `44px` uniform height, `16px` font, custom calendar/date popover).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Replace `onlineOnly` with shared `.m-check` (`20x20px`, `6px` radius, `32–44px` label hit target). Style `dueAt` with unified `40–44px` field geometry, custom `CalendarIcon` (`16px`) trigger + clean date/time popover (with native fallback on mobile).
  - **Light & Dark**: `.m-check` border `48% ink` (`64%` hover), checked fill `--heming-accent`, checkmark `--heming-on-accent`.
  - **Interactive States & Motion**: `.m-check` checkmark `100ms opacity` + `160ms scale(0.7->1)`; `prefers-reduced-motion: reduce`: instant `scale(1)`.

#### `UPG-TEAM-SELECT-003`
- **Upgrade ID**: `UPG-TEAM-SELECT-003`
- **Category**: `选择选项`
- **Module / Surface**: `packages/web` — Team (`TeamPlanPanel`, `TeamTaskPanel`)
- **Source Location**:
  - `packages/web/src/components/team/TeamPlanPanel.tsx` (`cycle(plan)` status button, `L260-L270`)
  - `packages/web/src/components/team/TeamTaskPanel.tsx` (`cycle(task)` status button, `L896-L913`)
- **Current Issue**: Status pills (`待开始` -> `进行中` -> `已完成` -> `待开始`) act as blind cyclic buttons (`22px` height, failing hit-target rules, with no visual indication that clicking mutates state or what the next state is, and `blocked` state cannot even be selected directly via the cycle!).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.3` (explicit option pickers / dropdown menus rather than hidden cyclic toggles; `§4.2` `>=32px`/`44px` hit target).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Replace blind click-to-cycle buttons with an explicit status-picker dropdown trigger (`min-height: 28px` visual / `32–44px` `.ui-hit`, `.ui-chip` style + trailing `12px` `ChevronDown`) that opens a 4-option status menu (`待开始`, `进行中`, `有卡点`, `已完成`) showing the semantic dot per state and disabling invalid transitions (`done_locked`) with an inline reason.
  - **Light & Dark**: Trigger/menu tokens match `.ui-chip` + `--panel` popover with `--shadow-overlay`.
  - **Interactive States & Motion**: Popover `160ms --m-ease-enter`, `90ms` trigger press, `0s` focus ring; `prefers-reduced-motion: reduce`: instant open.

#### `UPG-TEAM-SELECT-004`
- **Upgrade ID**: `UPG-TEAM-SELECT-004`
- **Category**: `选择选项`
- **Module / Surface**: `packages/web` — Team (`TeamActivityPanel`, `TeamTaskPanel`, `TeamBoardPage`)
- **Source Location**:
  - `packages/web/src/components/team/TeamActivityPanel.tsx` (`EventScope` segment group `L162-L174`)
  - `packages/web/src/components/team/TeamTaskPanel.tsx` (`TaskFilter` segment group `L638-L657`)
  - `packages/web/src/components/TeamBoardPage.tsx` (`query` input `L212-L218`)
- **Current Issue**: `TeamActivityPanel:162` puts 5 items inside `.ui-segment-group` with `flex-wrap`, breaking the single-pill capsule track into multi-line rows; `TeamBoardPage:217` uses a hand-rolled `<input className="w-[200px] rounded-md border ...">` instead of `.ui-input` / `SearchInput`.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.3` ("Segmented Controls" `.ui-slider__seg`: single-row 2–4 options max, `8px` radius track; "FX Pill Tabs" `.cx-tabs`: horizontal scroll fade mask for 5+ categories; "Search Pickers": unified `SearchInput`).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Switch `TeamActivityPanel`'s 5-option `EventScope` from `.ui-segment-group` to `.ui-filter-chip` (or single-line `overflow-x-auto` `.cx-tabs` rail). Upgrade `TeamBoardPage:212` input to shared `SearchInput` (`36px` height, `SearchIcon`, clear button).
  - **Light & Dark**: Active filter chip `--heming-accent` / `--heming-on-accent`; inactive `--subtle-2` / `--muted`.
  - **Interactive States & Motion**: `150ms` hover color; `0s` focus ring; `prefers-reduced-motion: reduce`: instant state swap.

---

### Category 4: 老式按钮 (`BUTTON`)

#### `UPG-TEAM-BUTTON-001`
- **Upgrade ID**: `UPG-TEAM-BUTTON-001`
- **Category**: `老式按钮`
- **Module / Surface**: `packages/web` — Team (`TeamTaskPanel`, `TeamPlanPanel`)
- **Source Location**:
  - `packages/web/src/components/team/TeamTaskPanel.tsx` (`退回`/`催一下`/`写进展`/`讨论`/`历史`/`删除` `L979-L1050`; `验收通过`/`要求修改` `L1287-L1308`; `TaskUploadControl` `L60-L68`)
  - `packages/web/src/components/team/TeamPlanPanel.tsx` (`关闭` `L200-L206`; `删除` `L296-L304`)
- **Current Issue**: Renders up to 6 bare `text-ui-xs` (`12px` font!) `<button>` controls in a row per task (`L979-L1050`) with **zero** padding, **zero** `min-height` (`~16px` tall!), and **zero** `.ui-hit`, violating WCAG `24px` and `taste_spec.md` `44px` touch-target rules, plus bare underline links for `验收通过`/`要求修改` (`L1287-L1308`) and `TeamPlanPanel` `删除`/`关闭`.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.4` ("Geometry & Hit Area": `--btn-h-sm: 36px` / `44px` mobile; "Button Copy & Action Count": max 2 primary/secondary buttons, secondary actions consolidated rather than 6 inline text buttons).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Collapse `TeamTaskPanel` row actions (`退回`, `催一下`, `写进展`, `讨论`, `历史`, `删除`) into 2 clear `32px`-min-height icon/label triggers (`讨论/历史` + `"更多操作"` popover menu) with `13px/500` labels and `36px`/`44px` hit areas. Upgrade `验收通过` / `要求修改` to real `<Button size="sm" variant="primary" | "ghost">` controls. Upgrade `TeamPlanPanel` `删除` to a `32x32px` (`.ui-hit`) `<IconButton icon={<TrashIcon />} />`.
  - **Light & Dark**: Hover fills `--subtle-2`, destructive hover `--danger-soft` + `--danger`.
  - **Interactive States & Motion**: `150ms in / 120ms out` hover, `90ms` `scale(0.985)` press, `0s` `2px` focus ring; `prefers-reduced-motion: reduce`: no scale.

#### `UPG-TEAM-BUTTON-002`
- **Upgrade ID**: `UPG-TEAM-BUTTON-002`
- **Category**: `老式按钮`
- **Module / Surface**: `packages/web` — Team (`TeamBoardPage`, `TeamTaskBoard`, `TeamWorkspace`, `TeamPage`)
- **Source Location**:
  - `packages/web/src/components/TeamBoardPage.tsx` (member chips `L153-L188`; hand-rolled `刷新` button `L223-L229`)
  - `packages/web/src/components/team/TeamTaskBoard.tsx` (`刷新` `L286-L288`; `"到团队列表处理 →"` `L487-L496`)
  - `packages/web/src/components/team/TeamWorkspace.tsx` (`生成周报`/`刷新`/`删除团队` `L729-L755`; `找团队`/`新建` `L579-L595`)
  - `packages/web/src/components/TeamPage.tsx` (`清除共享记录` `L545-L559`; `管理成员` `L585-L592`)
- **Current Issue**: `TeamBoardPage:223` hand-codes a custom bordered `<button>` (`rounded-lg border`) instead of `<Button>`, while `TeamTaskBoard:286` and `TeamWorkspace:738` use `Button size="sm"` (`28px` legacy height); `TeamTaskBoard:495` uses a literal `"→"` text character instead of animated `svg.m-arrow`; `TeamWorkspace:748` places a heavy solid `variant="danger"` `"删除团队"` button permanently in the top header beside quiet ghost buttons.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.4` ("Style System": max 1 primary + 1 secondary pair per action group, destructive actions kept in overflow/danger zone; "Hover & Tactile Press": `svg.m-arrow` stem scale + `3px` shift on hover; `--btn-h-sm: 36px`, `--btn-h: 44px`).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Standardize all `刷新` / `生成周报` / `管理成员` buttons onto upgraded `<Button size="sm">` (`36px` height, `8px` radius, `14px/500`). Move `"删除团队"` into a `"团队设置 / 更多"` menu or ghost-danger secondary button (`variant="ghost" className="text-danger"`). Replace literal `"→"` in `TeamTaskBoard:495` with `<ArrowRightIcon className="m-arrow" />`.
  - **Light & Dark**: Consistent `--heming-accent`, `--surface` + `--line-strong`, and `--danger` tokens.
  - **Interactive States & Motion**: `150ms in / 120ms out` hover (`1px` lift + color-mix darken), `90ms` press, `svg.m-arrow` `translateX(3px)` on hover (`150ms`); `prefers-reduced-motion: reduce`: arrow stays stationary, no lift/scale.

#### `UPG-TEAM-BUTTON-003`
- **Upgrade ID**: `UPG-TEAM-BUTTON-003`
- **Category**: `老式按钮`
- **Module / Surface**: `packages/web` — Team (`TeamBoardPage`, `TeamPage`, `TeamTaskBoard`)
- **Source Location**:
  - `packages/web/src/components/TeamBoardPage.tsx` (`BoardCard`, `L57-L72`)
  - `packages/web/src/components/TeamPage.tsx` (recent activity pill buttons `L728-L738`; timeline activity buttons `L864-L892`)
  - `packages/web/src/components/team/TeamTaskBoard.tsx` (`board-card` title button `L365-L372`)
- **Current Issue**: `TeamBoardPage:60` uses `focus-visible:ring-2` (missing `ring-offset-2` and `--heming-accent` color, differing from `FOCUS_RING` used in `TeamPage:867`); `TeamTaskBoard:368` makes only the truncated title text a `<button>` with `hover:underline` while the rest of the `<article>` card is unclickable (forcing users to aim at a narrow title line to view details).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.2` (`focus-visible` `2px solid --action`, `2px` offset, `0s` snap; full-card click affordance with `.ui-card-interactive` hover lift).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Apply unified `FOCUS_RING` (`2px solid var(--heming-accent)`, `2px` offset, `0s`) to `BoardCard`. In `TeamTaskBoard`, make the card body/title header cleanly clickable (`min-h-[32px]` button or stretched pseudo-link inside the card) while preserving `draggable` on the outer `<article>`.
  - **Light & Dark**: Hover `--subtle` (list rows) / `--line-strong` + `--shadow-interactive` (cards).
  - **Interactive States & Motion**: `150ms in / 120ms out` hover; `prefers-reduced-motion: reduce`: color-only hover, instant focus snap.

---

### Category 5: UI 设计 (`DESIGN`)

#### `UPG-TEAM-DESIGN-001`
- **Upgrade ID**: `UPG-TEAM-DESIGN-001`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web` — Team (`TeamWorkspace`, `TeamTaskPanel`, `TeamPlanPanel`)
- **Source Location**:
  - `packages/web/src/components/team/TeamWorkspace.tsx` (`L928-L952` 2-col grid squeezing `TeamTaskPanel`)
  - `packages/web/src/components/team/TeamTaskPanel.tsx` (`L634-L1314`)
  - `packages/web/src/components/team/TeamPlanPanel.tsx` (`L181-L307`)
- **Current Issue**: (a) `TeamWorkspace:928` places `TeamTaskPanel` into a `xl:grid-cols-2` column (~`480–560px` wide), squeezing its filter segment bar, assignee chips, search input, 2 inline `<select>`s, and 6 action buttons per row into cramped multi-line stacks; (b) `TeamTaskPanel` nests 3–4 bordered boxes (`ui-card` > bordered `li` > bordered `task-comments` / `task-history` / `task-return-form`); (c) almost all metadata, descriptions, comments, and history render at `12px` (`text-ui-xs`), far below the `16px` / `14px` readability floor.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §2.3` ("Two-Level Nesting Cap"); `§2.4` ("Type Scale & Floors": `16px` card copy floor, `14px` small, `13px` label floor, `62ch` measure); `§2.5` (grid rhythm & breathing room).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Span `TeamTaskPanel` full width (`xl:col-span-2`) above/beside `TeamPlanPanel` + `TeamSchedulePanel` so task rows have generous horizontal room (`1000–1200px`). Replace bordered `li` boxes inside `TeamTaskPanel` and `TeamPlanPanel` with `.ui-list-row` hairline dividers (`border-b border-line-soft`, `py-3 px-1`, `background: transparent`) and render inline comments/history as clean indented hairline sub-blocks (`border-l-2 border-line pl-3 mt-2`)—strictly capping nesting at 2 levels. Raise task descriptions, comments, and history text to `14px` (`text-ui-md leading-[1.55]`), and labels/metadata to `13px` (`text-ui-sm`).
  - **Light & Dark**: Page `--subtle`, section card `--surface`, hairlines `--line-soft`.
  - **Interactive States & Motion**: `prefers-reduced-motion`: N/A.

#### `UPG-TEAM-DESIGN-002`
- **Upgrade ID**: `UPG-TEAM-DESIGN-002`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web` — Team (`TeamPage`, `TeamWorkspace`, `TeamTaskBoard`)
- **Source Location**:
  - `packages/web/src/components/TeamPage.tsx` (`L518-L518` `bg-subtle/70`, `L576-L576` `w-[256px] bg-subtle/40`, `L720-L720` `bg-subtle/60`, `L855-L855` `hover:bg-subtle/50`)
  - `packages/web/src/components/team/TeamWorkspace.tsx` (`L575-L575` `w-[252px] bg-subtle/40`)
  - `packages/web/src/components/team/TeamTaskBoard.tsx` (`L335-L335` `bg-subtle/60`)
- **Current Issue**: Uses arbitrary opacity modifiers (`/40`, `/50`, `/60`, `/70`) over `--subtle`, producing 4 muddied intermediate tints outside the 3-ground color system, and mixes two slightly different sidebar widths (`256px` in `TeamPage` vs `252px` in `TeamWorkspace`) across tabs of the exact same page.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §2.2` ("Three Flat Grounds Only": `--g-main`, `--g-alt`, `--g-dark` — no semi-transparent wash tiers); `§2.5` ("Equal Edges": aligned vertical rails across views).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Standardize both sidebars (`TeamPage` roster & `TeamWorkspace` team list) to exact `256px` (`w-64`) width on solid `--subtle` ground (`border-r border-line-soft`). Replace `bg-subtle/70` (`TeamPage:518`), `bg-subtle/60` (`TeamPage:720`, `TeamTaskBoard:335`), and `hover:bg-subtle/50` (`TeamPage:855`) with solid `--subtle` / `--panel` / `--subtle-2` tokens.
  - **Light & Dark**: Clean contrast between `--subtle` (`#f7f6f2` / `#111214`) and `--surface` (`#ffffff` / `#16171a`).
  - **Interactive States & Motion**: States: `default` (solid `--subtle` / `--surface` ground), `hover` (`bg-subtle-2` `120ms ease`), `active`/`selected` (`bg-subtle-3 font-medium text-ink`), `focus-visible` (`2px solid var(--heming-accent)` at `0s`). Motion: `background-color 120ms ease`; `prefers-reduced-motion: reduce` keeps instant color shift with zero transform.

#### `UPG-TEAM-DESIGN-003`
- **Upgrade ID**: `UPG-TEAM-DESIGN-003`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web` — Team (`TeamTaskBoard`, `TeamBoardPage`)
- **Source Location**:
  - `packages/web/src/components/team/TeamTaskBoard.tsx` (`L302-L424`)
  - `packages/web/src/components/TeamBoardPage.tsx` (`L253-L307`)
- **Current Issue**: `TeamTaskBoard` forces 5 fixed `w-[232px]` columns (`min-w-max`), causing horizontal overflow at `1024–1279px` desktop widths, and styles cards as cramped `rounded-md` (`6px`) `p-2` (`8px` padding) boxes with `12px` metadata (`L360, L379-L409`). Meanwhile, legacy `TeamBoardPage.tsx` (`TeamBoardView`) diverges visually (`2px` header dot on `日程` vs `CalendarIcon` on `任务` `L283`, unstyled `BoardCard`).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.5.2` ("Cards & Tiles": `12–20px` card radius, `16–20px` compact card padding); `§2.4` (`14–16px` card copy, `13px` labels); `§4.1` (zero unintended horizontal overflow at `1024/1280/1440`).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Replace `w-[232px]` fixed columns with responsive CSS grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3`, or `min-w-[216px] flex-1` with smooth horizontal scroll only `<1024px`). Upgrade Kanban cards to `rounded-xl` (`12px`), `p-3` (`12–16px` padding), `14px/500` title, `13px` assignee/due metadata. Align `TeamBoardPage` header icons (`CalendarIcon` matching `TaskIcon`) or deprecate its unused divergent styling.
  - **Light & Dark**: Column track `--subtle`, cards `--surface` with `1px` `--line-soft` border (`--line-strong` + `--shadow-interactive` on fine-pointer hover).
  - **Interactive States & Motion**: `150ms in / 120ms out` card hover; `prefers-reduced-motion: reduce`: no lift.

#### `UPG-TEAM-DESIGN-004`
- **Upgrade ID**: `UPG-TEAM-DESIGN-004`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web` — Team (`TeamWorkspace`, `TeamPlanPanel`, `TeamTaskPanel`, `TeamActivityPanel`, `TeamTaskBoard`)
- **Source Location**:
  - `packages/web/src/components/team/TeamWorkspace.tsx` (`L637-L637`, `L677-L679`, `L1202-L1204`)
  - `packages/web/src/components/team/TeamPlanPanel.tsx` (`L244-L246`)
  - `packages/web/src/components/team/TeamTaskPanel.tsx` (`L884-L890`)
  - `packages/web/src/components/team/TeamActivityPanel.tsx` (`L137-L137`, `L147-L149`)
  - `packages/web/src/components/team/TeamTaskBoard.tsx` (`L413-L415` `"空"`)
- **Current Issue**: Loading states in `TeamWorkspace` (`L677`, `L1202`) and `TeamActivityPanel` (`L137`) fall back to bare `<p className="ui-caption">正在加载…</p>` (unlike `TeamPage` / `TeamTaskBoard` which already use `SkeletonCard`/`SkeletonLine`), and empty columns in `TeamTaskBoard:414` render a single cryptic character `"空"`.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.5.6` ("Empty States & Guardrails": helpful muted empty guidance + proper loading skeletons matching content shape).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Replace bare loading `<p>` elements with `SkeletonLine` / `SkeletonCard` matching the workspace summary + 2-column grid and event timeline rows. Replace `"空"` (`TeamTaskBoard:414`) with a clean dashed drop-hint container (`rounded-lg border border-dashed border-line-soft py-6 text-center text-ui-sm text-muted`: `"暂无任务"` / `"拖到这里"`). Upgrade bare `<p>` empty states in `TeamPlanPanel` / `TeamTaskPanel` / `TeamActivityPanel` to left-aligned editorial `.ui-empty` compact blocks (`13–14px`).
  - **Light & Dark**: `--line-soft` dashed borders, `--muted` text, `--subtle-3` skeleton in dark mode.
  - **Interactive States & Motion**: `ui-skeleton` `1.4s` pulse; `prefers-reduced-motion: reduce`: `animation: none`.

#### `UPG-TEAM-DESIGN-005`
- **Upgrade ID**: `UPG-TEAM-DESIGN-005`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/web` — Team (`TeamSchedulePanel`, `TeamWorkspace` Weekly Report)
- **Source Location**:
  - `packages/web/src/components/team/TeamSchedulePanel.tsx` (`L56-L62`, `L93-L102`)
  - `packages/web/src/components/team/TeamWorkspace.tsx` (`reportOpen` `<pre data-testid="weekly-report">`, `L1133-L1138`)
- **Current Issue**: `TeamSchedulePanel` sits alongside `TeamPlanPanel`, `TeamTaskPanel`, and `TeamActivityPanel` inside `TeamWorkspace:928`'s 4-card grid, yet uses `rounded-lg border border-line-soft bg-surface p-3` (`8px` radius / `12px` padding) instead of `ui-card p-4` (`12px` radius / `16px` padding), and references a **non-existent CSS class** `ui-title` (`L59`: `className="ui-title text-ui-sm"`), causing inconsistent card geometry and heading weight compared to its 3 siblings (`ui-block-title`). Additionally, `TeamWorkspace:1135` renders the Markdown weekly report in an un-bordered raw `<pre>` with `text-ui-sm` (`13px`).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §2.3` (consistent card radius/padding within a card group); `§2.4` (`18px` block title, `14–16px` readable prose, `62ch` measure).
- **Concrete Upgrade Design**:
  - **Tokens & Geometry**: Change `TeamSchedulePanel:56` to `ui-card p-4` and `L59` heading from invalid `ui-title text-ui-sm` to `ui-block-title` (matching `TeamPlanPanel:183` and `TeamTaskPanel:636`). Style `TeamWorkspace` weekly report preview (`L1135`) with `border border-line-soft bg-subtle p-4 font-mono text-ui-md leading-[1.6]` (or `MarkdownMessage` preview toggle).
  - **Light & Dark**: `--surface` card, `--subtle` code/report container, `--ink` text, `--line-soft` borders.
  - **Interactive States & Motion**: Toggle button uses `.ui-disclosure-chevron` (`120ms` rotation); `prefers-reduced-motion: reduce`: instant rotation.


---

## 第九部分：分片 6（Shard 6）全量升级规范 — Electron 桌面壳层、随手问、Setup 安装器、InfoHub PySide6 与琵琶启动台

# M2 Shard 6 Visual, Motion, Control & UI Design Audit (Normalized)

**Audit Scope:** `packages/desktop/`, `packages/setup/`, `packages/infohub/`, `splash-pipa-workbench/`, `scripts/`  
**Benchmark Spec:** `taste_spec.md` (`D:\testprogram\taste-skill-main` v2.5.1) + `packages/web/src/index.css` (Editorial Ink design tokens)  
**Total Entries:** **27** (`UPG-DESK-*`: 12, `UPG-SETUP-*`: 5, `UPG-INFO-*`: 5, `UPG-SPLASH-*`: 5)

## Summary Matrix by Surface & Category

| Surface Prefix | `UI 标志` (`BADGE`) | `动画效果` (`MOTION`) | `选择选项` (`SELECT`) | `老式按钮` (`BUTTON`) | `UI 设计` (`DESIGN`) | Total |
|---|---:|---:|---:|---:|---:|---:|
| `DESK` (`packages/desktop` & `scripts`) | 3 | 2 | 2 | 1 | 4 | **12** |
| `SETUP` (`packages/setup`) | 1 | 1 | 1 | 1 | 1 | **5** |
| `INFO` (`packages/infohub`) | 1 | 1 | 1 | 1 | 1 | **5** |
| `SPLASH` (`splash-pipa-workbench`) | 1 | 1 | 1 | 1 | 1 | **5** |
| **Total** | **6** | **5** | **5** | **4** | **7** | **27** |

---

## Part 1: `DESK` — `packages/desktop/` & `scripts/` Asset/Audit Tooling

### `UPG-DESK-BADGE-001`
- **Upgrade ID**: `UPG-DESK-BADGE-001`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/desktop` · Quick Ask Floating Window (`quick-ask.html`)
- **Source Location**: `packages/desktop/quick-ask.html`, `header .dot` (`L47-L47, L90-L90`), `header .hint` (`L49-L49, L92-L92`), `.hit-badge` (`L76-L76, L151-L156`)
- **Current Issue**:
  1. `header .dot` (`L47, L90`) renders a generic `8x8px` circle in Tailwind blue (`--accent: #2563eb` light / `#60a5fa` dark), lacking Editorial Ink identity and semantic state.
  2. `.hit-badge` (`L76, L151-L156`) uses sub-legible `font-size: 10px`, `border-radius: 999px`, `padding: 0 6px`, `color: var(--accent)` (`#2563eb`), `border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent)` — zero background fill, no status dot, and violates both the `13px` `taste_spec` label floor and Heming's `12px` `--text-ui-xs` floor.
  3. `header .hint` (`L49, L92`, `"Alt+Space 唤出 · Esc 收起"`) renders keyboard shortcuts as flat `11px` plain text instead of tactile keycaps.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.1` (*Status Chips & Tags* `.ui-chip`, *Designed Client Marks & Agent Spark* `.ui-agent`, *UI Line Glyphs & Avatars & Keycaps* `.ui-kbd`), `§2.4` (`label: 13px absolute page floor`), `packages/web/src/index.css:L1219-L1232` (`.ui-seal-stamp`).
- **Concrete Upgrade Design**:
  - Replace `header .dot` with a `20x20px` Editorial Ink mark (`.qa-seal` or `.ui-agent`: `border: 1px solid var(--seal)` `#a63d2e` light / `#e0785f` dark, `border-radius: 2px`, `"问"` in `--font-display`, or `20x20px` `--ink` disc with 4-point spark).
  - Upgrade `.hit-badge` to `.ui-chip` spec: `height: 22px`, `padding: 0 8px`, `border-radius: 6px`, `font-size: 13px` (`font-weight: 500`, `line-height: 1`), `background: color-mix(in oklab, var(--ink) 4%, transparent)`, `color: var(--muted)` (`#6f6f6f` light / `#9aa0a8` dark), `box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--ink) 11%, transparent)`, with a `6px` `.hit-badge::before` dot (`0.55` opacity).
  - Split shortcut hint into structured `<kbd class="qa-kbd">` chips (`min-width: 22px; height: 22px; padding: 0 6px; border-radius: 5px; font-family: var(--heming-font-mono); font-size: 13px; border: 1px solid var(--line); box-shadow: inset 0 -1px 0 var(--line-strong)`, aligned to `taste_spec.md § 2.4` `13px` floor).
  - Light & Dark: `.qa-seal` uses `--seal` (`#a63d2e` light / `#e0785f` dark); `.hit-badge` and `.qa-kbd` use `--subtle` / `--ink` (`#1a1a1a` light / `#f2f4f7` dark) / `--muted` (`#6f6f6f` light / `#9aa0a8` dark) and `--line` / `--line-strong`.
  - States: `default` (static header seal, `.hit-badge`, and `.qa-kbd` chips); `hover`/`focus-visible` on parent `.hit` row elevates border contrast.
  - Motion: static display marks (none); `prefers-reduced-motion: reduce` keeps instant color/border shifts with zero transform.

### `UPG-DESK-BADGE-002`
- **Upgrade ID**: `UPG-DESK-BADGE-002`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/desktop` · Native Splash Screen (`splash.html`)
- **Source Location**: `packages/desktop/splash.html`, `.core` (`L67-L79, L98-L98`) & `#wordmark` (`L86-L97`)
- **Current Issue**:
  1. `.core` (`L67-L79`) is a `40x40px` solid ink circle carrying `box-shadow: 0 0 20px var(--ink-shadow)` (`rgba(26, 26, 26, .3)` / `rgba(232, 234, 237, .3)`), producing a soft radial glow halo.
  2. `#wordmark` (`L86-L97`) renders monochrome strokes (`--ink`) without Heming's signature vermilion seal period dot (`.wordmark-dot` `#a63d2e`, present in `packages/setup/renderer/index.html:L29` & `styles.css:L192`).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §5.1` (*Banned Visual & Surface Tropes* — radial glows/auras), `§3.1` (*Designed Client Marks*), `packages/web/src/index.css:L933-L936` (explicit ban on radial glow halos), `L286, L381` (`--seal: #a63d2e` / `#e0785f`).
- **Concrete Upgrade Design**:
  - Remove `box-shadow: 0 0 20px var(--ink-shadow)` from `.core` (`L77`); replace with a crisp, flat ink disc (`width: 32px; height: 32px; background: var(--ink); box-shadow: none;`) framed by a single `1px` hairline ring (`border: 1px solid color-mix(in oklab, var(--ink) 14%, transparent)`).
  - Add the signature vermilion seal dot `<circle class="wordmark-dot" cx="371" cy="101" r="4" />` (`fill: var(--seal)` `#a63d2e` light / `#e0785f` dark) inside `#wordmark` (keeping the 10 `<path>` elements intact for `wordmark-drift.test.js:L40-L70`).
  - Light & Dark: `.core` uses `--ink` (`#1a1a1a` light / `#f2f4f7` dark) with `1px` hairline ring; `.wordmark-dot` uses `--seal` (`#a63d2e` light / `#e0785f` dark) on `--panel` (`#fbfaf7` light / `#16171a` dark) ground.
  - States: non-interactive splash seal & wordmark (`default` writing/animating -> `settled` static).
  - Motion: wordmark stroke draw and core seal settle; `prefers-reduced-motion: reduce` keeps `.wordmark` and `.wordmark-dot` visible at opacity `1` alongside the static `.core` seal.
### `UPG-DESK-BADGE-003`
- **Upgrade ID**: `UPG-DESK-BADGE-003`
- **Category**: `UI 标志`
- **Module / Surface**: `scripts` · Installer Icon, NSIS Bitmaps, Setup Splash & Tray Icon Generators (`make-installer-assets.py`, `make-setup-assets.py`, `make-widget-tray-icon.mjs`)
- **Source Location**:
  - `scripts/make-installer-assets.py`: `INK`/`WHITE`/`MUTE` (`L21-L24`), `FONT_BOLD`/`FONT_UI` (`L26-L27`), `make_icon` (`L41-L51`), `make_sidebar` (`L54-L78`), `make_header` (`L81-L98`)
  - `scripts/make-setup-assets.py`: `FAINT` (`L25-L25`), `FONT_BOLD`/`FONT_UI` (`L29-L30`), `make_splash` (`L47-L97`), `make_icon` (`L100-L109`)
  - `scripts/make-widget-tray-icon.mjs`: `INK`, `STROKE`, `buildPixels` (`L18-L59`)
- **Current Issue**:
  1. `make-installer-assets.py:L21-L27` uses off-token `INK = "#17181a"` and `MUTE = "#9a9b9f"`. On the white header (`make_header`, `#ffffff` at `L84`), `#9a9b9f` text `"H E M I N G"` (`L96`) achieves only **2.73:1** contrast (fails WCAG AA 4.5:1!). It also uses sans-serif `msyhbd.ttc` for `"和"` (`L47`) and `"和鸣"` (`L60, L90`) with zero `--seal` `#a63d2e` accent.
  2. `make-setup-assets.py:L25, L95` still uses stale `FAINT = "#8a8578"` on `PAPER = "#f5f2ea"` (**3.29:1** contrast — already deprecated in `packages/setup/renderer/styles.css:L18-L19` in favor of `#6f6a5e` 4.81:1) and draws `"和"` / `"和鸣"` in `msyhbd.ttc` (`L58, L70, L105`) instead of editorial serif `simsun.ttc`.
  3. `make-widget-tray-icon.mjs:L25` hardcodes a single static dark-grey `INK = [58, 58, 58]` (`#3a3a3a`) 32×32 PNG (`packages/desktop/assets/widget-tray.png`), which blends into Windows dark taskbar/tray (`#1c1c1c`, ~1.6:1 contrast).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §4.2` (*Accessibility & Contrast Thresholds*: muted labels `>= 4.5:1`), `§3.1` (*Brand Marks & Logos*, *UI Line Glyphs*: `1.5px` stroke), `packages/web/src/index.css:L198-L200, L286, L304`.
- **Concrete Upgrade Design**:
  - `make-installer-assets.py`: Align `INK = "#1a1a1a"`, `PAPER = "#f5f2ea"`, `SEAL = "#a63d2e"`, `MUTE_ON_DARK = "#9aa0a8"` (6.7:1 on `#1a1a1a`), `MUTE_ON_LIGHT = "#6f6f6f"` (5.0:1 on `#ffffff`). Render the `"和"` icon mark and `"和鸣"` wordmark using editorial serif (`simsun.ttc` / `Source Han Serif SC`) and add a crisp `1px`–`4px` vermilion `#a63d2e` seal accent dot/corner stamp on `icon.ico` and `installerSidebar.bmp`.
  - `make-setup-assets.py`: Update `FAINT = "#6f6a5e"` (4.81:1 on `#f5f2ea`), switch `make_splash()` seal/brand and `make_icon()` `"和"` glyph from `msyhbd.ttc` to `FONT_SERIF` (`simsun.ttc`), and align icon background with `#1a1a1a` + `#a63d2e` seal square/dot.
  - `make-widget-tray-icon.mjs`: Generate both light-taskbar (`#1a1a1a` stroke) and dark-taskbar (`#f2f4f7` stroke) 32×32 + 64×64 (`@2x`) tray PNGs (or a high-contrast light protective disc plate `#fbfaf7` with `1.5px` `#1a1a1a` ring and `#a63d2e` center dot, legible on both light and dark Windows taskbars), and select variant via `nativeTheme.shouldUseDarkColors` in `plugin-host.js`.
  - Light & Dark: installer/setup bitmaps pair warm paper `#f5f2ea` with `#1a1a1a` ink, `#6f6f6f` / `#6f6a5e` muted copy (`>=4.8:1`), and `#a63d2e` seal; tray icon provides light-taskbar (`#1a1a1a` stroke) and dark-taskbar (`#f2f4f7` stroke) variants with `#a63d2e` seal accent.
  - States: tray icon switches dynamically for light/dark OS taskbar via `nativeTheme.shouldUseDarkColors`; installer/setup bitmaps are static display assets.
  - Motion: static bitmap/icon assets (none); `prefers-reduced-motion: reduce` requires no animation fallback (tray icon variant switch is instantaneous).
### `UPG-DESK-MOTION-001`
- **Upgrade ID**: `UPG-DESK-MOTION-001`
- **Category**: `动画效果`
- **Module / Surface**: `packages/desktop` · Quick Ask Floating Window (`quick-ask.html`)
- **Source Location**: `packages/desktop/quick-ask.html`, `<style>` (`L7-L86`) & `runAsk()` / `render()` (`L130-L201`)
- **Current Issue**:
  1. Zero CSS `transition` or `@keyframes` anywhere in `quick-ask.html` — button hovers, focus states, and result card mounts snap abruptly with no `--m-in: 150ms` / `--m-out: 120ms` asymmetric curve.
  2. Zero `@media (prefers-reduced-motion: reduce)` block.
  3. During `runAsk()` (`L186-L199`), `askButton.disabled = true` and `#status` prints plain `"检索中…"` with no `.ui-spin` inline spinner (`12x12px`) inside the button or status row.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.2` (*Duration Tokens*, *Easing Curves*, *Property Whitelist*, *Loading & Async Feedback*, *Reduced Motion*).
- **Concrete Upgrade Design**:
  - Add motion tokens: `--m-in: 150ms; --m-out: 120ms; --m-press: 90ms; --m-ease: cubic-bezier(.2, .8, .2, 1); --m-ease-enter: cubic-bezier(.22, 1, .36, 1);`.
  - Animate `.hit` mount via `opacity: 0; transform: translateY(6px)` -> `none` over `200ms var(--m-ease-enter)` (`<= 20ms` per-item stagger capped at 4 items).
  - Add `.qa-spin` (`12x12px`, `1.5px solid color-mix(in oklab, currentColor 30%, transparent)`, `border-top-color: currentColor`, `animation: qa-spin 700ms linear infinite`) inside `#ask.is-loading` (`.ui-btn` async state machine).
  - Light & Dark: Editorial Ink tokens (`--surface`, `--subtle-2`, `--ink`, `--seal`) apply across `.hit` cards and `#ask` spinner in Light & Dark modes.
  - States: `default` (idle `#ask` button & result list), `loading` (`#ask.is-loading` disabled with `aria-busy="true"` and `.qa-spin`), `loaded` (`.hit` items mounted), `hover`/`focus-visible` (`2px solid var(--action)` focus ring).
  - Motion: `.hit` mount `200ms var(--m-ease-enter)` and `.qa-spin` `700ms linear infinite`; under `@media (prefers-reduced-motion: reduce)`, disable transforms/keyframes (`animation: none; transform: none !important;`), preserving color/opacity transitions and `.qa-spin` static fallback text `"检索中…"`.
### `UPG-DESK-MOTION-002`
- **Upgrade ID**: `UPG-DESK-MOTION-002`
- **Category**: `动画效果`
- **Module / Surface**: `packages/desktop` · Native Splash Timeline & Choreography (`splash.html`, `splash-config.js`)
- **Source Location**: `packages/desktop/splash.html` (`L58-L58, L60-L66, L76-L76, L101-L163, L182-L216, L290-L297`) & `packages/desktop/splash-config.js` (`L5-L39`)
- **Current Issue**:
  1. `splash-config.js:L11-L15` imposes a `BOOT_TOTAL_MS = 4500ms` (`WRITE_MS 1500 + SPLASH_MS 1500 + GAP_MS 200 + WAVE_MS 1300`) blocking splash gate on first launch, with `LOAD_WATCHDOG_MS = 8000` (`L39`) — far exceeding `taste_spec §3.2` ~1.1s entrance budget and violating `§5.2` (*"Zero full-page loaders or splash gates"*).
  2. `splash.html:L58` & `L76` use generic CSS `ease` instead of `--m-ease-enter: cubic-bezier(.22, 1, .36, 1)`.
  3. `splash.html:L60-L66, L197-L212` creates 24 DOM `div.particle` elements positioned via `left`/`top` and flies them in linearly over `1.5s`, while `runWrite` (`L156`) interpolates stroke dashoffset linearly without stroke-level easing.
  4. `splash.html:L296` under `prefers-reduced-motion: reduce` **hides `#wordmark`** (`display: none`) instead of displaying the static completed `"Heming"` wordmark!
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.2` (*Layer 1: Hero Entrance ~1.1s*, *Duration Tokens*, *Easing Curves*, *Reduced Motion*), `§5.2` (*Zero full-page preloaders/gates*).
- **Concrete Upgrade Design**:
  - Compress first-launch non-skippable floor in `splash-config.js` to match `taste_spec` ~1.1s entrance (`WRITE_MS = 850`, `SPLASH_MS = 450`, `GAP_MS = 100`, `WAVE_MS = 500`, total `~1900ms`, `FAST_SPLASH_CLOSE_MS = 250`) while preserving `splashCloseDelayMs` test invariants or migrating splash reveal into non-blocking Hero entrance on main window load.
  - Replace `ease` on `.wordmark.fading` (`L58`) and `.core` (`L76`) with `cubic-bezier(.22, 1, .36, 1)` (`--m-ease-enter`), and apply subtle ease-out shaping `1 - Math.pow(1 - prog, 2.2)` per stroke in `runWrite()` (`L156`).
  - Light & Dark: `--panel` (`#fbfaf7` light / `#16171a` dark) ground with `--ink` strokes and `--seal` dot.
  - States: `writing` -> `splash` -> `settled` -> `skipped` / `prefers-reduced-motion` static display.
  - Motion: `WRITE_MS = 850ms` / `SPLASH_MS = 450ms` / `WAVE_MS = 500ms` using `cubic-bezier(.22, 1, .36, 1)`; under `prefers-reduced-motion: reduce` (`if (reduced)` `L291-L297`), keep `#wordmark` visible at `strokeDashoffset = 0` (`transition: none`) alongside `.wordmark-dot` and static `.core` rather than hiding the brand mark (`display: none`).
### `UPG-DESK-SELECT-001`
- **Upgrade ID**: `UPG-DESK-SELECT-001`
- **Category**: `选择选项`
- **Module / Surface**: `packages/desktop` · Quick Ask Search Input & Result Picker (`quick-ask.html`)
- **Source Location**: `packages/desktop/quick-ask.html`, `textarea` (`L58-L63, L97-L97`), `.results` / `.hit` (`L71-L78, L101-L179`), `keydown` listener (`L204-L212`)
- **Current Issue**:
  1. Result list `.results` (`L101, L140-L178`) has **zero keyboard selection/listbox support** — no `role="listbox"` / `role="option"`, no `ArrowUp` / `ArrowDown` active-item cycling, no `Enter` to transfer selected hit, and no `2px` left accent bar / active highlight (`.is-sel` / `[aria-selected="true"]`).
  2. `textarea#question` (`L58-L63`) inherits `13px` body font (below `16px` `taste_spec §3.3` input floor), uses `box-shadow: 0 0 0 2px ...` on `:focus` instead of crisp `0s`-transition `2px solid var(--action)` focus ring, and has no visible `<label>` (relies solely on `placeholder`).
  3. No scope/source selector (e.g., segmented pill `全部 / 知识库 / 对话`) to filter Quick Ask results.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.3` (*Search Pickers / Comboboxes / Command Bars* `.ui-search` & `fx-search`, *Selects & Form Fields* `.field`, *Segmented Controls* `.ui-slider__seg`), `§3.5.4` (*Forms*: visible `<label>`).
- **Concrete Upgrade Design**:
  - Add accessible visually-hidden `<label for="question">` + upgrade `textarea#question` to `font-size: 15px` (or `16px` per `taste_spec`), `min-height: 48px`, `border-radius: 8px`, `1px solid var(--line-strong)` (`#8c8c8c` / `#6b707a`), `:focus-visible` `outline: 2px solid var(--action); outline-offset: 2px; transition-duration: 0s;`.
  - Upgrade `#results` to `role="listbox"` with `role="option"` `.hit` items (`aria-selected="true|false"`), `ArrowUp`/`ArrowDown` keyboard navigation, and a `2px` left `--seal` (`#a63d2e` / `#e0785f`) selection bar + `var(--subtle)` / `var(--subtle-3)` active fill (`taste_spec` `.ui-search` `.is-sel` pattern).
  - Add a compact 2-option segmented filter (`.ui-segment-group`, `全部 / 本库`, `height: 32px` options) in the composer/toolbar.
  - Light & Dark: `--surface`, `--subtle-3` active row, `--ink`, and `--seal` (`#a63d2e` / `#e0785f`) selection bar across both themes.
  - States: `textarea#question` and `.ui-segment-group` support `default`, `hover` (`48% ink` border), `focus-visible` (`2px solid var(--action)` at `0s`), `active`/`selected` (`[aria-selected="true"]` on `.hit` with `2px` left `--seal` bar and `--subtle-3` fill), and `disabled` (`opacity: 0.45`).
  - Motion: active option highlight transitions `background-color 120ms cubic-bezier(.2,.8,.2,1)`; focus ring snaps in `0s`; `prefers-reduced-motion: reduce`: instant state swap.
### `UPG-DESK-SELECT-002`
- **Upgrade ID**: `UPG-DESK-SELECT-002`
- **Category**: `选择选项`
- **Module / Surface**: `packages/desktop` · Main Window Native Menu Bar & Widget Tray Menu (`main.js`, `plugin-host.js`)
- **Source Location**: `packages/desktop/main.js` (`createWindow` `L862-L880`, `setupMenu` `L1682-L1770`) & `packages/desktop/plugin-host.js` (`trayTemplate` `L795-L838`)
- **Current Issue**:
  1. `main.js:L862-L880` creates `mainWindow` with `titleBarOptions()` (`titleBarStyle: "hidden"`) but **omits `autoHideMenuBar: true`** (contrast `quickAskWindowOptions` `L1094` and `widgetWindowOptions` `plugin-window.js:L290` which both set `autoHideMenuBar: true`). On Windows, pressing `Alt` exposes the legacy grey Win32 `Menu` bar (`文件/编辑/视图/窗口/帮助`) over the custom `40px` Editorial Ink titlebar!
  2. `main.js:L1754-L1763` opens an unstyled Win32 native `dialog.showMessageBox` for `"关于和鸣"`, and `plugin-host.js:L802-L808` relies on OS default native tray checkboxes (`type: "checkbox"`) with no custom web/themed popover or consistent status glyphing.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.5.1` (*Navigation* — unified shell, zero legacy overlays), `§3.5.3` (*Modals, Popups*).
- **Concrete Upgrade Design**:
  - Set `autoHideMenuBar: true` on `mainWindow` (`main.js:L862-L880`) and on Windows/Linux remove the visible application menu bar (`win.setMenuBarVisibility(false)` / `Menu.setApplicationMenu(null)` when not `darwin`, keeping keyboard accelerators via `globalShortcut` or renderer `App.tsx` command palette).
  - Route `"关于和鸣"` to an in-app Editorial Ink route/section (`settings~about` with `.ui-seal-stamp` and version metadata) instead of native `dialog.showMessageBox`.
  - Keep `trayTemplate()` labels crisp and concise (`显示 / 隐藏` + `✓` state clarity, opening themed renderer settings panel on click).
  - Light & Dark: Windows `titleBarOverlay` and in-app `settings~about` surface follow Editorial Ink Light/Dark tokens.
  - States: `mainWindow` menu bar hidden by default (`autoHideMenuBar: true`); tray menu items support `default`, `hover`, `checked` (`✓`), and `active` click routing to `settings~about`.
  - Motion: in-app route transition `150ms` `opacity` (`prefers-reduced-motion: reduce` snaps instantaneously); tray menu is OS-native (static).
### `UPG-DESK-BUTTON-001`
- **Upgrade ID**: `UPG-DESK-BUTTON-001`
- **Category**: `老式按钮`
- **Module / Surface**: `packages/desktop` · Quick Ask Window Buttons (`quick-ask.html`)
- **Source Location**: `packages/desktop/quick-ask.html`, `header button#close` (`L50-L55, L93-L93`), `button.primary` (`L64-L68, L98-L98`), `.hit-actions button` (`L79-L83, L166-L175`)
- **Current Issue**:
  1. `header button#close` (`L50-L55, L93`) is `26x26px` (fails both `44x44px` `taste_spec` and `32x32px` Heming `.ui-hit` floor), renders raw Unicode `×` instead of a 1.5px Lucide vector `X` icon, and lacks `:focus-visible`.
  2. `button.primary` (`"检索"`, `L64-L68, L98`) uses generic `#2563eb` blue, `font-weight: 600` (should be `500`), arbitrary `padding: 9px 14px` (~38px height, below `44px`), no hover lift (`translateY(-1px)`), no `:active` tactile sink (`translateY(1px) scale(.985)`), and no `:focus-visible`.
  3. `.hit-actions button` (`"转入主会话"`, `L79-L83, L166-L175`) is a tiny `font-size: 11px`, `padding: 3px 9px` (~23px tall) outlined blue `#2563eb` legacy button — fails WCAG 2.5.8 `24px` target size AND `taste_spec` `36/44px` button geometry!
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.4` (*Style System*, *Geometry & Hit Area*: `--btn-h: 44px`, `--btn-h-sm: 36px`, `16px/500`, *Hover & Tactile Press*, *Focus & Accessibility*).
- **Concrete Upgrade Design**:
  - `header button#close`: Visual `32x32px` with `44x44px` pseudo-element hit target (`::after { inset: -6px; }`), inline 16×16px SVG `X` (`stroke-width="1.5"`), `border-radius: 8px`, hover `background: var(--subtle-3)`, active `scale(.96)`, `:focus-visible` `2px solid var(--action)`.
  - `button.primary` (`"检索"`): `height: 44px; padding: 0 20px; border-radius: 8px; font-size: 15px; font-weight: 500; background: var(--ink)` (`#1a1a1a` light / `#e8eaed` dark), `color: var(--on-ink)` (`#ffffff` light / `#101010` dark); hover mixes `15%` toward `--ink` / `--bg` + `translateY(-1px)` (`150ms`); active `translateY(1px) scale(.985)` (`90ms`).
  - `.hit-actions button` (`"转入主会话"`): Upgrade to `.btn--secondary` (`height: 36px`, `padding: 0 14px`, `border-radius: 8px`, `font-size: 14px`, `font-weight: 500`, `border: 1px solid var(--line-strong)`, `background: var(--surface)`, `color: var(--ink)`; tonal hover `var(--subtle-2)` + `-1px` lift; active `scale(.985)`).
  - Light & Dark: `button#close` uses `--subtle-3` hover and `--ink` icon; `button.primary` uses `--ink` (`#1a1a1a` light / `#e8eaed` dark) fill with `--on-ink` (`#ffffff` light / `#101010` dark) text; `.hit-actions button` uses `--surface` fill, `--line-strong` border, `--ink` text, and `--subtle-2` hover across Light & Dark modes.
  - States: `default`, `hover` (color-mix darken + `translateY(-1px)`), `active` (`translateY(1px) scale(.985)`), `focus-visible` (`2px solid var(--action)` at `0s`), `disabled` (`opacity: 0.45, cursor: not-allowed, transform: none`).
  - Motion: fine-pointer hover lifts `translateY(-1px)` (`150ms in / 120ms out` `--m-ease`); `:active` sinks `translateY(1px) scale(.985)` (`90ms`); `prefers-reduced-motion: reduce` disables `translateY`/`scale`, using color-mix darkening only.
### `UPG-DESK-DESIGN-001`
- **Upgrade ID**: `UPG-DESK-DESIGN-001`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/desktop` · Quick Ask Palette, Typography & Theme Sync (`quick-ask.html`, `main.js`)
- **Source Location**: `packages/desktop/quick-ask.html` (`:root` `L8-L31`, `body` `L34-L39`, `.status`/`.empty`/`.hit-ref`/`.hit-snippet`/`footer` `L69-L85`) & `packages/desktop/main.js` (`quickAskWindowOptions` `L1084-L1104`)
- **Current Issue**:
  1. Cool-slate SaaS palette (`--bg: #f6f7f9`, `--panel: #ffffff`, `--text: #1d2129`, `--accent: #2563eb` / dark `#14161a`, `#1d2026`, `#60a5fa`) completely clashes with Heming's warm-paper Editorial Ink palette in `packages/web/src/index.css` (`--subtle: #f7f6f2`, `--panel: #fbfaf7`, `--surface: #ffffff`, `--ink: #1a1a1a`, `--seal: #a63d2e`).
  2. `main.js:L1095` sets `backgroundColor: nativeTheme.shouldUseDarkColors ? "#1d2026" : "#f6f7f9"`, ignoring `currentTheme` (`widget-theme.json`) — if user switches Heming to Dark on a Light OS, Quick Ask still opens in light cool-slate!
  3. System-default font stack (`L37`) lacks `"Instrument Sans"` and `"DM Mono"`; typography violates `taste_spec` floors (`body 13px`, `.empty 12px`, `.hit-snippet 12px`, `.status 11px`, `.hit-ref 11px`, `footer 10px`).
  4. Unused `--shadow: 0 18px 48px rgba(15, 23, 42, .22)` (`L18`).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §2.2` (*Color System & 3-Ground Hierarchy*), `§2.4` (*Typography & Hierarchy*: `body 16px`, `label 13px` floor, banned system defaults), `packages/web/src/index.css:L195-L382`.
- **Concrete Upgrade Design**:
  - Light & Dark: Sync tokens with `index.css` Editorial Ink:
    - **Light**: `--bg: #f7f6f2`, `--panel: #fbfaf7`, `--surface: #ffffff`, `--ink: #1a1a1a`, `--muted: #6f6f6f`, `--line: #e6e6e6`, `--line-strong: #8c8c8c`, `--seal: #a63d2e`, `--danger: #b42318`.
    - **Dark (`[data-theme="dark"]` & `@media (prefers-color-scheme: dark)`)**: `--bg: #111214`, `--panel: #1a1b1f`, `--surface: #16171a`, `--ink: #f2f4f7`, `--muted: #9aa0a8`, `--line: #2f3136`, `--line-strong: #6b707a`, `--seal: #e0785f`, `--danger: #ff8a80`.
  - Pass `?theme=${resolveTheme(currentTheme, systemDark)}` when loading `quick-ask.html` (`main.js:L1125`) and update `quickAskWindowOptions()` (`L1095`) + `applyThemeToWindows()` (`L789`) to use `resolveTheme(currentTheme, systemDark)` with `#f7f6f2` / `#16171a`.
  - Embed or reference local `Instrument Sans` / `DM Mono` `@font-face` (from `web-dist` or shared `assets/fonts/`) and raise typography: body/snippet `14–16px`, hit-ref/labels/footer `13px` (`>=13px` floor, zero sub-13px text), `tabular-nums`, and remove unused `--shadow`.
  - States: default, focus, loading, empty, and error states inherit Editorial Ink Light/Dark tokens (`--ink`, `--muted`, `--seal`, `--danger`).
  - Motion: window fade/card reveal governed by `UPG-DESK-MOTION-001` (`prefers-reduced-motion: reduce`: static color/opacity only).
### `UPG-DESK-DESIGN-002`
- **Upgrade ID**: `UPG-DESK-DESIGN-002`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/desktop` · Splash Ground & Skip Affordance (`splash.html`, `title-bar.js`)
- **Source Location**: `packages/desktop/splash.html` (`L21-L38, L83-L99`) & `packages/desktop/title-bar.js` (`L32-L33`)
- **Current Issue**:
  1. `SPLASH_BACKGROUND_LIGHT = "#ffffff"` (`title-bar.js:L32`, `splash.html:L22`) uses stark `#ffffff` while `packages/setup` uses warm paper `#f5f2ea` (`--paper`) and `packages/web` uses `--panel: #fbfaf7` / `--subtle: #f7f6f2`, causing a cold white flash between installer (`#f5f2ea`) and app launch.
  2. `main.js:L735-L747` supports clicking or pressing `Esc`/`Space`/`Enter` to skip the splash screen, but `splash.html` displays zero visual hint of this affordance.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §2.2` (*Three Flat Grounds*), `§2.4` (`13px` label floor), `packages/web/src/index.css:L200-L202`.
- **Concrete Upgrade Design**:
  - Align `SPLASH_BACKGROUND_LIGHT` (`title-bar.js:L32` & `splash.html:L22`) to `#fbfaf7` (`--panel`, warm paper) and `SPLASH_BACKGROUND_DARK` to `#16171a` (`--surface`), with `--ink: #1a1a1a` / `#f2f4f7` and `--seal: #a63d2e` / `#e0785f`.
  - Add a subtle bottom-center `13px` muted skip hint (`"点击或按 Esc 跳过"`, `color: var(--muted)`, `opacity: 0` fading to `1` after `400ms` via `200ms var(--m-ease)`).
  - Light & Dark: Light uses `--panel` (`#fbfaf7`) ground, `--ink` (`#1a1a1a`) strokes, `--muted` (`#6f6f6f`) skip hint, and `--seal` (`#a63d2e`); Dark uses `--surface` (`#16171a`) ground, `--ink` (`#f2f4f7`) strokes, `--muted` (`#9aa0a8`) skip hint, and `--seal` (`#e0785f`).
  - States: default splash reveal; pointer click or `Esc`/`Space`/`Enter` skips immediately; skip hint transitions `opacity: 0 -> 1` (`200ms`).
  - Motion: skip hint `opacity 200ms cubic-bezier(.2,.8,.2,1)`; `prefers-reduced-motion: reduce` displays skip hint and `#wordmark` statically at `opacity: 1`.
### `UPG-DESK-DESIGN-003`
- **Upgrade ID**: `UPG-DESK-DESIGN-003`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/desktop` · Native Window Title Bar Token Alignment (`title-bar.js`)
- **Source Location**: `packages/desktop/title-bar.js`, color constants (`L21-L33, L43-L56`)
- **Current Issue**:
  1. `TITLE_BAR_COLOR = "#fafafa"`, `WINDOW_BACKGROUND = "#fafafa"`, and `TITLE_BAR_SYMBOL_COLOR = "#666666"` (`L22-L25`) are hardcoded legacy neutral greys from pre-Editorial Ink Tailwind — `#fafafa` does not even exist in `packages/web/src/index.css:L195-L205` (where grounds are `--surface: #ffffff`, `--panel: #fbfaf7`, `--subtle: #f7f6f2`, and `--muted: #6f6f6f`), creating a subtle color seam under Windows `titleBarOverlay`.
  2. Dark mode `TITLE_BAR_SYMBOL_COLOR_DARK = "#e8eaed"` (`L29`) uses `--heming-accent` instead of `--ink: #f2f4f7` (`index.css:L313`).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §2.2` (*Three Flat Grounds*), `packages/web/src/index.css:L198-L202, L313-L315`.
- **Concrete Upgrade Design**:
  - Light & Dark:
    - Light: `TITLE_BAR_COLOR = "#fbfaf7"` (`--panel`, matching TopBar/Sidebar rail) or `#ffffff` (`--surface`), `WINDOW_BACKGROUND = "#f7f6f2"` (`--subtle`), `TITLE_BAR_SYMBOL_COLOR = "#6f6f6f"` (`--muted`, `5.0:1` contrast).
    - Dark: `TITLE_BAR_COLOR_DARK = "#16171a"` (`--surface`), `WINDOW_BACKGROUND_DARK = "#111214"` (`--subtle`), `TITLE_BAR_SYMBOL_COLOR_DARK = "#f2f4f7"` (`--ink`).
  - States: active window vs inactive window symbol contrast; hover/press on caption buttons handled by native Chromium `titleBarOverlay`.
  - Motion: `120ms` color/symbol update on theme switch; `prefers-reduced-motion: reduce` updates instantaneously.
### `UPG-DESK-DESIGN-004`
- **Upgrade ID**: `UPG-DESK-DESIGN-004`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/desktop` & `scripts` · NSIS Classic Wizard & Runtime Design Gate Coverage (`installer.nsh`, `design-audit.mjs`)
- **Source Location**: `packages/desktop/build/installer.nsh` (`L32-L118`), `packages/desktop/package.json` (`L148-L165`), `scripts/design-audit.mjs` (`L51-L93, L333-L347, L409-L409`)
- **Current Issue**:
  1. `installer.nsh` & `package.json` use classic Win32 MUI2 dialogs with a `#ffffff` `installerHeader.bmp` (`make-installer-assets.py:L84`) and `#17181a` sidebar (`L21`) alongside Windows 9x-style `nsDialogs` controls (`L87-L106`) — visually disconnected from `@heming/setup`'s warm-paper Editorial Ink UI.
  2. `scripts/design-audit.mjs` has permissive legacy thresholds (`fontTiers: 7` `L59`, `body11 <= 11px` `L407`, `hitUnder32` `<32px` `L409`) and only audits the 8 `packages/web` routes (`L84-L93`) — `quick-ask.html`, `splash.html`, and `packages/setup/renderer/index.html` are completely uncovered by any automated visual/contrast/hit-target gate!
- **Taste-Skill Benchmark Reference**: `taste_spec.md §2.4` (`body 16px`, `label 13px`), `§4.2` (`>=44x44px` tap target, contrast thresholds), `§4.4` (*Automated Gate & Checkers*).
- **Concrete Upgrade Design**:
  - Align `installerHeader.bmp` & `installerSidebar.bmp` palette/typography with `@heming/setup` (`#f5f2ea` / `#1a1a1a` / `#a63d2e`, `SimSun` + `Instrument Sans` rendered assets) when fallback NSIS UI is shown directly.
  - Extend `scripts/design-audit.mjs`: tighten `fontTiers <= 5`, add `labelUnder13` check (flag `<13px` interactive/status text), add `hitUnder44` warning/gate for primary controls, and add static/local file targets for `packages/desktop/quick-ask.html` and `packages/setup/renderer/index.html` (in both `light` and `dark` modes plus `prefers-reduced-motion`).
  - Light & Dark: NSIS assets use warm paper `#f5f2ea` / `#1a1a1a` ink / `#a63d2e` seal; `design-audit.mjs` verifies both Light (`#f7f6f2` / `#fbfaf7` / `#1a1a1a`) and Dark (`#111214` / `#16171a` / `#f2f4f7`) surfaces.
  - States: automated audit gate evaluates Light, Dark, and `prefers-reduced-motion` states; NSIS fallback dialogs follow standard sequential wizard steps.
  - Motion: `design-audit.mjs` verifies both standard motion and `prefers-reduced-motion: reduce` (freezing continuous loops and transform animations).
---

## Part 2: `SETUP` — `packages/setup/` Custom Electron Installer

### `UPG-SETUP-BADGE-001`
- **Upgrade ID**: `UPG-SETUP-BADGE-001`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/setup` · Installer Brand Mark, Step Labels, Footers & Seal (`index.html`, `styles.css`)
- **Source Location**: `packages/setup/renderer/index.html` (`L13-L18, L32-L32, L77-L77, L100-L126`) & `packages/setup/renderer/styles.css` (`.brand-mark` `L123-L133`, `.brand-kind` `L139-L139`, `.step-label` `L194-L201`, `.seal` `L426-L439`, `.fact dt` `L486-L486`, `.note-sig` `L491-L491`, `.footline` `L495-L507`)
- **Current Issue**:
  1. `.brand-mark` (`L123-L133`) is a sharp `22x22px` `0px`-radius `#161616` black square, diverging from `packages/web/src/index.css:L1219-L1232` `.ui-seal-stamp` (`28x28px`, `border-radius: 2px`, `border: 1px solid var(--seal)` `#a63d2e`).
  2. `.brand-kind` (`10.5px`, `letter-spacing: 0.3em`), `.step-label` (`10.5px`, `letter-spacing: 0.24em`), `.fact dt` (`10px`, `letter-spacing: 0.26em`), `.note-sig` (`10px`, `letter-spacing: 0.26em`), `.footline` (`10px`, `letter-spacing: 0.14em` / `.foot-mark` `0.34em`) ALL violate `taste_spec §2.4` (**13px absolute page floor**, *"never tracked all-caps/small-caps"*).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §2.4` (`label: 13px absolute page floor, font-weight: 500, sentence case, letter-spacing: 0.01em — never tracked all-caps/small-caps`), `§3.1` (*Designed Client Marks*), `packages/web/src/index.css:L1219-L1232`.
- **Concrete Upgrade Design**:
  - Upgrade `.brand-mark` to `26x26px`, `border-radius: 2px`, `border: 1px solid var(--seal)`, `background: transparent` (or subtle `color-mix(in oklab, var(--seal) 8%, transparent)`), `color: var(--seal)`, `font-family: var(--font-display)`, matching `.ui-seal-stamp`.
  - Raise `.brand-kind`, `.step-label`, `.fact dt`, `.note-sig`, and `.footline` to **`13px`** (`font-weight: 500`), reduce tracking from `0.24–0.34em` to `0.02em–0.04em` (or `0.08em` max on `.foot-mark`), and use `--muted` (`#6e695e` / `#9aa0a8` dark) for `>= 4.8:1` contrast.
  - Keep `.seal` (`62x62px`, `-6deg`, `#a63d2e` light / `#e0785f` dark with `#101010` or `#fbfaf7` ink) with crisp `1px solid color-mix(in oklab, var(--seal) 25%, transparent)` inset rather than `box-shadow`.
  - Light & Dark: Light uses `--paper` (`#f5f2ea`), `--ink` (`#1a1a1a`), `--muted` (`#6e695e`, `>=4.8:1`), and `--seal` (`#a63d2e`); Dark uses `--paper` (`#111214`), `--ink` (`#f2f4f7`), `--muted` (`#9aa0a8`), and `--seal` (`#e0785f`).
  - States: static brand mark, step label, and seal display badges (`.seal` transitions to stamped state on install completion).
  - Motion: static marks (`.seal` stamp motion governed by `UPG-SETUP-MOTION-001`); `prefers-reduced-motion: reduce` renders `.seal.stamped` and all brand/step badges statically without transform animation.
### `UPG-SETUP-MOTION-001`
- **Upgrade ID**: `UPG-SETUP-MOTION-001`
- **Category**: `动画效果`
- **Module / Surface**: `packages/setup` · Seal Stamp Overshoot, Wave Loop, Layout Width Transitions (`styles.css`, `app.js`)
- **Source Location**: `packages/setup/renderer/styles.css` (`.prefetch-fill` `L270-L276`, `.wave .dot` `L380-L395`, `.progress-fill` `L399-L405`, `.seal.stamped` `L441-L446`) & `packages/setup/renderer/app.js` (`REDUCED_MOTION` `L28-L28`, `buildWave` `L132-L141`, `drawWordmark` `L148-L227`, `setProgress` `L312-L325`)
- **Current Issue**:
  1. `.seal.stamped` (`styles.css:L441`) uses **`cubic-bezier(0.2, 0.8, 0.3, 1.2)`** — an explicit overshoot/bounce curve (`y2 = 1.2 > 1.0`), directly banned by `taste_spec §3.2`.
  2. `.prefetch-fill` (`L275`) and `.progress-fill` (`L404`) animate **`width`** (`transition: width 240ms ...`) via `fill.style.width = ...` (`app.js:L323, L413, L420`) — triggers layout recalculation instead of compositor-only `transform: scaleX(...)`.
  3. `.wave .dot` (`styles.css:L382-L395`, 24 dots) runs an infinite `1.5s ease-in-out` vertical drift loop across `screen-work` with no pause toggle or `prefers-reduced-motion` live listener (`app.js:L28` reads `matchMedia` only once at boot).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.2` (*Easing Curves*: *"No bounce, spring overshoot, or elastic curves anywhere"*, *Property Whitelist*: *"Never animates width, height..."*, *Card Visual Loops & Pause Disc*, *Loading & Async Feedback* `.cx-upload__row.is-busy` `transform: scaleX(var(--p))`).
- **Concrete Upgrade Design**:
  - Replace `.seal.stamped` curve (`L441`) with `animation: seal-stamp 280ms cubic-bezier(0.22, 1, 0.36, 1) both;` (zero overshoot: `from { opacity: 0; transform: rotate(-10deg) scale(1.16); } to { opacity: 1; transform: rotate(-6deg) scale(1); }`).
  - Refactor `.prefetch-fill` & `.progress-fill` to `width: 100%; transform-origin: left center; transform: scaleX(var(--p, 0)); transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);`, updating `--p` in `app.js` (`setProgress`, `onPrefetch`) instead of `.style.width`.
  - Add a subtle `.wave-pause` toggle (or calm subtle opacity-only pulse within 2.5–3.2s) and attach `matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', ...)` in `app.js` so runtime OS toggles freeze `.wave .dot` immediately.
  - Light & Dark: `--seal` (`#a63d2e` light / `#e0785f` dark) progress fill and dot wave over `--line` track.
  - States: `prefetching` -> `installing` (`scaleX` progress + wave) -> `complete` (`.seal.stamped`) -> `reduced-motion` (static).
### `UPG-SETUP-SELECT-001`
- **Upgrade ID**: `UPG-SETUP-SELECT-001`
- **Category**: `选择选项`
- **Module / Surface**: `packages/setup` · Checkbox & Install Path Picker (`index.html`, `styles.css`)
- **Source Location**: `packages/setup/renderer/index.html` (`L37-L40, L46-L50`) & `packages/setup/renderer/styles.css` (`.path-row` `L229-L250`, `.check` / `.check-box` `L325-L364`)
- **Current Issue**:
  1. `.check-box` (`L339-L364`) is an undersized `15x15px` sharp `0px`-radius square with a `120ms ease` tick (`rotate(42deg) scale(0->1)`), no `:hover` border emphasis, and the inline `.check` container lacks a `44px` min-height hit area.
  2. `.path-row` (`L37-L40`, `L229-L250`) displays a non-interactive `<span>` beside a zero-padding underlined `.text-button` (`更改…`) — clicking the path box itself does nothing, and there is no light/dark appearance toggle in the installer chrome.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.3` (*Checkboxes & Checklists* `.m-check`: `20x20px`, `border-radius: 6px`, `48% -> 64% ink` hover, `100ms` opacity + `160ms` scale; *Selects & Form Fields* `44px` height).
- **Concrete Upgrade Design**:
  - Upgrade `.check` to `min-height: 44px; padding: 6px 0;` and `.check-box` to `20x20px`, `border-radius: 6px`, `border: 1px solid color-mix(in oklab, var(--ink) 48%, transparent)`, hover `64% ink`, checked `background: var(--seal)` (or `var(--ink)`), checkmark `10x6px` animating `opacity: 0->1` (`100ms`) + `scale(.7)->scale(1)` (`160ms cubic-bezier(.2, .8, .2, 1)`).
  - Make `.path-row` `border-radius: 8px`, `min-height: 48px`, with a structured `36px`-tall secondary `"更改…"` button (`min-height: 36px; padding: 0 14px; border-radius: 6px`), and allow clicking `.path-row` or `Enter` on `"更改…"` to open the directory picker.
  - Light & Dark: `--paper` / `--paper-raised`, `--ink` (`48% -> 64%` border), and `--seal` checked state across Light and Dark themes.
  - States: `.check-box` and `.path-row` `"更改…"` button support `default` (`48% ink` border), `hover` (`64% ink` border / tonal fill), `active` (`scale(.985)`), `checked` (`background: var(--seal)` with `10×6px` checkmark), `focus-visible` (`2px solid var(--seal)` at `0s`), and `disabled` (`opacity: 0.45`).
  - Motion: `.check-box` tick `opacity 100ms` + `scale(.7 -> 1) 160ms cubic-bezier(.2,.8,.2,1)`; `prefers-reduced-motion: reduce` renders checkmark at `scale(1)` immediately.
### `UPG-SETUP-BUTTON-001`
- **Upgrade ID**: `UPG-SETUP-BUTTON-001`
- **Category**: `老式按钮`
- **Module / Surface**: `packages/setup` · Window Controls, Primary CTA & Text Action Buttons (`index.html`, `styles.css`)
- **Source Location**: `packages/setup/renderer/index.html` (`L19-L22, L39-L39, L51-L54, L70-L72, L80-L83, L90-L95`) & `packages/setup/renderer/styles.css` (`.win-button` `L143-L160`, `.text-button` `L282-L299`, `.primary-button` `L301-L321`)
- **Current Issue**:
  1. `.win-button` (`L143-L160`, `#btn-minimize`, `#btn-close`) are `32x32px` (below `44x44px` hit target) using raw HTML entity text (`&#8212;`, `&#215;`) with `0px` radius.
  2. `.text-button` (`L282-L299`: `更改…`, `退出`, `取消`, `打开文件夹`, `选择安装包…`, `复制详情`, `打开日志`) has **`padding: 0; border: 0; font-size: 12px;`** — its hit box is ~16px tall, failing WCAG 2.5.8 (`24px`) and `taste_spec` (`44px`/`36px`), and relies on static browser `text-decoration: underline`.
  3. `.primary-button` (`L301-L321`) uses `0px` radius, `font-size: 13px; letter-spacing: 0.14em` tracked label, static Unicode `\2192` arrow, lacks `-1px` hover lift and `scale(.985)` press sink, and `[disabled]` (`L321`) pairs `color: var(--paper)` (`#f5f2ea`) with `background: var(--line-strong)` (`#d9d3c4`) — **1.32:1 contrast ratio** (completely unreadable!).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.4` (*Style System*, *Geometry & Hit Area*: `--btn-h: 44px`, `--btn-h-sm: 36px`, `16px/500`, *Hover & Tactile Press*: `-1px` lift, `scale(.985)` press, animated `svg.m-arrow`), `§4.2` (*Contrast >= 4.5:1*).
- **Concrete Upgrade Design**:
  - `.win-button`: `width: 36px; height: 36px` with `44x44px` `::after` hit target, `border-radius: 6px`, 1.5px stroke SVG icons (`Minimize`, `X`), `150ms` hover background mix.
  - `.text-button` -> `.btn--secondary` (`tonal` / `outlined` / animated text-link): `min-height: 36px` (`44px` hit area via `::after`), `padding: 0 14px`, `border-radius: 8px`, `font-size: 14px`, `font-weight: 500`; for `arrow` text-link actions (`退出`, `取消`), draw `1px` underline via `background-size` (`0% -> 100%` over `150ms` in / `120ms` out) with `min-height: 44px; display: inline-flex; align-items: center; padding: 0 4px`.
  - `.primary-button`: `height: 46px; border-radius: 8px; font-size: 15px; font-weight: 500; letter-spacing: 0.02em;`; replace `::after { content: "\2192" }` with inline `<svg class="m-arrow">` (stem scales `0.2->1` and head shifts `+3px` on hover); add `transform: translateY(-1px)` hover + `translateY(1px) scale(.985)` active; fix `[disabled]` to `background: var(--line)` (`#e3ded1`) + `color: #5a554c` (`5.2:1` contrast, matching `packages/infohub/infohub/ui/theme.py:L28`).
  - Light & Dark: primary CTA uses `--ink`/`--on-ink` (or `--seal`); secondary tonal uses `--subtle-2`/`--ink`; `[disabled]` uses `#e3ded1` / `#5a554c` (`5.2:1`) light and `#2f3136` / `#9aa0a8` dark.
  - States: `default`, `hover` (`translateY(-1px)` + background mix + `svg.m-arrow` `+3px` shift), `active` (`translateY(1px) scale(.985)`), `focus-visible` (`outline: 2px solid var(--seal); outline-offset: 2px; transition-duration: 0s`), `disabled` (`background: #e3ded1; color: #5a554c` at `5.2:1` contrast light / `#2f3136` & `#9aa0a8` dark, `transform: none`).
  - Motion: hover `150ms in / 120ms out` `cubic-bezier(.2, .8, .2, 1)`, active press `90ms`, underline draw `150ms/120ms`, `svg.m-arrow` stem/head transition `150ms`; `prefers-reduced-motion: reduce` disables `translateY`, `scale`, and `svg.m-arrow` transform, preserving instant color/underline feedback.
### `UPG-SETUP-DESIGN-001`
- **Upgrade ID**: `UPG-SETUP-DESIGN-001`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/setup` · Dark Mode Absence, Typography Floor & Token Drift (`styles.css`, `main.js`)
- **Source Location**: `packages/setup/renderer/styles.css` (`:root` `L12-L27`, `body` `L33-L44`, `.headline` `L211-L218`, `.lede` `L220-L226`, `.hint` `L252-L252`, `.metric-value` `L376-L376`, `.detail` `L454-L469`, `.note` `L489-L489`) & `packages/setup/main.js` (`L234-L234`)
- **Current Issue**:
  1. **Zero Dark Mode**: `styles.css` only defines light `:root` (`--paper: #f5f2ea`) and `main.js:L234` hardcodes `backgroundColor: "#f5f2ea"`. Users with Windows Dark Mode get a bright warm-white installer window.
  2. **Font Stack Drift**: `--font-body` (`L25`) omits `"Instrument Sans"` and `--font-mono` (`L26`) omits `"DM Mono"`, falling back directly to `Microsoft YaHei UI` / `Cascadia Mono`.
  3. **Sub-floor Typography & Oversized Metric**: `body` is `13px` (`L38`), `.lede` `13px` (`L223`), `.hint` `11.5px` (`L252`), `.detail` `11.5px` (`L464`), `.note` `11px` (`L489`) — all below `taste_spec §2.4` `16px` body / `13px` label floor! Conversely `.metric-value` is `72px` (`L376`), which is `>2.1x` `.headline` (`34px`, `L214`), violating `taste_spec §2.4` (`stat < h2` so figures never outgrow headings).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §2.2` (*Three Flat Grounds*), `§2.4` (*Typography & Hierarchy*: `body 16px`, `label 13px`, `stat < h2`), `packages/web/src/index.css:L23-L52, L195-L382`.
- **Concrete Upgrade Design**:
  - Add `[data-theme="dark"]` & `@media (prefers-color-scheme: dark)` in `styles.css` aligned with `index.css` (`--paper: #111214`, `--paper-raised: #1a1b1f`, `--ink: #f2f4f7`, `--ink-soft: #c7ccd3`, `--muted: #9aa0a8`, `--faint: #8b9199`, `--line: #2f3136`, `--line-strong: #6b707a`, `--seal: #e0785f`), and update `packages/setup/main.js:L234` to `backgroundColor: nativeTheme.shouldUseDarkColors ? "#111214" : "#f5f2ea"`.
  - Bundle/load `Instrument Sans` + `DM Mono` `.woff2` (60 KB total from `packages/web/src/assets/fonts/`) in `packages/setup/renderer/fonts/` and prepend them to `--font-body` / `--font-mono`.
  - Raise base typography: `.lede` `15px` (`line-height: 1.65`), `.hint` / `.detail` / `.note` `>= 13px`, `.headline` `36px` (`font-weight: 500`, `letter-spacing: -0.025em`), and cap `.metric-value` at `38px` (`<= .headline` or `40px` max on `work` screen so telemetry stays subordinate to page title).
  - Light & Dark: Light uses `--paper: #f5f2ea`, `--paper-raised: #fbfaf7`, `--ink: #1a1a1a`, `--muted: #6e695e`, `--seal: #a63d2e`; Dark (`[data-theme="dark"]` & `prefers-color-scheme: dark`) uses `--paper: #111214`, `--paper-raised: #1a1b1f`, `--ink: #f2f4f7`, `--muted: #9aa0a8`, `--seal: #e0785f`.
  - States: `welcome`, `work`, `done`, and `error` screens adapt to Light/Dark via `[data-theme]` and `prefers-color-scheme`.
  - Motion: screen transitions use `180ms` `opacity` crossfade (`prefers-reduced-motion: reduce` snaps instantaneously).
---

## Part 3: `INFO` — `packages/infohub/` PySide6 Native Desktop UI

### `UPG-INFO-BADGE-001`
- **Upgrade ID**: `UPG-INFO-BADGE-001`
- **Category**: `UI 标志`
- **Module / Surface**: `packages/infohub` · Source Badges, Tray Icon, Status Symbols & Section Labels (`main_window.py`, `agent_dialog.py`, `theme.py`)
- **Source Location**:
  - `packages/infohub/infohub/ui/main_window.py`: `SOURCE_COLOR` (`L53-L53`), `ListRow` (`L143-L173`), `_render_brief` (`L728-L774`), `notify` (`L972-L972`), `show_agenda` (`L1084-L1086`), `reload_conversations` (`L1102-L1103`), `do_search` (`L1142-L1147`), `refresh_status` (`L1449-L1453`), `on_settings_synced` (`L1464-L1464`)
  - `packages/infohub/infohub/ui/agent_dialog.py`: `_STATUS` (`L21-L26`), `refresh` (`L104-L111`)
  - `packages/infohub/infohub/ui/theme.py`: `QLabel#brand`, `QLabel#sectionTitle`, `QLabel#convMeta`, `QStatusBar QLabel`, `QLabel#hint`, `QGroupBox::title` (`L15-L18, L37-L37, L47-L47, L52-L52`)
- **Current Issue**:
  1. `SOURCE_COLOR = {"qq": "#2f6fed", "wechat": "#1f9d63"}` (`main_window.py:L53`) still uses the deprecated generic SaaS blue `#2f6fed` (which `theme.py:L5` explicitly claims was retired!). `ListRow` (`L155-L160`) renders `QQ`/`微信`/`→` tags at **`font-size: 9px`**, `height: 16px`, `border-radius: 4px`, `1px solid {color}`, transparent background.
  2. `notify()` (`main_window.py:L972`) uses Qt's built-in generic Windows `QStyle.SP_MessageBoxInformation` icon for `QSystemTrayIcon` instead of a branded Heming/InfoHub icon.
  3. `refresh_status()` (`L1449`) and `on_settings_synced()` (`L1464`) rely on raw Unicode `✓` / `✗` characters instead of crisp semantic indicator dots/badges.
  4. `theme.py:L16, L18, L37, L47, L52` sets `font-size: 11px` on `#sectionTitle`, `#convMeta`, `QStatusBar QLabel`, `#hint`, and `QGroupBox::title` (below `13px` `taste_spec` / `12px` Heming floor), and `QLabel#brand` (`L15`) lacks the Editorial Ink `.ui-seal-stamp` badge.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.1` (*Status Chips & Tags* `.ui-chip` `22px` tall `13px`, *Status Indicators* `6px` dot, *Brand Marks*), `§2.4` (`13px` label floor), `packages/web/src/index.css:L236-L265, L1219-L1232`.
- **Concrete Upgrade Design**:
  - Replace retired `SOURCE_COLOR` blue with Heming Editorial Ink semantic tokens (`"qq": ("#1a1a1a", "#f0ece1")` light / `("#f2f4f7", "#232529")` dark, or pure `--info`: `("#2f6feb", "#e8f1ff")` light / `("#8db4ff", "#1c2a44")` dark; `"wechat": ("#1d6b3a", "#f4fbf6")` light / `("#6bd08a", "#132a1c")` dark; `"overdue": ("#b42318", "#fef3f2")` light / `("#ff8a80", "#2a0f0f")` dark), and upgrade `ListRow` badge to `height: 22px; padding: 0 8px; border-radius: 6px; font-size: 13px; font-weight: 500;` with soft semantic background fill and `1px` inset border (aligned to `taste_spec.md § 2.4` `13px` label floor).
  - Add a branded `16x16` / `32x32` InfoHub seal QIcon (warm paper `#fbfaf7` + `#a63d2e` vermilion `"讯"` / `"和"` mark) for `QSystemTrayIcon` and window icon instead of `QStyle.SP_MessageBoxInformation`.
  - Upgrade `#sectionTitle`, `#convMeta`, `QStatusBar QLabel`, `#hint`, `QGroupBox::title` in `theme.py` to `13px` (`font-size: 13px; font-weight: 500`), and add a `24x24px` vermilion border `#sealStamp` (`"讯"` / `"和"`) next to `QLabel#brand` (`15px` `#1a1a1a` / `#f2f4f7`).
  - Light & Dark: Light (`#fbfaf7`/`#1a1a1a`/`#a63d2e`) & Dark (`#16171a`/`#f2f4f7`/`#e0785f`) QIcon/QSS tokens across `ListRow`, `QLabel#brand`, and tray icon.
  - States: unread/overdue/syncing/ok status badges update dynamically at the `13px` legibility floor.
  - Motion: static status/source badges; `prefers-reduced-motion: reduce` maintains static badge display (async spinner handled by `UPG-INFO-MOTION-001`).
### `UPG-INFO-MOTION-001`
- **Upgrade ID**: `UPG-INFO-MOTION-001`
- **Category**: `动画效果`
- **Module / Surface**: `packages/infohub` · Qt Progress Bar, Async Task Feedback & Reduced Motion (`main_window.py`, `settings.py`, `agent_dialog.py`, `theme.py`)
- **Source Location**:
  - `packages/infohub/infohub/ui/main_window.py`: `QProgressBar` (`L534-L537, L1365-L1372`)
  - `packages/infohub/infohub/ui/theme.py`: `QProgressBar` (`L38-L39`), `QPushButton` (`L21-L28`)
  - `packages/infohub/infohub/ui/settings.py`: `_restart_bot`, `_test_push`, `_test_llm` (`L561-L563, L590-L619`)
  - `packages/infohub/infohub/ui/agent_dialog.py`: `set_running` (`L114-L119`)
- **Current Issue**:
  1. `self.progress` (`main_window.py:L534-L537, L1367`) uses Qt's default OS indeterminate `QProgressBar` (`setRange(0, 0)`) styled only with `6px` height and `#a63d2e` chunk (`theme.py:L38-L39`), which exhibits a choppy linear OS block sweep.
  2. Async action buttons (`bot_restart`, `push_test_btn`, `llm_test_btn` in `settings.py:L561, L590, L611`; `run_btn` in `agent_dialog.py:L115`) simply call `setEnabled(False)` and overwrite text (`"测试中…"` / `"运行中…"`) with grey `#8b929c` status text — zero animated spinner/progress feedback, zero button state machine (`rest -> busy -> done`).
  3. Zero `QPropertyAnimation` easing (`QEasingCurve.OutCubic` / `bezier(0.22, 1, 0.36, 1)`) for view transitions or `SPI_GETCLIENTAREAANIMATION` / reduced-motion check.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.2` (*Loading & Async Feedback* `.ui-spin` / `.ui-diff__apply.is-wait`, *Easing Curves*, *Reduced Motion*).
- **Concrete Upgrade Design**:
  - Implement a reusable `SpinnerBadge` / `AnimatedActionButton` helper in `infohub/ui/` using `QPainter` + `QVariantAnimation` (`700ms` linear 1.5px arc, automatically frozen to a static progress ring if Windows `SystemParametersInfo(SPI_GETCLIENTAREAANIMATION)` is `False`).
  - Style `QProgressBar` with `2px`–`4px` hairline track (`#e3ded1` / `#2f3136` dark) and smooth `QPropertyAnimation` value interpolation (`240ms`, `QEasingCurve.OutCubic`).
  - Give `SettingsDialog` (`_test_push`, `_test_llm`) and `AgentDialog` (`set_running`) an inline `SpinnerBadge` arc + semantic result pill (`已连接` / `失败原因`) instead of bare `#8b929c` text.
  - Light & Dark: `SpinnerBadge` arc uses `--seal` (`#a63d2e` light / `#e0785f` dark) or `currentColor` over `30%` track; `QProgressBar` uses `#e3ded1` (light) / `#2f3136` (dark) track with `#a63d2e` / `#e0785f` chunk; result pills use semantic `--success` (`#1d6b3a` / `#6bd08a`) and `--danger` (`#b42318` / `#ff8a80`) tokens.
  - States: `rest` (default enabled action button) -> `busy` (disabled with `aria-busy`, inline `SpinnerBadge` + status label) -> `done` (restored button + semantic `已连接` / `失败原因` result pill).
  - Motion: `700ms linear infinite` spinner rotation and `240ms QEasingCurve.OutCubic` progress interpolation; under `prefers-reduced-motion: reduce` or Windows `SystemParametersInfo(SPI_GETCLIENTAREAANIMATION) == False`, freeze spinner to a static progress ring and snap progress bar values immediately.

### `UPG-INFO-SELECT-001`
- **Upgrade ID**: `UPG-INFO-SELECT-001`
- **Category**: `选择选项`
- **Module / Surface**: `packages/infohub` · Qt ComboBox, CheckBox, SpinBox, TimeEdit, Tabs & ListWidget (`theme.py`, `main_window.py`, `settings.py`)
- **Source Location**:
  - `packages/infohub/infohub/ui/theme.py`: `QComboBox` (`L29-L30`), `QListWidget` (`L31-L34`), `QSpinBox` (`L45-L45`), `QCheckBox` (`L46-L46`), `QTabWidget` / `QTabBar` (`L48-L50`)
  - `packages/infohub/infohub/ui/main_window.py`: `ListRow` (`L143-L173`), `source_combo` (`L451-L456`), `conv_list` (`L484-L488`)
  - `packages/infohub/infohub/ui/settings.py`: `tabs` (`L100-L103`), `channel` (`L134-L134`), `push_enabled`, `notice_enabled`, `notice_time`, `notice_max`, `notice_ai`, `bot_port`, `smtp_port`, `send_empty`, `llm_enabled`, `llm_timeout`, `llm_remote` (`L132-L273, L333-L333`)
- **Current Issue**:
  1. `QComboBox::drop-down { border: none; width: 18px; }` (`theme.py:L30`) strips the dropdown frame without providing an SVG chevron or styling `QComboBox QAbstractItemView`, causing the popup list to revert to native Win32 white background + system blue selection!
  2. `QCheckBox { spacing: 7px; }` (`theme.py:L46`) leaves `QCheckBox::indicator` unstyled (renders Win32 13×13px classic system checkbox) across 6 settings checkboxes.
  3. `QSpinBox` (`L45`) & `QTimeEdit` (`settings.py:L146`) leave `::up-button` / `::down-button` as raw Windows 9x/10 tiny triangles.
  4. `QTabWidget::pane` (`theme.py:L48`) wraps tab content in a `1px solid #e3ded1` box with bottom-border tabs (`L49-L50`), instead of Editorial Ink segmented pill track or borderless hairline tabs.
  5. `ListRow` (`main_window.py:L154, L164, L170`) hardcodes inline `setStyleSheet` (`#1f2329`, `#a0a6af`, `#8b929c`, `12px`/`9px`/`10px`), overriding `theme.py` tokens and clamping list rows to sub-legible 9–10px cool-grey text.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.3` (*Checkboxes* `20x20px` `r=6px`, *Segmented Controls* `.ui-slider__seg`, *Selects & Form Fields* `44px` height), `packages/web/src/index.css:L412-L440` (`.ui-segment-group`), `L892-L900` (`.ui-list-row`).
- **Concrete Upgrade Design**:
  - Style `QComboBox` (`min-height: 36px`, `border-radius: 8px`) with embedded base64/SVG `ChevronDown` icon (`1.5px` stroke) on `QComboBox::down-arrow` and explicitly style `QComboBox QAbstractItemView` (`background: #ffffff; border: 1px solid #e6e6e6; border-radius: 8px; padding: 4px; selection-background-color: #f2ded4; selection-color: #a63d2e;` + dark equivalents).
  - Style `QCheckBox::indicator` (`width: 18px; height: 18px; border-radius: 5px; border: 1px solid #8c8c8c; background: #ffffff;` -> `:checked` `#a63d2e` fill with crisp white SVG check) and `QSpinBox` / `QTimeEdit` (`min-height: 34px`, clean borderless `+/-` or custom SVG chevron up/down buttons).
  - Replace `QTabWidget::pane` outer border box (`border: none; border-top: 1px solid #e3ded1;`) and style `QTabBar::tab` as a pill segmented bar (`.ui-segment-group` `#f0ece1` track + `#ffffff` raised selected pill) or clean hairline tab bar with `min-height: 36px` and `13px–14px` text.
  - Remove all inline `setStyleSheet` from `ListRow` (`main_window.py:L154-L170`), move styling to `theme.py` objectNames (`#rowTitle` `14px` `--ink`, `#rowSub` `13px` `--muted`, `#rowMeta` `13px` `--muted`), and enforce `min-height: 52px` rows.
  - Light & Dark: Light uses `#ffffff` surface, `#f0ece1` track, `#1a1a1a` ink, `#6f6f6f` muted, `#e3ded1` / `#8c8c8c` borders, and `#a63d2e` seal selection; Dark uses `#16171a` surface, `#111214` track, `#f2f4f7` ink, `#9aa0a8` muted, `#2f3136` / `#6b707a` borders, and `#e0785f` seal selection.
  - States: `default`, `hover`, open popup, `selected`/`checked`, `focus` (`2px` `--seal` border), `disabled`.
  - Motion: `QComboBox`/`QTabBar` state shifts honor `prefers-reduced-motion: reduce` and Windows `SPI_GETCLIENTAREAANIMATION` (zero animation when reduced-motion is active).
### `UPG-INFO-BUTTON-001`
- **Upgrade ID**: `UPG-INFO-BUTTON-001`
- **Category**: `老式按钮`
- **Module / Surface**: `packages/infohub` · Topbar Flat Button Strip & Dialog Action Buttons (`theme.py`, `main_window.py`, `settings.py`, `agent_dialog.py`)
- **Source Location**:
  - `packages/infohub/infohub/ui/theme.py`: `QPushButton` (`L21-L28`)
  - `packages/infohub/infohub/ui/main_window.py`: `topbar` buttons (`L417-L447, L465-L468`), `earlier_btn` (`L508-L511`)
  - `packages/infohub/infohub/ui/settings.py`: footer & inline buttons (`L106-L120, L177-L177, L234-L234, L287-L287, L317-L317`)
  - `packages/infohub/infohub/ui/agent_dialog.py`: footer row (`L68-L82`)
- **Current Issue**:
  1. `QPushButton` (`theme.py:L21-L28`) uses `padding: 7px 13px; border-radius: 7px;` (~30px rendered height — below `36px` `--btn-h-sm` / `44px` `--btn-h`), lacks `:focus` outline (`2px solid #a63d2e`), and `QPushButton#primary` (`L26-L28`) has no `:pressed` visual state.
  2. `main_window.py:L417-L447` packs **7 consecutive `QPushButton`s** (`同步全部`, `同步微信`, `同步 QQ`, `日程`, `简报`, `智能体`, `推送到手机`) into a single flat horizontal toolbar with mixed semantics (actions vs checkable mode tabs `日程`/`简报` vs modal launcher `智能体`).
  3. Dialog action buttons (`settings.py`, `agent_dialog.py`) lack pointer cursor (`Qt.PointingHandCursor`) and consistent height/spacing.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.4` (*Style System*: max 1 primary + 1 secondary per action group, *Geometry*: `36px`/`44px`, *Hover & Tactile Press*, *Focus & Accessibility*), `packages/web/src/index.css:L412-L440, L783-L832`.
- **Concrete Upgrade Design**:
  - Update `QPushButton` in `theme.py`: `min-height: 36px; padding: 0 14px; border-radius: 8px; font-size: 13px; font-weight: 500;`, add `QPushButton:focus { border: 2px solid #a63d2e; }` (dark `#e0785f`), and add `QPushButton#primary:pressed { background: #76291e; }`. Apply `setCursor(Qt.PointingHandCursor)` on interactive buttons.
  - Refactor `main_window.py` `topbar` (`L417-L447`): group checkable view switches (`会话`, `日程`, `简报`) into a single `.ui-segment-group` (`QButtonGroup` + segmented pill QSS `#segmentBar`), keep `同步全部` as the single `#primary` CTA with a clean dropdown/menu or secondary compact sync menu for `微信 / QQ`, and separate `智能体` + `设置` on the right.
  - Light & Dark: Light `QPushButton` uses `#ffffff` surface, `#e3ded1` border, `#1a1a1a` text, `#f5f2ea` hover (`#primary`: `#a63d2e` fill, `#8f3326` hover, `#76291e` pressed, `#ffffff` text); Dark `QPushButton` uses `#16171a` surface, `#2f3136` border, `#f2f4f7` text, `#232529` hover (`#primary`: `#e0785f` fill, `#c9654d` hover, `#b0533c` pressed, `#111214` text).
  - States: `default`, `hover` (tonal surface shift / primary color-mix darken), `pressed` (`#76291e` light / `#b0533c` dark), `checked` (active segment in `#segmentBar`), `focus` / `focus-visible` (`2px solid #a63d2e` light / `#e0785f` dark), `disabled` (`background: #e3ded1, color: #5a554c` light / `#232529` & `#6b707a` dark).
  - Motion: Qt hover/pressed state transitions (`120ms`); `prefers-reduced-motion: reduce` (and `SPI_GETCLIENTAREAANIMATION == False`) snaps button states instantaneously.
### `UPG-INFO-DESIGN-001`
- **Upgrade ID**: `UPG-INFO-DESIGN-001`
- **Category**: `UI 设计`
- **Module / Surface**: `packages/infohub` · Hardcoded Legacy Colors, HTML4 Table Bubbles, Nested Boxes & Missing Dark Mode (`main_window.py`, `agent_dialog.py`, `settings.py`, `theme.py`, `digest.py`)
- **Source Location**:
  - `packages/infohub/infohub/ui/main_window.py`: `linkify` (`L77-L77`), `browser.document().setDefaultStyleSheet` (`L517-L519`), brief/agenda inline colors (`L694-L694, L705-L705, L721-L721, L1070-L1070`), `_render` HTML4 `<table bgcolor>` (`L1249-L1309`), `_empty_html` (`L1330-L1338`), `app.setFont` (`L1504-L1504`)
  - `packages/infohub/infohub/ui/agent_dialog.py`: inline `setStyleSheet` & HTML (`L46-L46, L54-L54, L59-L59, L64-L64, L92-L92, L104-L112`)
  - `packages/infohub/infohub/ui/settings.py`: `QGroupBox` inside `QTabWidget::pane` (`L100-L228`), inline `setStyleSheet` (`L414-L414, L417-L417, L511-L511, L591-L591, L612-L612`)
  - `packages/infohub/infohub/ui/theme.py`: light-only `QSS` (`L12-L53`)
  - `packages/infohub/infohub/digest.py`: `to_html()` (`L587-L629`)
- **Current Issue**:
  1. **Severe token bypass & legacy blue leakage**: Despite `theme.py` claiming *"泛蓝 #2f6fed 及其蓝色软底已全部下线"* (`L5`), `main_window.py:L518` forces `body { background:#ffffff; } a { color:#2f6fed; }` on the main `QTextBrowser`; `_render()` (`L1294-L1308`) renders chat messages inside **HTML4 `<table width='100%'><td bgcolor='#e9f1ff'>`** (self) and **`#f4f5f7`** (other) with `#2f6fed` sender names, `#1f2329` text, `9pt`/`10.5pt` `Microsoft YaHei UI`; `digest.py:L605, L611` emits `background:#f4f6fb` & `color:#c0392b`; `agent_dialog.py:L64` hardcodes `background:#f7f8fa;border:1px solid #e3e6eb;` and doesn't even apply `QSS`; `settings.py:L414, L417, L511, L591, L612` hardcodes `#b26a00`, `#c0392b`, `#1f9d63`, `#8b929c`.
  2. **Zero Dark Mode**: `theme.py` has only a single light `QSS` string — no `[dark]` QSS theme matching `packages/web` (`#111214` / `#16171a` / `#1a1b1f` / `#f2f4f7` / `#e0785f`).
  3. **Nested Boxes**: `settings.py` places `QGroupBox` (`border: 1px solid #e3ded1`) inside `QTabWidget::pane` (`border: 1px solid #e3ded1`) — card-in-card double framing.
  4. **Typography**: `main_window.py:L1504` sets `QFont("Microsoft YaHei UI", 10)` without `"Instrument Sans"` / `"DM Mono"`.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §2.2` (*Color System*), `§2.3` (*Two-Level Nesting Cap*: never card inside card), `§2.4` (*Typography* `body >= 16px` / Heming `14-15px`, banned system-only defaults), `packages/web/src/index.css:L195-L382`.
- **Concrete Upgrade Design**:
  - Centralize light & dark palettes in `theme.py` (`build_qss(dark: bool)` + `html_palette(dark: bool)`) mapped 1:1 to `index.css` Editorial Ink tokens (`--subtle: #f5f2ea` / `#111214`, `--surface: #fbfaf7` / `#16171a`, `--panel: #ffffff` / `#1a1b1f`, `--ink: #1a1a1a` / `#f2f4f7`, `--muted: #6f6f6f` / `#9aa0a8`, `--seal: #a63d2e` / `#e0785f`, `--success: #1d6b3a` / `#6bd08a`, `--warn: #b45309` / `#f0b24a`, `--danger: #b42318` / `#ff8a80`).
  - Apply `build_qss(dark)` to `AgentDialog` as well as `MainWindow` and `SettingsDialog`; remove all hardcoded legacy blue and light-only hex literals (`#ffffff`, `#e9f1ff`, `#f4f5f7`, `#f7f8fa`, `#f4f6fb`, `#c0392b`, `#8b929c`) from `main_window.py`, `agent_dialog.py`, `settings.py`, and `digest.py` (`to_html(digest, palette=...)`).
  - Replace HTML4 `<table bgcolor>` chat bubbles in `_render()` with clean semantic CSS `<div>` message blocks (warm `--panel` `#fbfaf7` / `#1a1b1f` surface for incoming, `--subtle-2` `#f0ece1` / `#232529` with `2px` left `--seal` rule for self, `14px` `Instrument Sans` / `Microsoft YaHei UI`, `#a63d2e` / `#e0785f` links).
  - Flatten `settings.py` layout: remove `QTabWidget::pane` outer border and replace heavy `QGroupBox` boxes with `1px` top hairline section dividers (`#e3ded1` / `#2f3136`).
  - Light & Dark: `build_qss(dark)` and `html_palette(dark)` provide full Light (`#f5f2ea` / `#fbfaf7` / `#ffffff` / `#1a1a1a` / `#a63d2e`) and Dark (`#111214` / `#16171a` / `#1a1b1f` / `#f2f4f7` / `#e0785f`) token parity across `MainWindow`, `AgentDialog`, `SettingsDialog`, and `digest.to_html()`.
  - States: `default`, `hover`, `selected`, `empty` (`_empty_html`), and `error` banner states render via theme-aware QSS and semantic HTML classes across Light and Dark modes.
  - Motion: smooth progress/scroll transitions via `QPropertyAnimation` (`240ms` `QEasingCurve.OutCubic`); `prefers-reduced-motion: reduce` (and OS client-area animations off) disables transitions immediately.
---

## Part 4: `SPLASH` — `splash-pipa-workbench/` Prototype

### `UPG-SPLASH-BADGE-001`
- **Upgrade ID**: `UPG-SPLASH-BADGE-001`
- **Category**: `UI 标志`
- **Module / Surface**: `splash-pipa-workbench` · Core Mark, Seal Stamp & Atlas Payload (`splash-combined.html`, `build_preview.py`)
- **Source Location**: `splash-pipa-workbench/preview/splash-combined.html` (`.core` `L126-L136`, `#wordmark` `L172-L183`, `ATLAS_DATA_URI` `L193-L193`) & `splash-pipa-workbench/scripts/build_preview.py` (`L142-L152, L188-L199, L209-L209`)
- **Current Issue**:
  1. `.core` (`L126-L136`) retains the banned `box-shadow: 0 0 20px var(--ink-shadow)` radial glow halo.
  2. `#wordmark` (`L172-L183`) lacks the signature Editorial Ink vermilion seal dot (`#a63d2e` / `#e0785f`), and the splash stage shows no `"和鸣"` localized stamp.
  3. `ATLAS_DATA_URI` (`L193`) embeds a **3.01 MB** base64-encoded PNG (`pipa-anim-atlas.png` 2.25 MB raw) directly inside HTML, exceeding `taste_spec §4.3` image/transfer failure thresholds (`> 700 KiB` single image, `> 3,000 KiB` text transfer).
- **Taste-Skill Benchmark Reference**: `taste_spec.md §5.1` (*Banned Visual Tropes*: radial glows), `§3.1` (*Designed Client Marks*), `§4.3` (*Performance & Asset Budgets*: single image `<= 350 KiB` warn / `700 KiB` fail), `packages/web/src/index.css:L933-L936`.
- **Concrete Upgrade Design**:
  - Remove `box-shadow` from `.core` (`L134`) and render a crisp flat `--ink` / `--seal` focal disc (`24x24px` or `32x32px`) at the pluck point.
  - Add `<circle class="wordmark-dot" cx="371" cy="101" r="4" fill="var(--seal)" />` to `#wordmark` (`L172-L183`).
  - Externalize the atlas as a WebP/compressed asset (`<= 600 KiB` target via `8-level` quantized or WebP lossy-alpha at `1.2x` rather than `3456x5120` 2.25 MB PNG) loaded via relative URL `./assets/pipa-anim-atlas.webp` (with inline `pipa-girl.svg` / minimal fallback) instead of a 3 MB `data:image/png;base64` string in `splash.html`.
  - Light & Dark: `--ink` (`#1a1a1a` / `#f2f4f7`) and `--seal` (`#a63d2e` / `#e0785f`) on `--splash-bg` (`#fbfaf7` / `#16171a`).
  - States: static core focal disc & wordmark seal dot; compressed atlas loaded with static SVG fallback.
  - Motion: static marks (`PipaFramePlayer` motion governed by `UPG-SPLASH-MOTION-001`); `prefers-reduced-motion: reduce` displays `.core`, `#wordmark`, and `.wordmark-dot` statically at `opacity: 1`.
### `UPG-SPLASH-MOTION-001`
- **Upgrade ID**: `UPG-SPLASH-MOTION-001`
- **Category**: `动画效果`
- **Module / Surface**: `splash-pipa-workbench` · WebGL Frame Loop, Reduced-Motion Leak & Easing (`splash-combined.html`, `build_preview.py`)
- **Source Location**: `splash-pipa-workbench/preview/splash-combined.html` (`.pipa-stage` `L53-L67`, `.pluck-ring` `L83-L99`, `.wordmark.fading` `L116-L116`, `.core` `L126-L136`, `PipaFramePlayer` `L231-L376`, `startSequence` `L525-L562`, boot `L575-L576`) & `splash-pipa-workbench/scripts/build_preview.py` (`L69-L152, L247-L392, L541-L592`)
- **Current Issue**:
  1. **Critical `prefers-reduced-motion: reduce` bug**: `PipaFramePlayer.start()` (`L575`) unconditionally launches a continuous `requestAnimationFrame(tick)` loop BEFORE `startSequence()` (`L576`), and `if (reduced)` (`L538-L545`) never halts `PipaFramePlayer` — so under `prefers-reduced-motion: reduce`, the 30-frame Pipa animation **continues playing at 10fps in a 60fps `rAF` loop**! It also hides `#wordmark` (`L543`: `wordmark.style.display = 'none'`) and omits CSS `@media (prefers-reduced-motion: reduce)` for `.pluck-ring-1/-2`.
  2. **Infinite unpausable Ping-Pong loop**: `computeFrameIndex` (`L261-L267`) enters an endless `0 -> 29 -> 0` Ping-Pong loop after `3000ms` with no pause control (`.loop-pause`) and renders redundantly at 60fps even though frames step at 10fps (`FRAME_MS = 100`).
  3. **Un-tokenized easing**: `.pipa-stage` (`L61`) uses `0.65s ease`, `.pluck-ring` (`L91, L94`) uses `cubic-bezier(0.16, 1, 0.3, 1)`, `.wordmark.fading` (`L116`) uses `200ms ease`, `.core` (`L133`) uses `0.4s ease`.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.2` (*Card Visual Loops & Pause Disc*: loops `>5s` require `.loop-pause`, *Reduced Motion*: zero transforms/scales/keyframe loops, *Easing Curves*: `--m-ease-enter: cubic-bezier(.22, 1, .36, 1)`).
- **Concrete Upgrade Design**:
  - Gate `PipaFramePlayer` on `reduced`: when `prefers-reduced-motion: reduce` is active (or toggled in workbench), render **frame 0 (or calm resting frame 14) once** and stop `requestAnimationFrame` (`cancelAnimationFrame`), keep `#wordmark` + `.wordmark-dot` + `.core` statically visible (`opacity: 1; transform: none`), and disable `.pluck-ring` animations via `@media (prefers-reduced-motion: reduce)`.
  - Throttle `PipaFramePlayer` redraws to frame changes (`lastDrawnIdx !== fIdx`) or `theme` changes instead of redrawing identical textures 60 times/second, cap standalone Ping-Pong or add a `.loop-pause` control (`32px` circle, `44px` hit target) in workbench preview.
  - Standardize CSS transitions to `--m-ease-enter: cubic-bezier(.22, 1, .36, 1)` and `--m-ease: cubic-bezier(.2, .8, .2, 1)`.
  - Light & Dark: WebGL ink shader samples `--ink` (`#1a1a1a` light / `#f2f4f7` dark) and `--splash-bg` (`#fbfaf7` light / `#16171a` dark) uniforms cleanly on theme toggle.
  - States: `playing` (10fps) -> `paused` (`.loop-pause`) -> `reduced-motion` (frozen frame 0/14 + visible `#wordmark`).
  - Motion: `10fps` throttled frame playback and `--m-ease-enter` transitions; under `prefers-reduced-motion: reduce`, halt `requestAnimationFrame` immediately and display static frame + visible `#wordmark`.
### `UPG-SPLASH-SELECT-001`
- **Upgrade ID**: `UPG-SPLASH-SELECT-001`
- **Category**: `选择选项`
- **Module / Surface**: `splash-pipa-workbench` · Workbench Controls & Theme/Motion Switchers (`splash-combined.html`, `build_preview.py`)
- **Source Location**: `splash-pipa-workbench/preview/splash-combined.html` (`.preview-bar` `L187-L190`, `btnTheme`/`keydown` handlers `L564-L573`) & `splash-pipa-workbench/scripts/build_preview.py` (`L203-L206, L580-L589`)
- **Current Issue**:
  1. Theme switcher (`#btnTheme`) is a single stateless toggle button cycling `light <-> dark` without `system` preference option, `aria-pressed`, or a segmented control (`浅色 / 深色 / 系统`).
  2. Workbench lacks a `减弱动态` (Reduced Motion) toggle switch (`.m-switch`) and timeline phase selector (`手写段 / 聚拢段 / 拨弦段`) for inspecting individual animation frames/states without waiting 3s.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.3` (*Toggle Switches* `.m-switch` `40x24px` pill, *Segmented Controls* `.ui-slider__seg`, *Tabs* `motion.js` FLIP indicator).
- **Concrete Upgrade Design**:
  - Replace the single `#btnTheme` button with a 3-way `.ui-segment-group` (`浅色 / 深色 / 系统`, `role="radiogroup"`, `32px` pills with raised active surface) + a `.m-switch` (`40x24px`, `role="switch"`) for `"减弱动态"` preview testing.
  - Add a compact `"暂停 / 播放"` loop control for Ping-Pong inspection.
  - Light & Dark: `.ui-segment-group` track uses `--subtle` (`#f7f6f2` light / `#111214` dark) with raised `--surface` (`#ffffff` light / `#1a1b1f` dark) active pill; `.m-switch` off-track uses `48% --ink` mix and on-track uses `--seal` (`#a63d2e` light / `#e0785f` dark).
  - States: `default`, `hover` (`text-ink` / `58%` track mix), `active`/`selected` (`aria-checked="true"` / `aria-pressed="true"` raised pill or translated switch knob), `focus-visible` (`2px solid var(--seal)` at `0s`), `disabled` (`opacity: 0.45`).
  - Motion: segment pill slides in `180ms cubic-bezier(.22, 1, .36, 1)` and `.m-switch` knob translates `16px` in `180ms cubic-bezier(.2, .8, .2, 1)` with `90ms scaleX(1.22)` active press; `prefers-reduced-motion: reduce` disables slide/translate transitions for instant state toggles.

### `UPG-SPLASH-BUTTON-001`
- **Upgrade ID**: `UPG-SPLASH-BUTTON-001`
- **Category**: `老式按钮`
- **Module / Surface**: `splash-pipa-workbench` · Preview Bar Buttons (`splash-combined.html`, `build_preview.py`)
- **Source Location**: `splash-pipa-workbench/preview/splash-combined.html` (`.preview-bar` `L139-L158`, `L187-L190`) & `splash-pipa-workbench/scripts/build_preview.py` (`L155-L174, L203-L206`)
- **Current Issue**:
  - `.preview-bar button` (`切换深/浅色 (T)`, `重播开屏 (R)`) uses `padding: 6px 12px; font-size: 12px;` (~28px height, below `36/44px` hit floor), `border-radius: 999px`, `1px solid var(--ink-soft)`, zero hover lift/background shift (only `border-color: var(--ink)`), zero `:active` tactile press (`scale(.985)`), and zero `:focus-visible` ring.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.4` (*Geometry & Hit Area*: `--btn-h-sm: 36px` / `44px` hit target, *Hover & Tactile Press*, *Focus & Accessibility*).
- **Concrete Upgrade Design**:
  - Upgrade workbench buttons to `--btn-h-sm: 36px` (`::after` `44px` hit target), `border-radius: 8px`, `font-size: 13px`, `font-weight: 500`, `150ms` hover background mix + `translateY(-1px)`, `90ms` active `translateY(1px) scale(.985)`, and instant `2px solid var(--seal)` `:focus-visible` ring, with `.ui-kbd` badges for `(T)` and `(R)` shortcuts.
  - Light & Dark: `--surface` / `--subtle-2` pill/button surface, `--ink` text, `--line-strong` border, and `--seal` (`#a63d2e` / `#e0785f`) `:focus-visible` ring across Light and Dark themes.
  - States: `default`, `hover` (`translateY(-1px)` + background mix), `active` (`translateY(1px) scale(.985)`), `focus-visible` (`2px solid var(--seal)` at `0s`), `disabled` (`opacity: 0.45, transform: none`).
  - Motion: `150ms in / 120ms out` hover (`translateY(-1px)` + background mix), `90ms` press (`scale(.985)`), `0s` focus ring; `prefers-reduced-motion: reduce` disables `translateY`/`scale`.
### `UPG-SPLASH-DESIGN-001`
- **Upgrade ID**: `UPG-SPLASH-DESIGN-001`
- **Category**: `UI 设计`
- **Module / Surface**: `splash-pipa-workbench` · Ground Palette, Font Stack & WebGL Fallback (`splash-combined.html`, `build_preview.py`, `HANDOFF.md`)
- **Source Location**: `splash-pipa-workbench/preview/splash-combined.html` (`L17-L17, L20-L38, L164-L164, L271-L273`) & `splash-pipa-workbench/scripts/build_preview.py` (`L33-L33, L35-L54, L180-L180, L285-L287`) & `splash-pipa-workbench/HANDOFF.md` (`L31-L58`)
- **Current Issue**:
  1. **Zero WebGL-failure fallback**: At `splash-combined.html:L272` (`if (!gl) return;`), if WebGL context creation fails or is disabled (common in headless/VM/safe-mode Electron), `<canvas id="pipaCanvas">` stays **100% blank**, even though `assets/pipa-girl.svg` exists in the workbench! Directly violates `taste_spec §3.5.6` (*"WebGL components always ship static `<img>` / SVG / CSS fallbacks"*).
  2. **Font & Token Drift**: Uses generic `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` (`L17`) instead of `Instrument Sans` + `DM Mono`, light `--splash-bg: #ffffff` instead of Editorial warm paper `#fbfaf7` / `#f5f2ea`, and lacks `--seal: #a63d2e` / `#e0785f`.
  3. **Handoff Guidance Gap**: `HANDOFF.md:L50-L58` does not warn integrators about the 3 MB inline atlas size, missing WebGL fallback, or `PipaFramePlayer` `prefers-reduced-motion` leak.
- **Taste-Skill Benchmark Reference**: `taste_spec.md §3.5.6` (*Empty States & Guardrails*: mandatory WebGL static fallback), `§2.2` (*Three Flat Grounds*), `§2.4` (*Banned System Fonts*), `packages/web/src/index.css:L195-L382`.
- **Concrete Upgrade Design**:
  - Mount a static fallback `<img class="pipa-fallback" src="../assets/pipa-girl.svg" alt="" hidden />` (or inline lightweight SVG silhouette tinted via CSS mask `background: var(--ink)`) inside `.pipa-stage`, automatically revealed whenever `!gl` (`canvas.getContext('webgl') === null`) or texture load fails.
  - Align palette tokens with Editorial Ink (`--splash-bg: #fbfaf7`, `--ink: #1a1a1a`, `--seal: #a63d2e` light / `--splash-bg: #16171a`, `--ink: #f2f4f7`, `--seal: #e0785f` dark) and use `"Instrument Sans"` / `"DM Mono"` font stack.
  - Update `HANDOFF.md` integration checklist with: (a) external/compressed atlas (`<= 600 KiB`), (b) mandatory static SVG fallback on WebGL failure, and (c) `prefers-reduced-motion` static frame freeze + visible `#wordmark`.
  - Light & Dark: Light uses `--splash-bg: #fbfaf7`, `--ink: #1a1a1a`, `--seal: #a63d2e`; Dark uses `--splash-bg: #16171a`, `--ink: #f2f4f7`, `--seal: #e0785f`, tinting both the WebGL ink shader and the static SVG fallback.
  - States: WebGL `active` (10fps shader canvas), WebGL `unavailable`/`error` (automatic fallback revealing static `.pipa-fallback` SVG silhouette), and `reduced-motion` static state.
  - Motion: stage reveal uses `--m-ease-enter: cubic-bezier(.22, 1, .36, 1)`; `prefers-reduced-motion: reduce` freezes static frame / fallback SVG and displays `#wordmark` at `opacity: 1` without animation.


---

## 第十部分：关键界面交互与视觉原型映射表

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

