# Agent 3 协作文档：文件边界、稳定契约与合流顺序

> **并行安全第一准则**：四名 Agent（Agent 1 / Agent 2 / Agent 3 / Agent 4）同时在 `D:\Heming` 工作，严禁跨越文件白名单修改属于其他 Agent 的文件。Agent 3 **零 `.tsx` / CSS 修改**；所有跨界能力通过本文件约定的稳定 TypeScript 契约与兼容重导出衔接。

---

## 一、Agent 3 独占可改文件白名单

Agent 3 **仅允许**创建或修改以下路径范围内的文件（及对应 `.test.ts` / `.test.js`）：

### 1.1 隐形自愈大脑路由与默认脱敏（Auto-Pilot + Mask）
- `packages/web/src/lib/llmRoute.ts`（及其测试 `llmRoute.test.ts`、`llmRoute.strategies.test.ts`）
- `packages/web/src/lib/modelAutoPilot.ts`（新增，及对应 `.test.ts`）
- `packages/web/src/lib/agentStream.ts`（及其测试 `agentStream*.test.ts`）
- `packages/web/src/lib/agentRuntime/upstreamRetry.ts`（及 `.test.ts`）
- `packages/web/src/lib/llmClient.ts`（出站脱敏开关接入与流式适配，及 `.test.ts`）
- `packages/web/src/lib/llmMask.ts`（及 `.test.ts`）
- `packages/web/src/lib/modelCaps.ts`（仅只读能力查询/视觉与轻模型辅助；**不破坏** `store/llm.ts` 被 Agent 2 `ModelPage` 强依赖的表单结构）

### 1.2 后台静默压缩、Cache-Safe 与零模型溯源
- `packages/web/src/lib/agentContext/history.ts`
- `packages/web/src/lib/agentContext/manualCompact.ts`（去除双写桶调用；在 `index.ts` 保留 `@deprecated` 兼容导出直至 Agent 2 摘除 `ChatPageRuntime.tsx` 中 `/compact`）
- `packages/web/src/lib/agentContext/contextMeter.ts`（中性静默文案更新）
- `packages/web/src/lib/agentContext/asyncCompaction.ts`（如需配合前缀对齐/轻量模型接线微调）
- `packages/web/src/lib/agentContext/index.ts` & `compact.test.ts`
- `packages/web/src/lib/agentRuntime/cacheSafeContext.ts`、`localRules.ts`、`snapshotPin.ts`、`atomicResume.ts`（及 `.test.ts`）
- `packages/web/src/lib/memory/attribution.ts`、`runRecorder.ts`（及对应 `.test.ts`）

### 1.3 隐形安全事务引擎（Worktree + Guardian + Shell + Sandbox）
- `packages/desktop/file-fs.js` & `packages/desktop/file-fs.test.js`
- `packages/desktop/shell-run.js` & `packages/desktop/shell-run.test.js`
- `packages/desktop/magpie-proxy.js` & `packages/desktop/magpie-proxy.test.js`（仅只读核对或必要兼容扩展）
- `packages/web/src/lib/worktree/bridge.ts`（及 `.test.ts`）
- `packages/web/src/lib/fileEdit/rewindCheckpoints.ts`（及 `.test.ts`）
- `packages/web/src/lib/shell/tool.ts`（`cwd` 事务注入与测试）
- `packages/web/src/lib/hitl/gate.ts`、`guardian.ts`、`execPolicy.ts`、`workspaceRules.ts`、`policy.ts`（及对应 `.test.ts`）

### 1.4 核心下沉 `@heming/agent-core` 与 CLI 脱钩
- `packages/agent-core/package.json`、`packages/agent-core/tsconfig.json`、`packages/agent-core/src/**`（Agent 3 独占构建与单测）
- `packages/cli/package.json`、`packages/cli/src/**`（引入 `@heming/agent-core`，切断对 `evals/runner/` 与 `packages/web/src/lib/` 的反向相对路径导入）
- `packages/web/src/lib/hitl/*`、`packages/web/src/lib/fileEdit/*` 中对应下沉模块的**纯重导出薄壳**（保持既有导出名 100% 向后兼容）
- `packages/shared/src/agentProtocol.ts`（仅在需要向后兼容扩展字段时可增量追加，严禁修改 `schemas.ts` 服务端密文契约）

