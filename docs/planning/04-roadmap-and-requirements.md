# 04. 未来发展规划与可执行改进需求规格（R4）

> **调研基线**：`和鸣 (Heming)` 版本 `d.413.4.198.14` · Commit `20ea72d1` · 调研日期 `2026-11-22`  
> **关联文档**：[总览导航](./README.md) · [架构与性能分析](./01-architecture-and-performance.md) · [功能与竞品分析](./02-features-ux-and-market-benchmark.md) · [UI 与视觉审计](./03-ui-visual-design-audit.md) · [智能体提示词与操作手册](./05-agent-prompts-and-handoff-guide.md)

---

## 一、四阶段未来发展规划（Roadmap）

| 阶段 | 周期建议 | 核心目标 | 涵盖需求编号 | 量化关键指标 / 阶段门禁 |
|---|---|---|---|---|
| **Phase 0：止血修复与首跑闭环** | Week 1–2 | 修复暗色崩坏与飞出视口的 P0 UI Bug；修复无界循环安全阀；打通本地免登录与首跑引导零摩擦开聊 | `REQ-001` ~ `REQ-008` | • `design:audit` light/dark 全视口 `contrastFail = 0`、`overflow = 0`<br>• 新用户无服务端账号 1 步直达本地对话<br>• 无限工具循环具备硬熔断保护 |
| **Phase 1：轻量化瘦身与核心性能跃迁** | Week 3–6 | 消除前端大 chunk 冗余与发信前瀑布阻塞；重写流式 E2E DPAPI 批处理；裁剪安装包五运行时冗余 | `REQ-009` ~ `REQ-016` | • 桌面安装包 **263.44 MB → ≤150 MB**（解压 **854 MB → ≤450 MB**）<br>• `SettingsPage` chunk **2,087.1 KB（~2.04 MiB / 2.09 MB）→ ≤150 KB**<br>• 长会话发信前准备延迟 **<20ms**；500-token DPAPI IPC **500 次 → ≤2 次** |
| **Phase 2：现代智能体体验标杆补齐** | Week 7–12 | 恢复可视化记忆管理；迁出 5MB `localStorage` 限制；补齐 Artifacts 预览、`@file` 内联引用、对话分叉与窄窗折叠布局 | `REQ-017` ~ `REQ-022` | • 记忆/检查点彻底脱离 5MB `QuotaExceededError` 风险<br>• 1024px 视口知识库中栏宽度 **≥420px**<br>• 支持侧栏 Live Preview、`@file` 与用户消息分叉 |
| **Phase 3：架构深度治理与品牌美学统一** | Week 13+ | 补齐本地向量 RAG 与全局随手问；Worktree 沙箱与超大文件拆解；统一 SQLite 单源与「和鸣暖纸朱砂编辑部美学」 | `REQ-023` ~ `REQ-026` | • 废弃 `store.ts` 双实现漂移<br>• `ChatPage.tsx` 拆解为独立子域模块（单文件 ≤800 行）<br>• Setup / Web / InfoHub 三端视觉令牌统一 |

---

## 二、可执行改进需求规格清单（`REQ-001` ~ `REQ-026`）

> 所有需求均已附带 `d:\Heming` 精确源码位置、约束红线、目标修改清单与可独立验证的验收标准，供下游研发智能体直接按阶段领取执行。

---

### Phase 0：止血修复与首跑闭环

#### `REQ-001`：修复 `NotificationCenter` 通知浮层定位飞出视口
- **优先级**：`P0` ｜ **所属 Phase**：`Phase 0` ｜ **前置依赖**：无
- **问题背景与代码依据**：`NotificationCenter` 现挂载于顶栏右上角 `TopBar.tsx:52-65`（`h-10`），但 `packages/web/src/components/NotificationCenter.tsx:194` 仍使用旧版左下角侧栏定位 `bottom-0 left-full z-40 ml-2 ... w-[320px]`，导致点击铃铛后浮层被推至视口右侧与顶部之外。
- **目标状态与改造规范**：
  1. 将 `#notification-center-panel` 定位改为以按钮右下角为锚点向下展开：`top-full right-0 z-40 mt-1.5 w-[320px] max-w-[calc(100vw-24px)]`。
  2. 确保在 `1024×768`、`1280×800`、`1440×900` 及窄屏下整个面板 boundingBox 严格位于视口 `[0, innerWidth] × [0, innerHeight]` 内，且 `z-40` 不被主内容裁切。
- **涉及文件**：`packages/web/src/components/NotificationCenter.tsx`（及对应单测 `NotificationCenter.test.tsx` 若存在则补充断言）。
- **验收标准与验证方式**：
  - `pnpm --filter @heming/web test` 通过；
  - `pnpm --filter @heming/web build` 后在浏览器或 Playwright/CDP 中点击通知铃铛，面板完整呈现在顶栏下方右对齐，无水平或垂直溢出。

#### `REQ-002`：修复暗色模式下 Shiki 代码块与 CodeMirror 编辑器语法不可读
- **优先级**：`P0` ｜ **所属 Phase**：`Phase 0` ｜ **前置依赖**：无
- **问题背景与代码依据**：
  - `packages/web/src/lib/markdown/highlight.ts:39, 61-62, 131` 仅加载并写死 `THEME_NAME = "github-light"`，而在 `MarkdownMessage.tsx:101, 116` 暗色下背景为 `#1b1c20` 且 `[&_pre]:!bg-transparent`，造成深色字符画在近黑底上（对比度 < 1.5:1）。
  - `packages/web/src/components/knowledge/editorCodeMirror.ts:43-44, 79` 使用亮色 `defaultHighlightStyle` 搭配暗色 `--surface: #16171a`（L38），且硬编码字体栈未走 `var(--heming-font-mono)`。
- **目标状态与改造规范**：
  1. `highlight.ts` 同时加载 `github-light` 与 `github-dark`（按需动态注册），`highlightCode(code, lang, theme)` 根据当前 `document.documentElement.dataset.theme === "dark"` 选择主题，并将主题标识纳入 `highlightCache` 键值（防止切换主题命中旧主题缓存）。
  2. `MarkdownMessage.tsx` 订阅主题变化触发高亮刷新（或用 CSS 变体/双主题 Shiki 输出），保持现有 `highlightCache` 字节上限守卫。
  3. `editorCodeMirror.ts` 将字体切换为 `var(--heming-font-mono)`，替换写死的亮色 `defaultHighlightStyle` 为基于 CSS 语义变量的 `HighlightStyle.define([...])`（使用 `--ink`、`--muted`、`--editorial-rule`、`--chart-1..4` 或亮/暗双套高亮样式随主题切换）。
- **涉及文件**：`packages/web/src/lib/markdown/highlight.ts`、`packages/web/src/components/MarkdownMessage.tsx`、`packages/web/src/components/knowledge/editorCodeMirror.ts`、相关 `.test.ts(x)`。
- **验收标准与验证方式**：
  - 在暗色模式下渲染 Markdown 多语言代码块与打开知识库 `.md` 编辑器，语法前景色与 `#1b1c20`/`#16171a` 背景对比度 ≥ 4.5:1；
  - 运行 `pnpm --filter @heming/web test` 与 `node scripts/design-audit.mjs --theme dark` 均无报错。

