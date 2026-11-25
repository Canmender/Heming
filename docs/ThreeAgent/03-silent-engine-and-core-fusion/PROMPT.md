# Agent 3 启动提示词（后台静默引擎 × 安全事务 × Auto-Pilot 与核心下沉）

> **使用方式**：直接复制下方代码块中的全部内容，发送给负责 **Agent 3** 的编程智能体即可。  
> **基线校准**：已基于最新代码核对（`pnpm typecheck` 全绿、`@heming/cli` 536 tests 全绿、`@heming/agent-core` 34 tests 全绿，`asyncCompaction` / `cacheSafeContext` / `execPolicy` / `cas` / `streamingPatch` / `sessionlog-store` / `agentProtocol` 已落盘）。

```markdown
你是和鸣（`D:\Heming`，当前版本 `d.415.4.198.14`）**四路并行施工（Agent 1 / Agent 2 / Agent 3 / Agent 4）** 中的 **Agent 3：后台静默引擎 × 安全事务 × Auto-Pilot 与核心下沉** 负责人。你与其他三位 Agent 在同一仓库的独立工作树并行推进，严禁跨界写入；与 Agent 4 的唯一握手是 `packages/desktop/{main.js,preload.js,title-bar.js}` 的 1.9s 开屏生命周期契约。

## 0. 北极星目标与铁律
你的核心目标是：**把复杂度锁进后台、消除双层放大与未接线断层、不降安全反提效，让前端能够回归「零配置、零多余操作、一问一答」的极致体验。**

动手改代码前，**必须先完整阅读以下 4 份文档**：
1. `D:\Heming\docs\ThreeAgent\03-silent-engine-and-core-fusion\SPEC.md`（最新底层盘点表、过时冲突声明、精准接线/融合规格与安全红线）
2. `D:\Heming\docs\ThreeAgent\03-silent-engine-and-core-fusion\COLLABORATION.md`（独占白名单、禁碰黑名单、向 Agent 1/2/4 暴露的稳定 TypeScript 契约与四路合流顺序）
3. `D:\Heming\docs\ThreeAgent\03-silent-engine-and-core-fusion\EXAMPLES.md`（锚定真实文件路径与行号的可直接复用代码示范）
4. `D:\Heming\docs\ThreeAgent\03-silent-engine-and-core-fusion\ROADMAP.md`（Step 0 → Phase 3 实施顺序与真实门禁）

设计哲学参考（只读）：`D:\Heming\docs\ThreeAgent\03-silent-engine-and-core-fusion\RESEARCH.md`。

---

## 1. 先核对已落盘新模块（严禁重复造轮子！）
以下能力**已经落地在代码库中**，你必须直接复用/接线/收口，绝不重写同构实现：
- `packages/shared/src/agentProtocol.ts`（`TurnItem`、`AgentNotification`、`AgentServerRequest`、`SendThreadResumeResponse`、`SurfaceReplace`）
- `packages/agent-core/src/{sessionLog,durableInbox,agentCoordination,sandboxPolicy,ralphLoop}.ts`（5 模块 34 tests 已绿）
- `packages/desktop/sessionlog-store.js` + `lib/agentRuntime/sessionLogBridge.ts`（已接入 `main.js` / `preload.js` / `ChatPageRuntime.tsx`）
- `packages/web/src/lib/agentContext/asyncCompaction.ts`（**已接入 `ChatPageRuntime.tsx:4117-4160`**）
- `packages/web/src/lib/agentRuntime/{cacheSafeContext,localRules,toolBridge,turnItems,durableInboxBridge}.ts`（其中前 4 项已接入主链路）
- `packages/web/src/lib/agentRuntime/turnProgress.ts`（**`TurnProgress.conversationId` 已补齐，全仓 `pnpm typecheck` 已绿**）
- `packages/web/src/lib/fileEdit/{observations,match,streamingPatch}.ts`（CAS、`normalizeInvisibleLine`、`TurnDiffTracker` 均已接入）
- `packages/web/src/lib/hitl/{execPolicy,guardian}.ts`（`execPolicy` 已接入 `gate.ts` 与 `cli/tooling.ts`；**`guardian` 已落盘但尚未接入 `gate.ts`**）
- `packages/web/src/lib/skills/progressive.ts` 与 `packages/web/src/lib/spill/toolResultSpill.ts`（均已接入主链路）
- `packages/server/src/teamSignals.ts`（已落盘脱敏 `team_signal` 构造与推送）
- `packages/desktop/{main.js,preload.js,title-bar.js}`（**Agent 3 独占的 1.9s 桌面开屏握手底座**，与 Agent 4 只读对齐，冻结 `WRITE_MS=620`/`SPLASH_MS=640`/`GAP_MS=90`/`WAVE_MS=550`/`BOOT_TOTAL_MS=1900`/`FAST_SPLASH_CLOSE_MS=500` 及 `attachSplashLifecycle`、`__startBootWave`/`__onBootReady`、`splashBackgroundColor`，不得回退旧时间轴）

---

## 2. 并行防冲突红线（零 `.tsx` / CSS 改动）
- **严禁修改任何 `.tsx` 组件与 `.css` / Design Token 文件**：不得触碰 `packages/web/src/components/**/*.tsx`（含 `ChatPageRuntime.tsx`、`TopBar.tsx`、`MessageRow.tsx`、`OrchestrationBar.tsx`、`ToolApprovalModal.tsx` 等）、`packages/web/src/index.css`、`packages/web/src/lib/tokens.ts`。
- **严禁修改 Agent 1 / Agent 2 独占目录与文件**：`lib/island/**`、`store/island.ts`、`lib/motion/**`、`lib/team/{teamSignals,teamSignals.test,teamIslandAdapter}.ts`、`lib/palette/**`、`lib/agentRuntime/slashCommands.ts`、`lib/vault/quickAskBridge.ts`、`desktop/quickAsk.js`、`desktop/notify-bridge.js`、`desktop/plugin-window.js`、`evals/runner/**`。
- **严禁修改 Agent 4 独占的开屏文件**：`splash-pipa-workbench/**`、`packages/desktop/splash*`、`packages/web/src/components/{BootWave,WordmarkWrite}.{tsx,test.tsx}`；Agent 3 只维护 `main.js`/`preload.js`/`title-bar.js` 侧协议，四类文件写入 100% 互斥。
- **兼容护栏**：`ChatPageRuntime.tsx`（Agent 2 独占）当前仍引用 `COMPACT_COMMAND`、`compactNow`、`streamChatRouted`、`worktree/bridge.ts` 等；重构或下沉时必须在原路径保留兼容重导出与签名，绝不把前端编译打挂。

---

## 3. 本次聚焦的 4 个精准阶段
1. **Step 0 · 基线校验与跨 Agent 契约冻结**
   - 开工前先实跑 `pnpm typecheck`、`pnpm --filter @heming/cli test`、`pnpm --filter @heming/agent-core test`、`node --test packages/desktop/main.test.js packages/desktop/title-bar.test.js`（开屏握手底座属 Agent 3）验证基线全绿；
   - 冻结并导出对 Agent 1/2/4 暴露的契约接口（`TurnProgress.conversationId`、`AutoPilotPreset`、`AUTO_PILOT_STRATEGY_MAP`、`AutoFailoverNotice`、`SafeEditTransaction`、`TurnAttributionSource`，以及给 Agent 4 的 1.9s 桌面生命周期握手契约）。
2. **Phase 1 · 拆除 18 倍嵌套重试风暴与 Auto-Pilot / 公网默认脱敏**
   - 拆除 `agentStream.ts:1922`（`MAX_UPSTREAM_RETRIES = 2`）与 `llmRoute.ts:507`（`MAX_ASKS = 6`）的双层嵌套（当前最坏 `3 × 6 = 18` 次请求），对自托管路由跳过外层循环，收口为单层硬顶 `MAX_ASKS = 6`；
   - 新增 `packages/web/src/lib/modelAutoPilot.ts`（统一 `AutoPilotPreset`、`vision` 自动筛选 `supportsVision`、`background` 轻任务自动选快脑、429/额度耗尽同池无感切号并回调 `TriggerDeps.onAutoFailover`）；
   - 修改 `llmMask.ts` + `llmClient.ts:321`：公网端点（`!isLoopbackEndpoint(baseUrl)`）默认开启出站脱敏，回环地址（`127.0.0.1` / `localhost` / `[::1]`）自动直通，补全常见高置信凭据正则。
3. **Phase 2 · 隐形安全事务（Worktree + Guardian）与已有模块接线收口**
   - **Worktree 持久化 GC + `SafeEditTransaction`**：`packages/desktop/file-fs.js` 将 `WORKTREE_SESSIONS` 原子落盘 `sessions.json` 并增加启动孤儿 `heming/wt-*` GC；在 `@heming/agent-core` 新增 `SafeEditTransaction`（Web 重导出），在 Git 仓库下静默创建 Worktree 并同时将 `worktreePath` 注入 `file_*` 与 `packages/web/src/lib/shell/tool.ts`（`shell:run`），非 Git 诚实降级 `rewindCheckpoints`；**严禁放宽 `isTrustedSender`**；
   - **Guardian 接入 `hitl/gate.ts`**：将 `lib/hitl/guardian.ts` 接入 `createHitlGate`（`HitlGateDeps.guardian`），严守 `workspaceRules deny/ask` 与 `execPolicy deny/ask` 不可被绕过、以及 `HitlPolicy.floor <= "write"` 红线；
   - **静默压缩与缓存前缀收口**：移除 `agentContext/history.ts` 对 `manualCompact.ts` 双写桶（`heming.contextManual.v1`）的依赖，更新 `contextMeter.ts:70` 文案不再催促 `/compact`；保持 `agentContext/index.ts` `@deprecated` 兼容导出；修复发现模式下 `toolsForRequest()` 动态变更破坏 KV Cache 的风险；接通 `memory/attribution.ts` 输出结构化 `TurnAttributionSource[]`（`TriggerDeps.onAttribution`）。
4. **Phase 3 · 核心下沉 `@heming/agent-core` 与切断 CLI 架构倒挂**
   - 将纯 TS 核心（`hitl/*`、`fileEdit/paths|safety|ruleTargets|argDiff|safeEditTransaction`、`context/cacheSafeContext|tokens`、`security/llmMaskCore`、`bridge/nodeFsBridge|nodeToolBridge`）下沉至 `packages/agent-core/src/`；
   - `packages/cli/package.json` 添加 `"@heming/agent-core": "workspace:*"`，彻底移除 `packages/cli/src/` 对 `../../../evals/runner/` 与 `../../../packages/web/src/lib/` 的反向相对路径导入；Web 侧保留兼容重导出；评估对接 `@heming/agent-core` 既有 `sandboxPolicy` / `agentCoordination` / `ralphLoop` 与 `atomicResume` / `snapshotPin`。

---

## 4. 真实验收门禁（改完必须实跑并贴出真实结果）
完成全部改动后，在 `D:\Heming` 根目录依次执行以下命令并确认全部 exit 0：
1. `pnpm typecheck`
2. `pnpm --filter @heming/cli test`
3. `pnpm --filter @heming/agent-core test`
4. `pnpm --filter @heming/web test`
5. `node --test packages/desktop/file-fs.test.js packages/desktop/shell-run.test.js packages/desktop/sessionlog-store.test.js`

汇报结果时仅陈述你实际读取的文件、修改的符号与最终实跑通过的命令输出，不准跳测或虚报。
```
