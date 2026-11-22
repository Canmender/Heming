# 01. 代码能力、架构拓扑与轻量化/高性能改进评估（R1）

> **调研基线**：`和鸣 (Heming)` 版本 `d.413.4.198.14` · Commit `20ea72d1` · 调研日期 `2026-11-22`  
> **关联文档**：[总览导航](./README.md) · [功能与竞品分析](./02-features-ux-and-market-benchmark.md) · [UI 与视觉审计](./03-ui-visual-design-audit.md) · [路线图与需求规格](./04-roadmap-and-requirements.md) · [智能体提示词与操作手册](./05-agent-prompts-and-handoff-guide.md)

---

## 一、全仓模块拓扑与代码能力实测

和鸣是一个采用 pnpm monorepo 组织的复合型桌面智能体平台，以 **Electron + React 19 + Node/SQLite + Go (`magpie-core`) + Python (`MCP/InfoHub`)** 五层协同运行。

### 1.1 工作区结构与模块规模（排除 `node_modules` / `dist` / `release` / `.test.*`）

| 包 / 目录 | 核心技术栈 | 文件数 | 源码规模 (LOC) | 职责与核心入口依据 |
|---|---|---|---|---|
| `packages/web/src` | React 19.3.1, Vite 8.3.5, Tailwind CSS 4.3.3, Zustand 5.0.16, Zod 4.6.7, CodeMirror 6, Shiki 4.6, KaTeX 0.19, `pdfjs-dist` 6.5.438, `officeparser` ~8.4.1 | 558 | 158,797 | Web/桌面渲染进程主界面、Agent 运行时编排内核、E2E 加密、Vault、插件商店 (`packages/web/package.json:11-46`) |
| `packages/desktop` | Electron 45.2.1, `electron-builder` 26.18.0, `electron-updater` 6.8.11 (CommonJS) | 53 | 20,177 | 原生壳、Preload 安全桥、IPC 路由、本地命令/文件沙箱、插件宿主、桌宠与 Python 运行时调度 (`packages/desktop/package.json:17-23`) |
| `packages/infohub` | Python >=3.11, `PySide6-Essentials`, `wechatauto-replica`, `sherpa-onnx`, `Pillow` | 46 | 13,807 | 本地 QQ/微信采集、语音转写与独立信息中枢桌面 GUI (`packages/infohub/pyproject.toml:1-21`) |
| `services/agent-pipeline` | Python >=3.11, LangGraph, FastAPI, Prometheus | 75 | 10,282 | 独立部署的多智能体后端服务（不随桌面安装包分发，`packages/web/src/lib/pipeline/client.ts:1-11`、`services/agent-pipeline/pyproject.toml:1-40`） |
| `packages/server/src` | Express 5.0, `ws` 8.18, Node 24 原生 `node:sqlite` | 19 | 9,814 | 账号、会话、端到端密文存储、WebSocket 广播、团队看板与共享文件接口 (`packages/server/package.json:12-17`、`db.ts:10`) |
| `packages/cli/src` | TypeScript (`tsx`), 零独立第三方依赖 | 23 | 7,614 | 无头 CLI 与 MCP Server，直接复用 `packages/web/src/lib/*` 编排内核 (`packages/cli/package.json:1-19`、`run.ts:1-49`) |
| `packages/shared/src` | TypeScript, Zod | 11 | 3,750 | 前后端与插件共享的 Schema、类型及插件清单契约 (`packages/shared/package.json:1-21`) |
| `packages/setup` | Electron 自绘安装器 (JS + 原生 HTML/CSS) | 18 | 3,399 | 900×620 无边框安装器前端与释放逻辑 (`packages/setup/package.json:1-62`) |
| `vendor/magpie-core` | Go 1.26.8 (裁剪自 upstream `0.1.3246`, MIT) | — | — | 编译为 `-tags nogui -trimpath -ldflags "-s -w"` 的本地多模型网关二进制 `magpie-core.exe` (`scripts/build-magpie-core.mjs:110-124`) |

- **根配置基线**：`d:\Heming\package.json:1-37`（`hemingVersion: "d.413.4.198.14"`，要求 `node >= 24`）、`d:\Heming\pnpm-workspace.yaml:1-3`、`d:\Heming\tsconfig.base.json:1-13`（统一 `ES2022` / `ESNext` / `Bundler` / `strict: true`）。