#### `REQ-003`：清除全仓 `text-white` 暗色对比度崩塌与彩色头像可读性修复
- **优先级**：`P0` ｜ **所属 Phase**：`Phase 0` ｜ **前置依赖**：无
- **问题背景与代码依据**：暗色模式下 `--heming-accent` 为浅灰 `#e8eaed`、`--danger` 为 `#ff8a80`、`--avatar-3/4/5` 为高亮度浅青/琥珀（`index.css:338-343`）。以下位置仍写死 `text-white` 导致对比度 1.2:1–2.3:1：`NotificationCenter.tsx:153, 173, 241`、`TeamBoardPage.tsx:159, 173`、`WikiPanel.tsx:222`、`ChatPage.tsx:6181`、`components/model/Avatar.tsx:26`、`ModelTraceView.tsx:338, 399, 455`、`ModelUsageView.tsx:74`。
- **目标状态与改造规范**：
  1. 所有 `bg-ink` 容器内文字统一改为 `text-accent-on`（禁止 `text-white`）；所有 `bg-danger` 容器内文字统一改为 `text-danger-on`。
  2. 抽取或复用统一 `<Avatar />`（合并 `components/Avatar.tsx`、`components/model/Avatar.tsx` 及 `ModelTraceView`/`ModelUsageView` 内联头像），支持 `variant="neutral" | "color"`，使用 `theme.ts` 的 `readableOn` 或调整暗色 `--avatar-1..6` 基准色保证所有头像文字对比度 ≥ 4.5:1。
  3. 同步清理剩余无正当理由（非图片/深色固定媒体蒙层）的 `text-white` 用法。
- **涉及文件**：`NotificationCenter.tsx`、`TeamBoardPage.tsx`、`WikiPanel.tsx`、`ChatPage.tsx`、`components/Avatar.tsx`、`components/model/Avatar.tsx`、`ModelTraceView.tsx`、`ModelUsageView.tsx`、`packages/web/src/index.css`。
- **验收标准与验证方式**：
  - `Get-ChildItem packages\web\src\components -Recurse -Include *.tsx | Select-String "bg-ink.*text-white|bg-danger.*text-white"` 返回 0 条；
  - 运行 `node scripts/design-audit.mjs --theme dark` 对比度零失败，且覆盖头像与任务徽章测试。

#### `REQ-004`：清理失效 Tailwind 类名、错误 CSS 变量与修复 `TextAreaField` 单行压扁
- **优先级**：`P0` ｜ **所属 Phase**：`Phase 0` ｜ **前置依赖**：无
- **问题背景与代码依据**：
  - `bg-subtle-1`（未定义）存在于 `TrajectoryView.tsx:41, 248, 425, 437, 478, 519`、`ContextView.tsx:411`、`ContextSettingsCard.tsx:75`、`RoundLimitHint.tsx:36`、`TodoPanel.tsx:47`。
  - `text-heming-accent`（未定义）存在于 `ChatPage.tsx:7308`、`PlanReadyBar.tsx:27`、`RunningTurnBadge.tsx:22`。
  - `--heming-warn` / `--heming-line-soft`（未定义）存在于 `ContextView.tsx:108, 111`。
  - `Field.tsx:95-102` 为 `<textarea>` 套用固定 `h-8` 的 `.ui-input`（`index.css:729`）。
- **目标状态与改造规范**：
  1. `bg-subtle-1` 全量替换为 `bg-subtle`；`text-heming-accent` 全量替换为 `text-accent`；`--heming-warn` / `--heming-line-soft` 替换为 `--warn` / `--line-soft`。
  2. 在 `index.css` 新增 `.ui-textarea`（继承 `.ui-input` 边框/焦点/色值，设 `min-h-[72px] h-auto py-1.5 leading-relaxed`），修改 `Field.tsx:101` 使用 `.ui-textarea`。
  3. 在 `packages/web/src/lib/designScales.test.ts` 新增静态正则断言，禁止全仓非测试 `.ts/.tsx` 再次出现 `bg-subtle-1`、`text-heming-accent`、`--heming-warn`、`--heming-line-soft`。
- **涉及文件**：上述 8 个组件文件、`packages/web/src/index.css`、`packages/web/src/components/ui/Field.tsx`、`packages/web/src/lib/designScales.test.ts`。
- **验收标准与验证方式**：
  - `pnpm --filter @heming/web test src/lib/designScales.test.ts` 通过；
  - 全局正则检索 `bg-subtle-1|text-heming-accent|--heming-warn|--heming-line-soft` 返回 0 匹配。

#### `REQ-005`：桌面端原生标题栏与开屏动画暗色动态联动
- **优先级**：`P0` ｜ **所属 Phase**：`Phase 0` ｜ **前置依赖**：无
- **问题背景与代码依据**：`packages/desktop/title-bar.js:16-20` 写死浅灰 `#fafafa` / `#666666`（且 `packages/desktop/title-bar.test.js:41-45` 硬编码断言 `#fafafa` 与 `#666666`）；`packages/desktop/splash-config.js:59` 为开屏 `BrowserWindow` 硬编码 `backgroundColor: "#ffffff"`；`packages/desktop/splash.html:10, 23, 33, 41` 写死 `#ffffff` / `#1a1a1a`；`WordmarkWrite.tsx:96` 写死 `stroke: #1a1a1a`；`BootWave.tsx:119` 写死 `rgba(0,0,0,0.10)`。此外 `packages/desktop/package-files.test.js:49-57` 强校验 `main.js` / `preload.js` 所 `require` 的本地模块必须登记在 `packages/desktop/package.json:build.files` 中。
- **目标状态与改造规范**：
  1. 在 `title-bar.js` 与 `main.js` 中增加主题同步 IPC（需严格加入 `TRUSTED_CHANNELS` 白名单且校验枚举 `"light" | "dark" | "system"`），创建 `BrowserWindow` 与开屏窗（同步改造 `splash-config.js:59` `backgroundColor`）时根据系统/用户偏好设置底色（浅色 `#ffffff`/`#fafafa`，暗色 `#16171a`），并实时调用 `win.setTitleBarOverlay({ color, symbolColor })`。同步更新 `title-bar.test.js`（及新增桌面辅助模块时同步更新 `packages/desktop/package.json` `build.files` 以通过 `package-files.test.js`）。
  2. `splash.html` 通过 `@media (prefers-color-scheme: dark)` 与 URL 查询参数响应暗色背景（`#16171a`）及浅墨笔画（`#e8eaed`）。
  3. `WordmarkWrite.tsx:96` 改为 `stroke: var(--ink, #1a1a1a)`；`BootWave.tsx:119` 波前光晕改为 `color-mix(in srgb, var(--ink) 10%, transparent)`。
- **涉及文件**：`packages/desktop/title-bar.js`、`packages/desktop/title-bar.test.js`、`packages/desktop/main.js`、`packages/desktop/preload.js`（若新增 IPC）、`packages/desktop/splash-config.js`、`packages/desktop/splash.html`、`packages/desktop/package.json` & `packages/desktop/package-files.test.js`（若拆新模块）、`packages/web/src/components/WordmarkWrite.tsx`、`packages/web/src/components/BootWave.tsx`。
- **验收标准与验证方式**：
  - `pnpm --filter @heming/desktop test` 与 `pnpm smoke:desktop`（需先 `pnpm --filter @heming/desktop build:web` 生成 `web-dist` 以跑通 0-skip 全页检查）通过（确保 IPC 白名单、`title-bar.test.js` 与 `package-files.test.js` 均全绿）；
  - 暗色模式下检查标题栏控件、冷启动 `splash.html` 与 `BootWave` 均无白底闪屏或黑线不可见现象。

#### `REQ-006`：修复首跑引导断链、过期文案并实现鼠标回主页与即开即聊
- **优先级**：`P0` ｜ **所属 Phase**：`Phase 0` ｜ **前置依赖**：无
- **问题背景与代码依据**：
  - `SidebarNav.tsx:26-31` 无主页入口，`TopBar.tsx:50` `<Wordmark>` 不可点击，`TopBar.tsx:37` `bg-surface` 与 `ConversationRail.tsx:671`/`title-bar.js:16` `#fafafa` 存在色差接缝。
  - `AssistantPage.tsx:53-76` 空态挡住了 `packages/web/src/components/ux/ChatEmptyState.tsx` 与输入栏；`ConversationRail.tsx:636-649` 渲染双 `primary` 按钮。
  - `packages/web/src/components/ux/OnboardingCard.tsx:29-45` 与 `lib/onboarding.ts:104-131` 指向已删除的「智能体页 / 任务页 / `settings`」。
