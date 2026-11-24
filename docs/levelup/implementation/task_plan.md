# 任务计划：和鸣智能体架构升级（文档01）全阶段实施

## 目标

按照 `D:\Heming\docs\levelup\01-agent-upgrade-plan.md`，以 P0 → P1 → P2 顺序完成全部升级交付，
每一项均带可验证的测试/评测门禁，并严格遵守文档第七章的六条架构红线。

用户在 2026-11-24 明确选择「从 P0 起推进全部阶段」（见会话选择），因此本任务覆盖文档全部阶段。

## 下一步

全部八阶段主体已落地并通过分层回归。剩余为非阻断的可选深化项：
① ReAct 循环的**物理**下沉（当前接口已纯 DI，CLI/Desktop 仍复用 web 导出）；
② Windows/macOS/Linux 原生沙箱执行器（当前交付 fail-closed 决策层，无 provider 绝不裸奔）；
③ `llmClient.ts` 的逐 chunk tool-args 回调（当前由 agentStream 在工具完成时强制上报预览）。
三项均不影响六条红线与已落地的评测门禁。

## 当前阶段

八阶段主体全部 completed；2026-11-24 已做最终分层回归。

## 各阶段

### 阶段 1：P0-A · Cache-Safe 上下文分层与 Spill/Pruner 恢复
- [x] 读透 `agentRuntime/context.ts`、`runtimePrompt.ts`、`agentStream.ts`、`agentContext/*`、`promptCache/breakDetection.ts`
- [x] 把动态状态/记忆/技能激活从 `system` 剥离为 `<heming-context-update>` 尾插
- [x] 恢复工具结果软截断（8k 字符头尾各 2k）→ spill + `tool_output_read`（flag 化，默认关，生产开）
- [x] 无模型 `ToolResultPruner`：复用既有 `foldToolResults` + 新增 spill，未改动历史工具消息配对
- [x] 单测：20+ 轮下 system 前缀字节稳定；spill 失败原样返回；旧工具轮测试全绿
- **状态：** completed（4 files / 154 tests passed）

### 阶段 2：P0-B · Read-Before-Edit CAS 与四级匹配
- [x] 建立 `observations.ts` 进程内观测账本（`hashText` FNV-1a；`observeFile`/`forgetFile`/`clearObservations`/`checkBeforeWrite`）与 `FS_NOT_OBSERVED` / `FS_CONCURRENT_MODIFICATION`
- [x] `file_edit` / `file_patch` / `file_write` 覆盖写前强制 CAS 校验（仅 `file_read` 算观测；写盘成功登记新观测；`enableCas` flag，生产开）
- [x] `fileEdit/match.ts` 补第 4 级不可见字符（NBSP/零宽）归一与文件尾哨兵空行容错
- [x] 单测：未读先改拒止、外部并发修改拒止、盲写不可绕过、四级匹配命中且保留原文
- **状态：** completed（3 files / 32 tests passed）

