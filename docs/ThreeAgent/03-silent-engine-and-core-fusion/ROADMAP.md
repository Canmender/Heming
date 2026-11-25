# Agent 3 分阶段实施技术路线图（ROADMAP）

> **基线校准**：今日实测全仓 `pnpm typecheck` 已 **PASS（exit 0）**，`@heming/cli`（23 文件 536 tests）、`@heming/agent-core`（5 文件 34 tests）、`@heming/desktop`（151/152 pass）已全绿；`asyncCompaction`、`cacheSafeContext`、`localRules`、`progressive`、`cas`、`streamingPatch`、`execPolicy`、`sessionlog-store` 均已落盘接线。  
> **执行策略**：跳过已修复的旧红灯，聚焦「消 18x 重试风暴 → 隐形事务与未接线模块收口 → 核心下沉 `@heming/agent-core` 与 CLI 脱钩」。

---

## Step 0 · 基线确认与跨 Agent 契约冻结

- **目标**：确认全仓编译/单测基准，锁定 Agent 1/2/4 依赖的 TypeScript 接口与桌面 1.9s 握手契约，严禁打破现有绿灯。
- **核心动作**：
  1. 实跑基线验证：`pnpm typecheck`、`pnpm --filter @heming/cli test`、`pnpm --filter @heming/agent-core test`、`node --test packages/desktop/file-fs.test.js packages/desktop/shell-run.test.js packages/desktop/sessionlog-store.test.js packages/desktop/main.test.js packages/desktop/title-bar.test.js`（后两项属 Agent 3 持有的开屏握手底座）。
  2. 核对并冻结已有契约：`TurnProgress.conversationId`（`lib/agentRuntime/turnProgress.ts:18`）、`HitlPolicy.FLOORS = ["read", "write"]`（`lib/hitl/policy.ts:94`）。
  3. 在规划类型文件预声明跨界导出口径：`AutoPilotPreset`、`AUTO_PILOT_STRATEGY_MAP`、`AutoFailoverNotice`、`SafeEditTransaction`、`TurnAttributionSource`。
  4. **与 Agent 4 对齐桌面 1.9s 握手**：冻结 `main.js`/`preload.js`/`title-bar.js` 侧协议（`WRITE_MS=620`/`SPLASH_MS=640`/`GAP_MS=90`/`WAVE_MS=550`/`BOOT_TOTAL_MS=1900`、`attachSplashLifecycle` 返回四方法、`__startBootWave`/`__onBootReady`、`splashBackgroundColor`）；本 Agent 零写入 `splash*` / `BootWave` / `WordmarkWrite`，配合 Agent 4 独立并行开发。
- **本步通过标准**：零源码回退、现有全套基线保持 100% 通过；`git diff --name-only` 自检四路文件边界无重叠。

---

## Phase 1 · 拆嵌套重试风暴与零配置 Auto-Pilot（管道 4）

- **目标**：消灭 `3×6=18` 倍请求放大，落地视觉/轻模型自动分流、429 同池切号与公网默认脱敏。
- **核心动作**：
  1. **拆除双层嵌套重试**：
     - 在 `packages/web/src/lib/llmRoute.ts` 为 `streamChatRouted` 挂载自托管标记 `isSelfManagedStreamChat`；
     - 在 `packages/web/src/lib/agentStream.ts:1922` 对自托管路由跳过外层 `MAX_UPSTREAM_RETRIES` 循环，统一收口为单层硬顶 `MAX_ASKS = 6`；
     - 放开 `llmRoute.ts:516` 单候选死透传限制，支持 429/额度耗尽前在同池健康候选无感补位，并透传 `TriggerDeps.onAutoFailover`。
  2. **新增 `packages/web/src/lib/modelAutoPilot.ts`**：
     - 导出 `AUTO_PILOT_STRATEGY_MAP`（`"balanced" | "frugal" | "resilient"`）与 `resolveAutoPilotProfile("primary" | "vision" | "background", ...)`；
     - 含图自动过滤 `supportsVision === true`；后台压缩/Guardian 任务自动选择低 TTFT 轻量健康模型。
  3. **公网默认出站脱敏**：
     - 在 `packages/web/src/lib/llmMask.ts` 落地 `isLoopbackEndpoint`、`shouldMaskOutbound` 及扩充 `sk-ant-*` / `AKIA*` / 私钥头高置信正则；
     - 在 `packages/web/src/lib/llmClient.ts:321` 切换为 `shouldMaskOutbound(profile)`（公网默认开启、回环直通，保留显式关闭）。
- **本步通过标准**：
  - 模拟 429 压测单测中，单次触发 `agentStream` + `streamChatRouted` 实际调用上游次数严格 `<= 6`；
  - `llmMask.test.ts` 与 `llmClient.test.ts` 覆盖公网默认脱敏、回环直通、`mask: false` 尊重覆盖。

---

## Phase 2 · 隐形安全事务与已有模块接线收口（管道 2 + 3）