- **目标状态与改造规范**：
  1. 在 `TopBar.tsx` 将 `<Wordmark>` 包裹在 `.app-no-drag` `<button aria-label="返回主页">` 中点击切换至 `page: "home"`（或在 `SidebarNav` 顶部保留可点击主页项），并统一 `TopBar` 与 `title-bar.js` 表面色消除接缝。
  2. 重构 `AssistantPage.tsx` 无选中会话态：直接展示 `ChatEmptyState`（问候语 + 可点示例）与**就地可用的即时输入栏**，用户发第一句时自动在当前/默认工作区创建会话并落首条消息；保留 `ConversationRail` 顶部唯一 `+ 新对话` 主按钮，下方无会话态降级为纯文案引导。
  3. 同步更新 `lib/onboarding.ts` 与 `packages/web/src/components/ux/OnboardingCard.tsx`：目标直达 `model` / `chat` / `team`（看板），删除全部「智能体页」「左上角挑智能体」「任务页」过期文案，并更新对应单测。
- **涉及文件**：`packages/web/src/components/TopBar.tsx`、`packages/web/src/components/SidebarNav.tsx`、`packages/web/src/components/AssistantPage.tsx`、`packages/web/src/components/assistant/ConversationRail.tsx`、`packages/web/src/components/ux/ChatEmptyState.tsx`、`packages/web/src/components/ux/OnboardingCard.tsx`、`packages/web/src/lib/onboarding.ts`、`packages/web/src/lib/onboarding.test.ts`。
- **验收标准与验证方式**：
  - `pnpm --filter @heming/web test` 通过（更新并运行 `onboarding.test.ts`、`AssistantPage` 相关测试）；
  - 仅使用鼠标操作验证：任意页面点击顶部 Wordmark 可回主页；进入「会话」页无需先弹窗即可直接输入发送首句；引导三步点击均直达正确现行页面。

#### `REQ-007`：增加桌面端本地免登录 / 单机离线直连模式
- **优先级**：`P0` ｜ **所属 Phase**：`Phase 0` ｜ **前置依赖**：`REQ-006`
- **问题背景与代码依据**：
  - `App.tsx:528-557` 在 `!authUser` 时强制拦截并展示 `LoginPage.tsx:8-141`（「公开注册默认 403，账号由管理员开通」），阻断无团队服务器的个人桌面用户开箱试用。
  - **关键架构事实**：`@heming/desktop`（`packages/desktop/main.js`）**既不内置也不拉起 `@heming/server`**；而 `packages/web/src/store/chat.ts:718-795`（`loadWorkspace`、`loadWorkspaces`、`loadMoreConversations`、`openAgent`/`createAgentConversation`、`loadMessages`）全量依赖 `/api/*`（`fetchWorkspaces`、`fetchConversations`、`createAgentConversation`、`fetchMessages`），`packages/web/src/components/HomePage.tsx:77-137` 挂载即调用 `loadWorkspace()`、`fetchTeam()` / `fetchTeamActivities()` 与 `probeHealth()` 并在失败时展示阻塞错误，且 `packages/web/src/components/ChatPage.tsx:4369-4467, 5380-5393` 依赖 `connectWs` 与 WS/HTTP 消息落库（`sealAndSend`）。
- **目标状态与改造规范**：
  1. 在桌面环境（`isDesktop()`）下，于 `LoginPage.tsx` 增加显式次级入口「**离线使用本地工作台（无需账号）**」，生成受限的本地伪会话身份 `LocalGuestUser`（仅操作本机工作区、本地 Vault、本地 `magpie` 网关/模型 Key 与本机存储）。
  2. **Phase 0 离线去 `/api/*` 与去 WS 持久化闭环（严禁超前依赖 Phase 2 `REQ-018` 的 `idb.ts`）**：
     - `store/chat.ts` 在 `LocalGuestUser` 模式下必须旁路 `/api/*`（`fetchWorkspaces`、`fetchConversations`、`createAgentConversation`、`fetchMessages`、`renameConversation`/`deleteConversation` 等），直接从 **Phase 0 轻量化本机存储**（如命名空间化的 `localStorage` 键 `heming.localGuest.*` 或桌面端文件桥 IPC）读写本地工作区、会话与消息列表（待 Phase 2 `REQ-018` 落地时一并迁入 `idb.ts`）。
     - `ChatPage.tsx` 在 `LocalGuestUser` 模式下旁路 `connectWs` 与服务端 HTTP/WS 消息持久化（`wsHandleRef.current` 就绪检查与 `sealAndSend` 服务端上行），改为本地直写会话消息并直接驱动 `startRun` 调用本地模型直连/网关流式输出。
     - `HomePage.tsx`（及 `AssistantPage`）在 `LocalGuestUser` 模式下跳过 `/api/health` 与 `/api/team` 请求及阻塞性网络错误提示，改为显示柔和的「本地单机模式」状态提示。
  3. 清晰隔离能力边界：本地模式隐藏/禁用需要远端团队服务器的协作功能（「团队看板」「跨端 E2E 同步」），并在顶部/设置给出「随时登录团队账号同步」入口。
  4. 严禁绕过服务端既有鉴权逻辑：有远端服务器登录态时行为 100% 保持原样，E2E 会话仍坚持 `hasSubtle()` fail-closed 原则。
- **涉及文件**：`packages/web/src/App.tsx`、`packages/web/src/components/LoginPage.tsx`、`packages/web/src/store/auth.ts`、`packages/web/src/store/chat.ts`、`packages/web/src/components/ChatPage.tsx`、`packages/web/src/components/HomePage.tsx`、相关路由与权限守卫组件及单测。
- **验收标准与验证方式**：
  - 断网/无后端服务器状态下启动桌面端或 Web 本地模式，点击「本地工作台」可直接进入 `HomePage`、对话页与知识库，无 `/api/health` 或 `/api/team` 阻塞报错，发送消息可直接本地流式对话并在刷新后保留本地记录；
  - 团队模式登录流程与已有 E2E 鉴权单测全部保持通过。

#### `REQ-008`：恢复 `agentStream` 有界工具循环/连续异常熔断并处理 `<RoundLimitHint>` 死分支
- **优先级**：`P0` ｜ **所属 Phase**：`Phase 0` ｜ **前置依赖**：无
- **问题背景与代码依据**：`packages/web/src/lib/agentStream.ts:33-46, 1448, 2091-2094` 写为 `for (let round = 0; ; round++)` 无轮次上限且缺少连续失败/变参打转熔断器；`agentStream.ts:1074-1076, 1313, 2193-2195` 中的 `maxRoundsHit` 永不触发，使 `ChatPage.tsx:7003-7012` 的 `<RoundLimitHint>` 成为死代码。
- **目标状态与改造规范**：
  1. 在 `agentStream.ts` 恢复**默认安全上限与熔断保护**（且可按用户设置覆盖，如默认 `DEFAULT_MAX_ROUNDS = 40`，外加连续 `K = 5` 轮全部工具报错或疑似打转提示后触发软暂停熔断）。
  2. 当触发轮次上限或连续失败熔断时，正确置位 `maxRoundsHit = true` 通知前端展示 `<RoundLimitHint>`，并支持用户点击「继续再跑 20 轮」续跑，彻底激活该 UI 组件。
  3. 同步在 `@heming/cli` 与 `evals/runner` 补充长循环熔断确定性测试用例。
- **涉及文件**：`packages/web/src/lib/agentStream.ts`、`packages/web/src/components/ChatPage.tsx`、`packages/web/src/components/RoundLimitHint.tsx`、相关 `agentStream*.test.ts`。
- **验收标准与验证方式**：
  - `pnpm --filter @heming/web test` 与 `pnpm eval:agent` 全绿；
  - 新增单测验证：Mock 工具连续返回错误或超过 `maxRounds` 时循环必然终止并触发 `maxRoundsHit` 事件而非死循环。

---