### 1.2 CI 门禁与工程验证基线

根据 `d:\Heming\.github\workflows\verify.yml:1-149` 与 `packages/web/src/generated/changelog.ts:22-23`：
- **L2 确定性 CI 门禁（Ubuntu Runner）**：依次执行 `pnpm typecheck`、`@heming/web`（`maxWorkers: 8`，`packages/web/vite.config.ts:56`）、`@heming/server`（`packages/server/scripts/test-each.mjs` 逐文件进程隔离运行，规避 Windows Node 原生 SQLite 崩溃 `0xC0000409`，见 `docs/HANDOFF.md:29`）、`@heming/shared`、`@heming/desktop`（`node --check` + `node --test`）、`pnpm build`、`pnpm plugin:check`、`pnpm eval:agent`（假网关确定性评测）。
- **真机桌面冒烟（Windows Runner）**：运行 `pnpm smoke:desktop`，在真实 Electron + 真实 Preload 下验证 13 项 IPC 桥接断言。
- **全仓单测基线**：CLI 532 + Web 7,095 + Shared 126 + Server 541 + Setup 78 + InfoHub 195+2，`services/agent-pipeline` 独立强制 `pytest --cov-fail-under=90`。

### 1.3 架构正资产与结构性技术债

#### 核心正资产（必须严守的架构优势）
1. **双端同源 Agent 编排复用**：`packages/cli/src/run.ts` 直接复用 `packages/web/src/lib/agentStream.ts`、`agentContext/*`、`agentRuntime/*` 与 `hitl/*`，并配合 `evals/runner` 进行确定性假网关回归评测，确保桌面端与无头 CLI 行为一致。
2. **纵深安全边界（Defense in Depth）**：
   - 主窗口强制 `contextIsolation: true, nodeIntegration: false, sandbox: true`（`packages/desktop/main.js:775-777`）；
   - IPC 通道通过 `TRUSTED_CHANNELS` 白名单 fail-closed 拦截（`packages/desktop/main.js:115-214, 731-734`）；
   - 插件小组件隔离在独立 `widget://<id>` origin 与最小 `widget-preload.js`（`packages/desktop/main.js:239-247, 518-596`）；
   - 本机模型网关经 `magpie-proxy.js` 剥离 `Origin`/`Referer` 并实施严格 CORS 白名单；
   - E2E 端到端加密坚持 `hasSubtle()` 门禁，绝不降级明文传输。
3. **局部热路径优化意识成熟**：已落地 `estimateTokens` 下标扫描快路径（`agentContext/tokens.ts:44-71`）、`foldToolResults` 同名工具合并折叠（`toolResults.ts:89-150`）、`MarkdownChunk` 冻结前缀流式分段（`MarkdownMessage.tsx:188-315`）、Shiki Promise 字节有界缓存（`highlight.ts:49`）、SQLite WAL + `statementCache` LRU + 中文 FTS5 `trigram` 索引（`db.ts:25-27, 140-169`、`sqliteStore.ts:156`）。

#### 结构性技术债
1. **上帝组件（God Components）与跨层耦合**：`ChatPage.tsx` 高达 **7,530 行**（40+ 个 `useState`/`useEffect`、E2E 生命周期、WS 管理、Slash 命令、Rewind、消息列表与发送装配全耦合），`ModelPage.tsx` 高达 **4,443 行**，另有 `plugin-host.js`（2,307 行）、`plugins/store.ts`（2,797 行）、`e2eSession.ts`（2,293 行）、`agentStream.ts`（2,264 行）。
2. **服务端双 Store 长期语义漂移**：`packages/server/src/store.ts`（内存 Store，1,863 行）与 `packages/server/src/sqliteStore.ts`（SQLite Store，2,380 行）长期并行维护，历史修复记录显示 A13/A14/A28/A29/A31/A32/A33/A42/A45 等缺陷均源自两份实现的行为漂移（`.heming-core-opt/findings.md:67-134`）。
3. **五套运行时同包捆绑**：为运行工具侧边车与认证插件，桌面安装包捆绑了 **Electron + Node 24 + Go (`magpie-core.exe`) + Bun (`magpie-bun.exe`) + Python 3.12 (`playwright` + `patchright` + `numpy` + `uv`)** 五套运行时，导致包体膨胀至近 855 MB 解压空间。