### 1.5 桌面主进程 1.9s 开屏握手底座（与 Agent 4 的唯一跨栈接缝）
- `packages/desktop/main.js` & `packages/desktop/main.test.js`
- `packages/desktop/preload.js` & `packages/desktop/preload.test.js`
- `packages/desktop/title-bar.js` & `packages/desktop/title-bar.test.js`
- `packages/desktop/package.json` & `packages/desktop/package-files.test.js`

> 上述文件由 **Agent 3 独占维护**（README 中归入 Agent 3 的 `packages/desktop/**` 除 `splash*` 外白名单）；Agent 4 只读对齐，严禁修改。Agent 3 **不得**修改 `splash-config.js`、`splash-lifecycle.js`、`splash.html` 等 `splash*`（归 Agent 4），仅冻结下列握手协议供其消费：
> - 时间轴常量：`WRITE_MS=620`、`SPLASH_MS=640`、`GAP_MS=90`、`WAVE_MS=550`、`BOOT_TOTAL_MS=1900`、`FAST_SPLASH_CLOSE_MS=500`（`packages/desktop/splash-config.js` 真实导出，见该文件 L11-15/L30/L88-96）；
> - 生命周期：`attachSplashLifecycle({ splash, mainWin, now, setTimer, clearTimer, reducedMotion?, fast?, onBootDone? })` 返回 `{ abort, setReducedMotion, skip, notifyBootDone }`，导出 `BOOT_WAVE_SNIPPET`；
> - 跨进程信号：`window.heming.__startBootWave` / `window.heming.__onBootReady(cb)`，以及 `?theme=light|dark` 加载 `splash.html`；
> - 原生底色：`splashBackgroundColor(theme, systemDark)` 返回 `#fbfaf7`（浅色）/`#16171a`（深色），与 Agent 4 的 `--splash-bg` 同源。

---

## 二、严禁触碰文件黑名单（绝对红线）

Agent 3 **严禁新建、编辑或删除**以下任何文件：

1. **所有 React UI 组件与样式（零例外）**：
   - `packages/web/src/components/**/*.tsx`（尤其是 `ChatPageRuntime.tsx`、`OrchestrationBar.tsx`、`MessageRow.tsx`、`ComposerBanner.tsx`、`ToolApprovalModal.tsx`、`TopBar.tsx`、`HomePage.tsx`、`TeamPage.tsx`、`TeamWorkspace.tsx`、`ModelPage.tsx`、`SettingsPage.tsx`、`BootWave.tsx`、`WordmarkWrite.tsx`、`CommandPalette.tsx`、`NotificationCenter.tsx`）
   - `packages/web/src/index.css` 及任何 `*.css`
   - `packages/web/src/lib/tokens.ts` 及 `tokens.test.ts` / `designScales.test.ts`
2. **Agent 1 独占目录与文件**：
   - `packages/web/src/lib/island/**`（含 `adapters.ts`、`scheduler.ts`、`types.ts`、`labels.ts`）
   - `packages/web/src/store/island.ts`
   - `packages/web/src/lib/motion/**`、`packages/web/src/components/island/**`
   - `packages/desktop/plugin-window.js`、`notify-bridge.js`、`island-window.js`、`island-bridge.js`、`island-preload.js`
3. **Agent 2 独占目录与文件**：
   - `packages/web/src/lib/team/teamSignals.ts`、`teamSignals.test.ts`、`teamIslandAdapter.ts`
   - `packages/web/src/lib/palette/**`
   - `packages/web/src/lib/agentRuntime/slashCommands.ts`
   - `packages/web/src/lib/vault/quickAskBridge.ts`、`packages/desktop/quickAsk.js`
   - `packages/web/src/lib/api.ts`、`packages/web/src/store/ui.ts`、`packages/web/src/store/chat.ts`
4. **Agent 4 独占开屏目录与文件（开屏动画工作台 × 桌面闪屏 × Web 开屏衔接）**：
   - `splash-pipa-workbench/**`
   - `packages/desktop/splash*`（含 `splash-config.js`、`splash-lifecycle.js`、`splash-lifecycle.test.js`、`splash.html`、`splash.test.js`）
   - `packages/web/src/components/BootWave.{tsx,test.tsx}`
   - `packages/web/src/components/WordmarkWrite.{tsx,test.tsx}`
5. **测试评估目录**：
   - `evals/runner/**`（Agent 3 负责将 CLI 从 `evals/runner/` 依赖中拆离至 `@heming/agent-core`，禁止反改 `evals/`）。