### Phase 1：轻量化瘦身与核心性能跃迁

#### `REQ-009`：拆分 `SettingsPage` 静态变更日志（-1.9 MB JS）与裁剪 KaTeX 冗余字体（-798 KB）
- **优先级**：`P0` ｜ **所属 Phase**：`Phase 1` ｜ **前置依赖**：无
- **问题背景与代码依据**：`packages/web/src/lib/changelog.ts:7-8` 静态引入 `packages/web/src/generated/changelog.ts`（13,807 行）与 `packages/web/src/generated/releaseNotes.ts`（6,026 行）并被 `SettingsPage.tsx:18-25` 静态依赖，使 `SettingsPage` chunk 膨胀至 **2,087.1 KB（~2.04 MiB / 2.09 MB）**；KaTeX 打包 `.ttf`/`.woff`/`.woff2` 三套共 **1,047.8 KB**（仅 `.woff2` 仅需 250.2 KB）。此外，`packages/desktop/changelog-sync.test.js:13-33` 强校验 `generated/changelog.ts` 与 `CHANGELOG.md` 同步且首条 `"version"` === `pkg.hemingVersion`，`packages/web/src/lib/changelog.test.ts`、`SettingsPage.test.tsx:8-9` 与 `HomePage.test.tsx:16` 也依赖现有导出契约（`latestUserUpdates` / `CHANGELOG` / `RELEASE_NOTES` / `renderChangelogModule`）。
- **目标状态与改造规范**：
  1. **保留同步契约的拆包方案**：继续由 `scripts/build-changelog.mjs` 维护 `packages/web/src/generated/changelog.ts`（确保 `packages/desktop/changelog-sync.test.js` 校验通过，**不要**擅自改成纯 `.json` 破坏该守卫）；将 `HomePage` / `SettingsPage` 首屏所需的轻量摘要（如 `latestUserUpdates` 与当前版本号）拆分为轻量同步导出（或小型 `changelogSummary` 生成模块），而把全量历史 `generated/changelog.ts` + `generated/releaseNotes.ts` 改为仅在用户点开「关于 → 更新日志」子视图时通过动态 `import()` 按需加载（配合 `<AsyncBoundary>`），并同步更新上述 4 个测试文件保持 `@heming/desktop test` 与 `@heming/web test` 全绿。
  2. 在 `packages/web/vite.config.ts` 增加 Rollup/Vite 插件过滤 `katex/dist/fonts/*.ttf` 与 `*.woff`，仅保留 `.woff2`。
- **涉及文件**：`scripts/build-changelog.mjs`、`scripts/changelog-parser.mjs`、`packages/web/src/lib/changelog.ts`、`packages/web/src/components/SettingsPage.tsx`、`packages/web/vite.config.ts`、`packages/desktop/changelog-sync.test.js`、`packages/web/src/lib/changelog.test.ts`、`packages/web/src/components/SettingsPage.test.tsx`、`packages/web/src/components/HomePage.test.tsx`。
- **验收标准与验证方式**：
  - `pnpm --filter @heming/web build` 后检查 `packages/web/dist/assets`：`SettingsPage-*.js` ≤ 200 KB；KaTeX 字体文件数从 59 降至 19（总大小 ≤ 260 KB）；
  - `pnpm --filter @heming/desktop test`（含 `changelog-sync.test.js`）与 `pnpm --filter @heming/web test`（含 `changelog.test.ts`、`SettingsPage.test.tsx`、`HomePage.test.tsx`）全部通过；设置页打开「关于 → 更新日志」可正常渲染历史条目，KaTeX 公式正常渲染无 404。

#### `REQ-010`：`ChatPage` 消息列表 `React.memo` 隔离与消除 `O(N²)` `planRegenerate`
- **优先级**：`P0` ｜ **所属 Phase**：`Phase 1` ｜ **前置依赖**：无
- **问题背景与代码依据**：`ChatPage.tsx:6398-6579` 将 `windowedMessages.map` 内联渲染且无 `memo`；每次输入打字导致 60+ 消息全部重绘并每条同步调用 `planRegenerate(visibleMessages, m.id)`（`regenerate.ts:44-82`），产生 **`O(N²)`** 开销及重复 `extractCharts`/`stripChartFences`。
- **目标状态与改造规范**：
  1. 在 `packages/web/src/lib/agentRuntime/regenerate.ts` 新增 `buildRegeneratePlanMap(messages)`：单次 `O(N)` 逆向扫描返回 `Map<string, RegeneratePlan>`。
  2. 在 `ChatPage.tsx` 用 `useMemo(() => buildRegeneratePlanMap(visibleMessages), [visibleMessages])` 预计算映射。
  3. 抽出独立组件 `<MessageRow />`（置于 `packages/web/src/components/chat/MessageRow.tsx`）并用 `React.memo` 包裹；内部对 `extractCharts`/`stripChartFences` 使用 `useMemo(..., [text])`；传给 `MessageRow` 的回调均用 `useCallback` 或稳定 dispatcher 保证打字 `draft` 变更时不触发消息行重渲染。
- **涉及文件**：`packages/web/src/lib/agentRuntime/regenerate.ts`、`packages/web/src/components/chat/MessageRow.tsx`（新建）、`packages/web/src/components/ChatPage.tsx`、`regenerate.test.ts`。
- **验收标准与验证方式**：
  - `pnpm --filter @heming/web test` 通过且 `buildRegeneratePlanMap` 与原 `planRegenerate` 输出逐条 100% 一致（补充对齐单测）；
  - 验证在长会话下修改输入框 `draft` 状态，`MessageRow` 渲染次数为 0。

#### `REQ-011`：消除发信前全量历史拉取与团队接口串行阻塞
- **优先级**：`P0` ｜ **所属 Phase**：`Phase 1` ｜ **前置依赖**：无
- **问题背景与代码依据**：`ChatPage.tsx:3037` 每次发信调 `loadMessages(convId)` 全量拉取会话历史再 `.slice(-120)`；`server/src/app.ts:2006-2012` 未暴露 `sqliteStore.ts:823-835` 的 `limit` 参数；`ChatPage.tsx:3333-3336` 每次阻塞等待 `fetchMyTeamTasks()` + `fetchMyTeamBriefs()`。
- **目标状态与改造规范**：
  1. 服务端 `GET /api/conversations/:id/messages` 支持可选 `?limit=N&before=<cursor>`（保持不传参时全量返回以兼容旧调用方，加最大页限保护），返回按时间正序的最近 `N` 条消息。
  2. `store/chat.ts` 增加静默增量刷新 `loadMessages(convId, { limit, silent })`：`silent: true` 时不置 `messagesLoading[convId] = true`；`ChatPage.tsx` `fetchHistory` 当内存中已有已同步会话消息时直接读取本地滑窗，仅首次打开或未加载时按 `limit = HISTORY_MESSAGE_WINDOW` 拉取。
  3. 为 `fetchMyTeamTasks` 与 `fetchMyTeamBriefs` 增加 45 秒内存 SWR 缓存（发信时直接读缓存，超时后后台异步刷新，不阻塞当前回合首字发送）。
- **涉及文件**：`packages/server/src/app.ts`、`packages/server/src/sqliteStore.ts`、`packages/server/src/store.ts`（过渡期同步）、`packages/web/src/store/chat.ts`、`packages/web/src/components/ChatPage.tsx`。
- **验收标准与验证方式**：
  - `pnpm --filter @heming/server test` 与 `pnpm --filter @heming/web test` 全绿（新增 `?limit` 分页路由单测与 SWR 缓存单测）；
  - 长会话（≥200 条消息）连续发第 2 条消息时，不再触发全量 `GET /messages` 与阻塞式团队 HTTP 请求。