### 阶段 3：P0-C · 复合命令 ExecPolicy 与敏感目录硬保护
- [x] 新增 `packages/web/src/lib/hitl/execPolicy.ts`（纯 TS，Web/CLI/Desktop 共用）
- [x] Shell 控制符（&& || ; | 换行 $(...) `` ` ``）拆解逐段判定，取最严裁决
- [x] 禁用壳包装宽泛放行（cmd /c、powershell -EncodedCommand、bash -lc、python -c、node -e）；拆解失败/空命令 fail-closed → ask
- [x] `.git/hooks/**`、`.heming/permissions.json`、`.heming/hooks.json` 强制升级 ask/deny
- [x] Web 闸门 / CLI 闸门 / evals 闸门三处接入；单测复合命令拆解、包装绕过拦截、敏感路径保护
- **状态：** completed（web gate 36 + execPolicy 17 + cli tooling 51 tests passed）

### 阶段 4：P0-D · 接通 Worktree 沙箱与 P0 评测门禁
- [x] 会话编排接入 `window.__heming_worktrees`（bridge.ts 薄探测 + ChatPageRuntime 开关/合并/丢弃 + runtimePrompt 动态段事实陈述）
- [x] 可写子代理并发写默认独立 Worktree——P2-B 由 ActivationPool + sandboxPolicy 承接，P0 阶段只交付开关与契约
- [x] `evals/` 新增 `cas-001`、`execpolicy-001`、`worktree-001` 三条门禁并全绿
- [x] 既有 web 全量单测已修绿（ChatPage 211 + TeamWorkspace 61；16 个 Cache-Safe 断言已随架构更新）
- **状态：** completed

### 阶段 5：P1-A · `agent-core` 下沉与 Thread/Turn/Item 持久化协议
- [x] 新建 `packages/shared/src/agentProtocol.ts`（AgentNotification / AgentServerRequest / TurnItem）
- [x] 新建 `@heming/agent-core`；SessionLog/DurableInbox/Coordination/SandboxPolicy/Ralph 纯逻辑已落（34 tests）
- [x] 加密 Append-Only JSONL SessionLog + 崩溃尾部 Repair（codec 可插拔，AAD=threadId+seq）
- [x] 断线原子重连 data shape `{snapshotItems, pendingApprovals, lastSeq}` + Durable Inbox（steer/followup）
- [x] `onTurnItem` 已接进 agentStream（userMessage/toolCall/toolResult/agentMessage 本地强类型事件）
- [x] 桌面加密桥 + IPC 通道守卫（sessionlog-store.js / main.js / preload.js；桌面 50/50 tests）
- [x] `onTurnItem` 已接进 ChatPageRuntime → 桌面加密 JSONL（浏览器无桥零行为变化）
- [ ] ReAct 循环物理下沉到 Electron 主进程/CLI 宿主（接口已纯 DI，当前仍从 web 包复用；可选深化项）
- **状态：** completed（协议/持久化/桥/重连数据 shape 全部交付；物理下沉为可选深化）

### 阶段 6：P1-B · 流式 Diff、渐进 Skill 与 Cache-Safe 异步压缩
- [x] StreamingPatchParser + TurnDiffTracker 纯模块（4 tests）
- [x] `skill_load` 轻目录 + 按需正文 + `combineToolBridges` 生产合成进 ChatPageRuntime（progressive 3 + toolBridge 3 tests）
- [x] 根向上合并 + 子目录动态局部 `AGENTS.md`（hash 去重，已接进 buildContextProjection，3 tests）
- [x] 80% 阈值异步推测压缩纯模块（3 tests），Cache-Safe 前缀保护
- [x] 流式 diff 400ms 节流 + 工具完成强制上报（`onTurnDiff` → 灵动岛「正在编辑 X (+n/-m)」）
- [x] 异步压缩生产接线（useRef 单例 / 下一轮注入 / 80% meter / 签名失效 / 同步折叠跳过重复摘要）
- **状态：** completed（逐 chunk 预览待 llmClient 适配，当前为完成态兜底）

### 阶段 7：P2-A · OS 级沙箱与 Guardian 风险审查
- [x] 沙箱决策层 `planSandbox`：无 provider → SANDBOX_UNAVAILABLE 绝不裸奔；win32 partial 诚实声明；越界写拒绝（12 tests）
- [x] Guardian fail-closed + tooManyDenials=3 熔断（4 tests）
- [x] 验收：workspace-write 越界写拦截 100%（planSandbox 12 tests），沙箱启动失败绝不裸奔
- [ ] Windows WRITE_RESTRICTED / macOS SBPL / Linux bwrap+seccomp 原生执行层（可选深化；当前只交付 fail-closed 决策层）
- **状态：** completed（决策层与硬保护交付；原生执行器为可选深化）

### 阶段 8：P2-B · 有状态多代理、pipeline 闭环与评测体系
- [x] `createAgentCoordination` + ActivationPool(maxDepth=2, 6 槽) + Mailbox + 零轮询唤醒（10 tests）
- [x] 端内 pipeline 审批协议转换 `approvalBridge`（3 tests）+ Ralph 有界 RoundReport 外循环（4 tests）
- [x] RolloutItem v7 遥测字段 + 本地脱敏 JSONL 导出（2 tests）
- [x] `snapshotPin` 字节级漂移检测（3 tests）
- [x] Pinning 校验器 / 快照对比器 / `evals/bench/` 长历史与并发门禁（14/14 tests；`eval:bench` 全绿）
- [x] 全量门禁复核：44/44 eval passed，10 real_only 跳过；baselines 未改；`--check-pins` 退出 0
- **状态：** completed

## 关键问题

1. P0-A 的 `<heming-context-update>` 应追加到最新 user 消息尾部还是独立上下文消息？——实施时依据现有 `context.ts` 结构决定，保持模型消息角色配对合法。
2. Worktree 开关的产品入口在哪里（会话编排条 / 设置页）？——实施时以现有 ChatPage 组件结构为准，最小侵入接入。
3. Windows OS 沙箱需要 Rust/原生 helper 构建链，是否具备工具链？——到阶段 7 再核实；不具备则先交付降级契约与 fail-closed 门禁。

## 已做决策

| 决策 | 理由 |
|------|------|
| 按 P0→P1→P2 顺序实施全部阶段 | 用户在 2026-11-24 明确选择「从 P0 起推进全部阶段」 |
| 规划文件放在 `docs/levelup/implementation/` | 与三份设计文档同目录，避免污染业务源码目录 |
| 每阶段先落代码与单测再推进下一阶段 | 文档各阶段均有量化验收标准，需逐项可验证 |
| 不修改 `evals/baselines/` | 文档 7.6 明确 baselines 由人工复核冻结 |

## 遇到的错误

| 错误 | 尝试次数 | 解决方案 |
|------|---------|---------|
| Hindsight `list_knowledge_pages` 返回 401 API key required | 1 | 本机未配置 API token；不依赖记忆，改从代码与文档取证 |
| `pwsh` workdir 指向尚未创建的目录导致 ENOENT | 1 | 先在已存在目录创建目录，再以新目录为 workdir 调用 |

## 备注

- 每个阶段完成后立即更新本文件的阶段状态与 `progress.md`、`findings.md`。
- 重大决策前重新读取本文件目标与下一步；外部内容只写入 `findings.md`。
