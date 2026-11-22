# 05. 下游研发智能体派发提示词库与用户操作手册（R4）

> **调研基线**：`和鸣 (Heming)` 版本 `d.413.4.198.14` · Commit `20ea72d1` · 调研日期 `2026-11-22`  
> **关联文档**：[总览导航](./README.md) · [架构与性能分析](./01-architecture-and-performance.md) · [功能与竞品分析](./02-features-ux-and-market-benchmark.md) · [UI 与视觉审计](./03-ui-visual-design-audit.md) · [路线图与需求规格](./04-roadmap-and-requirements.md)

---

## 一、提示词覆盖对照表

为方便按阶段独立派发并避免上下文过载，将 `REQ-001` ~ `REQ-026` 拆分为 **6 套自包含工程提示词（Prompt A ~ Prompt F）**，完整覆盖原始调研方向 `R1`–`R4`：

| 提示词编号 | 对应 Phase | 涵盖需求 ID | 原始调研方向映射 | 建议派发顺序 |
|---|---|---|---|---|
| **Prompt A** | Phase 0 | `REQ-001` ~ `REQ-005` | R3（P0 暗色模式/视口溢出/类名修复/桌面标题栏联动） | 第 1 批（可与 B 并行，互不改相同文件优先或串行） |
| **Prompt B** | Phase 0 | `REQ-006` ~ `REQ-008` | R2（首跑引导闭环、离线免登录模式、无界循环熔断） | 第 2 批 |
| **Prompt C** | Phase 1 | `REQ-009` ~ `REQ-013` | R1（前端包体拆分、Memo 防卡顿、TTFT 去瀑布、E2E 批处理、后台节流） | 第 3 批 |
| **Prompt D** | Phase 1 | `REQ-014` ~ `REQ-016` | R1（去除 82MB Bun、Python MCP 裁剪、Go `magpie-core` 减重） | 第 4 批（可与 C 并行） |
| **Prompt E** | Phase 2 | `REQ-017` ~ `REQ-022` | R2 + R3（记忆管理 UI、迁出 localStorage、侧栏折叠、Artifacts、`@file`/分叉） | 第 5 批 |
| **Prompt F** | Phase 3 | `REQ-023` ~ `REQ-026` | R1 + R2 + R3（向量 RAG、随手问浮窗、Worktree 与大文件拆解、单源 SQLite、暖纸朱砂美学） | 第 6 批 |

---

## 二、完整工程提示词库（可直接复制粘贴发给研发智能体）

> 使用方法：整段复制对应 `Prompt X` 的代码块内容，发送给任意研发智能体（Claude Code / Cursor / Codex / Teamwork Agent）即可开始实施。

### Prompt A：Phase 0 — 视觉与暗色模式 P0 止血修复（`REQ-001` ~ `REQ-005`）