---

## 二、安装包与前端构建产物体积详测与轻量化可行性

### 2.1 桌面安装包与解压目录实测构成

实测基线：`packages/desktop/release/r114/和鸣 Setup d.413.4.198.14.exe` 为 **263.44 MB**（较前版本 `d.413.4.197.14.exe` 的 **233.19 MB** 单版跳涨 **+30.25 MB**）；解压目录 `win-unpacked` 总体积 **854.40 MB**，其中 `resources/` 占 **545.44 MB**（63.8%）。

| 资产层 / 子目录 | 实测解压大小 | 关键组成明细与代码依据 | 轻量化可行性评估 |
|---|---:|---|---|
| **`runtime/python`** | **338.41 MB** | 含 `site-packages` 107 个包（`packages/desktop/runtime-requirements.txt:1-107`）。Top 占用：<br>• `playwright`: **104.76 MB**（含共享 `89.2 MB node.exe`）<br>• `numpy` + `numpy.libs`: **39.81 MB**<br>• `patchright`: **17.21 MB**（`bundled-runtime.js:112-133` 已通过 `PLAYWRIGHT_NODEJS_PATH` 将其 `node.exe` 去重并复用 `playwright` 副本）<br>• `PIL`: **14.08 MB** · `cryptography`: **9.90 MB** · `pip`: **9.76 MB**<br>• `lxml`: **8.51 MB** · `rapidfuzz`: **5.67 MB** · `pydantic_core`: **5.51 MB**<br>• `beartype`: **5.20 MB** · `pygments`: **4.37 MB** · `curl_cffi.libs`: **3.71 MB** · `posthog`: **3.67 MB**<br>核心入口 `windows_mcp` 自身仅 **1.84 MB** | **极高**：虽已对共享 `node.exe` 去重，但仍常驻两套重型浏览器驱动（`playwright` 104.76 MB + `patchright` 17.21 MB，应改为按需拉取）、生产无用的 `pip`（9.76 MB）与遥测库 `posthog`（3.67 MB），以及未裁剪的元数据/PDB |
| **`resources/magpie-domestic`** | **82.11 MB+** | `bun/magpie-bun.exe` 单文件 **82.11 MB**，仅用于运行 6 个总体积不足 1 MB 的国产认证 `.mjs` 插件（`scripts/build-magpie-domestic.mjs:1-18`） | **极高**：Electron 内置 Node 24（`ELECTRON_RUN_AS_NODE=1`）或首次启用插件时按需下载 `bun.exe` 即可完全替代 |
| **`resources/magpie`** | **69.34 MB** | `magpie-core.exe` **69.34 MB**；`vendor/magpie-core/go.mod:6-20` 仍引入 `bubbletea`、`lipgloss`、`wails/v3`、`modernc.org/sqlite` 等模块 | **中-高**：虽传了 `-tags nogui`，仍可借助 build tag 彻底剥离 TUI/GUI/内嵌字体资源与冗余驱动 |
| **`runtime/bin`** | **49.05 MB** | `uv.exe` / `uvx.exe` | **高**：仅用于 Registry 第三方 PyPI 包按需安装，内置能力不依赖（`bundled-runtime.js:94-96`），可改为首次安装第三方工具时按需拉取 |
| **Electron 主体 + `app.asar`** | **~309 MB** | Electron 45.2.1 Chromium/V8/Node 基础框架 + `web-dist`（14.94 MB）+ JS 主进程/预加载 | **固定基线**：属桌面跨端基础开销，可通过剥离冗余静态资产优化 `app.asar` |

### 2.2 前端产物（`packages/web/dist/assets`）实测构成（总计 **14.94 MB** / 157 文件）

