# Agent 3 文件边界与跨 Agent 接口契约

> **并行安全第一准则**：三名 Agent 同时在 `D:\Heming` 工作，严禁跨越文件白名单修改属于 Agent 1 或 Agent 2 的文件。任何跨界契约变更必须通过本文件定义的稳定 TypeScript 接口衔接。

---

## 一、Agent 3 独占可改文件白名单

Agent 3 **仅允许**创建或修改以下路径范围内的文件：

### 1.1 Step 0 止血与 Progress 契约
- `packages/cli/src/tooling.ts`
- `packages/cli/src/tooling.test.ts`
- `packages/cli/src/run.test.ts`
- `packages/web/src/lib/agentRuntime/turnProgress.ts`（及其同名 `.test.ts`）

### 1.2 隐形自愈大脑路由与默认脱敏（Auto-Pilot + Mask）
- `packages/web/src/lib/llmRoute.ts`（及其测试 `llmRoute.test.ts`、`llmRoute.strategies.test.ts`）
- `packages/web/src/lib/modelAutoPilot.ts`（新增，或对应测试）
- `packages/web/src/lib/agentStream.ts`（及其测试 `agentStream*.test.ts`）
- `packages/web/src/lib/agentRuntime/upstreamRetry.ts`（及 `.test.ts`）
- `packages/web/src/lib/llmClient.ts`（仅出站脱敏调用及流式适配，及 `.test.ts`）
- `packages/web/src/lib/llmMask.ts`（及 `.test.ts`）
- `packages/web/src/lib/modelCaps.ts`（仅只读能力查询/视觉筛选辅助，**不改** `store/llm.ts` 中被 Agent 2 ModelPage UI 强依赖的表单态，除非向后兼容只读扩展）

### 1.3 后台静默压缩、Cache-Safe 与零模型溯源
- `packages/web/src/lib/agentContext/history.ts`
- `packages/web/src/lib/agentContext/manualCompact.ts`（清理双写逻辑；若被 `ChatPageRuntime.tsx` 引用，保留 `index.ts` `@deprecated` 兼容空壳/别名直至 Agent 2 清理）
- `packages/web/src/lib/agentContext/contextMeter.ts`（仅修改阈值文案与静默判定）
- `packages/web/src/lib/agentContext/index.ts` & `compact.test.ts`
- `packages/web/src/lib/agentRuntime/cacheSafeContext.ts`（及 `.test.ts`）
- `packages/web/src/lib/memory/attribution.ts`、`runRecorder.ts`（及对应 `.test.ts`）

### 1.4 隐形安全事务引擎（Worktree + Guardian + Shell）
- `packages/desktop/file-fs.js` & `packages/desktop/file-fs.test.js`
- `packages/desktop/shell-run.js` & `packages/desktop/shell-run.test.js`
- `packages/web/src/lib/worktree/bridge.ts`（及 `.test.ts`）
- `packages/web/src/lib/fileEdit/rewindCheckpoints.ts`（及 `.test.ts`）
- `packages/web/src/lib/shell/tool.ts`（`cwd` 事务注入与测试）
- `packages/web/src/lib/hitl/gate.ts`、`guardian.ts`、`execPolicy.ts`、`workspaceRules.ts`（及对应 `.test.ts`）

### 1.5 核心下沉 `@heming/agent-core` 与 CLI 脱钩
- `packages/agent-core/package.json`、`packages/agent-core/tsconfig.json`、`packages/agent-core/src/**`（全部由 Agent 3 独占构建与测试）
- `packages/cli/package.json`、`packages/cli/src/**`（切断 `evals/runner/` 导入、对接 `@heming/agent-core`）
- `packages/web/src/lib/hitl/*`、`packages/web/src/lib/fileEdit/*` 中对应下沉模块的**纯重导出薄壳**（保持既有导出名 100% 兼容）

---

## 二、严禁触碰文件黑名单（绝对红线）

Agent 3 **严禁新建、编辑或删除**以下任何文件：

1. **所有 React UI 组件与样式（零例外）**：
   - `packages/web/src/components/**/*.tsx`（尤其是 `ChatPageRuntime.tsx`、`OrchestrationBar.tsx`、`MessageRow.tsx`、`ComposerBanner.tsx`、`ToolApprovalModal.tsx`、`TopBar.tsx`、`HomePage.tsx`、`TeamPage.tsx`、`TeamWorkspace.tsx`、`ModelPage.tsx`、`SettingsPage.tsx`、`BootWave.tsx`、`CommandPalette.tsx`、`NotificationCenter.tsx`）
   - `packages/web/src/index.css` 及任何 `*.css`
   - `packages/web/src/lib/tokens.ts` 及 `tokens.test.ts` / `designScales.test.ts`
2. **Agent 1 独占目录与文件**：
   - `packages/web/src/lib/island/**`（含 `adapters.ts`、`scheduler.ts`、`types.ts`、`labels.ts`）
   - `packages/web/src/store/island.ts`
   - `packages/web/src/lib/motion/**`、`packages/web/src/components/island/**`
   - `packages/desktop/plugin-window.js`、`notify-bridge.js`（除非仅同步只读契约，不可改动窗口/通知策略）
3. **Agent 2 独占目录与文件**：
   - `packages/web/src/lib/team/teamSignals.ts`、`teamSignals.test.ts`、`teamIslandAdapter.ts`
   - `packages/web/src/lib/palette/actions.ts`
   - `packages/web/src/lib/agentRuntime/slashCommands.ts`
   - `packages/web/src/lib/vault/quickAskBridge.ts`、`packages/desktop/quickAsk.js`