| 归属智能体 | 独占禁碰路径（Agent 3 严禁修改） | 物理互斥说明 |
| :--- | :--- | :--- |
| **Agent 1** | `index.css`、`lib/tokens.ts`、`lib/island/**`、`store/island.ts`、`lib/motion/**`、`components/island/**`、`TopBar.tsx`、`ConversationRail.tsx`、`AccountMenu.tsx`、`NotificationCenter.tsx`、`ToolApprovalModal.tsx`、`packages/desktop/island-*.js` | 视觉底座、灵动岛与外壳，通过 `TurnProgress`/`onAutoFailover` 对接 |
| **Agent 2** | `App.tsx`、`HomePage.tsx`、`ChatPageRuntime.tsx`、`TeamPage.tsx`、`ModelPage.tsx`、`SettingsPage.tsx`、`lib/team/{teamSignals,teamSignals.test,teamIslandAdapter}.ts`（其余 `lib/team/**` 归 Agent 3，与 README 白名单一致）、`lib/palette/**`、`lib/api.ts`、`store/{ui,chat}.ts` | 主画布与三核心面，消费 `SafeEditTransaction`、`TurnAttributionSource`、`AutoPilotPreset` |
| **Agent 4** | `splash-pipa-workbench/**`、`packages/desktop/splash*`、`packages/web/src/components/BootWave.{tsx,test.tsx}`、`packages/web/src/components/WordmarkWrite.{tsx,test.tsx}` | 开屏工作台与闪屏全链路，与 Agent 3 的 `file-fs.js`/`shell-run.js` 零重叠 |

---

## 三、Agent 3 向 Agent 1 / Agent 2 / Agent 4 暴露的稳定 TypeScript 契约

> 以下类型与函数签名一经导出即视为跨 Agent 稳定协议，Agent 3 修改内部实现时必须保持向后兼容，不得随意改名或收窄可选性。

### 3.1 向 Agent 1（灵动岛神经中枢）暴露的契约

1. **`TurnProgress`（`packages/web/src/lib/agentRuntime/turnProgress.ts`）**
   - 现状已声明 `conversationId: string`（L18）并在 `hydrateTurnSummaries()`（L179）和 `recordTurnProgress()`（L242）真实写入；Agent 3 严禁删改该字段或破坏 `listTurnProgress()` 返回的稳定引用语义。

2. **Auto-Pilot 故障切换轻提示钩子（`packages/web/src/lib/agentStream.ts` / `llmRoute.ts`）**
   ```ts
   export interface AutoFailoverNotice {
     fromModel: string;
     toModel: string;
     reason: "rate_limit" | "quota_exhausted" | "transient" | "vision_required";
   }
   ```
   - 通过 `TriggerDeps.onAutoFailover?: (info: AutoFailoverNotice) => void`（及 `onAttempt` 兼容留痕）透出，供 Agent 1 灵动岛发射 P2/P3 轻提示，绝不弹窗阻塞用户。

### 3.2 向 Agent 2（主画布、模型驾舱与安全结算）暴露的契约

1. **`SafeEditTransaction` 事务契约（`@heming/agent-core` 导出，Web `lib/fileEdit` / `lib/worktree` 重导出）**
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
   - 通过 `TriggerDeps.onAttribution?: (streamId: string, sources: TurnAttributionSource[]) => void` 输出；Agent 2 可直接在 `MessageRow` 渲染可点 `[来源]` 角标与侧滑预览，不增加额外 LLM 调用。

3. **Auto-Pilot 路由与 3 档模板映射（`packages/web/src/lib/modelAutoPilot.ts` / `llmRoute.ts`）**
   ```ts
   export type AutoPilotPreset = "balanced" | "frugal" | "resilient";
   export type AutoPilotPurpose = "primary" | "vision" | "background";

   /** 将前端 3 张模板卡直接映射为底层 RouteStrategy，隐藏 20+ 参数。 */
   export const AUTO_PILOT_STRATEGY_MAP: Record<AutoPilotPreset, RouteStrategy>;
   ```

4. **兼容过渡契约（并行期不断链）**
   - `packages/web/src/lib/agentContext/index.ts` 在 Agent 2 清理 `ChatPageRuntime.tsx:124-127,5194,5366` 前，保留 `export { compactNow } from "./history.js"` 与 `@deprecated export const COMPACT_COMMAND = "/compact"`。
   - `packages/web/src/lib/hitl/policy.ts:94` 保持 `export const FLOORS: RiskLevel[] = ["read", "write"]` 不变，确保 Agent 2 收口设置页安全控件时夹紧校验继续生效。