#### `REQ-012`：流式 E2E 加密批处理、CryptoKey 缓存与 DPAPI 落盘节流
- **优先级**：`P0` ｜ **所属 Phase**：`Phase 1` ｜ **前置依赖**：无
- **问题背景与代码依据**：`agentStream.ts:1224-1260` 对每个 token delta 调用 `sealChunkHook` → `ChatPage.tsx:3160-3170` → `e2eSession.ts:844-866, 979-1039`，每单个 token 执行 3 次 `crypto.subtle.importKey` + 一次 `await flushChains()`（Windows DPAPI IPC + `localStorage.setItem`），每 100 chunk 轮换链。
- **目标状态与改造规范**：
  1. `e2eSession.ts` 按当前 `IDENTITY_KEY` 原始指纹在模块内存中缓存已导入的 `LoadedIdentity`（3 把 `CryptoKey`），密钥变更或清空身份时立即失效缓存。
  2. `agentStream.ts` 增加流式上行批处理缓冲：本地 `onLocalDelta` 仍逐帧刷新保持打字机顺滑；向外部/对端发送 `sealChunkHook` 时按 **75ms 时间窗或 ≥64 字符** 合并发送（流结束/错误前强制 flush 余量）。
  3. `doSealMessage` 对易失流式预览 `kind === "chunk"` 仅更新内存棘轮链并在每 500 chunk 轮换时或流终态 `agent_finish` / 错误时才执行 `await flushChains()` DPAPI 持久化落盘；严格保留 `hasSubtle()` fail-closed 门禁，绝不降级明文。
- **涉及文件**：`packages/web/src/lib/e2eSession.ts`、`packages/web/src/lib/agentStream.ts`、`packages/web/src/components/ChatPage.tsx`、E2E 相关 `.test.ts`。
- **验收标准与验证方式**：
  - `pnpm --filter @heming/web test` 与 `pnpm eval:agent` 全绿；
  - 编写单测断言：发送 200 个连续 5-char SSE delta，本地回调触发 200 次，但 `sealChunkHook` 与 `secret:encryptAsync` 分别仅被合并调用 ≤10 次与 ≤2 次，且接收端解密拼接文本 100% 完整一致。

#### `REQ-013`：恢复 Electron 后台节流、记忆窗口状态与缩短可跳过开屏时间轴
- **优先级**：`P0` ｜ **所属 Phase**：`Phase 1` ｜ **前置依赖**：`REQ-005`
- **问题背景与代码依据**：`packages/desktop/main.js:781, 787` 永久关闭 `backgroundThrottling: false` 并无条件 `win.maximize()`；`packages/desktop/window-state.js:1-95` 已存在并负责读写 `userData/window-state.json`（仅持久化 `bounds`，缺少 `isMaximized` 字段）；`splash-config.js:3-13` 与 `splash-lifecycle.js:71-89` 锁定 4,500ms 动画轴，主渲染就绪后仍被拖延 ~3.2s 才显窗。
- **目标状态与改造规范**：
  1. 在 `splash-lifecycle.js` 触发 `closeSplash` 或主渲染发出 `bootDone` 后，调用 `win.webContents.setBackgroundThrottling(true)` 恢复标准节能节流。
  2. 扩展现有 `packages/desktop/window-state.js`（`loadWindowState` / `saveWindowState` 及 `window-state.test.js`），在现有 `bounds` 持久化基础上补入 `isMaximized` 状态，仅在首次启动无状态文件时默认最大化，后续按保存状态恢复。
  3. 将非首次启动（或用户关闭「启动动画」偏好时）的开屏等待压缩至主渲染 `did-finish-load` + 最短过渡（≤600ms），支持点击/`Esc`/`Space` 立即跳过开屏。
- **涉及文件**：`packages/desktop/main.js`、`packages/desktop/window-state.js`、`packages/desktop/window-state.test.js`、`packages/desktop/splash-config.js`、`packages/desktop/splash-lifecycle.js`、`packages/web/src/components/BootWave.tsx`。
- **验收标准与验证方式**：
  - `pnpm --filter @heming/desktop test` 与 `pnpm smoke:desktop`（运行前需确认已执行 `pnpm --filter @heming/desktop build:web` 构建 `web-dist`，否则 `smoke.js:66` 会跳过全页检查；发版门禁要求 `skipped === 0` 且 13 项 IPC 断言全通过）；
  - 实测桌面二次启动主窗口从拉起到可交互时间显著缩短，且关闭后重开保持上次窗口尺寸与非最大化/最大化状态。

#### `REQ-014`：去除随包 82.11 MB `magpie-bun.exe`（复用内置 Node 或按需下载）
- **优先级**：`P1` ｜ **所属 Phase**：`Phase 1` ｜ **前置依赖**：无
- **问题背景与代码依据**：`scripts/build-magpie-domestic.mjs:1-18` 与 `packages/desktop/magpie-domestic.js:8-17, 48-51` 为运行 6 个总计 <1 MB 的国产认证 ESM `.mjs` 脚本而随包捆绑 **82.11 MB** `magpie-bun.exe`（导致 `d.413.4.198.14` 安装包暴涨 +30.25 MB）；同时 Go 侧 `vendor/magpie-core/internal/plugin/bun.go:180-185, 243-271` 负责解析环境变量 `MAGPIE_BUN` 与进程调用，`magpie-domestic.js` 依赖 `magpie-bun*` 文件名，且 `packages/desktop/magpie-domestic.test.js:16-109` 直接断言 `bundledBunPath` 与 `magpie-bun.exe`。
- **目标状态与改造规范**：
  1. 评估 6 个 `opencode-*-auth` `.mjs` 脚本对 Bun 特有 API 的依赖；优先改造脚本、Go 侧宿主调用链（`vendor/magpie-core/internal/plugin/bun.go` 中对 `MAGPIE_BUN` / CLI 参数 / `magpie-bun*` 进程名的假定）与 `magpie-domestic.js`，改用桌面端内置的 Electron Node 24（`ELECTRON_RUN_AS_NODE=1`）直接执行，彻底移除 `magpie-bun.exe`。
  2. 若个别上游插件强依赖 Bun 运行时 API，则改为「基础安装包不内置 `magpie-bun.exe`」，仅在用户首次启用国产免密通道时自动下载并 SHA256 校验到 `<userData>/bin/bun.exe`（沿用国内镜像加速与超时保护，同步更新 `magpie-domestic.test.js` 与 `package-files.test.js`）。
- **涉及文件**：`scripts/build-magpie-domestic.mjs`、`packages/desktop/magpie-domestic.js`、`packages/desktop/magpie-domestic.test.js`、`packages/desktop/package.json`、`packages/desktop/package-files.test.js`、`vendor/magpie-core/internal/plugin/bun.go`。
- **验收标准与验证方式**：
  - `packages/desktop/resources/magpie-domestic` 中不再包含 82 MB `magpie-bun.exe`；
  - `pnpm --filter @heming/desktop test`（含 `magpie-domestic.test.js` 与 `package-files.test.js`）及国产认证插件烟雾测试通过。

#### `REQ-015`：裁剪 Python MCP 运行时与将 `uv/uvx`（49 MB）转为按需下载
- **优先级**：`P1` ｜ **所属 Phase**：`Phase 1` ｜ **前置依赖**：无
- **问题背景与代码依据**：`packages/desktop/runtime/` 占 **387.46 MB**（占解压体积 45%）。其中 `packages/desktop/bundled-runtime.js:112-133` **已通过 `PLAYWRIGHT_NODEJS_PATH` 对 `playwright` 与 `patchright` 共用的 `89.2 MB node.exe` 完成了字节去重**（`playwright` 占 `104.76 MB` 含唯一 `node.exe`、`patchright` 占 `17.21 MB`），但两套重型浏览器驱动本体仍常驻安装包，且包含 `pip`（9.76 MB）、`posthog`（3.67 MB 遥测库）、`uv/uvx`（49.05 MB）及大量测试/调试符号文件。
- **目标状态与改造规范**：
  1. 在保留 `bundled-runtime.js:112-133` 已有 `node.exe` 去重机制的基础上，改造 `scripts/build-mcp-runtime.mjs` 后处理裁剪清单：移除 `pip`、`setuptools`、`posthog`（并确保 Scrapling/MCP 禁用遥测环境变量）、`__pycache__` / `tests/` / `*.pdb` / `*.lib` / 非 Windows 平台二进制；重点将仍常驻的 `playwright`（`104.76 MB`）/`patchright`（`17.21 MB`）等重型浏览器抓取组件转为首次触发网页深度抓取时按需安装。
  2. 将 `runtime/bin` 中的 `uv.exe`/`uvx.exe`（49.05 MB）移出基础安装包，仅当用户在 `PluginsPage` 首次安装需要 Python/uvx 的第三方 Registry 插件时按需下载至 `<userData>/runtime/bin`（同步更新 `bundled-runtime.test.js`）。