| 资源 / Chunk 名称 | 实测大小 | 占前端比重 | 根因分析与瘦身潜力 |
|---|---:|---:|---|
| `officeparser.browser.slim-*.js` | **5,792.7 KB** (5.66 MB) | 38.8% | 已做懒加载不阻塞首屏，但将整套浏览器端 Office 解析器及 polyfill 打包进桌面产物；桌面端可由主进程 Node 解析或 Worker 独立拆分 |
| `SettingsPage-*.js` | **2,087.1 KB** (~2.04 MiB / 2.09 MB) | 14.0% | `packages/web/src/lib/changelog.ts:7-8` 静态引入 `generated/changelog.ts`（13,807 行）与 `generated/releaseNotes.ts`（6,026 行），继而被 `SettingsPage.tsx:18-25` 静态导入，导致打开任何设置 Tab 都要加载全部历史变更日志 |
| `pdf.worker.min-*.mjs` + `pdf-*.js` | **1,675.9 KB** (1.64 MB) | 11.2% | PDF.js 渲染与文本提取工人线程（已懒加载） |
| `Shiki` 语法包（19 文件） | **1,284.5 KB** (1.25 MB) | 8.6% | 15 种语言 + theme + `wasm-*.js`（已用 `createHighlighterCore` 精确引入） |
| `KaTeX` 字体（59 文件） | **1,047.8 KB** (1.02 MB) | 7.0% | 同时打包 `.ttf` + `.woff` + `.woff2` 三套格式；仅保留 `.woff2`（19 文件）仅需 **250.2 KB**，**冗余 797.6 KB** |
| 其余主页面 & 内核 chunk | ~2.89 MB | 19.4% | `AssistantPage` 439.2 KB、`lib` 419.0 KB、`index` 296.0 KB、`capability` 293.9 KB、`ModelPage` 223.7 KB 等 |

**轻量化总结论**：桌面安装包的体积瓶颈高度集中在「运行时重复（Bun 82 MB + Playwright/Patchright 重型浏览器驱动 122 MB + uv 49 MB + pip/posthog 13 MB）」与「前端日志静态打包（~2 MB）+ KaTeX 旧字体（0.8 MB）」。**在不砍除任何核心产品功能的前提下**，通过复用已有 Electron Node、按需下发 PyPI/浏览器工具链与动态 `import()` 拆分全量历史日志模块，预计可将桌面安装包从 **263.44 MB 压降至 120–150 MB**（解压态从 **854 MB 降至 350–450 MB**），前端 JS/资源净减少 **~2.8 MB+**。

---

## 三、运行时热路径性能瓶颈深度剖析

基于对核心链路代码的直接追踪，识别出 6 个高影响的运行时性能瓶颈：

### 瓶颈 1：逐 Token E2E 加密与 DPAPI/磁盘同步落盘风暴（严重）
- **代码位置**：
  - `packages/web/src/lib/agentStream.ts:1224-1260`
  - `packages/web/src/components/ChatPage.tsx:3160-3170`
  - `packages/web/src/lib/e2eSession.ts:850-866, 979-1039`
- **根因链条**：
  1. 模型流式输出每吐出一个 SSE token delta，`emitDelta` 就会向串行队列入队 `sealChunkHook(streamId, index, d)`（`agentStream.ts:1224-1260`）。
  2. `sealChunk` 每次重新执行 `resolveMembers()` 并调用 `sealMessage`（`ChatPage.tsx:3160-3170`）。
  3. `doSealMessage` 每次执行：`initSession` → `loadIdentity()`（含 **3 次 `crypto.subtle.importKey` 导入 JWK 密钥**，`e2eSession.ts:850-866`）→ `distributeChain` → `hkdfChain` → `encryptMsg` → `saveChains` → **`await flushChains(conv.id)`**（排队触发 Electron 主进程 `secret:encryptAsync` Windows DPAPI 加密 IPC + 同步 `localStorage.setItem`，且每 `ROTATE_N = 100` 个 chunk 就触发一次发送链轮换）。
- **性能影响**：在 50–100 tokens/s 的高速输出流下，每 500 个 token 会触发 **~1,500 次 WebCrypto `importKey`** 与 **~500 次串行 DPAPI 系统加密调用**；而流式 `agent_chunk` 本质上只是跨窗实时预览（终态 `agent_finish` 才落库且接收端容忍丢片，`store/chat.ts:1042`），完全没有必要每 token 做 DPAPI 持久化。

### 瓶颈 2：发信前全量历史拉取与团队网络请求阻塞（大幅拖慢 TTFT）
- **代码位置**：
  - `packages/web/src/components/ChatPage.tsx:3037, 3278-3385`
  - `packages/web/src/store/chat.ts:886-912`
  - `packages/server/src/app.ts:2006-2012` & `packages/server/src/sqliteStore.ts:823-835`