```markdown
你正在接手桌面智能体项目 `d:\Heming`（基线版本 `d.413.4.198.14`，commit `20ea72d1`）的 Phase 0 第一批 UI 止血任务。

## 一、必读上下文
1. 仔细阅读以下规划文档中对应的章节：
   - `d:\Heming\docs\planning\03-ui-visual-design-audit.md`（§一、§二 P0-1 ~ P0-5）
   - `d:\Heming\docs\planning\04-roadmap-and-requirements.md` 中的 `REQ-001` 至 `REQ-005`
2. 先读取待改文件当前内容再动手：
   - `packages/web/src/components/NotificationCenter.tsx` & `TopBar.tsx`
   - `packages/web/src/lib/markdown/highlight.ts` & `packages/web/src/components/MarkdownMessage.tsx` & `packages/web/src/components/knowledge/editorCodeMirror.ts`
   - `packages/web/src/index.css`、`packages/web/tailwind.config.js`、`packages/web/src/lib/theme.ts`、`packages/web/src/lib/designScales.test.ts`
   - `packages/web/src/components/ui/Field.tsx`
   - `packages/desktop/title-bar.js`、`packages/desktop/title-bar.test.js`、`packages/desktop/main.js`、`packages/desktop/preload.js`、`packages/desktop/splash-config.js`（`L59`）、`packages/desktop/splash.html`、`packages/desktop/package.json`、`packages/desktop/package-files.test.js`、`packages/web/src/components/WordmarkWrite.tsx`、`packages/web/src/components/BootWave.tsx`

## 二、明确任务（严格按 `REQ-001` ~ `REQ-005` 执行）
1. **REQ-001**：修正 `NotificationCenter.tsx:194` 浮层定位为向下右对齐弹出（`top-full right-0 z-40 mt-1.5 w-[320px] max-w-[calc(100vw-24px)]`），确保点击顶栏铃铛不飞出视口。
2. **REQ-002**：让 Shiki `highlight.ts` 支持 `github-light` / `github-dark` 随 `dataset.theme` 切换并将主题名加入 `highlightCache` key；让知识库 `editorCodeMirror.ts` 改用 `var(--heming-font-mono)` 与适配暗色的语义 `HighlightStyle`。
3. **REQ-003**：全仓排查替换 `bg-ink ... text-white` → `text-accent-on`，`bg-danger ... text-white` → `text-danger-on`（覆盖 `NotificationCenter`、`TeamBoardPage`、`WikiPanel`、`ChatPage:6181`）；统一 `Avatar` 并保证暗色 `--avatar-1..6` 与文字对比度 ≥ 4.5:1（覆盖 `model/Avatar.tsx`、`ModelTraceView.tsx`、`ModelUsageView.tsx`）。
4. **REQ-004**：替换所有失效类名与变量：`bg-subtle-1` → `bg-subtle`、`text-heming-accent` → `text-accent`、`--heming-warn` → `--warn`、`--heming-line-soft` → `--line-soft`；在 `index.css` 新增 `.ui-textarea` 修复 `TextAreaField` 被 `h-8` 压扁问题；把这些禁用误拼写加入 `designScales.test.ts` 静态守卫。
5. **REQ-005**：为桌面端 `title-bar.js` / `main.js`（及 `preload.js`）增加主题同步 IPC 更新 `setTitleBarOverlay` 与主窗/开屏窗 `backgroundColor`（同步修改 `packages/desktop/splash-config.js:59` 的 `backgroundColor` 并在 `title-bar.test.js:41-45` 同步更新颜色断言；若新增被 `main.js`/`preload.js` `require` 的 `.js` 模块须同步登记 `packages/desktop/package.json` `build.files` 以通过 `package-files.test.js`）；让 `splash.html`、`WordmarkWrite.tsx:96`、`BootWave.tsx:119` 响应暗色主题。

## 三、严禁破坏的红线
- 绝对禁止绕过或弱化 `packages/desktop/main.js` 的 `TRUSTED_CHANNELS` IPC 白名单、`contextIsolation: true`、`sandbox: true`。若新增主题同步 IPC，必须在白名单注册并做严格枚举校验（仅允许 `"light" | "dark" | "system"`）。
- 绝对禁止删除或跳过 `designScales.test.ts` 或 `scripts/design-audit.mjs` 的既有断言。
- 只修改与 `REQ-001`~`REQ-005` 直接相关的文件，不做无关重构。

## 四、完成后必跑验证命令与交付要求
在 `d:\Heming` 根目录依次执行并确认全部通过：
1. `pnpm typecheck`
2. `pnpm --filter @heming/web test`
3. `pnpm --filter @heming/desktop test`
4. `pnpm --filter @heming/web build`
5. `node scripts/design-audit.mjs --theme light --widths=1440x900,1024x768`
6. `node scripts/design-audit.mjs --theme dark --widths=1440x900,1024x768`
7. 检索确认零死类残留：`Get-ChildItem packages\web\src -Recurse -Include *.ts,*.tsx | Where-Object { $_.Name -notmatch '\.test\.' -and $_.FullName -notmatch '\\generated\\' } | Select-String -Pattern "bg-subtle-1|text-heming-accent|--heming-warn|--heming-line-soft"`（期望 0 条）。

交付时列出修改文件清单、每项测试命令的实测输出摘要及人工复核注意事项。
```

---

### Prompt B：Phase 0 — 首跑闭环、本地免登录与安全循环熔断（`REQ-006` ~ `REQ-008`）

```markdown
你正在接手桌面智能体项目 `d:\Heming`（基线版本 `d.413.4.198.14`）的 Phase 0 第二批产品闭环与安全熔断任务。

## 一、必读上下文
1. 阅读以下规划章节：
   - `d:\Heming\docs\planning\02-features-ux-and-market-benchmark.md`（§二 缺陷 A、B、E）
   - `d:\Heming\docs\planning\03-ui-visual-design-audit.md`（§三 P1-1、P1-2）
   - `d:\Heming\docs\planning\04-roadmap-and-requirements.md` 中的 `REQ-006` 至 `REQ-008`
2. 提前读取核心源文件：
   - `packages/web/src/components/TopBar.tsx`、`SidebarNav.tsx`、`HomePage.tsx`（`L77-137`）、`AssistantPage.tsx`、`ux/ChatEmptyState.tsx`、`assistant/ConversationRail.tsx`
   - `packages/web/src/lib/onboarding.ts` & `packages/web/src/components/ux/OnboardingCard.tsx`
   - `packages/web/src/App.tsx`、`packages/web/src/components/LoginPage.tsx`、`packages/web/src/store/auth.ts`、`packages/web/src/store/chat.ts`（`L718-795`）
   - `packages/desktop/main.js`（确认桌面端不内置也不拉起 `@heming/server`）
   - `packages/web/src/lib/agentStream.ts`、`packages/web/src/components/ChatPage.tsx`（`L4369-4467, 5380-5393`）、`packages/web/src/components/RoundLimitHint.tsx`

## 二、明确任务（严格按 `REQ-006` ~ `REQ-008` 执行）
1. **REQ-006**：
   - 让 `TopBar` 的 `<Wordmark>` 成为 `.app-no-drag` 可点击按钮返回主页（或恢复侧栏主页入口），并消除 `TopBar`（`bg-surface`）与 `title-bar.js`/`ConversationRail` 的 `#fafafa` 表面色差。
   - 改造 `AssistantPage` 未选中会话空态：直接渲染 `ChatEmptyState` 与就地可用输入栏（发送首句时自动在默认/当前工作区创建会话）；移除 `ConversationRail` 空态重复的第二颗主按钮。
   - 同步修正 `onboarding.ts` 与 `OnboardingCard.tsx` 中所有指向已删「智能体页/任务页/`settings`」的文案与路由，并更新 `onboarding.test.ts`。