- **涉及文件**：`scripts/build-mcp-runtime.mjs`、`packages/desktop/runtime-requirements.txt`、`packages/desktop/bundled-runtime.js`、`packages/desktop/bundled-runtime.test.js`、`packages/desktop/package.json:94-103`。
- **验收标准与验证方式**：
  - `packages/desktop/runtime` 总体积从 **387.46 MB 降至 ≤140 MB**；
  - `pnpm --filter @heming/desktop test`（含 `bundled-runtime.test.js`）通过，`windows-mcp` 基础桌面操控与非浏览器内置 MCP 工具在洁净机器下开箱即用，无 `ModuleNotFoundError`。

#### `REQ-016`：裁剪 `vendor/magpie-core` Go 二进制体积（69.34 MB → ≤35 MB）
- **优先级**：`P1` ｜ **所属 Phase**：`Phase 1` ｜ **前置依赖**：无
- **问题背景与代码依据**：`scripts/build-magpie-core.mjs:110-124` 已传入 `-tags nogui -trimpath -ldflags "-s -w"`，但 `vendor/magpie-core/go.mod:6-20` 仍引入 `wails/v3`、`bubbletea`、`modernc.org/sqlite` 等，产出 `magpie-core.exe` 仍高达 **69.34 MB**。
- **目标状态与改造规范**：
  1. 运行 `go tool nm` / `go list -deps` 分析 `nogui` 下最大体积贡献包，排查未被 build tag 隔离的 TUI/GUI/内嵌字体表/冗余 provider 资产并补充 `//go:build !nogui` 隔离。
  2. 保持桌面端 `magpie-core` 所有网关代理、模型路由、OAuth 与测速 API 行为 100% 不变。
- **涉及文件**：`vendor/magpie-core/**`、`scripts/build-magpie-core.mjs`。
- **验收标准与验证方式**：
  - `magpie-core.exe` 体积降至 **≤35 MB**（如受上游强依赖限制需记录精确二进制成分分析报告）；
  - `pnpm smoke:desktop` 与 `magpie` 网关健康检查/路由单测全绿。

---

### Phase 2：现代智能体体验标杆补齐与窄窗布局重构

#### `REQ-017`：恢复可视化的「记忆管理」界面（查看/搜索/编辑/置顶/删除）
- **优先级**：`P0` ｜ **所属 Phase**：`Phase 2` ｜ **前置依赖**：`REQ-018`（或同步适配统一存储接口）
- **问题背景与代码依据**：`App.tsx:124`、`store/ui.ts:26-29` 移除了记忆管理页，全仓 UI 仅 `ChatPage.tsx:3483, 3675-3693` 自动读写及 `ContextView.tsx:494-537` 被动展示召回日志，用户无法纠偏或清理错误记忆（与 Windsurf Cascade Memories 形成明显体验落差）。
- **目标状态与改造规范**：
  1. 在 `SettingsPage` 子页或会话右侧抽屉新增轻量化「记忆管理」面板（无需重新占用顶层一级导航），支持按工作区/分类（情景记忆 / 语义偏好）列表浏览、关键词搜索、手动新增、行内编辑、置顶（Pinned）与单条/批量删除。
  2. 与 `ContextView.tsx` 召回明细联动：在召回条目旁提供直达「编辑 / 遗忘此条」的快捷按钮。
- **涉及文件**：`packages/web/src/components/settings/MemorySettingsPanel.tsx`（新建）、`SettingsPage.tsx`、`ContextView.tsx`、`StorageUsageCard.tsx`、`lib/memory/*`。
- **验收标准与验证方式**：
  - `pnpm --filter @heming/web test` 通过（包含记忆 CRUD 组件单测）；
  - 用户在 UI 修改或删除一条错误记忆后，下一轮对话 `ContextView` 召回结果实时反映变更。

#### `REQ-018`：将三层记忆、`/rewind` 检查点及高频大对象迁出 5MB `localStorage`
- **优先级**：`P0` ｜ **所属 Phase**：`Phase 2` ｜ **前置依赖**：无
- **问题背景与代码依据**：`lib/memory/storage.ts:28-29`、`rewindCheckpoints.ts:32-44`、`store/chat.ts:189, 355-373`、`tokenUsage.ts:4, 348-356`、`rollout/log.ts`、`storageUsage.ts:7-86` 等 40+ 个键争抢 5MB `localStorage`，超额即静默丢数据且同步 `JSON.stringify` 卡顿主线程。
- **目标状态与改造规范**：
  1. 抽象统一异步 KV/文档存储层 `packages/web/src/lib/localStore/idb.ts`（Web 端走 IndexedDB；桌面端可选桥接主进程 SQLite），将 `heming.memory.*`、`heming.rewind.*`、`heming.transcript.*`、`heming.msgCache.*`、`heming.tokenUsage`、`heming.rollout` 迁移至此异步层。
  2. 提供首次启动**一次性无损迁移器**（读取旧 `localStorage` 数据写入新存储并清理旧键，释放 5MB 配额空间）；`localStorage` 仅保留轻量主题/Token/UI 折叠偏好。
  3. 同步更新 `StorageUsageCard.tsx` 准确展示 IndexedDB/本地文件真实占用与按类清理入口。
- **涉及文件**：`packages/web/src/lib/localStore/idb.ts`（新建）、`lib/memory/storage.ts`、`lib/fileEdit/rewindCheckpoints.ts`、`store/chat.ts`、`lib/e2eSession.ts`、`store/tokenUsage.ts`、`lib/rollout/log.ts`、`lib/storageUsage.ts`、`components/StorageUsageCard.tsx`。
- **验收标准与验证方式**：
  - 写入 >10 MB 模拟记忆与检查点数据不再触发 `QuotaExceededError`；
  - 旧版 `localStorage` 存在数据时首次打开自动迁移成功且全仓单测全绿。

#### `REQ-019`：全局侧栏可折叠（`Ctrl+B`）与「知识库」1024px 窄窗响应式重构
- **优先级**：`P1` ｜ **所属 Phase**：`Phase 2` ｜ **前置依赖**：无
- **问题背景与代码依据**：`ConversationRail.tsx:671` 侧栏固定 `w-[268px]` 不可折叠；`KnowledgePage.tsx:780-881` 页头右侧堆叠 11 个控件在 1024px 换行；`1024 - 268 - 248 - 264 = 244px` 使知识库中栏编辑器窄至不可用，且无打开文件时右栏（L1251）显示死纯文本。
- **目标状态与改造规范**：
  1. 在 `store/ui.ts` 增加 `sidebarCollapsed` 状态并持久化，支持顶栏按钮与 `Ctrl+B` 快捷键在 268px 展开态与 0px/52px 收起态间平滑切换。
  2. `KnowledgePage` 页头 `actions` 精简为「库切换 + 新建笔记 + 搜索/图谱/侧栏开关 + `⋯` 更多菜单（收纳标准检查/设置/打开其它库/移除）」，确保 1024px 宽度单行不折行。
  3. 当视口 `< 1280px` 时自动以浮动抽屉形式按需展开 `BacklinkPane`（且无打开文件时隐藏右栏空占位），保证任何桌面标准视口下中栏编辑器宽度 **≥ 420px**。