- **根因链条**：
  1. 每次用户发出新消息，`fetchHistory` 在客户端无条件调用 `await useChatStore.getState().loadMessages(convId)`，拿到结果后才 `.slice(-HISTORY_MESSAGE_WINDOW)`（120 条）。
  2. `loadMessages` 每次将 `messagesLoading[convId]` 置为 `true`（触发 UI 状态闪烁）并请求 `GET /api/conversations/:id/messages`。
  3. 服务端路由 `app.ts:2006-2012` **未向 `sqliteStore.listMessages` 传递 `limit`/游标参数**（`sqliteStore.ts:826-834` 已有 `limit` SQL 能力但未暴露），导致每次发言都从 SQLite 全量读取该会话自创建以来的全部消息并序列化传输。
  4. 随后的 `buildSystemPrompt`（`ChatPage.tsx:3278-3385`）在触达大模型之前，还要等待本地 `collectProjectRules`、`Promise.all([fetchMyTeamTasks(), fetchMyTeamBriefs()])`（2 个无缓存 HTTP 请求）以及 `collectFileRefs`。
- **性能影响**：长会话（500+ 消息）场景下，模型尚未收到首个请求字节，前端已额外消耗数百毫秒至秒级的全量拉库、密文校验与串行等待时间。

### 瓶颈 3：`ChatPage` 7,530 行未隔离渲染与 `O(N²)` `planRegenerate` 计算
- **代码位置**：
  - `packages/web/src/components/ChatPage.tsx:6398-6579`
  - `packages/web/src/lib/agentRuntime/regenerate.ts:44-82`
- **根因链条**：
  1. `windowedMessages.map((m, index) => ...)` 直接内联在 7,530 行的 `ChatPage` 函数体中，未抽出 `React.memo` 化的 `<MessageRow />`。
  2. 输入框每次按键（`setDraft`）或状态变动（`copiedMsgId`、`searchQuery`、`myTaskBadge`、`progressNow`），都会导致 60+ 条可见消息全量重渲染。
  3. 每条非本人消息在渲染体中同步调用 `planRegenerate(visibleMessages, m.id)`（`ChatPage.tsx:6417`），而 `regenerate.ts:44-82` 内部执行线性 `findIndex` + 向后扫描，整页列表每次渲染产生 **`O(N²)`** 扫描开销，同时反复调用 `extractCharts` 与 `stripChartFences`（`ChatPage.tsx:6422, 6443`）。

### 瓶颈 4：Electron 永久关闭后台节流、强制最大化与 4.5 秒不可跳过开屏
- **代码位置**：
  - `packages/desktop/main.js:781, 787`
  - `packages/desktop/splash-config.js:3-13` & `packages/desktop/splash-lifecycle.js:71-89`
  - `packages/web/src/components/BootWave.tsx:34`
- **根因链条**：
  1. 主窗口创建时写死 `backgroundThrottling: false`（`main.js:781`），仅为了启动阶段 BootWave 动画不被系统节流，导致应用最小化或切到后台后，渲染进程的定时器、轮询与动画依然全速耗电与占用 CPU。
  2. `main.js:787` 每次启动无条件 `win.maximize()`，忽略用户历史窗口偏好。
  3. `splash-config.js:3-13` 设定了固定 **4,500ms** 串行时间轴（1500ms 手写 + 1500ms 粒子 + 200ms 静默 + 1300ms BootWave），即便渲染器 `did-finish-load` 在 ~86ms 即完成，主窗口仍被阻塞 ~3.2s 才展示。

### 瓶颈 5：40+ 个键争抢浏览器 5MB `localStorage` 同源配额
- **代码位置**：`packages/web/src/lib/storageUsage.ts:7-18, 56-86`、`packages/web/src/store/tokenUsage.ts:4, 348-356`、`packages/web/src/store/chat.ts:189, 355-373`
- **根因链条**：三层记忆（1.2MB 上限）、`/rewind` 检查点（1MB 上限）、`transcript`（120 条/会话）、`msgCache`、`tokenUsage`（5,000 条）、`rollout`（20 条）等 40+ 个键同挤 Chromium 5MB `localStorage`。每次写入均在主线程同步执行整数组 `JSON.stringify` + `localStorage.setItem`（`writePersistedTranscript` 甚至先读出整条会话再写回），既阻塞主线程 UI 帧率，又极易抛出 `QuotaExceededError` 引发静默数据丢失。

