# Agent 3 可执行规格书：后台静默引擎 × 安全事务 × Auto-Pilot 与核心下沉

> **并行分工归属**：Agent 3（`D:\Heming\docs\ThreeAgent\03-silent-engine-and-core-fusion\`）  
> **上游依据**：`docs/creativity/04-simplicity-first-top10.md`、`05-existing-codebase-simplification-audit.md`、`06-radical-feature-fusion-blueprint.md`、`docs/levelup/01-agent-upgrade-plan.md`  
> **核心准则**：基于今日最新源码基线（`pnpm typecheck` 全绿、`@heming/cli` 536 tests 全绿、`@heming/agent-core` 34 tests 全绿），**严禁对已落盘模块重复造轮子**，集中精力完成「去 18x 重试风暴、隐形事务闭环、未接线模块收口、核心下沉 `@heming/agent-core` 与脱钩 CLI 倒挂」。

---

## 一、最新底层模块盘点表（三类精确对账）

### ① 已经落地的底层模块（严禁重复造轮子！）

| 模块路径 | 已实现的核心能力与关键符号 | 当前接线现状 |
| :--- | :--- | :--- |
| **`packages/shared/src/agentProtocol.ts`** | `ThreadId`/`TurnId`/`ItemId`、`TurnItemSchema`、`AgentNotificationSchema`、`AgentServerRequestSchema`、`SendThreadResumeResponseSchema`、`SurfaceReplaceSchema` | 已定型并导出，供 `agent-core` / `turnItems` / `atomicResume` 复用 |
| **`packages/agent-core/src/`**（5 模块 34 tests 全绿） | `sessionLog.ts`（加密 JSONL + `repair()` + `snapshot()`）、`durableInbox.ts`（`steer`/`followup` 双车道）、`agentCoordination.ts`（`ActivationPool` + `maxDepth` + `Mailbox`）、`sandboxPolicy.ts`（`planSandbox` + `classifyWritePath`）、`ralphLoop.ts`（`createRalphLoop` + `compactRoundReport`） | `sessionLog` / `durableInbox` 已有 Web 桥镜像；其余 3 模块待接入主运行时/宿主 |
| **`packages/desktop/sessionlog-store.js`** + **`lib/agentRuntime/sessionLogBridge.ts`** | `safeStorage` 行级密文落盘 `session.v1.jsonl` + AAD 绑定 `threadId:seq` + `registerSessionLogIpc` | **已接线**：`desktop/main.js:100,172`、`preload.js:708-713`、`ChatPageRuntime.tsx:204` |
| **`packages/server/src/teamSignals.ts`** | `buildTeamSignal`（≤60 字脱敏 + `dedupeKey`）、`emitTeamSignal` | 已落盘，服务端 WS 推送就绪 |
| **`packages/web/src/lib/agentContext/asyncCompaction.ts`** | `CONTEXT_METER_WARN_RATIO = 0.8`、`buildCacheSafeSummaryMessages`、`createAsyncCompaction` | **已接线**：`ChatPageRuntime.tsx:116,1125,4117-4160` |
| **`packages/web/src/lib/agentRuntime/cacheSafeContext.ts`** | `buildCacheSafeContext`、`appendContextUpdate`（`<heming-context-update>`） | **已接线**：`ChatPageRuntime.tsx:3633`、`agentStream.ts:1454` |
| **`packages/web/src/lib/agentRuntime/{localRules,toolBridge,turnItems,durableInboxBridge}.ts`** | `createLocalRuleDiscovery`、`combineToolBridges`、`createTurnItemRecorder`、`createDurableInboxForThread` | 前 3 项**已接入** `ChatPageRuntime.tsx` / `agentStream.ts` |
| **`packages/web/src/lib/skills/progressive.ts`** | `createSkillLoadTool`（`skill_load`）、`mergeLoadedSkills` | **已接线**：`ChatPageRuntime.tsx:146,3611` |
| **`packages/web/src/lib/spill/toolResultSpill.ts`** | `spillLongToolResult`（`TOOL_RESULT_SPILL_THRESHOLD = 8000`） | **已接线**：`agentStream.ts:2434`（`ChatPageRuntime.tsx:3328` 开启 `enableToolResultSpill: true`） |
| **`packages/web/src/lib/fileEdit/{observations,match,streamingPatch}.ts`** | Read-Before-Edit CAS（`checkBeforeWrite`）、四级匹配（`normalizeInvisibleLine`）、流式增量解析（`parseStreamingPatch` + `createTurnDiffTracker`） | **全部已接线**：`toolOps.ts:217,339`、`tools.ts:416`、`match.ts:79`、`agentStream.ts:1818` |
| **`packages/web/src/lib/hitl/execPolicy.ts`** | `assessExecPolicy`（复合命令拆段 + 禁用壳逃逸 + 保护 `.git/hooks` / `.heming/*`） | **已接线**：`hitl/gate.ts:189`、`cli/src/tooling.ts:157` |
| **`packages/web/src/lib/agentRuntime/turnProgress.ts`** | `TurnProgress.conversationId: string`（L18）及 `hydrateTurnSummaries`/`recordTurnProgress` | **已修复且通过 typecheck** |

### ② 尚未接线 / 仍有冲突 / 待收口的真实问题

| 问题编号 | 真实源码定位 | 现状与冲突本质 |
| :--- | :--- | :--- |
| **G1 · 3×6=18x 重试风暴** | `agentStream.ts:1922-1971` × `llmRoute.ts:77,507-646` × `ChatPageRuntime.tsx:3178` | 外层 `MAX_UPSTREAM_RETRIES = 2`（3 轮）包裹内层 `streamChatRouted`（`MAX_ASKS = 6`），一次 429 最高放大 **18 次**上游请求；且单候选路径 `llmRoute.ts:516` 直接透传 `streamChat`，无视觉/轻模型自动分流与 429 同池切号。 |
| **G2 · 出站脱敏默认关闭** | `packages/web/src/lib/llmClient.ts:321` & `llmMask.ts:21,47-58` | `profile.mask` 缺省 falsy 即完全不脱敏；`SHAPES` 仅 5 条正则，缺少 `sk-ant-*`、AWS `AKIA*`、PEM 私钥头等常见高置信凭据形状。 |
| **G3 · `guardian.ts` 未接入 `gate.ts`** | `packages/web/src/lib/hitl/guardian.ts` vs `hitl/gate.ts:33-54` | `createGuardian` 已写好且 4 条单测通过，但 `HitlGateDeps` 无 `guardian` 注入口，生产调用零命中；未实现「`ask` 前置只读模型预检 + `recordDenial()` 熔断」。 |
| **G4 · `asyncCompaction` 细节与 `manualCompact` 双写残留** | `agentContext/history.ts:7,140,255`、`contextMeter.ts:70`、`agentStream.ts:1709-1733` | ① `history.ts` 仍读写 `manualCompact.ts`（`heming.contextManual.v1`）双写桶；② `contextMeter.ts:70` 仍在 80% 警告档催促 `"可以发 /compact 压一次"`；③ `agentStream.ts:1710-1733` 在发现模式下调用 `revealTools` 动态修改 `toolsForRequest()`，中途改变工具数组会触发 `breakDetection.ts` 提示缓存断裂。 |
| **G5 · `WORKTREE_SESSIONS` 仅内存 & `shell:run` 逃逸** | `desktop/file-fs.js:1645`、`lib/shell/tool.ts:515-580`、`rewindCheckpoints.ts:19-20` | `WORKTREE_SESSIONS = new Map()` 重启即丢索引并遗留孤儿 `heming/wt-*`；`shell/tool.ts` 的 `cwdAbs` 未被统一事务接管至 `worktreePath`，导致 `run_command` 改动仍逃逸 `rewindCheckpoints`。 |
| **G6 · `attribution` 未输出结构化 `[来源]`** | `packages/web/src/lib/memory/attribution.ts`、`agentStream.ts` | `matchUsage` 目前只写 `memory/runRecorder.ts` 统计，尚未与工具 `sources[]` 结合在流末通过 `TriggerDeps.onAttribution` 输出结构化角标数据。 |
| **G7 · CLI 架构倒挂 & `agent-core` 部分模块未接线** | `packages/cli/package.json`、`cli/src/{tooling,mcpCatalog,projectRules}.ts`、`agent-core/src/{agentCoordination,sandboxPolicy,ralphLoop}.ts` | `cli/src/` 仍有 14+ 文件反向相对路径导入 `packages/web/src/lib/`，且 `tooling.ts:28-29`、`mcpCatalog.ts:40`、`projectRules.ts:25` 直接导入测试目录 `evals/runner/{fsBridge,tools}.js`；`atomicResume` / `snapshotPin` / `sandboxPolicy` / `agentCoordination` / `ralphLoop` 未接线。 |

---

## 二、旧版 `ThreeAgent/03` 已过时/冲突声明（执行前必看）

> 以下条目为**旧版文档（2026-11-24 晚间版）的旧假设**，今日源码已解决或已改变形态，**严禁再按旧规格执行**：

1. **已作废 · 旧 Step 0「修 `cli/tooling.ts:179` / `tooling.test.ts:194` / `run.test.ts:154` / `turnProgress.ts` 红灯」**：
   - 今日实测全仓 `pnpm typecheck` 已 **PASS（exit 0）**，`@heming/cli test`（23 文件 536 tests）已 **PASS（exit 0）**；`turnProgress.ts:18` 已声明 `conversationId: string`；`tooling.ts:179` 已判空、`tooling.test.ts:197` 已补 `allowDanger: true`、`run.test.ts:147` 已改用 `node marker.js`。
   - **仅保留逻辑对齐要求**：未来将 `hitl/gate.ts` 与 `cli/tooling.ts` 统一收口到 `@heming/agent-core` 时，须保持现有 536 条 CLI 单测的顺序语义（`-1 readOnly` → `-0.5 execPolicy deny` → `0 workspaceRules` → `danger --allow-danger` → `execPolicy ask`）。
2. **已作废 · 旧假设「`asyncCompaction` / `cacheSafeContext` / `localRules` / `progressive` / `CAS` / `streamingPatch` / `execPolicy` / `sessionlog-store` 未落地」**：
   - 以上 8 组能力均**已落盘且大多数已接入 `ChatPageRuntime.tsx` / `agentStream.ts` / `fileEdit` / `hitl/gate.ts`**。Agent 3 的职责是**接线收口与消冲突**（例如去 `manualCompact` 双写、修工具数组稳定锁前缀、接通 `guardian` 与 `SafeEditTransaction`），绝不是再造一套新文件！

---

## 三、本次精准接线、融合与核心下沉规格

### 3.1 模块一：隐形自愈大脑路由（Zero-Config Auto-Pilot + 默认脱敏）

1. **拆除 3×6=18 倍嵌套重试放大风暴**
   - 在 `packages/web/src/lib/llmRoute.ts` 为 `streamChatRouted` 标注自托管重试标记（如符号标记 `SELF_MANAGED_RETRY` 或导出 `isSelfManagedStreamChat(fn)`），或在 `TriggerDeps` 增加可选 `selfManagedRetry?: boolean`（缺省自动检测 `isSelfManagedStreamChat(deps.streamChat)`）。
   - 在 `packages/web/src/lib/agentStream.ts:1922-1971`：当检测到 `deps.streamChat` 自托管重试时，**跳过外层 `MAX_UPSTREAM_RETRIES` 循环（仅执行 1 次）**，把退避通知（透传给 `deps.onUpstreamRetry`）、429 冷却切换与瞬时重试全部收敛到单层路由状态机，严格受 **`MAX_ASKS = 6`** 硬封顶（最坏请求次数 `18 → 6`，降幅 67%）；同时保留裸单连接/测试桩 `streamChat` 的外层兜底兼容，不破坏既有单测。
2. **新增 `packages/web/src/lib/modelAutoPilot.ts`（统一零配置调度器）**
   - 导出契约：`AutoPilotPreset = "balanced" | "frugal" | "resilient"`、`AutoPilotPurpose = "primary" | "vision" | "background"`、`AUTO_PILOT_STRATEGY_MAP: Record<AutoPilotPreset, RouteStrategy>`（映射 `"smart" | "usage" | "order"`）及 `resolveAutoPilotProfile(purpose, ctx)`。
   - **视觉自动识别**：在 `streamChatRouted`（或 `modelAutoPilot` 包装）发请求前扫描 `messages` 是否含 `contentParts?.some(p => p.type === "image")`；含图时用 `lookupCapability` / `resolveCapability` 过滤候选链至 `supportsVision === true`（单连接不支持但同池有支持视觉的连接时自动补位并触发 `onAutoFailover({ reason: "vision_required", ... })`；全不支持时明确报错，不盲发 400）。
   - **后台轻任务自动选脑**：`purpose === "background"`（供 80% 静默摘要、Guardian 预检使用）优先从健康账号池挑选 `supportsTools` 且 `llmSpeed` 最快/非重推理的轻量候选；无更轻候选时安全退回主模型。
   - **单连接 429/额度耗尽同池无感切号**：改变 `llmRoute.ts:516` 单候选一刀切透传行为——当 `opts.autoFailover`（或路由默认开启）且遇到未吐字前 `429`/`quota` 时，允许从 `useLlmStore.getState().profiles` 同协议/同端点的健康备用账号无感续接（仍受 `MAX_ASKS = 6` 硬顶约束），并通过 `TriggerDeps.onAutoFailover` 通知上层灵动岛。
3. **`llmMask.ts` + `llmClient.ts:321` 公网端点默认脱敏**
   - 新增 `isLoopbackEndpoint(baseUrl?: string): boolean`（识别 `127.0.0.1`、`localhost`、`[::1]`、`::1` 及未传 `baseUrl` 时的回落判定）与 `shouldMaskOutbound(profile)`：
     - `profile.mask === false` → `false`（显式关闭优先）；
     - `profile.mask === true` → `true`；
     - `profile.mask === undefined` → `!isLoopbackEndpoint(profile.baseUrl)`。
   - `llmClient.ts:321` 改用 `shouldMaskOutbound(profile)`；在 `llmMask.ts` 保持「只改出站副本、不还原流式回复、严格边界匹配不猜常规词」三条铁律，补充 `sk-ant-*`、AWS `AKIA[0-9A-Z]{16}`、PEM 私钥头 `-----BEGIN [A-Z ]*PRIVATE KEY-----` 正则。

### 3.2 模块二：后台静默压缩收口、KV Cache 冻结与零模型溯源

1. **移除 `manualCompact.ts` 双写桶与 `/compact` 催促文案**
   - 在 `packages/web/src/lib/agentContext/history.ts` 移除对 `takeManualSummary` / `peekManualSummary` / `setManualSummary`（`heming.contextManual.v1`）的双写读写分支，所有摘要统一走单一 `SummaryCache`；
   - 更新 `packages/web/src/lib/agentContext/contextMeter.ts:69-71`：`warn` 档不再输出 `"可以发 /compact 压一次"`，改为中性客观表述（如 `"${base}，将在后台自动整理早期记忆"`）；
   - **并行兼容护栏**：`agentContext/index.ts` 与 `history.ts` 暂时保留 `compactNow`（内部直接写 `SummaryCache`）与 `@deprecated export const COMPACT_COMMAND = "/compact"`，直至 Agent 2 移除 `ChatPageRuntime.tsx` 中的 `/compact` 调用。
2. **修复 KV Cache 前缀与工具数组稳定性**
   - 在 `agentStream.ts:1709-1733`：当 `useDiscovery` 激活时，确保同一回合内首次发送给模型的 `toolsForRequest()` 保持可预测或将按需发现能力说明放在工具返回正文，防止 `revealTools` 频繁增删 `tools` 数组造成每轮 `promptCache/breakDetection.ts` 触发前缀缓存失效；
   - 配合 `agentRuntime/snapshotPin.ts` 为 `cacheSafeContext.ts` 补充「多轮工具循环 + 动态 `runtimeSection`/`localRules` 变化时 `systemHash` 与 `toolsHash` 保持 0 漂移」回归单测；
   - 保持历史消息中已存在的 `<heming-context-update>` 逐字节冻结，仅最新一轮 `user` 行尾插 `dynamicUpdate`。
3. **接通 `attribution.ts` 零模型调用输出 `[来源]` 数据**
   - 在 `packages/web/src/lib/memory/attribution.ts` 新增确定性聚合函数 `buildTurnAttribution({ assistantText, injected, toolSources }) => TurnAttributionSource[]`（复用 `matchUsage` 与工具返回 `sources[]`，不发任何额外模型请求）；
   - 在 `agentStream.ts` 的 `TriggerDeps` 新增 `onAttribution?: (streamId: string, sources: TurnAttributionSource[]) => void`，流正常收口时在本地同步派发结构化溯源列表，严禁在正文末尾拼接纯文本脚注（遵守 `d.350` 口径）。

### 3.3 模块三：隐形安全事务引擎（`SafeEditTransaction` + `guardian` 接入）

1. **`packages/desktop/file-fs.js` 的 `WORKTREE_SESSIONS` 落盘与启动 GC**
   - 状态文件：`path.join(stateDir, "sessions.json")`，在 `createWorktree` / `mergeWorktree` / `discardWorktree` 变更后通过 `tmp + fsync + rename` 原子写回（加 `lstat` 防软链校验）；
   - 导出并接入 `hydrateAndGcWorktrees(opts)`：启动时从 `sessions.json` 恢复会话并检查 `worktreePath` 与 `git status --porcelain`——目录缺失或干净无改动的孤儿实例自动执行 `git worktree remove` + `git branch -d heming/wt-*` 并清理记录；有未合并改动者保留在 `worktree:list` 供上层提示「合入 / 丢弃」。
2. **在 `@heming/agent-core` 落地 `SafeEditTransaction`（统管 `file_*` 与 `shell:run`）**
   - 状态机：`idle -> isolated (worktree | checkpoint) -> settled (committed | rolled_back)`。
   - **懒隔离与统一 `cwd`**：单轮首个文件写或首个 `run_command` 执行前，由 `ensureIsolated` 探测 `worktree:check`；若为 Git 仓库且非 detached HEAD，静默调用 `worktree:create` 并取得 `worktreePath`；随后 `effectiveCwd()` 将 `worktreePath` 统一注入 `file_*` 与 `packages/web/src/lib/shell/tool.ts`（`runCommand` 的 `cwdAbs`），使命令副作用一并进入 `worktree:diff`；非 Git 目录诚实降级 `rewindCheckpoints` 并在 `summary().commands` 如实列出执行过的命令。
   - **信任域红线**：**严禁修改或放宽 `packages/desktop/file-fs.js:1995` 与 `packages/desktop/shell-run.js:863` 的 `isTrustedSender` fail-closed 校验**；悬浮窗/QuickAsk 永远不可直调 `file:*`/`shell:*`/`worktree:*`。
3. **`guardian.ts` 接入 `hitl/gate.ts` + 不可动摇的安全红线**
   - 在 `packages/web/src/lib/hitl/gate.ts` 的 `HitlGateDeps` 新增 `guardian?: ReturnType<typeof createGuardian>`；
   - 严格执行拦截优先级：
     1) `1. workspaceRules deny`、`2. remembered deny`、`2.5 execPolicy deny` → **直接拒绝，绝不调用 Guardian**；
     2) `3. workspaceRules ask`、`2.5 execPolicy ask`、`4. 未信任工作区 allow 回落 ask` → **必须进人工 `pending`，绝不用 Guardian 绕过硬人工规则**；
     3) 仅对其余常规 `policy.allowed(...) === "ask"` 项（且未命中同轮 `denied` 指纹、且非 `strict` 模式），调用 `await deps.guardian.assess(...)`：仅显式 `verdict === "allow"` 时自动放行当次调用（记入 `auto` 但**绝不持久化为永久 allow 规则**）；任何 `"ask"` / `"fallback"` / `"breaker"` 一律退回 `pending` 弹窗；用户拒绝时同步调 `deps.guardian.recordDenial()`。
   - 保持 `MAX_PARALLEL_READS = 3` 与 `HitlPolicy.floor <= "write"`（`FLOORS = ["read", "write"]`）绝不突破。

### 3.4 模块四：纯逻辑核心下沉 `@heming/agent-core` 与切断 CLI 倒挂

1. **下沉清单**（在 `packages/agent-core/src/` 新增子域导出，零 React/DOM/Zustand 依赖）：
   - `hitl/`：`types.ts`、`classify.ts`、`policy.ts`、`execPolicy.ts`、`workspaceRules.ts`、`guardian.ts`、`gate.ts`；
   - `fileEdit/`：`paths.ts`、`ruleTargets.ts`、`safety.ts`、`argDiff.ts`、`safeEditTransaction.ts`；
   - `context/`：`tokens.ts`、`cacheSafeContext.ts`；
   - `security/`：`llmMaskCore.ts`（纯脱敏匹配与 `isLoopbackEndpoint` / `shouldMaskOutbound`）；
   - `bridge/`：`nodeFsBridge.ts`、`nodeToolBridge.ts`（将生产级 Node 文件/工具桥从 `evals/runner/{fsBridge,tools}.js` 正式下沉至 `@heming/agent-core`）。
2. **切断 CLI 架构倒挂**：
   - `packages/cli/package.json` 添加 `"@heming/agent-core": "workspace:*"`；
   - `packages/cli/src/tooling.ts:28-29`、`mcpCatalog.ts:40`、`projectRules.ts:25` 移除全部 `../../../evals/runner/...` 导入，其余 14+ CLI 文件逐步把 `../../../packages/web/src/lib/...` 替换为 `@heming/agent-core` 导入（至少清空 `evals/runner/` 依赖及 `hitl/*`、`fileEdit/*`、`cacheSafeContext`、`SafeEditTransaction`、`llmMask` 的跨包相对路径导入）。
3. **Web 端零破坏兼容 + `agent-core` 既有模块衔接评估**：
   - `packages/web/src/lib/hitl/*`、`fileEdit/*`、`agentRuntime/cacheSafeContext.ts`、`llmMask.ts` 改为重导出 `@heming/agent-core` 符号（保留浏览器 `localStorage`/`window` 适配器）；
   - 评估并补充 `@heming/desktop/shell-run.js` 与 `@heming/agent-core/sandboxPolicy.ts` 的受保护路径/降级语义对齐，以及 `atomicResume.ts` / `ralphLoop.ts` / `agentCoordination.ts` 的宿主适配单测。

### 3.5 桌面 1.9s 开屏握手契约冻结（与 Agent 4 的唯一跨栈接缝）

> **定位**：README 契约表把 `main.js`/`preload.js`/`title-bar.js` 的生命周期协议定义方列为 Agent 3，Agent 4 只读消费；Agent 3 在本包中仅负责**冻结协议与回归门禁**，不修改任何 `splash*` / `BootWave` / `WordmarkWrite` 文件（四路写入 100% 互斥）。

1. **时间轴常量冻结**（`packages/desktop/splash-config.js:11-15,30,88-96`，已落盘真实值）：`WRITE_MS=620`、`SPLASH_MS=640`、`GAP_MS=90`、`WAVE_MS=550`、`BOOT_TOTAL_MS=1900`、`FAST_SPLASH_CLOSE_MS=500`（另有 `LOAD_WATCHDOG_MS=8000`、`ERR_ABORTED=-3`、`FAST_SPLASH_MAX_MS=600`）；严禁回退旧版 `3250ms`/`4.75s` 口径。
2. **生命周期签名冻结**（`splash-lifecycle.js` 由 Agent 4 实现，`main.js:722` 调用）：`attachSplashLifecycle({ splash, mainWin, now, setTimer, clearTimer, reducedMotion?, fast?, onBootDone? })` 返回 `{ abort, setReducedMotion, skip, notifyBootDone }` 并导出 `BOOT_WAVE_SNIPPET`；`main.js` 在 `did-finish-load` 后关闭闪屏并注入 `window.heming.__startBootWave()`，`preload.js` 缓冲供 `window.heming.__onBootReady(cb)` 消费，另保留 `before-input-event → lifecycle.skip()`、`prefers-reduced-motion → setReducedMotion(...)` 与 `?theme=light|dark` 加载分支。
3. **原生底色冻结**（`packages/desktop/title-bar.js:86-88` → `main.js:821`）：`splashBackgroundColor(theme, systemDark)` 仅返回 `#fbfaf7`（宣纸浅色）或 `#16171a`（端砚深色），Agent 4 的 `splash.html --splash-bg` 必须同源且严禁 `#ffffff`。
4. **回归门禁**：涉及 `file-fs.js`/`shell-run.js`/会话日志桥（`main.js:100,172`、`preload.js:708-713`）改动时，除本包门禁外必须实跑 `node --test packages/desktop/main.test.js packages/desktop/title-bar.test.js`，确保握手协议零漂移。

---

## 四、不可突破的 4 条安全红线

1. **绝不放宽 `isTrustedSender`**：`desktop/file-fs.js:1995` 与 `desktop/shell-run.js:863` 仅认主窗 `webContents`。
2. **绝不突破 `HitlPolicy.floor <= "write"`**：`FLOORS` 严禁包含 `"danger"`；`guardian` 不得覆盖 `workspaceRules deny/ask` 与 `execPolicy deny/ask`，也不得将一次性放行落盘为永久规则。
3. **绝不弱化 `execPolicy` 与 `CAS`**：禁止为解释器包装（`bash -c` / `node -e` / `powershell -Command`）生成宽泛 allow 规则；禁止跳过 `checkBeforeWrite` Read-Before-Edit 校验。
4. **绝不突破 E2E 零明文与 `llmMask` 单向性**：SessionLog / Spill / Mask 对照表严禁上行云端 WS；`llmMask` 绝不在流式输出阶段尝试还原占位符。
