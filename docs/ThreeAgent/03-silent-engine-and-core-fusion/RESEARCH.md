# Agent 3 调研资料精粹（RESEARCH）

> **来源整合**：浓缩自 `D:\Heming\docs\levelup\01-agent-upgrade-plan.md` 与 `D:\Heming\docs\creativity\{04-simplicity-first-top10, 05-existing-codebase-simplification-audit, 06-radical-feature-fusion-blueprint}.md`，仅保留对 **Agent 3（后台静默引擎 × 安全事务 × Auto-Pilot 与核心下沉）** 仍然有效且尚未过时的工程原则与标杆实践。

---

## 一、产品北极星对底层引擎的硬约束（源于 `docs/creativity/04, 05, 06`）

1. **「减少配置、减少功能操作、回归一问一答」的底层含义**：
   - 用户不应看到「路由策略、缓存阈值、Worktree 分支管理、Pre/PostToolUse 开关、手动 `/compact`、背景模型选择、脱敏正则开关」这些**发动机零件**；
   - **所有复杂性锁在后台**：前端退居「输入框 + 回复流 + 一颗灵动岛」，底层必须依靠确定性状态机和静默自愈来承担真实复杂度。
2. **绝不降性能、绝不破安全底线**：
   - 后台静默化不是“关掉检查”，而是用**结构化隔离（Worktree + ExecPolicy）**与**低成本确定性校验（CAS + matchUsage + Cache-Safe 前缀冻结）**代替高频打扰弹窗与手工操作；
   - **不可突破的四条红线**：`isTrustedSender` 仅认主窗、`HitlPolicy.floor <= "write"`、`execPolicy` 禁放宽解释器逃逸、E2E 服务端零明文可见。

---

## 二、对标 DSH 与 Codex 的 Harness 底层工程原则（源于 `docs/levelup/01`）

### 2.1 前缀不可变定律（Cache-Safe Context Engineering）
- **标杆依据**：DSH `system-prompt` + `RuntimeContextProjection`；Codex `agents_md.rs` + `compact_remote_v2.rs`。
- **关键洞见**：
  1. **静态前缀双锁**：`systemPrompt`（人设 + 顶层 `AGENTS.md`）与请求 `tools[]`（固定核心工具 + `tool_search`）在单会话/多轮工具循环内**逐字节冻结**；哪怕中途按需加载 Skill 或发现子目录局部规则，也只能以 `<heming-context-update>` 尾插最新一条 `user` 行，**绝不回改历史消息或 `systemPrompt`**。
  2. **白嫖 KV Cache 做压缩**：80% 水位后台推测式摘要（`asyncCompaction.ts`）必须携带与主请求**完全一致**的 `systemPrompt`（含 `AGENTS.md`）与 `toolsJson` 前缀，才能命中上游前缀缓存并实现零等待切换。

### 2.2 `Model-Visible ⟺ Logged` 与无损溢出（Spill）
- **标杆依据**：DSH `SessionEvent` + `SurfaceOp::replace` + `interruptedTurnClosers()`；Codex `Thread/Turn/Item` + `SendThreadResumeResponse`。
- **关键洞见**：
  1. 压缩/裁剪永远只更新投影，不改写只追加的加密审计日志（`sessionlog-store.js`）；
  2. 工具返回巨型输出时，不靠截断丢信息，而是转存本机 Spill 并留头尾 + handle（`toolResultSpill.ts` 已接通）。

### 2.3 隐形事务与双层防线（Worktree + ExecPolicy + Guardian + CAS）
- **标杆依据**：Codex `execpolicy` AST 拆段 + `Guardian` 隔离评审；DSH `ObservedStateGate`（Read-Before-Edit CAS）。
- **关键洞见**：
  1. **`run_command` 必须纳入同一沙箱**：文件检查点（`rewindCheckpoints.ts`）抓不到命令行副作用；在 Git 工作区把 `file_*` 与 `shell:run` 的 `cwd` 统一锁进同一轮次 Worktree，才能实现真正的二元结算（「合入 / 撤回」）；
  2. **Worktree 状态必须可恢复可清理**：内存 `Map` 在强杀/崩溃后会泄漏 `heming/wt-*` 分支与目录，必须原子落盘 `sessions.json` 并在启动时做无损 GC；
  3. **Guardian 只是「预检」不是「豁免权」**：高危命令、工作区显式 `deny/ask`、`execPolicy deny/ask` 必须直交或由人工拍板，且连续拒绝 3 次自动熔断。

### 2.4 单层自愈状态机（消除多层重试雪崩）
- **标杆依据**：`magpie` `holdWriter.passing` + `roomy` + `rateRest` + `longestPause`。
- **关键洞见**：
  1. **绝不允许外层循环套内层循环**：`agentStream.ts` 外层重试 × `streamChatRouted` 内层候选循环导致 `3 × 6 = 18` 次请求放大，高并发限流时引发雪崩；必须收口为单层硬顶 `MAX_ASKS = 6`；
  2. **已吐字绝不重发**：一旦流已向用户吐出正文或工具调用（`surfaced === true`），禁止换候选重试；
  3. **公网默认脱敏、回环直通**：端上向非本机回环地址发请求时默认开启 `llmMask` 凭据替换（仅改出站副本，不还原流式响应），对 `127.0.0.1` / `localhost` 本机网关自动直通免损耗。

### 2.5 共享纯内核下沉（消除跨包倒挂与双轨漂移）
- **审计发现（`docs/creativity/05`）**：`@heming/agent-core` 当前只有 5 个独立基础模块，而 `@heming/cli` 仍在反向相对路径导入 `packages/web/src/lib/` 与测试评估器 `evals/runner/{fsBridge,tools}.js`。
- **收敛方向**：把所有与 React/DOM/Zustand 无关的纯 TS 核心（HITL 判定、`fileEdit` 安全与路径、`SafeEditTransaction`、`CacheSafe`、脱敏匹配、Node 文件/工具桥）下沉至 `@heming/agent-core`，让 Web / CLI / Desktop 消费同一份强类型实现。