2. **REQ-007**：
   - 在 `LoginPage.tsx`、`store/auth.ts` 与 `AppShell`（`App.tsx:528-557`）增加桌面端「离线使用本地工作台（无需账号）」模式（`LocalGuestUser`）。注意 `@heming/desktop`（`packages/desktop/main.js`）**不内置也不拉起 `@heming/server`**，因此本地模式下必须同时改造：
     - `packages/web/src/store/chat.ts`：旁路全部 `/api/*`（`fetchWorkspaces`、`fetchConversations`、`createAgentConversation`、`fetchMessages` 等），改用 **Phase 0 轻量化本机存储**（如命名空间 `localStorage` `heming.localGuest.*` 或桌面文件桥 IPC）读写本地工作区、会话与消息，**切勿超前依赖 Phase 2 `REQ-018` 的 `idb.ts`**（待 Phase 2 统一迁入 `idb.ts`）；
     - `packages/web/src/components/ChatPage.tsx`：本地模式下旁路 `connectWs` 与 HTTP/WS 消息持久化（`wsHandleRef.current` 检查与 `sealAndSend` 服务端上行），改为本地落盘后直接驱动本地模型流式生成；
     - `packages/web/src/components/HomePage.tsx`：本地模式下跳过 `/api/health` 与 `/api/team` 请求及阻塞性网络报错，改为展示「本地单机模式」；对需要云端团队后端的页签/同步按钮明确提示「需登录团队账号」并安全禁用，绝不破坏既有服务端登录态与 E2E `hasSubtle()` fail-closed 原则。
3. **REQ-008**：
   - 在 `agentStream.ts:1448` 恢复可配置的默认最大安全轮次上限（如 `DEFAULT_MAX_ROUNDS = 40`）与连续 `K = 5` 轮全部工具报错熔断器；触发时正确置位 `maxRoundsHit` 激活 `ChatPage.tsx:7003` 的 `<RoundLimitHint>`（支持用户点击「继续运行」），并同步覆盖 `@heming/cli` 与 `evals/runner` 单测。

## 三、严禁破坏的红线
- 严禁修改 E2E 加密 fail-closed 逻辑（绝不能在没有 `crypto.subtle` 时降级明文同步到服务端）。
- 严禁削弱 `ToolApprovalModal` / `safetyScope.ts` 的 HITL 安全确认规则。

## 四、完成后必跑验证命令与交付要求
1. `pnpm typecheck`
2. `pnpm --filter @heming/web test`
3. `pnpm --filter @heming/cli test`
4. `pnpm eval:agent`
5. `pnpm build`
补充单测覆盖：① 离线本地模式登录绕过与边界提示；② 无限失败工具调用在达到上限后自动熔断并触发 `maxRoundsHit`；③ `onboarding` 目标页面全部为现行有效页面。
```

---

### Prompt C：Phase 1 — 前端产物拆分与对话热路径性能跃迁（`REQ-009` ~ `REQ-013`）

```markdown
你正在接手桌面智能体项目 `d:\Heming`（基线版本 `d.413.4.198.14`）的 Phase 1 前端轻量化与运行时性能优化任务。

## 一、必读上下文
1. 阅读 `d:\Heming\docs\planning\01-architecture-and-performance.md`（§二 2.2、§三 瓶颈 1–4、§四 P0）与 `d:\Heming\docs\planning\04-roadmap-and-requirements.md` 中的 `REQ-009` ~ `REQ-013`。
2. 读取关键源文件：
   - `scripts/build-changelog.mjs`、`scripts/changelog-parser.mjs`、`packages/web/src/lib/changelog.ts`、`packages/web/src/generated/changelog.ts`、`packages/web/src/generated/releaseNotes.ts`、`packages/web/src/components/SettingsPage.tsx`、`packages/web/vite.config.ts`
   - 变更日志兼容契约测试：`packages/desktop/changelog-sync.test.js`、`packages/web/src/lib/changelog.test.ts`、`packages/web/src/components/SettingsPage.test.tsx`、`packages/web/src/components/HomePage.test.tsx`
   - `packages/web/src/components/ChatPage.tsx`（重点 L3030-3390, L6390-6585）、`packages/web/src/lib/agentRuntime/regenerate.ts`
   - `packages/web/src/store/chat.ts`、`packages/server/src/app.ts`（L2000-2020）、`packages/server/src/sqliteStore.ts`（L820-845）
   - `packages/web/src/lib/agentStream.ts`（L1220-1270）、`packages/web/src/lib/e2eSession.ts`（L840-1045）
   - `packages/desktop/main.js`（L770-800）、`packages/desktop/window-state.js`、`packages/desktop/window-state.test.js`、`packages/desktop/splash-config.js`、`packages/desktop/splash-lifecycle.js`、`packages/web/src/components/BootWave.tsx`