- **目标**：打通 `SafeEditTransaction`、Worktree 持久化 GC 与 `guardian` 接入；收口 `asyncCompaction` / `manualCompact` / `attribution` / KV Cache 前缀。
- **核心动作**：
  1. **Worktree 持久化 GC + `SafeEditTransaction`**：
     - `packages/desktop/file-fs.js` 将 `WORKTREE_SESSIONS` 原子落盘至 `sessions.json` 并实现启动 `hydrateAndGcWorktrees`（自动清理干净孤儿 `heming/wt-*`，保留有改动条目）；
     - 新增 `SafeEditTransaction` 状态机（懒隔离 Git Worktree、非 Git 回退 `rewindCheckpoints`），并接入 `packages/web/src/lib/shell/tool.ts` 使 `run_command` 与 `file_*` 共享统一 `worktreePath` 作为 `cwd`；
     - **严守安全红线**：`isTrustedSender`（`file-fs.js:1995`、`shell-run.js:863`）一字不动。
  2. **`guardian.ts` 接入 `hitl/gate.ts`**：
     - 在 `HitlGateDeps` 增加可选 `guardian` 注入；仅评估常规 `policy.allowed === "ask"` 项，**严禁绕过 `workspaceRules deny/ask`、`execPolicy deny/ask` 与 `strict` 档**，单次放行不持久化永久规则，用户拒绝同步推进 `recordDenial()` 3 次熔断。
  3. **静默压缩、KV Cache 稳定性与零模型溯源**：
     - 清理 `agentContext/history.ts` 对 `manualCompact.ts`（`heming.contextManual.v1`）的双写读写，全部统一进 `SummaryCache`；更新 `contextMeter.ts:70` 为后台静默整理文案；在 `agentContext/index.ts` 保留兼容导出；
     - 修复 `agentStream.ts:1709-1733` 发现模式下 `toolsForRequest()` 频繁变动问题，并用 `snapshotPin` 锁死多轮工具循环 `systemHash` / `toolsHash` 零漂移；
     - 在 `memory/attribution.ts` 实现 `buildTurnAttribution`，并在 `agentStream.ts` 通过 `TriggerDeps.onAttribution` 零模型调用输出 `TurnAttributionSource[]`。
- **本步通过标准**：
  - `node --test packages/desktop/file-fs.test.js packages/desktop/shell-run.test.js` 全绿（含 `sessions.json` 重启恢复 GC 与 `isTrustedSender` 拒绝测试）；
  - `hitl/gate.test.ts` 全绿并覆盖 Guardian 放行/降级/熔断及硬规则不可绕过；
  - `compact.test.ts`、`attribution` 与缓存前缀多轮测试全绿。

---

## Phase 3 · 核心下沉 `@heming/agent-core`、CLI 脱钩与全仓门禁

- **目标**：消除 CLI 对 `evals/runner/` 和 `web/src/lib/` 的架构倒挂，衔接 `@heming/agent-core` 既有模块并跑通全仓门禁。
- **核心动作**：
  1. **下沉纯逻辑内核至 `packages/agent-core/src/`**：
     - 迁移/新建 `hitl/*`、`fileEdit/{paths,ruleTargets,safety,argDiff,safeEditTransaction}`、`context/{tokens,cacheSafeContext}`、`security/llmMaskCore`、`bridge/{nodeFsBridge,nodeToolBridge}`；
     - 将 `packages/web/src/lib/` 对应路径改造为从 `@heming/agent-core` 纯重导出（保留浏览器存储适配器），确保 Agent 1 / Agent 2 的既有 import 100% 兼容。
  2. **彻底切断 CLI 反向依赖**：
     - `packages/cli/package.json` 引入 `"@heming/agent-core": "workspace:*"`；
     - 移除 `packages/cli/src/{tooling,mcpCatalog,projectRules}.ts` 对 `../../../evals/runner/` 的全部依赖，并将 `cli/src/` 中对 `../../../packages/web/src/lib/` 的纯逻辑引用切至 `@heming/agent-core`。
  3. **既有新模块对齐评估**：
     - 核查并补全 `desktop/shell-run.js` 与 `packages/agent-core/src/sandboxPolicy.ts` 受保护路径校验的一致性；
     - 补充 `atomicResume`、`ralphLoop`、`agentCoordination` 宿主集成边界单测。
- **最终验收门禁（全部必须实跑且 exit 0）**：
  ```powershell
  pnpm typecheck
  pnpm --filter @heming/cli test
  pnpm --filter @heming/agent-core test
  pnpm --filter @heming/web test
  node --test packages/desktop/file-fs.test.js packages/desktop/shell-run.test.js packages/desktop/sessionlog-store.test.js packages/desktop/main.test.js packages/desktop/title-bar.test.js
  ```

> **四路合流与并行协调**：推荐合流顺序 `Agent 3 → Agent 1 → Agent 4 → Agent 2`（与 `README.md §4.1` 一致）。Agent 3 作为第 1 顺位冻结 `main.js`/`preload.js`/`title-bar.js` 握手协议后，Agent 4 可独立并行开发 `splash*` 与 `BootWave`/`WordmarkWrite`；两者文件写入 100% 互斥，Agent 3 全程零 `.tsx`/CSS 改动。合流前统一执行 `git diff --name-only` 核对白名单。