- **涉及文件**：`store/ui.ts`、`TopBar.tsx`、`Sidebar.tsx`、`ConversationRail.tsx`、`packages/web/src/components/knowledge/KnowledgePage.tsx`。
- **验收标准与验证方式**：
  - 运行 `node scripts/design-audit.mjs --theme light --widths=1024x768` 与 `dark` 均 0 溢出；
  - 1024×768 视口实测知识库页头不折行、中栏编辑器宽度 ≥ 420px。

#### `REQ-020`：补齐侧栏交互式产物预览面板（Artifacts / Live Preview）与导出一致性
- **优先级**：`P1` ｜ **所属 Phase**：`Phase 2` ｜ **前置依赖**：`REQ-019`（共享宽屏布局空间逻辑）
- **问题背景与代码依据**：当前输出仅限对话内 `MarkdownMessage.tsx` 与单 `chart` 围栏图（`ChatChart.tsx`、`ChatPage.tsx:6422-6447`），`ProgressPanel.tsx`（L7489-7506）不承担产物预览；同时 `README.md:21` 声称已移除会话导出但 `ChatPage.tsx:7210-7227` 菜单仍保留导出。
- **目标状态与改造规范**：
  1. 新增右侧可切换的「**产物预览（Artifacts）**」标签页/抽屉（与 `ProgressPanel` 共享右栏宿主，避免多栏同时挤压），自动识别助手输出中的可预览代码块（`html`、`svg`、`mermaid`、`jsx/tsx` 单文件原型、`csv/markdown` 表格）。
  2. **安全沙箱硬约束**：HTML/JS 预览必须运行在严格隔离的 `<iframe sandbox="allow-scripts">`（**严禁**同时使用 `allow-scripts` 与 `allow-same-origin`，禁止任何 Electron IPC/主域 Cookie 接触），支持「预览 / 源码」切换、复制与一键下载导出单文件。
  3. 同步修正 `README.md:21` 与对话菜单的导出说明一致性，保留可靠的 Markdown/JSON 会话导出。
- **涉及文件**：`packages/web/src/components/chat/ArtifactPreviewPanel.tsx`（新建）、`ChatPage.tsx`、`MarkdownMessage.tsx`、`ProgressPanel.tsx`、`README.md`。
- **验收标准与验证方式**：
  - 助手回复包含 `html`/`svg`/`mermaid` 代码块时出现「在右侧预览」入口，点击后沙箱 iframe 正常渲染且无法访问 `window.parent` / `localStorage`；
  - `pnpm --filter @heming/web test` 与安全 CSP 检查全绿。

#### `REQ-021`：输入区 `@文件/笔记` 内联补全与用户消息就地编辑 / 对话分叉
- **优先级**：`P1` ｜ **所属 Phase**：`Phase 2` ｜ **前置依赖**：`REQ-010`, `REQ-018`
- **问题背景与代码依据**：`FileRefPicker.tsx:11-17` 因已移除的 `@智能体`（`ChatPage.tsx:4572` 孤立注释）放弃了 `@file`；`ChatPage.tsx:6525-6554` 仅允许助手消息「重答」（`regenerate.ts:9-14, 69-74` 不可逆硬删且拒带附件）。
- **目标状态与改造规范**：
  1. 清理 `ChatPage.tsx:4572` 遗留注释，为输入框实现 `@` 触发的轻量浮层菜单（支持工作区文件与 Knowledge Vault 笔记实时模糊匹配，选中后生成 `@[path]` 引用徽章，复用 `fileRefs.ts` 与现有上下文注入预算）。
  2. 为用户已发消息新增「编辑重发」动作，同时支持非破坏性**对话分叉（Branching）**：在前端会话树/消息元数据中保留原分支快照或创建派生分叉会话，并在消息头部提供「`< 1 / 2 >` 分支切换器」，允许用户对比两条思路而不再硬删历史。
- **涉及文件**：`ChatPage.tsx`、`FileRefPicker.tsx`、`lib/fileEdit/fileRefs.ts`、`lib/agentRuntime/regenerate.ts`、`store/chat.ts`。
- **验收标准与验证方式**：
  - 输入 `@` 弹出候选文件列表并支持键盘上下选中插入；
  - 编辑历史用户消息后可生成分支 2，且可无损切回分支 1 完整记录，单测覆盖分支切换与附件兼容路径。

#### `REQ-022`：提示词工具完整曝光与弹窗/图标/命中区/a11y 细节收口
- **优先级**：`P1` ｜ **所属 Phase**：`Phase 2` ｜ **前置依赖**：无
- **问题背景与代码依据**：
  - `coreTools.ts:36-56` 有 16–17 个内置工具而 `runtimePrompt.ts:27` `MAX_LISTED_TOOLS = 14`、`agentStream.ts:57-60` `TOOL_SEARCH_THRESHOLD = 20`。
  - `ChatPage.tsx:7044-7055` 调高条无 `tabIndex`/`onKeyDown` 且平时 `opacity-0`；`ChatPage.tsx:4671-4676` `Esc` 未判断 `hasOpenModal()`；`ChatPage.tsx:7250-7326` 混用 Unicode 字符 `⚠/⛨/▾/✓/◉/○`。
  - `SkillHubPanel.tsx:354-380, 612` 未用 `ui/Dialog.tsx` 且缺边框；多处隐藏按钮命中区 `< 32px`（`ConversationRail.tsx:507, 619`、`KnowledgePage.tsx:1079`、`SkillHubPanel.tsx:378`）；`ContextSettingsCard.tsx:43` 固定按 `profiles[0]` 计算。
- **目标状态与改造规范**：
  1. 将 `runtimePrompt.ts:27` `MAX_LISTED_TOOLS` 提高至 `24`（确保全量内置核心工具无折叠曝光），并将 `agentStream.ts` 内置工具标记为常驻优先保留不被 `tool_search` 挤出。
  2. 修复 `ChatPage` 调高分隔条 `tabIndex={0}`、`onKeyDown` 方向键调高及 `opacity-40 hover:opacity-100` 可见提示；`Ctrl+F` `Esc` 监听增加 `if (hasOpenModal()) return;`；将底部 Unicode 字符全部替换为 `icons.tsx` 线性 SVG。
  3. `SkillHubPanel` 迁移至 `ui/Dialog.tsx`；浮层统一 `--shadow-overlay`；所有行内微按钮补 `.ui-hit` 达 ≥32×32px；`ContextSettingsCard.tsx` 支持按当前活动会话所选模型（回退 `profiles[0]`）计算上限。
- **涉及文件**：`runtimePrompt.ts`、`agentStream.ts`、`ChatPage.tsx`、`icons.tsx`、`SkillHubPanel.tsx`、`ConversationRail.tsx`、`KnowledgePage.tsx`、`CommandPalette.tsx`、`SlashCommandMenu.tsx`、`ContextSettingsCard.tsx`。
- **验收标准与验证方式**：
  - `pnpm --filter @heming/web test`、`pnpm eval:agent` 与 `node scripts/design-audit.mjs` 全绿；
  - 系统提示词单元验证内置工具全部直出不折叠；展开 `ConversationRail` 行内操作按钮测得点击热区 ≥ 32×32px。

---

### Phase 3：架构深度治理、生态纵深与品牌美学统一