## 二、明确任务（严格按 `REQ-009` ~ `REQ-013` 执行）
1. **REQ-009**：保留 `packages/desktop/changelog-sync.test.js` 同步契约（不要擅自删改或用纯 `.json` 取代 `generated/changelog.ts` 导致该守卫失败），将 `HomePage`/`SettingsPage` 首屏所需的轻量摘要（`latestUserUpdates`/当前版本）保持同步导出，而把全量历史 `packages/web/src/generated/changelog.ts` + `packages/web/src/generated/releaseNotes.ts` 改为仅在打开「关于 → 更新日志」时动态 `import()`，并同步更新 `changelog.test.ts`、`SettingsPage.test.tsx`、`HomePage.test.tsx`（必要时含 `changelog-sync.test.js`）；在 `vite.config.ts` 过滤 KaTeX `.ttf`/`.woff` 仅保留 `.woff2`。
2. **REQ-010**：在 `regenerate.ts` 新增 `O(N)` 的 `buildRegeneratePlanMap(messages)`；在 `ChatPage.tsx` 用 `useMemo` 预计算映射，抽出 `React.memo` 化的 `packages/web/src/components/chat/MessageRow.tsx`，并对 `extractCharts`/`stripChartFences` 做行级 `useMemo`，彻底隔离输入 `draft` 导致的全局重渲染。
3. **REQ-011**：服务端 `GET /api/conversations/:id/messages` 暴露可选 `?limit=N&before=<cursor>` 分页参数（不传时向后兼容全量）；`store/chat.ts` 支持 `silent: true` 增量加载且 `ChatPage` `startRun` 优先复用内存滑窗；为 `fetchMyTeamTasks` / `fetchMyTeamBriefs` 加 45s 内存 SWR 缓存，不阻塞首字发信。
4. **REQ-012**：在 `e2eSession.ts` 缓存已导入的 `LoadedIdentity`（3 把 `CryptoKey`）；在 `agentStream.ts` 增加流式 `agent_chunk` 上行合并缓冲（每 75ms 或 ≥64 字符 flush 一次，本地 `onLocalDelta` 仍逐帧刷新）；`kind === "chunk"` 跳过每片 DPAPI `flushChains()`，仅在轮换（`ROTATE_N` 提高至 500）、`agent_finish` 或错误时强制 DPAPI 落盘。
5. **REQ-013**：在 `splash-lifecycle` 结束时恢复 `win.webContents.setBackgroundThrottling(true)`；基于现有 `packages/desktop/window-state.js` 与 `window-state.test.js` 扩展持久化 `isMaximized` 状态（仅首次无状态文件时最大化）；缩短非首次启动开屏时长并支持点击/按键即时跳过。

## 三、严禁破坏的红线
- 服务端 `sqliteStore.ts` 与过渡期 `store.ts` 行为必须保持严格一致，确保 `@heming/server` 全量测试通过。
- E2E 加密严禁降级为明文，`agent_finish` 终态及链轮换的 `flushChains()` 必须保证原子可靠落盘；跨窗分片解密顺序不得错乱。
- 不要在未拆分 `ChatPage` 整页（那是 `REQ-024`）的情况下做大面积无关搬迁，仅抽出 `MessageRow.tsx` 保持最小改动。

## 四、完成后必跑验证命令与交付要求
1. `pnpm typecheck`
2. `pnpm --filter @heming/shared test`
3. `pnpm --filter @heming/server test`
4. `pnpm --filter @heming/web test`
5. `pnpm --filter @heming/desktop test`
6. `pnpm eval:agent`
7. `pnpm --filter @heming/web build` 后运行体积检查并汇报对比数据：
   `Get-ChildItem packages\web\dist\assets -File | Sort-Object Length -Descending | Select-Object -First 20 Name, @{N='KB';E={[math]::Round($_.Length/1KB,1)}}`
   （验证 `SettingsPage-*.js` ≤ 200 KB、KaTeX 字体仅剩 `.woff2`）。
```

---

### Prompt D：Phase 1 — 桌面安装包五运行时裁剪与瘦身（`REQ-014` ~ `REQ-016`）

```markdown
你正在接手桌面智能体项目 `d:\Heming`（基线版本 `d.413.4.198.14`）的 Phase 1 桌面安装包轻量化专项任务（目标：安装包 263.44 MB → ≤150 MB，解压目录 854.40 MB → ≤450 MB）。