### 3.3 向 Agent 4（开屏全链路）暴露的 1.9s 桌面生命周期契约

> Agent 4 的 `COLLABORATION.md §3 契约 2` 声明「只读消费 Agent 3 的 `main.js`/`preload.js`/`title-bar.js` 生命周期协议」。Agent 3 必须冻结以下符号与语义，不得改名、不得回退时间轴、不得碰 `splash*`：

1. `splash-config.js` 导出常量（由 Agent 4 维护，Agent 3 只读核对）：`WRITE_MS=620`、`SPLASH_MS=640`、`GAP_MS=90`、`WAVE_MS=550`、`BOOT_TOTAL_MS=1900`、`FAST_SPLASH_CLOSE_MS=500`、`FAST_SPLASH_MAX_MS=600`、`splashCloseDelayMs`、`fastSplashCloseDelayMs`、`isFatalLoadFailure`、`shouldShowSplash`、`splashWindowOptions`。
2. `attachSplashLifecycle(...)`（`main.js:722` 调用，Agent 4 实现）返回 `{ abort, setReducedMotion, skip, notifyBootDone }` 并导出 `BOOT_WAVE_SNIPPET`；`main.js` 在 `did-finish-load` 关闭闪屏后注入 `window.heming.__startBootWave()`，`preload.js` 缓冲该信号供 `window.heming.__onBootReady(cb)` 消费，`before-input-event` 触发 `lifecycle.skip()`，`prefers-reduced-motion` 回填 `lifecycle.setReducedMotion(...)`。
3. `title-bar.js:86-88` 的 `splashBackgroundColor(theme, systemDark)` 返回 `#fbfaf7`/`#16171a`，供 `main.js:821` 与 `splash.html` 的 `--splash-bg` 对齐；`splash.html` 严禁出现 `#ffffff`。
4. Agent 3 因 `file-fs.js`/`shell-run.js` 改动而回归桌面测试时，必须一并跑 `node --test packages/desktop/main.test.js packages/desktop/title-bar.test.js`，确保握手契约零漂移；Agent 4 的 `BootWave.{tsx,test.tsx}` / `WordmarkWrite.{tsx,test.tsx}` 与工作台目录归其独占，Agent 3 零写入。

---

## 四、四路并行合流顺序与协调规则

1. **推荐合流顺序：`Agent 3 → Agent 1 → Agent 4 → Agent 2`**（与 `README.md §4.1` 一致）
   - **先合入 Agent 3**：打通 `@heming/agent-core` 构建、落地单层 Auto-Pilot、`SafeEditTransaction`、`TurnAttributionSource` 与 `HitlGate` Guardian 接线，冻结 `main.js`/`preload.js`/`title-bar.js` 的 1.9s 桌面握手协议，同时通过兼容重导出保证 Web/CLI/Desktop 全绿；
   - **再合入 Agent 1**：在稳定的 `TurnProgress` 与 `onAutoFailover` 契约之上合入灵动岛 3.0 与外壳极简化；
   - **再合入 Agent 4**：合入开屏工作台、桌面闪屏与 `BootWave`/`WordmarkWrite` 全链路；其文件与 Agent 3 的 `main.js`/`preload.js`/`title-bar.js`、`file-fs.js`、`shell-run.js` **100% 互斥**，只消费 §3.3 冻结的握手契约，可独立并行开发、按进度提前或延后合入；
   - **最后合入 Agent 2**：在 3.0 `.ui-*` 原语、Agent 3 稳定契约与 Agent 4 的 `<BootWave />` 契约之上完成主画布与 3 核心面最终收口（并可顺手在 `ChatPageRuntime.tsx` 替换手工 Worktree 按钮与旧 `/compact` 调用）。
2. **异步契约提醒**：由于当前 `ChatPageRuntime.tsx` 归属 Agent 2 独占，Agent 3 在本轮**不直接修改 `ChatPageRuntime.tsx`**（如 `ChatPageRuntime.tsx:4100` 摘要传参可借助 `resolveAutoPilotProfile("background")` 由下层默认分流或在合流文档中明确交由 Agent 2 切换）。
3. **并行期防冲突自检**：每次提交前执行 `git diff --name-only`，确认所有变更文件均落在 §1.1–§1.5 白名单中；出现 `splash*` / `BootWave` / `WordmarkWrite` / `.tsx` / `.css` 任一路径即为越界，须立即回退并向 `@coordinator` 申报。