4. **测试评估目录**：
   - `evals/runner/**`（Agent 3 负责把 CLI 从对 `evals/runner/` 的依赖中**拆离**，禁止为了省事反改 `evals/`）。

---

## 三、Agent 3 向 Agent 1 / Agent 2 暴露的稳定 TypeScript 契约

> 以下类型与函数签名一旦导出即视为跨 Agent 稳定协议，Agent 3 修改内部实现时必须严格保持签名兼容。

### 3.1 向 Agent 1（灵动岛适配器）暴露的契约

1. **`TurnProgress`（`packages/web/src/lib/agentRuntime/turnProgress.ts`）**
   ```ts
   export interface TurnProgress {
     /** 所属会话 id（Agent 1 `island/adapters.ts` 消费）。 */
     conversationId?: string;
     round: number;
     phase: "round" | "tool";
     tool: string | null;
     at: number;
     startedAt: number;
     tools: number;
     done: boolean;
     endedAt: number | null;
     firstTokenAt?: number | null;
     toolMs?: number;
     stopped?: boolean;
     chars?: number;
   }
   ```
   - **行为契约**：`recordTurnProgress(conversationId, ...)` 与 `hydrateTurnSummaries()` 写入的每条快照必须赋值 `conversationId`。

2. **Auto-Pilot 故障切换与压缩静默事件钩子（`packages/web/src/lib/agentStream.ts` / `llmRoute.ts`）**
   ```ts
   export interface AutoFailoverNotice {
     fromModel: string;
     toModel: string;
     reason: "rate_limit" | "quota_exhausted" | "transient" | "vision_required";
   }
   ```
   - 通过 `TriggerDeps.onAutoFailover?: (info: AutoFailoverNotice) => void`（或 `onAttempt` 兼容字段）暴露给接入层，便于 Agent 1 灵动岛按需轻量提示而不弹阻塞模态框。

### 3.2 向 Agent 2（主画布、模型与安全结算交互）暴露的契约

1. **`SafeEditTransaction` 事务契约（`@heming/agent-core` 导出，Web 重导出）**
   ```ts
   export type SafeEditMode = "none" | "worktree" | "checkpoint";

   export interface SafeEditSummary {
     mode: SafeEditMode;
     worktreeId?: string;
     worktreePath?: string;
     branch?: string;
     changedFiles: string[];
     /** 非 Git 回退模式时如实列出执行过的命令。 */
     commands: string[];
   }

   export interface SafeEditSettleResult {
     ok: boolean;
     action: "commit" | "rollback";
     mode: SafeEditMode;
     error?: string;
     /** 若 diff 截断或存在需人工核对的命令，如实返回提示文案。 */
     warning?: string;
   }

   export interface SafeEditTransaction {
     readonly mode: SafeEditMode;
     /** 返回当前事务应注入给 file_* 与 shell:run 的统一工作目录。 */
     effectiveCwd(fallbackCwd: string): string;
     /** 首个 write 或 shell:run 前调用，自动探测 Git 并按需静默创建 Worktree。 */
     ensureIsolated(kind: "file" | "shell", targetRoot: string): Promise<SafeEditMode>;
     /** 用户最终二元决策：「合入」或「撤回」。 */
     commit(): Promise<SafeEditSettleResult>;
     rollback(): Promise<SafeEditSettleResult>;
     summary(): SafeEditSummary;
   }
   ```

2. **零额外模型调用 `[来源]` 数据契约（`packages/web/src/lib/memory/attribution.ts` / `agentStream.ts`）**
   ```ts
   export interface TurnAttributionSource {
     id: string;
     kind: "memory" | "vault" | "team_knowledge";
     title: string;
     hits: string[];
     layer?: "semantic" | "episodic" | "working";
     path?: string;
     line?: number;
     excerpt?: string;
   }
   ```
   - 通过 `TriggerDeps.onAttribution?: (streamId: string, sources: TurnAttributionSource[]) => void` 输出；Agent 2 可直接在 `MessageRow` 渲染可点 `[来源]` 角标与侧滑预览，无需二次请求模型。

3. **Auto-Pilot 路由与 3 档模板映射（`packages/web/src/lib/modelAutoPilot.ts` / `llmRoute.ts`）**
   ```ts
   export type AutoPilotPreset = "balanced" | "frugal" | "resilient";
   export type AutoPilotPurpose = "primary" | "vision" | "background";

   /** 将前端 3 张模板卡直接映射为底层 RouteStrategy，隐藏 20+ 参数。 */
   export const AUTO_PILOT_STRATEGY_MAP: Record<AutoPilotPreset, RouteStrategy>;
   ```
   - 保证 Agent 2 将 `ModelPage` 瘦身为 3 档模板卡时有确定性、无参数泄露的底层入口。

4. **兼容过渡契约（并行期不断链）**
   - `packages/web/src/lib/agentContext/index.ts` 在 Agent 2 删除 `ChatPageRuntime.tsx` 中 `/compact` 处理前，暂时保留 `export { compactNow } from "./history.js"` 与 `@deprecated export const COMPACT_COMMAND = "/compact"`。
   - `packages/web/src/lib/hitl/policy.ts` 保持 `FLOORS: RiskLevel[] = ["read", "write"]` 不变，确保 Agent 2 将设置页合并为单一安全分段控件时夹紧校验继续生效。