## 一、必读上下文
1. 阅读 `d:\Heming\docs\planning\01-architecture-and-performance.md`（§二 2.1）与 `d:\Heming\docs\planning\04-roadmap-and-requirements.md` 中的 `REQ-014` ~ `REQ-016`。
2. 提前读取核心源文件（构建、运行时与守卫测试）：
   - `scripts/build-magpie-domestic.mjs`、`packages/desktop/magpie-domestic.js`、`packages/desktop/magpie-domestic.test.js`、`vendor/magpie-core/internal/plugin/bun.go`
   - `scripts/build-mcp-runtime.mjs`、`packages/desktop/runtime-requirements.txt`、`packages/desktop/bundled-runtime.js`（`L112-133`）、`packages/desktop/bundled-runtime.test.js`、`packages/desktop/package.json`、`packages/desktop/package-files.test.js`
   - `scripts/build-magpie-core.mjs`、`vendor/magpie-core/go.mod`、`packages/desktop/smoke.js`（`L62-66`）

## 二、明确任务（严格按 `REQ-014` ~ `REQ-016` 执行）
1. **REQ-014（去除 82.11 MB `magpie-bun.exe`）**：
   - 检查 `packages/desktop/resources/magpie-domestic` 中 6 个国产认证 `.mjs` 插件及 Go 侧 `vendor/magpie-core/internal/plugin/bun.go` 对 `MAGPIE_BUN` CLI 参数与 `magpie-bun*` 进程名的假定；优先改用 Electron 内置 Node 24（`ELECTRON_RUN_AS_NODE=1`）运行并适配 Go/JS 宿主调用链以彻底去除 `magpie-bun.exe`；若个别插件存在不可替代的 Bun API 依赖，则将 `bun.exe` 移出基础安装包，改为首次启用国产通道时按需下载 + SHA256 校验到 `<userData>/bin`（同步更新 `magpie-domestic.test.js` 与 `package-files.test.js`）。
2. **REQ-015（裁剪 387.46 MB Python MCP 运行时）**：
   - **现状提示**：`packages/desktop/bundled-runtime.js:112-133` 已在构建期通过 `PLAYWRIGHT_NODEJS_PATH` 对 `playwright` 与 `patchright` 共用的 `89.2 MB node.exe` 完成了字节去重（勿重复排查 `node.exe`）。
   - 在 `build-mcp-runtime.mjs` 后处理步骤清除 `pip`、`setuptools`、`posthog`（遥测库）、`__pycache__`、`tests/`、`*.pdb`/`*.lib` 及非 Windows 二进制；
   - 将常驻的 `playwright`（104.76 MB）/ `patchright`（17.21 MB）重型浏览器抓取组件及 `runtime/bin` 中的 `uv.exe`/`uvx.exe`（49.05 MB）转为首次安装第三方 PyPI 插件或首次深度浏览器抓取时按需拉取（同步更新 `bundled-runtime.test.js`），确保 `windows_mcp` 核心功能开箱可用且 `runtime/` 总大小 ≤ 140 MB。
3. **REQ-016（裁剪 69.34 MB `magpie-core.exe`）**：
   - 在 `vendor/magpie-core` 使用 `go list -deps` / `go tool nm` 排查 `-tags nogui` 下仍被链接的 GUI/TUI/Wails/内置字体大包，用 build tag 隔离后重新编译（目标 ≤ 35 MB，如受核心依赖限制需输出精确符号占用分布表）。

## 三、严禁破坏的红线
- 不得破坏 `windows_mcp` 开箱即用能力与 MCP `shell: false` 安全启动机制。
- 不得破坏 `magpie-proxy.js` 的 Origin/Referer 剥离、CORS 白名单及多候选路由健康检查。
- 按需下载逻辑必须有 SHA256 或版本校验、超时控制、明确的用户进度提示及失败可重试兜底。

## 四、完成后必跑验证命令与交付要求
1. `pnpm --filter @heming/desktop test`
2. `pnpm --filter @heming/desktop build:web`（构建 `packages/desktop/web-dist`，避免 `smoke.js:66` 跳过整页检查）
3. `pnpm smoke:desktop`（Windows 下必须 13 项 IPC 断言全通过且 `skipped === 0`）
4. 运行体积复测脚本并贴出优化前后实测对比表：
   `Get-ChildItem d:\Heming\packages\desktop\runtime, d:\Heming\packages\desktop\resources -Directory | ForEach-Object { $s = (Get-ChildItem $_.FullName -Recurse -File | Measure-Object Length -Sum).Sum; "$($_.FullName): $([math]::Round($s/1MB,2)) MB" }`
```

---

### Prompt E：Phase 2 — 现代智能体标杆补齐与窄窗布局重构（`REQ-017` ~ `REQ-022`）

```markdown
你正在接手桌面智能体项目 `d:\Heming` 的 Phase 2 体验跃迁任务，全面补齐对比 Claude Desktop / Cursor / Windsurf / Cherry Studio 的核心交互差距。