#### `REQ-023`：Knowledge Vault 本地向量 RAG 切片与全局随手问浮窗（Quick Assistant）
- **优先级**：`P1` ｜ **所属 Phase**：`Phase 3` ｜ **前置依赖**：`REQ-018`
- **问题背景与代码依据**：`packages/web/src/lib/vault/search.ts:1-9` 仅支持确定性词法匹配；`packages/desktop/main.js` 仅托管主窗与不落历史的 `heming.pet`，缺少类似 Cherry Studio `Ctrl+E` 的全局随手问与跨应用划词唤起。
- **目标状态与改造规范**：
  1. **Vault 混合检索（Lexical + Vector）**：在保留现有零延迟词法搜索前提下，为 Vault 与长文档解析（`lib/docs/parse.ts`）增加按段落/标题切片与轻量本地/模型 Embedding 索引，采用 RRF（Reciprocal Rank Fusion）融合排序并携带文件与行号/页码引用。
  2. **全局随手问迷你窗**：在 `desktop/main.js` 注册可配置 `globalShortcut`（默认 `Alt+Space`，冲突可改），唤起独立轻量化 Quick Ask 窗口（严格沿用 `contextIsolation: true, sandbox: true` 与白名单 IPC），支持提问后「一键继续转入主会话历史」。
- **涉及文件**：`packages/web/src/lib/vault/*`、`packages/web/src/lib/docs/parse.ts`、`packages/desktop/main.js`、`packages/desktop/preload.js`、`packages/web/src/components/SettingsPage.tsx`（快捷键设置）。
- **验收标准与验证方式**：
  - `pnpm --filter @heming/web test` 与 `pnpm smoke:desktop` 全绿；
  - 语义改写查询可召回同义 Vault 笔记并附准确路径/片段；全局热键可正常唤起迷你窗并转存主会话。

#### `REQ-024`：Git Worktree 并发隔离沙箱与 `ChatPage` / `ModelPage` 模块化拆解
- **优先级**：`P1` ｜ **所属 Phase**：`Phase 3` ｜ **前置依赖**：`REQ-010`, `REQ-020`
- **问题背景与代码依据**：`ChatPage.tsx`（7,530 行）与 `ModelPage.tsx`（4,443 行）耦合度过高严重拖累并发特性演进；同时多代理并发修改同一宿主工作区缺少独立 Git Worktree 隔离。
- **目标状态与改造规范**：
  1. **巨型页面域拆解**：将 `ChatPage.tsx` 按职责拆分为 `useChatSocket`、`useAgentRunner`、`useChatSearch`、`Composer`、`MessageList`、`ChatModals` 等独立模块（`ChatPage.tsx` 主壳降至 **≤ 800 行**）；将 `ModelPage.tsx` 拆分为 `ProviderList`、`RoutingPanel`、`ModelUsagePanel`、`ModelTracePanel`、`BackupPanel`（`ModelPage.tsx` 主壳降至 **≤ 1,000 行**）。
  2. **可选 Worktree 任务沙箱**：在 `desktop/file-fs.js` 与 `agent_task` 中提供「在独立 Git Worktree 中运行」开关（若目标目录为 Git 仓库），执行完成后在右侧或 `TurnUndoBar` 展示统一 Diff 并一键 Merge 回主分支或丢弃。
  3. **桌面端文档解析下沉（可选优化）**：桌面环境下将 `.docx/.xlsx/.pptx` 解析通过 IPC 下沉主进程 Node 执行，评估将 5.79 MB `officeparser.browser.slim` 从浏览器必需产物中剥离。
- **涉及文件**：`packages/web/src/components/ChatPage.tsx` 及新建 `components/chat/*`、`packages/web/src/components/ModelPage.tsx` 及新建 `components/model/*`、`packages/desktop/file-fs.js`。
- **验收标准与验证方式**：
  - `pnpm typecheck`、`pnpm build`、`pnpm --filter @heming/web test` 与 `pnpm eval:agent` 全绿；
  - `ChatPage.tsx` 主壳行数 **≤ 800 行**、`ModelPage.tsx` 主壳行数 **≤ 1,000 行**，且零行为回归。

#### `REQ-025`：统一服务端 Store 单一真相源与 `shared_files` 文件外置存储
- **优先级**：`P2` ｜ **所属 Phase**：`Phase 3` ｜ **前置依赖**：无
- **问题背景与代码依据**：`packages/server/src/store.ts`（1,863 行）与 `sqliteStore.ts`（2,380 行）长期双实现语义漂移；`db.ts:78-81` 与 `app.ts:2062-2091` 将 `shared_files` 的 `content_base64 TEXT` 直接存入 SQLite。
- **目标状态与改造规范**：
  1. 将 `@heming/server` 全部测试迁移至 `createSqliteStore(":memory:")`（`db.ts:20` 已支持内存 SQLite），废弃并移除冗余的 `store.ts`，彻底消除双端口径漂移。
  2. 将 `shared_files` 二进制荷载落盘至受路径夹逼保护的 `<dataDir>/blobs/` 目录（SQLite 仅保存哈希/元数据与相对 blob 键），兼容旧库 `content_base64` 惰性读取或一键迁移脚本。
- **涉及文件**：`packages/server/src/store.ts`、`packages/server/src/sqliteStore.ts`、`packages/server/src/db.ts`、`packages/server/src/app.ts`、`packages/server/src/*.test.ts`。
- **验收标准与验证方式**：
  - `pnpm --filter @heming/server test` 全部通过且测试均运行在真 SQLite 引擎上；
  - 上传共享文件后 SQLite 主库体积不随文件 Base64 等比膨胀。

#### `REQ-026`：「和鸣暖纸朱砂编辑部美学」跨包品牌统一、De-boxing 降框与自动化守卫升级
- **优先级**：`P2` ｜ **所属 Phase**：`Phase 3` ｜ **前置依赖**：`REQ-003`, `REQ-004`, `REQ-005`
- **问题背景与代码依据**：`packages/setup/renderer/styles.css` 拥有极佳的「米纸 `#f5f2ea` + 朱砂印 `#a63d2e` + 宋体」东方编辑部气质，而 `packages/web/src/index.css` 偏冷灰、`packages/infohub/infohub/ui/theme.py` 用 `#2f6fed` 通用蓝；`PluginsPage.tsx:561-717` 与 `SettingsPage.tsx:225-278` 存在框套框与宽屏右侧大面积空白；`WikiGraphView.tsx:38-44, 336-337` 违反去 AI 紫与 12px 下限；`designScales.test.ts` 未覆盖 `index.css`。
- **目标状态与改造规范**：
  1. **暖纸朱砂品牌 DNA 统一**：Web 浅色 `--subtle` 调为 `#f7f6f2`、`--panel` 调为 `#fbfaf7`，引入 `--seal: #a63d2e`（登录印章/关于页/`Wordmark` 印记点睛）与铜色 `--editorial-rule: #9a5a33` 协同；在 `HomePage` / `LoginPage` 主标题加入同源宋体衬线展示栈回落；同步更新 `packages/infohub/infohub/ui/theme.py` 淘汰 `#2f6fed` 通用蓝。
  2. **De-boxing 与宽屏布局升级**：`PluginsPage` 操作条与检索条去外框改用底部分割线；`SettingsPage` 在 `≥1200px` 视口改为「左栏分类索引 + 右栏表单」布局，并在「外观」补齐 `BootWave.tsx:37` 预留的「启动动画/启动音效（`BOOT_SOUND_KEY`）」可见开关。
  3. **图谱与守卫彻底收口**：替换 `WikiGraphView.tsx` 的 `#8b5cf6` 为 `--chart-1..4`，节点标签提升至 ≥12px 且字重 ≤600；将 `designScales.test.ts` 扩展扫描 `index.css`（消除 `.ui-table th` `text-[11px]` 与 `text-[13px]` 残留）。
- **涉及文件**：`packages/web/src/index.css`、`packages/infohub/infohub/ui/theme.py`、`PluginsPage.tsx`、`SettingsPage.tsx`、`HomePage.tsx`、`LoginPage.tsx`、`WikiGraphView.tsx`、`designScales.test.ts`。
- **验收标准与验证方式**：
  - `pnpm --filter @heming/web test src/lib/designScales.test.ts`、`pytest packages/infohub/tests` 与 `node scripts/design-audit.mjs`（light/dark 多分辨率）全部 0 违规；
  - 人工核查 Setup、Web 主端、InfoHub GUI 三端色彩语言与品牌印记和谐统一。
