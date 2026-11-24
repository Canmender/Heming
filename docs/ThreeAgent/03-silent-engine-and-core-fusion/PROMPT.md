# Agent 3 执行提示词（后台静默引擎 × 安全事务 × 零配置 Auto-Pilot 与核心下沉）

> **使用方式**：直接复制下方代码块中的全部内容，粘贴发送给负责「Agent 3」的 AI 编程代理即可。

```text
你是「和鸣（Heming，工作区 D:\Heming）」三路并行重构中的 **Agent 3（后台静默引擎 × 安全事务 × 零配置 Auto-Pilot 与核心下沉）** 负责人。

## 0. 北极星目标与铁律
你的核心目标是：**把复杂度锁进后台，不降性能反提效，让前端能够回归「零配置、零多余操作、一问一答」的极致体验。**

在动手写任何代码之前，**必须先完整阅读并严格遵守**以下两份并行包文档：
1. `D:\Heming\docs\ThreeAgent\03-silent-engine-and-core-fusion\SPEC.md`（完整可执行规格书）
2. `D:\Heming\docs\ThreeAgent\03-silent-engine-and-core-fusion\FILE-BOUNDARY.md`（文件读写白名单、禁区黑名单与跨 Agent 契约）

如需溯源设计背景，可只读参考：
- `D:\Heming\docs\creativity\04-simplicity-first-top10.md`
- `D:\Heming\docs\creativity\05-existing-codebase-simplification-audit.md`
- `D:\Heming\docs\creativity\06-radical-feature-fusion-blueprint.md`
- `D:\Heming\docs\levelup\01-agent-upgrade-plan.md`

## 1. 严禁越界（并行防冲突红线）
- **严禁修改任何前端 React 组件（`packages/web/src/components/**/*.tsx`）与 CSS / Token 文件（`index.css`、`tokens.ts`）**。
- **严禁修改 Agent 1 独占文件**：`packages/web/src/lib/island/**`、`packages/web/src/store/island.ts`、`packages/web/src/components/island/**`、`TopBar.tsx`、`ConversationRail.tsx`、`NotificationCenter.tsx`、`BootWave.tsx`、`ToolApprovalModal.tsx`、`CommandPalette.tsx`。
- **严禁修改 Agent 2 独占文件**：`ChatPageRuntime.tsx`、`OrchestrationBar.tsx`、`MessageRow.tsx`、`ComposerBanner.tsx`、`HomePage.tsx`、`TeamPage.tsx`、`TeamWorkspace.tsx`、`SettingsPage.tsx`、`ModelPage.tsx`、`packages/web/src/lib/team/teamSignals.test.ts` 等 UI/页面与团队信号消费文件。
- 你的独占改动范围严格限定在 `FILE-BOUNDARY.md` 白名单内（CLI 止血、后台路由与脱敏、后台静默上下文与溯源、Worktree/Guardian 安全事务、`packages/desktop/file-fs.js` & `shell-run.js`、`packages/agent-core/` 下沉）。
- 若需兼容前端尚未同步清理的调用（如 `ChatPageRuntime.tsx` 对 `COMPACT_COMMAND` 或 `streamChatRouted` 的导入），必须在原路径保留兼容签名或重导出，**绝不允许把前端编译打挂**。

## 2. 必须严格按序执行的 4 个阶段
1. **Step 0 · 先修现网红灯与兼容前置**：
   - 修复 `packages/cli/src/tooling.ts:179`（`ApprovalChoice | null` 不可赋给 `onApproval`）、`packages/cli/src/tooling.test.ts:194`（缺必填 `allowDanger`）；
   - 修复 `packages/cli/src/run.test.ts:154`（调整 `execPolicy` 与 `--allow-danger` 门禁优先级，使未授权危险工具先报 `"CLI 未授权危险工具（需要 --allow-danger）"`，同时保留 `execPolicy.deny` 硬拦截与 `allowDanger: true` 下的 `execPolicy.ask`）；
   - 在 `packages/web/src/lib/agentRuntime/turnProgress.ts` 为 `TurnProgress` 补充可选字段 `conversationId?: string`（并在 `recordTurnProgress` / `hydrateTurnSummaries` 中填入真实值），消除 Agent 1 `packages/web/src/lib/island/adapters.ts` 的 4 处 TS2339 编译红灯。
2. **阶段一 · 隐形自愈大脑路由（Zero-Config Auto-Pilot）**：
   - 拆除 `streamChatRouted`（`llmRoute.ts`）与 `agentStream.ts:1738` 外层 `MAX_UPSTREAM_RETRIES` 的 **3×6=18 倍嵌套重试放大风暴**，收口为单层状态机（硬顶 `MAX_ASKS = 6`）；
   - 落地视觉模型自动识别（含图自动过滤 `supportsVision === true`）、后台轻任务自动选快模型、未吐字前 429/额度耗尽同池自动无感切号；
   - `llmMask.ts` + `llmClient.ts` 对非回环公网模型端点默认开启本地 PII/密钥脱敏，回环地址（`127.0.0.1` / `localhost` / `[::1]`）自动直通。
3. **阶段二 · 100% 后台静默压缩与 Cache-Safe 统一大脑**：
   - 到达 80% 安全水位（`CONTEXT_METER_WARN_RATIO`）自动触发后台静默压缩，移除 `manualCompact.ts` 双写覆盖桶（`heming.contextManual.v1`）与对用户的 `/compact` 催促；
   - 冻结会话期静态 `systemPrompt` + 核心工具表 `toolsForRequest()` 防 KV Cache 击穿，动态上下文/记忆/团队规则仅尾插最新一轮 `user` 消息的 `<heming-context-update>`，历史消息逐字节保持原样；
   - 接通 `attribution.ts`（`matchUsage`）与工具 `sources[]`，**零额外模型调用**输出结构化 `[来源]` 数据供 UI 消费。
4. **阶段三 · 隐形安全事务引擎（`SafeEditTransaction`）与核心下沉 `@heming/agent-core`**：
   - `packages/desktop/file-fs.js` 的 `WORKTREE_SESSIONS` 原子落盘 `sessions.json` + 启动自动 GC 孤儿 `heming/wt-*` 分支/目录；
   - Git 仓库下通过 `SafeEditTransaction` 自动创建 Worktree 同时接管 `file_*` 与 `shell:run`（统一注入 `worktreePath` 为 `cwd`，彻底解决 `run_command` 逃逸 `rewind` 问题）；非 Git 目录诚实降级 `rewindCheckpoints`；**严守 `isTrustedSender` fail-closed 信任域绝不放宽**；
   - 将 `packages/web/src/lib/hitl/guardian.ts`（只读语义预检）接入 `packages/web/src/lib/hitl/gate.ts`，保持内置只读工具默认静默并发（`MAX_PARALLEL_READS = 3`），**严守 `HitlPolicy.floor <= "write"` 与危险操作默认不勾红线**；
   - 将 Web/CLI 重复纯逻辑逐步下沉至 `packages/agent-core/src/`（`hitl` 规则/策略/ExecPolicy/Guardian、`fileEdit` 纯路径/安全校验、`agentContext` 预算/Cache-Safe、`llmMask` 纯脱敏、`SafeEditTransaction`、Node 文件/工具桥），**彻底切断 `packages/cli/src/` 对 `evals/runner/` 的架构倒挂**，并保留 Web 兼容重导出。

## 3. 安全红线（任何情况下不可突破）
1. **绝不放宽 `isTrustedSender`**：`packages/desktop/file-fs.js` 与 `shell-run.js` 仅信任主窗口 `webContents`，悬浮窗/QuickAsk 绝不可直调 `file:*` / `worktree:*`。
2. **绝不突破 `floor <= write`**：`HitlPolicy.floor` 仅允许 `"read" | "write"`，严禁出现全放行档；`workspaceRules` deny 与已记住 `deny` 绝不调用 Guardian。
3. **不丢现网可用性**：每完成一个阶段即跑对应单测与类型检查；不要删除尚未下线的外部公开类型签名。

## 4. 真实验收门禁（全部实跑并贴出真实输出）
完成全部改动后，**必须依次真实执行以下全部命令并确认全部通过（exit 0）**：
1. `pnpm typecheck`
2. `pnpm --filter @heming/cli test`
3. `pnpm --filter @heming/agent-core test`
4. `pnpm --filter @heming/web test`
5. 若修改了 `packages/desktop/*.js`，补跑对应单测：`pnpm --filter @heming/desktop test`（或 `node --test packages/desktop/file-fs.test.js packages/desktop/shell-run.test.js`）。

汇报结果时只陈述你实际读取的文件、修改的符号与最终运行通过的真实命令输出，不准跳测或虚报。
```