## 一、必读上下文
1. 阅读 `d:\Heming\docs\planning\02-features-ux-and-market-benchmark.md`、`03-ui-visual-design-audit.md`（§三 P1-3、P1-4）及 `04-roadmap-and-requirements.md` 中的 `REQ-017` ~ `REQ-022`。
2. 提前读取核心文件：
   - 存储与记忆：`packages/web/src/lib/memory/storage.ts`、`lib/fileEdit/rewindCheckpoints.ts`、`store/chat.ts`、`store/tokenUsage.ts`、`lib/rollout/log.ts`、`lib/storageUsage.ts`、`components/StorageUsageCard.tsx`、`components/chat/ContextView.tsx`
   - 布局与知识库：`store/ui.ts`、`components/assistant/ConversationRail.tsx`、`components/knowledge/KnowledgePage.tsx`
   - 对话与工具：`components/ChatPage.tsx`、`MarkdownMessage.tsx`、`ProgressPanel.tsx`、`FileRefPicker.tsx`、`lib/fileEdit/fileRefs.ts`、`lib/agentRuntime/regenerate.ts`、`lib/agentRuntime/coreTools.ts`、`lib/agentRuntime/runtimePrompt.ts`、`lib/agentStream.ts`
   - 细节收口：`components/skills/SkillHubPanel.tsx`、`CommandPalette.tsx`、`SlashCommandMenu.tsx`、`ContextSettingsCard.tsx`、`components/icons.tsx`

## 二、明确任务（严格按 `REQ-017` ~ `REQ-022` 执行）
1. **REQ-018（必须优先于或配合 REQ-017 完成）**：新建异步存储层 `packages/web/src/lib/localStore/idb.ts`（IndexedDB），将三层记忆、`/rewind` 检查点、`transcript`、`msgCache`、`tokenUsage`、`rollout` 迁出 5MB `localStorage`（附带首次启动无损迁移旧数据逻辑），更新 `StorageUsageCard.tsx` 真实展示与清理入口。
2. **REQ-017**：在 `SettingsPage` 子页或会话抽屉恢复可视化「记忆管理」面板（查看、搜索、新增、编辑、置顶、删除情景/语义记忆），并在 `ContextView.tsx` 召回条目旁提供直达编辑/遗忘入口。
3. **REQ-019**：为全局侧栏增加可折叠态（`Ctrl+B` + 顶栏开关）；精简 `KnowledgePage` 页头 `actions` 进 `⋯` 更多菜单；在 `< 1280px` 视口自动抽屉化 `BacklinkPane` 并在无文件时隐藏空右栏，保障 `1024×768` 下中栏编辑区宽度 ≥ 420px。
4. **REQ-020**：新建右侧共享宿主的 `ArtifactPreviewPanel.tsx`，支持 `html`/`svg`/`mermaid`/`jsx` 单文件与表格实时预览与导出；HTML/JS 预览**强制使用 `<iframe sandbox="allow-scripts">`（严禁 `allow-same-origin`）** 防止 XSS/IPC 越权；同步对齐 `README.md:21` 与菜单导出文案。
5. **REQ-021**：清理 `ChatPage.tsx:4572` 废弃注释，实现 `@` 触发的工作区文件与 Vault 笔记内联自动补全；为用户提供消息「编辑重发」与非破坏性「对话分叉（Branching）」切换器。
6. **REQ-022**：将 `runtimePrompt.ts:27` `MAX_LISTED_TOOLS` 提高至 ≥ 24 且内置核心工具常驻；修复调高分隔条键盘支持与可见度、`Ctrl+F` `Esc` 避让上层模态框、替换底部 Unicode 符号为 `icons.tsx` 线性 SVG；`SkillHubPanel` 迁移至 `ui/Dialog.tsx`；补全 <32px 隐藏按钮的 `.ui-hit`；修复 `ContextSettingsCard.tsx:43` 绑定当前会话模型。

## 三、严禁破坏的红线
- Artifact 预览 iframe 绝对禁止赋予 `allow-same-origin` 或任何 Electron preload/IPC 访问权。
- 旧版 `localStorage` 数据迁移必须幂等、异常兜底不丢用户历史记忆。
- 所有新增交互控件必须通过 `designScales.test.ts` 与 `design-audit.mjs`（≥32px 命中区、字号 ≥12px、对比度 ≥4.5:1）。

## 四、完成后必跑验证命令与交付要求
1. `pnpm typecheck`
2. `pnpm --filter @heming/web test`
3. `pnpm eval:agent`
4. `pnpm --filter @heming/web build`
5. `node scripts/design-audit.mjs --theme light --widths=1440x900,1024x768`
6. `node scripts/design-audit.mjs --theme dark --widths=1440x900,1024x768`
```

---

### Prompt F：Phase 3 — 架构深度治理、本地 RAG/Worktree 与品牌美学统一（`REQ-023` ~ `REQ-026`）

```markdown
你正在接手桌面智能体项目 `d:\Heming` 的 Phase 3 长期架构治理与跨端品牌美学统一任务。

## 一、必读上下文
1. 阅读全套规划文档中 Phase 3 部分：
   - `d:\Heming\docs\planning\01-architecture-and-performance.md`（§四 P2）
   - `d:\Heming\docs\planning\02-features-ux-and-market-benchmark.md`（§二 缺陷 I、J、L）
   - `d:\Heming\docs\planning\03-ui-visual-design-audit.md`（§四 P2 美学统一与降框）
   - `d:\Heming\docs\planning\04-roadmap-and-requirements.md` 中的 `REQ-023` ~ `REQ-026`