### 瓶颈 6：服务端双 Store 漂移与 SQLite 存 Base64 文件大字段
- **代码位置**：`packages/server/src/store.ts`（1,863 行）vs `sqliteStore.ts`（2,380 行）、`packages/server/src/db.ts:78-81`、`app.ts:2062-2091`
- **根因链条**：测试与生产分走两套 Store 代码增加了长期缺陷率；且 `shared_files` 表直接以 `content_base64 TEXT NOT NULL` 将最大 `8mb` 请求体写入 SQLite 数据库页，造成 WAL 文件膨胀与内存拷贝开销。

---

## 四、分优先级轻量化与高性能改进路线图

对应到可执行需求清单 [04-roadmap-and-requirements.md](./04-roadmap-and-requirements.md) 中的 `REQ-009` ~ `REQ-016`、`REQ-018`、`REQ-024`、`REQ-025`：

| 优先级 | 改进方向 | 目标文件与关键位置 | 具体工程做法 | 预期量化收益 & 风险前提 |
|---|---|---|---|---|
| **P0** | **拆分 `SettingsPage` 变更日志 & 裁剪 KaTeX 旧字体**<br>(`REQ-009`) | `packages/web/src/lib/changelog.ts:7-8`<br>`SettingsPage.tsx:18-25`<br>`packages/web/vite.config.ts` | 1. 保留 `generated/changelog.ts` 与 `changelog-sync.test.js` 同步契约，将轻量摘要（`latestUserUpdates`/版本）同步导出，全量 `generated/changelog.ts` 与 `generated/releaseNotes.ts` 改为在打开「关于 → 更新日志」时动态 `import()`。<br>2. 构建钩子过滤 `katex/dist/fonts/*.ttf` 与 `*.woff`，仅保留 `.woff2`。 | `SettingsPage` chunk **2,087.1 KB（~2.04 MiB / 2.09 MB）→ ~120 KB (-94%)**；KaTeX 字体 **1,047.8 KB → 250.2 KB (-76%)**。纯低风险重构。 |
| **P0** | **隔离 `MessageRow` Memo & 消除 `O(N²)` `planRegenerate`**<br>(`REQ-010`) | `ChatPage.tsx:6398-6579`<br>`regenerate.ts:44-82` | 1. 抽出 `const MessageRow = React.memo(...)`，稳定传递行级 props。<br>2. 在 `useMemo` 中以一次 `O(N)` 逆向扫描构建 `regenPlanById: Map<string, RegeneratePlan>`。<br>3. 对 `extractCharts`/`stripChartFences` 按 `m.payload.text` 做 `useMemo` 记忆。 | 输入按键延迟恒定 **O(1)**；单次输入重渲染节点下降 **95%+**。需确保消息状态不可变更新。 |
| **P0** | **消除发信前全量拉库与团队接口串行阻塞**<br>(`REQ-011`) | `ChatPage.tsx:3037,3333-3336`<br>`store/chat.ts:886-912`<br>`app.ts:2006-2012`<br>`sqliteStore.ts:823-835` | 1. 路由 `GET /api/conversations/:id/messages` 暴露 `?limit=N&before=<cursor>`。<br>2. `startRun` 优先复用内存态已同步消息，仅缺失时静默增量拉取最近 120 条（不触发 `messagesLoading`）。<br>3. `fetchMyTeamTasks` / `fetchMyTeamBriefs` 改用 30–60s TTL 缓存 + 后台 SWR 刷新。 | 长会话发信前准备延迟降至 **<20ms**；服务端 DB 读取与带宽降低 **80%–95%**。 |
| **P0** | **流式 E2E 加密批处理与 CryptoKey 缓存**<br>(`REQ-012`) | `agentStream.ts:1224-1260`<br>`ChatPage.tsx:3160-3170`<br>`e2eSession.ts:844-866,979-1039` | 1. 按身份指纹缓存 `LoadedIdentity` 的 3 把 `CryptoKey`。<br>2. 流式 `agent_chunk` 增加 **60–80ms / ≥64 字符** 合并发送缓冲区（本地 `onLocalDelta` 仍逐帧渲染）。<br>3. `kind === "chunk"` 跳过逐片 `flushChains` DPAPI 落盘，仅在链轮换、`agent_finish` 或错误时落盘；提高流式 chunk `ROTATE_N`（100→500）。 | 500-token 回复 DPAPI IPC 调用 **~500 次 → 1–2 次**；`importKey` **~1,500 次 → 0 次**（缓存命中）。须保持终态落盘绝对可靠与 `hasSubtle()` fail-closed。 |
| **P0** | **恢复 Electron 后台节流与优化开屏轴**<br>(`REQ-013`) | `packages/desktop/main.js:781,787`<br>`splash-config.js:3-13`<br>`splash-lifecycle.js:71-89` | 1. 开屏结束 `closeSplash()` 后调用 `win.webContents.setBackgroundThrottling(true)`。<br>2. 持久化 `window-state.json` 最大化状态。<br>3. 缩短非首次启动开屏时长并支持任意键/点击即时跳过，保留首次品牌动画开关。 | 显著降低后台空载 CPU/功耗，冷启动可交互时间由 ~3.2s 缩短至 **<1.2s**。 |
| **P1** | **去除随包 82.11 MB `magpie-bun.exe`**<br>(`REQ-014`) | `scripts/build-magpie-domestic.mjs`<br>`packages/desktop/magpie-domestic.js`<br>`vendor/magpie-core` | 方案 A（首选）：用 `ELECTRON_RUN_AS_NODE=1` 复用桌面内置 Node 24 执行 6 个国产认证 `.mjs` 插件。<br>方案 B（备选）：仅首次启用国产插件时按需下载校验 `bun.exe` 至 `<userData>/bin`。 | 立减解压体积 **82.11 MB** / 安装包 **~30 MB**（直接回吐 `d.413.4.198.14` 体积跳涨）。 |
| **P1** | **裁剪 Python MCP 运行时与分离 `uv/uvx`**<br>(`REQ-015`) | `packages/desktop/runtime-requirements.txt`<br>`scripts/build-mcp-runtime.mjs`<br>`packages/desktop/bundled-runtime.js:112-133`<br>`packages/desktop/package.json:94-103` | 1. 构建后裁剪 `pip` (9.76 MB)、`posthog` (3.67 MB)、冗余测试/PDB/大元数据；在保留 `bundled-runtime.js` 已有 `node.exe` 去重基础上，将重型浏览器抓取组件（`playwright` 104.76 MB / `patchright` 17.21 MB）转为按需下载。<br>2. 将 `uv.exe`/`uvx.exe`（49.05 MB）转为首次安装 Registry PyPI 包时按需下载。 | `runtime/` 体积 **387.46 MB → 80–140 MB**（节省 **240–300 MB** 解压空间）。 |
| **P1** | **裁剪 `vendor/magpie-core` 编译体积**<br>(`REQ-016`) | `vendor/magpie-core/go.mod`<br>`scripts/build-magpie-core.mjs:110-124` | 清理 `nogui` build tag 下仍被静态链接的 TUI/Wails/内置字体表与未使用模块。 | `magpie-core.exe` **69.34 MB → 预计 25–35 MB**。 |
| **P1–P2** | **迁移高频状态出 `localStorage` 至 IndexedDB/SQLite**<br>(`REQ-018`) | `lib/memory/storage.ts`<br>`rewindCheckpoints.ts`<br>`store/chat.ts`, `tokenUsage.ts` | `localStorage` 仅留轻量配置；三层记忆、检查点、`transcript`、`msgCache`、`tokenUsage`、`rollout` 异步迁移至 IndexedDB / 主进程 SQLite。 | 彻底消除 5MB 配额静默丢数风险与主线程 `JSON.stringify` 卡顿。 |
| **P2** | **拆解上帝组件与统一服务端单源 SQLite**<br>(`REQ-024`, `REQ-025`) | `ChatPage.tsx` (7530行), `ModelPage.tsx` (4443行)<br>`packages/server/src/store.ts` vs `sqliteStore.ts`, `db.ts:78-81` | 1. 按域拆解 `ChatPage`（Socket/Runner/Composer/MessageList/Modals）与 `ModelPage`；桌面文档解析下沉主进程。<br>2. 单测全部改用 `createSqliteStore(":memory:")` 并移除 `store.ts`；`shared_files` 迁至文件系统 blob + SQLite 索引。 | 根除 30+ 轮双 Store 漂移债务，提升可测试性与前端分包粒度。 |