2. 提前读取核心源文件：
   - 本地 RAG 与随手问（`REQ-023`）：`packages/web/src/lib/vault/search.ts`、`packages/web/src/lib/docs/parse.ts`、`packages/desktop/main.js`、`packages/desktop/preload.js`、`packages/web/src/components/SettingsPage.tsx`
   - 拆解与 Worktree（`REQ-024`）：`packages/web/src/components/ChatPage.tsx`、`packages/web/src/components/ModelPage.tsx`、`packages/desktop/file-fs.js`
   - 单源 SQLite 与 blobs（`REQ-025`）：`packages/server/src/store.ts`、`packages/server/src/sqliteStore.ts`、`packages/server/src/db.ts`、`packages/server/src/app.ts`
   - 跨包美学与守卫（`REQ-026`）：`packages/web/src/index.css`、`packages/setup/renderer/styles.css`、`packages/infohub/infohub/ui/theme.py`、`packages/web/src/components/PluginsPage.tsx`、`packages/web/src/components/HomePage.tsx`、`packages/web/src/components/LoginPage.tsx`、`packages/web/src/components/BootWave.tsx`、`packages/web/src/components/WikiGraphView.tsx`、`packages/web/src/lib/designScales.test.ts`

## 二、明确任务（严格按 `REQ-023` ~ `REQ-026` 执行）
1. **REQ-023（本地向量 RAG + 全局随手问）**：
   - 为 `lib/vault/search.ts` 与长文档解析（`lib/docs/parse.ts`）补充切片 + 本地/模型 Embedding 混合检索（RRF 融合排序 + 页码/行号引用）；
   - 在 `packages/desktop/main.js` 注册可配置全局热键（默认 `Alt+Space`）唤起独立 Quick Ask 迷你浮窗，支持问答后一键转入主会话历史。
2. **REQ-024（Worktree 沙箱与超大组件拆解）**：
   - 按域拆解 `ChatPage.tsx`（7,530 行 → 主壳 **≤ 800 行**，拆分 Socket/Runner/Search/Composer/MessageList/Modals）与 `ModelPage.tsx`（4,443 行 → 主壳 **≤ 1,000 行**）；
   - 为 `agent_task` / `desktop/file-fs.js` 增加可选 Git Worktree 并发隔离执行模式及完成后统一 Diff 合并/丢弃；评估桌面端文档解析下沉主进程 Node，剥离前端 5.79 MB `officeparser.browser.slim`。
3. **REQ-025（服务端 SQLite 单一真相源）**：
   - 将 `@heming/server` 全量单测迁移至 `createSqliteStore(":memory:")`，废弃并删除 `packages/server/src/store.ts`（1,863 行）消除双实现漂移；
   - 将 `shared_files` 二进制大荷载迁移至受路径夹逼保护的 `<dataDir>/blobs/` 文件系统存储（兼容旧 `content_base64` 数据惰性读取）。
4. **REQ-026（「和鸣暖纸朱砂编辑部美学」跨包统一与 De-boxing）**：
   - 将 Web 浅色表面微调为克制暖纸阶（`--subtle: #f7f6f2`、`--panel: #fbfaf7`），引入朱砂印章点睛 `--seal: #a63d2e` 协同 `--editorial-rule: #9a5a33`，并在 `HomePage`/`LoginPage` 引入同源宋体衬线展示字回落；
   - 同步改造 `packages/infohub/infohub/ui/theme.py` 淘汰通用 `#2f6fed` 蓝；
   - 优化 `PluginsPage` 去框套框、`SettingsPage` 宽屏（≥1200px）双栏目录结构及在外观页补齐 `BootWave.tsx:37` 预留的 `BOOT_SOUND_KEY` 启动动画/音效开关；
   - 清理 `WikiGraphView.tsx:38-44, 336-337` 的 `#8b5cf6` AI 紫与 `9.5px`/`700` 字号，将 `designScales.test.ts` 扩展覆盖 `index.css`。

## 三、严禁破坏的红线
- Quick Ask 迷你窗必须遵守主窗同级安全沙箱（`contextIsolation: true, sandbox: true`）与 `TRUSTED_CHANNELS` 白名单。
- 拆解 `ChatPage` 与 `ModelPage` 时严禁改变任何 E2E 加密契约、WS 事件协议与 HITL 审批流语义。
- 服务端 blobs 存储必须做严格路径规范化与目录逃逸检查，禁止任意文件读写。

## 四、完成后必跑验证命令与交付要求
1. `pnpm typecheck`
2. `pnpm test`（全仓含 `@heming/shared` / `server` / `web` / `cli` / `desktop`）
3. `pytest packages/infohub/tests`（或进入 `packages/infohub` 运行 `python -m pytest` 验证 `ui/theme.py` 改动）
4. `pnpm plugin:check`
5. `pnpm eval:agent`
6. `pnpm --filter @heming/desktop build:web && pnpm smoke:desktop`（Windows 下确认 `skipped === 0` 且 13 项断言全通过）
7. `node scripts/design-audit.mjs --theme light --widths=1440x900,1280x800,1024x768`
8. `node scripts/design-audit.mjs --theme dark --widths=1440x900,1280x800,1024x768`
```

---

## 三、用户后续操作手册（Human Operator Guide）

### 3.1 推荐推进节奏与阶段门禁

建议您按 **「1 个 Prompt = 1 个独立 Git 分支 + 1 轮门禁验收」** 的节奏逐步推进，避免一次性改动面过大导致难以定位回归：

1. **派发前检查**：在派发某个 `Prompt X` 前，确认本地工作区干净（`git status`），并指明以 `d:\Heming\docs\planning\` 下的对应文档为准。
2. **并行策略建议**：
   - 第 1 阶段可先串行完成 **Prompt A → Prompt B**（两者都会轻触 `TopBar.tsx` 与 `ChatPage.tsx`），稳住主界面、暗色可读性与新手首跑闭环；
   - 第 2 阶段可 **并行派发 Prompt C 与 Prompt D**（Prompt C 主要改 `web`/`server` 性能，Prompt D 主要改 `scripts/`、`desktop/runtime`、`vendor/magpie-core` 构建瘦身，文件冲突极低）；
   - 第 3 阶段串行推进 **Prompt E → Prompt F**（确保先完成 `localStorage` 迁移、Artifacts 与 `@file` 再做 `ChatPage` 大拆解与跨包视觉统一）。
3. **每轮验收门禁**：智能体回报完成后，在合并分支前务必亲眼核对下面 3.2 节的验证命令输出是否为全绿（0 失败），建议抽检截图或真机打开 Desktop 客户端试跑 1 次。

### 3.2 常用验证与度量命令速查（在 `d:\Heming` 执行）

```powershell
# 1. 全仓类型检查与完整构建
pnpm typecheck
pnpm build

# 2. 分包单元测试（按改动范围单跑或全跑）
pnpm --filter @heming/shared test
pnpm --filter @heming/web test
pnpm --filter @heming/server test
pnpm --filter @heming/cli test
pnpm --filter @heming/desktop test

# 3. Agent 确定性评测、插件规范检查、InfoHub Python 测试与真机桌面冒烟（Windows）
pnpm eval:agent
pnpm plugin:check
pytest packages/infohub/tests
pnpm --filter @heming/desktop build:web   # 若需 0-skip 全页检查，先构建 web-dist
pnpm smoke:desktop

# 4. 设计刻度守卫与双主题多分辨率视觉无障碍审计
pnpm --filter @heming/web test src/lib/designScales.test.ts
node scripts/design-audit.mjs --theme light --widths=1440x900,1280x800,1024x768
node scripts/design-audit.mjs --theme dark --widths=1440x900,1280x800,1024x768

# 5. 前端产物与桌面端体积复测（对比 Phase 1 轻量化成果）
Get-ChildItem d:\Heming\packages\web\dist\assets -File | Sort-Object Length -Descending | Select-Object -First 20 Name, @{N='KB';E={[math]::Round($_.Length/1KB,1)}}
Get-ChildItem d:\Heming\packages\desktop\runtime, d:\Heming\packages\desktop\resources -Directory | ForEach-Object { $s = (Get-ChildItem $_.FullName -Recurse -File | Measure-Object Length -Sum).Sum; "$($_.FullName): $([math]::Round($s/1MB,2)) MB" }
```

### 3.3 需要您人工拍板的 4 个关键产品决策点

在执行部分高影响需求前，建议您结合产品路线先做一次确认（若无特殊偏好，提示词中已设定好最稳妥的默认方案）：

1. **本地免登录模式的产品开放边界（关联 `REQ-007`）**：
   - 当前版本完全禁止无账号试用（`LoginPage.tsx:8, 140`）。请确认：是否允许个人桌面用户在未连接团队服务端时，以「本地工作台」形态零注册直连自有模型 Key / 本地 Ollama，同时将团队看板与跨端同步保留为「登录后解锁」？
2. **浏览器抓取双驱动取舍（关联 `REQ-015`）**：
   - 目前桌面安装包同时内置 `playwright`（104.76 MB）与 `patchright`（17.21 MB）。请确认：是否同意将重型浏览器驱动移出默认基础安装包，改在用户首次使用「深度网页抓取」或安装相关插件时自动按需下载？
3. **`magpie-bun.exe`（82.11 MB）的替换方案（关联 `REQ-014`）**：
   - 方案 A（彻底改用 Electron 内置 Node 24 执行 6 个国产认证 `.mjs` 插件，零下载、净减 82 MB）与方案 B（保留 Bun 语义兼容但改为首次启用国产免密通道时后台按需下载）之间，建议优先选方案 A；若需绝对兼容上游脚本零改动，可选方案 B。
4. **「和鸣暖纸朱砂编辑部美学」审美定稿（关联 `REQ-026`）**：
   - 提案将 `packages/setup` 广受好评的暖纸底（`#f7f6f2` 微调）+ 朱砂印（`#a63d2e`）延展至 Web 主端与 InfoHub GUI，并与铜色 `--editorial-rule`（`#9a5a33`）协同。建议在实施 `Prompt F` 前，先让设计师/智能体出一版浅/深色局部 Token 预览截图供您拍板。
