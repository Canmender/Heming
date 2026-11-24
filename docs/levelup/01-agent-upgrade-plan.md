# 和鸣（Heming）智能体架构升级专项方案

> **文档状态**：方案设计稿（仅文档，不改动业务源码）  
> **适用基线**：和鸣 `d.414.4.198.14`（`D:\Heming`）  
> **对标标杆**：`D:\testprogram\deepseek-harness-master`（以下称 **DSH**）、`D:\testprogram\codex-main`（以下称 **Codex**）  
> **核心目标**：在不破坏和鸣既有产品定位与安全红线的前提下，突破「渲染进程直驱、无 OS 级沙箱、有损本地存储、上下文前缀缓存断裂、长任务与多代理缺乏持久化状态机」五大演进天花板，完成从**桌面级 ReAct 聊天编排**向**工业级 Agent Harness** 的架构跃迁。

---

## 一、和鸣现有智能体能力盘点与瓶颈诊断

### 1.1 盘点原则：尊重既有资产，拒绝重复造轮子

经过对 `packages/web/src/lib/`、`packages/cli/src/`、`packages/desktop/`、`packages/server/src/`、`packages/shared/src/`、`services/agent-pipeline/` 及 `evals/` 的逐模块盘点，和鸣在智能体工程上**已经具备相当完整且严谨的基础设施**。升级设计必须建立在以下既有能力之上：

| 能力域 | 和鸣已具备的核心能力 | 真实代码落点与关键符号 |
| --- | --- | --- |
| **主编排与流式控制** | 单轮 ReAct 工具循环、`DEFAULT_MAX_ROUNDS = 40`、`CONSECUTIVE_ERROR_FUSE = 5`、只读 3 路并行（`MAX_PARALLEL_READS = 3`）+ 写串行、`TOOL_CALL_TIMEOUT_MS = 180s` 超时真取消、上游瞬时错误退避重试、流空闲/首包 120s 超时、E2E 密文 75ms/64字合批封条 | `packages/web/src/lib/agentStream.ts`（`runAgentMentions`、`TriggerDeps`、`withToolTimeout`）、`packages/web/src/lib/llmClient.ts`（`STREAM_IDLE_TIMEOUT_MS`、`CONNECT_TIMEOUT_MS`）、`packages/web/src/lib/agentRuntime/upstreamRetry.ts` |
| **工具目录与发现** | 统一能力注册表（按字典序稳定排序防前缀缓存抖动）、工具超 20 个（`TOOL_SEARCH_THRESHOLD`）自动切 `tool_search` 按需发现 + `coreToolNames` 声明式常驻（`MAX_VISIBLE_TOOLS = 24`） | `packages/web/src/lib/capability/registry.ts`（`CapabilityRegistry`）、`packages/web/src/lib/mcp/discovery.ts`、`packages/web/src/lib/agentRuntime/coreTools.ts` |
| **HITL 与规则/钩子** | 三级风险（`read/write/danger`）、三档安全范围（`manual/auto/full`，`full` 仅内存不落盘）、按资源前缀记忆规则、工作区 `.heming/permissions.json`（`deny > ask > allow` + `--trust-workspace` + fail-closed）、工作区 `.heming/hooks.json` 的 `PreToolUse` 与 `PostToolUse` | `packages/web/src/lib/hitl/gate.ts`（`createHitlGate`）、`policy.ts`、`safetyScope.ts`、`workspaceRules.ts`（`parseWorkspaceRules`、`matchWorkspaceRules`）、`hooks.ts` / `hookRunner.ts` |
| **文件编辑与回退** | 6 件套（`file_read/write/edit/glob/grep/patch`）+ `file_image`（魔数校验）；`file_patch` 支持三级锚点匹配、保留原始 EOL/BOM、干跑原子集；`assessPatchSafety`（只读根拒绝、根外/删除/可执行脚本/`package.json` 硬排除）；`/rewind` 写前抓取原文回滚；桌面端双层根校验、防软/硬链接、`tmp+fsync+rename`；**主进程与 preload 已实现 `worktree:*` IPC** | `packages/web/src/lib/fileEdit/`（`parse.ts`、`match.ts`、`apply.ts`、`safety.ts`、`rewindCheckpoints.ts`）、`packages/desktop/file-fs.js`、`path-guard.js`、`packages/desktop/preload.js`（`__heming_worktrees`） |
| **本机命令执行** | `run_command`（`danger`）、可写根校验、120s 前台上限 + 512KB 超限杀进程、Windows `taskkill /t /f` 杀进程树、后台作业（`background:true` + `command_output/list/kill`）、UTF-8/GBK 严解 + ANSI 整形 | `packages/web/src/lib/shell/tool.ts`、`limits.ts`、`packages/desktop/shell-run.js`（`decodeCommandOutput`、`shapeTerminalText`、`killTree`） |
| **上下文、记忆与技能** | 统一预算账本（`planTurnBudget`）、按模型窗口动态分配、三段式摘要 + 手动 `/compact` + 超限 `aggressive` 二次收紧、工具结果折叠 + `spill` 溢出落盘（`tool_output_read`）、提示缓存断裂检测；`AGENTS.md` 读取（单文件 4k / 总 6k）；三层记忆（工作/情景/语义 + BM25 + MMR + 时效覆盖 + Vault 双向指针）；`SKILL.md` 路由与裁剪 | `packages/web/src/lib/agentContext/`（`turnBudget.ts`、`history.ts`、`summary.ts`、`manualCompact.ts`、`contextMeter.ts`）、`packages/web/src/lib/promptCache/breakDetection.ts`、`packages/web/src/lib/spill/tool.ts`、`packages/web/src/lib/agentRuntime/projectRules.ts`、`packages/web/src/lib/memory/`、`packages/web/src/lib/skills/` |
| **长任务、子代理与团队** | `/plan` 计划模式（按 risk 过滤）、`/goal` 跨轮目标、`/todo` + `finishGate` 收尾自检、运行中 `steer` 插话、24h `resumePoint` 断点标记；`agent_task`（只读 / 用户 `/subagent write on` 可写、同步/后台排队、`SUBAGENT_MAX_ACTIVE = 5`、`.heming/agents/*.md`）、`workflow_run`（DAG 拓扑批次）、`agent_team`（队内协作） | `packages/web/src/lib/agentRuntime/`（`planMode.ts`、`goal.ts`、`finishGate.ts`、`steer.ts`、`resumePoint.ts`、`subagent.ts`、`subagentDefs.ts`、`subagentJobs.ts`、`workflow.ts`、`team.ts`） |
| **MCP 与无头 CLI** | Web/桌面端支持 HTTP + stdio（`shell:false`）、Registry 发现、Windows-MCP/Scrapling 内置系统能力；CLI 复用 `runAgentMentions`，支持 `--read-only`/`--ask`/`--ask-writes`/`--continue`/`--resume`/`--mcp`/`--trust-workspace`/`--trust-hooks`/`stream-json`、`heming rewind`、`heming mcp serve`（含 `prompts`/`resources`/`subscribe`） | `packages/web/src/lib/mcp/`、`packages/cli/src/`（`run.ts`、`tooling.ts`、`events.ts`、`mcp.ts`、`mcpClient.ts`、`mcpServe.ts`、`mcpWatch.ts`、`rewind.ts`、`memory.ts`、`subagent.ts`） |
| **评测与独立流水线** | 确定性 + `--real` 双模评测（50 用例、真实 `shell-run.js`、安全红线一票否决）；另有独立的 Python/LangGraph 服务端流水线（`Plan→Execute→Reflect→Critic→Adversarial→Summarize`、SQLite checkpoint、Prometheus、每日 `tune` 灰度回滚） | `evals/`（`runner/run.ts`、`gate.ts`、`graders.ts`、`report.ts`）、`services/agent-pipeline/src/agent_pipeline/` |

---

### 1.2 当前架构核心瓶颈与演进天花板

尽管功能覆盖面广，但当前架构在**工程深度、安全边界与长程可靠性**上存在 7 个结构性天花板：

1. **核心运行时绑定在浏览器渲染进程（Renderer-Bound Runtime）**
   - `runAgentMentions` 直接运行在 `packages/web/src/components/chat/ChatPageRuntime.tsx` 中，前端既负责调 `magpie` 模型流，又负责调度工具、HITL 弹窗、Rollout 落盘与 `SubagentJobs`。
   - **后果**：页面刷新、Electron 渲染进程崩溃或切换端时，所有在途推理、后台子代理（`subagentJobs.ts` 仅落盘元数据，结论存内存）与内存插话队列（`steerQueues.ts`）立刻丢失；`WsClientEventSchema`（`packages/shared/src/schemas.ts`）仅有 `agent_chunk / agent_finish / agent_error` 三个服务端可见事件，服务端对工具调用、Plan、Diff、审批一无所知，断线重连（`resyncMessages`）只能对齐已落库消息，无法恢复进行中的 Turn 或挂起的审批请求。

2. **Rollout 与检查点停留在有损 `localStorage`（不可真恢复、不可跨端）**
   - `packages/web/src/lib/rollout/log.ts` 将回合日志存于 `localStorage`（最多 20 回合、单回合 200 条、单条截断 2000 字且无系统提示词与模型快照），因此 `rollout/fork.ts` 明确只能「重建请求前缀重采样」，无法真断点续跑（Resume）。
   - `rewindCheckpoints.ts` 同样存在 `localStorage` 限制，且直接明文记录 `run_command` 文本（存在密钥落盘风险），也无法针对 `run_command` 产生的文件变更做完整事务回滚（CLI `rewind.ts` 的 `commandLost` 只能报告“退不回去”）。

3. **命令执行缺乏 OS 级沙箱，`.heming/permissions.json` 缺乏语义级 ExecPolicy**
   - `packages/desktop/shell-run.js` 只校验证实 `cwd` 在可写根内，底层仍是直接 `spawn("cmd.exe", ["/d", "/s", "/c", command])` 或 `/bin/sh -c`。一旦用户点允许或切到 `full` 模式，子进程对**工作区外全盘文件读写、用户凭据目录读取、任意外网访问**完全不设防。
   - `hitl/workspaceRules.ts` 的 `command` 仅做整串大小写不敏感 glob，无法拆解 `&&` / `;` / `|` 复合命令，也无法识别 `bash -lc "..."` / `powershell -Command "..."` / `python -c "..."` 等壳包装绕过；缺乏类似 Codex `Guardian` 的语义级自动风险评审，导致用户要么忍受高频弹窗（审批疲劳），要么一键开 `full` 裸奔。

4. **上下文组装破坏 KV Cache 前缀，Skills 与局部 Rules 缺少渐进式披露**
   - `agentRuntime/context.ts` 与 `runtimePrompt.ts` 把易变状态（当前时间 `now`、本会话 `todos`、`contextUsage`、`activeSubagents`、`teamTasks`）和每轮查询召回的记忆/技能直接拼在同一条 `system` 消息中。**哪怕只完成了一步 todo 或过了一分钟，`system` 哈希即改变**，导致前缀缓存（KV Cache）整块失效（`promptCache/breakDetection.ts` 虽能观测，但装配结构本身在制造断链）。
   - `skills/router.ts` 采用单轮字符匹配后直接把全文注入 system，缺少「轻量目录（Catalog）+ 按需 tool 加载」的渐进式披露机制与 `$skill` 显式调用、MCP 依赖绑定；`projectRules.ts` 只读顶层工作区根的固定 4 个文件名，不会随读写深层子目录动态注入局部 `AGENTS.md`。
   - 此外，`agentStream.ts` 在 d.350 取消了工具结果截断与单轮工具 token 上限后，若工具返回巨型输出不再走 `spill` 截断，可能直接撑爆上下文并触发 `MAX_CONTEXT_RETRIES` 整轮重跑。

5. **Worktree 隔离与流式编辑体验「半成品悬空」**
   - `packages/desktop/file-fs.js` 与 `preload.js` 已经实现完整的 `worktree:check/create/diff/merge/discard/list`（REQ-024），但 `packages/web` 与 `packages/cli` 业务链路**零接入**，并行可写子代理与高风险改代码无法真正沙箱隔离后再审核合并。
   - `fileEdit/parse.ts` 需等整段参数 JSON 收齐后才解析；`match.ts` 只有三级匹配（缺 EOL/不规则空白行处理）且缺乏类似 Codex `TurnDiffTracker` 的内存增量 Diff 流式推送；缺乏严格的 Read-Before-Edit CAS 校验（当前只靠提示词约束“先读后改”，模型盲写仍可能成功）。

6. **子代理/多代理缺少长程状态句柄，且服务端 `agent-pipeline` 与主链路长期孤立**
   - `agent_task` / `workflow_run` / `agent_team` 均无持久化会话句柄与邮箱机制：派出去后不能跨轮 `send_message` 追问，也不能挂起等待特定事件；且硬禁止子代理再派子代理（缺少统一树深度与全局槽位调度）。
   - `services/agent-pipeline/` 已经建好了 LangGraph 状态机、Critic/Adversarial 自愈闭环、SQLite checkpoint 与 Prometheus/tune 闭环，但在主应用里仅有一个未被默认启用的 `pipeline/client.ts`，长期与主聊天链路双轨并行、能力无法复用。

7. **评测与可观测性缺乏「无密钥录制回放快照」与「长历史性能门禁」**
   - `evals/` 偏重脚本回放与工具断言，缺乏对**规范化 Session Log、Workspace 完整文件树、System Prompt / Tool Schema 字节快照（Pinning）**的强回归锁定，也缺乏 500–800 轮长历史下内存/RSS/延迟硬门禁；同时前端 `rollout` 与后端 `agent-pipeline` 的遥测口径未打通，缺少可脱敏导出的统一 Trace（OTel）与反馈上传通道。

---

## 二、标杆源码深度精读提炼

### 2.1 DeepSeek Harness（`D:\testprogram\deepseek-harness-master`）核心工程实践

DSH 的核心哲学是 **“Everything is a Plugin + Event-Sourced Session Log + Strict Capability Seams”**：

1. **Cordis 插件总线与 Capability Seam 三角模型**（`docs/architecture.md`、`vendor/cordis/src/`）
   - 每个能力拆分为 **Service Definition / Service Provider / Consumer**，通过 `ctx.effect()` 挂载，卸载时自动逆序清理。主循环本身只是注册 `ctx.agents` 工厂的普通插件，所有存储、沙箱、LLM 适配、审批皆可通过配置 Patch 替换。
2. **Turn / Step 双层状态机与 Durable Inbox**（`packages/core/agent-loop/src/agent.ts`、`inbox.ts`、`assistant-stream.ts`）
   - `ReactLoopAgent` 维护三态 `Phase`（`idle | maintenance | running`），`/compact` 等独占维护切入 `maintenance` 态并在结束后重放锁存的 `wakeRequested`。
   - `ReactLoopInbox` 将 `next-turn`（followup）与 `next-step`（steer/inject）的所有增删/认领操作持久化为 `agent/inbox/spliced` 事件，崩溃恢复不丢待办输入。
   - `AssistantStreamAttempt` 将瞬态流（`agent/assistant-stream` 带单调 `revision`）与持久化结算分离：成功记 `assistant/message.stream`（用于无密钥快照回放），失败记 `assistant/attempt`（不进模型上下文）。
3. **Model-Visible ⟺ Logged 与 Surface 投影分离**（`packages/core/session/src/surface.ts`、`repair.ts`、`packages/session/session-checkpoint-policy/src/index.ts`）
   - 模型看到的一切消息必须由只追加的 `SessionEvent` 导出。压缩/裁剪不篡改底层日志，而是写一条 `SurfaceOp::replace` 遮蔽旧区间；格式迁移只写 `session.vN.jsonl[.zstd]`，绝不原地覆盖旧代日志。
   - `ToolCallRecovery` 与 `interruptedTurnClosers()` 自动修复崩溃尾部：对未闭合 `tool-call` 合成 `TOOL_NOT_STARTED` / `TOOL_OUTCOME_UNKNOWN`，再补齐 `step/end` 与 `turn/end`。
   - 并在 `llm/stream`、顶层 `tools/execute`、`agent/pre-step` 三道边界强制 `ctx.sessions.flush()`（fail-closed）。
4. **并发批调度、PTC 双执行器与 Read-Before-Edit CAS**（`packages/core/tools/src/batch.ts`、`pipeline.ts`、`tool-executor-ptc/src/ptc.ts`、`packages/fs/fs-observation-policy/src/index.ts`）
   - `executeToolBatch()` 按 `tool.isConcurrencySafe(args)`（非精确 `true` 一律降级 `exclusive`）调度滚动并发池，但 `prepare`、`complete` 与日志提交严格按**模型调用序**；参数经 `snapshotJsonValue` + `deepFreeze` 冻结防止 Hook 污染。
   - PTC（Programmatic Tool Calling）暴露 `run_code`，允许模型在隔离 `node:vm` 中写 TS 脚本批量编排 `await tools.name(args)`，极大减少大批量检索的往返轮次。
   - `ObservedStateGate` 监听 `fs/observed` 记录文件 `FsVersion`，未读先改直接拒绝（`FS_NOT_OBSERVED`）并在落盘时做 CAS 版本校验。
5. **跨平台 OS 级沙箱与诚实降级声明**（`packages/sandbox/sandbox/src/index.ts`、`sandbox-local/src/profiles.ts`、`sandbox-windows-acl/src/index.ts`）
   - `SandboxProvider` 明确区分 `enforcement: 'full' | 'partial'`，并携带 `denialSignatures` 与 `runnerFailureRules`，严格区分「沙箱启动失败（`SANDBOX_UNAVAILABLE`，禁止无沙箱降级执行）」与「命令被策略拦截（`denied`）」。
   - Linux 使用 `bwrap` / 自研 `landlock-run`；macOS 使用 `sandbox-exec` SBPL；Windows `AclSandbox` 基于 `WRITE_RESTRICTED` 受限令牌 + Low Integrity + **路径确定性 `workspaceWriteSid`**（跨会话复用 ACE 避免全树重传播）+ 私有临时目录 `tempWriteSid`（dispose 时吊销）。
6. **Cache-Safe 上下文工程与动态局部规则**（`packages/core/system-prompt/src/index.ts`、`packages/core/agent-loop/src/runtime-context.ts`、`packages/context/agent-instructions/src/index.ts`、`packages/compaction/compaction-basic/src/index.ts`）
   - 静态 `PromptSection` 固定进 `system/message` 锁定 KV Cache；动态变化的工作目录、沙箱/审批策略、子代理身份由 `RuntimeContextProjection` diff 后以 `<system-reminder>` 追加为最新 `user/message`，绝不修改历史系统前缀。
   - **Cache-Safe 压缩**：`BasicCompactionEngine` 依次执行 Spill → 无模型 `ToolResultPruner` → **复用原对话 system/tools/前缀发起的 LLM 总结**（白嫖 KV Cache）+ 图片卸载降级重试（`compaction-image-offload`）。
   - `agent-instructions` 监听文件读写，遇到新子目录时通过 `reconcileInstructionContext()` 动态增量注入局部 `AGENTS.md`；`SkillRegistry` 则只注轻目录，靠 `skill` 工具按需展开 `<skill_content>`。
7. **多代理统一树治理、Ralph Loop 与评测快照体系**（`packages/subagent/subagent/src/`、`packages/team/agent-team/src/`、`packages/experimental/tool-ralph/src/`、`packages/test-support/session-snapshot/src/suite.ts`、`benchmarks/`）
   - `SubagentManager` 用全局 `ActivationPool`（共享槽位池）+ `maxDepth` + `ChildLock` 管控整棵子代理树；`tool-ralph` 用每轮全新子代理 + 有界 `RalphRoundReport` 彻底消除长任务上下文腐化；`session-snapshot` + `benchmarks/` 锁死提示词/Schema 指纹与长历史 RSS/p99 预算。

---

### 2.2 Codex（`D:\testprogram\codex-main`）核心工程实践

Codex 的核心哲学是 **“Thread/Turn/Item 强类型事件协议 + 原生 OS 强沙箱与 ExecPolicy + 极致的编辑与重连可靠性”**：

1. **SQ/EQ 双队列 + App-Server Thread/Turn/Item 强类型协议**（`codex-rs/core/src/codex_thread.rs`、`codex-rs/app-server/src/message_processor.rs`、`codex-rs/app-server-protocol/src/protocol/v2/{thread,turn,item,notification}.rs`、`codex-rs/protocol/src/items.rs`）
   - 内核通过 Submission Queue（`Op`）与 Event Queue（`EventMsg`）解耦；对外通过 App-Server JSON-RPC（stdio / WS / IPC）暴露 `thread/*`、`turn/*`、`item/*` 协议。
   - **双向交互模型**：`ServerNotification` 推送生命周期与流式增量（传输层区分 `optional_progress` 可丢弃防慢客户端阻塞）；`ServerRequest` 允许服务端反向同步挂起向客户端发起审批（`item/commandExecution/requestApproval`、`item/fileChange/requestApproval`、`item/tool/requestUserInput`、`mcpServer/elicitation/request`）。
   - `TurnItem` 强类型拆分：`UserMessage`、`AgentMessage`（带 `phase` 区分过程旁白 commentary 与终稿 final answer）、`Plan`、`Reasoning`、`CommandExecution`、`FileChange`、`McpToolCall`、`CollabAgentToolCall`、`ContextCompaction`。
2. **语法级 ExecPolicy 与 Guardian 自动风险审查**（`codex-rs/execpolicy/src/lib.rs`、`core/src/exec_policy.rs`、`core/src/guardian/mod.rs` & `review.rs`）
   - `Policy` / `PrefixRule` 对复合 shell 命令（`&&` / `;` / `|`）做 AST/词法拆解后逐段评估（`check_multiple_with_options`），产出 `Allow / Prompt / PromptUser / Forbidden`；禁止为 `bash -lc` / `powershell -Command` / `python -c` 生成宽泛前缀白名单（`BANNED_PREFIX_SUGGESTIONS`）。
   - `ApprovalsReviewer::AutoReview` 启用隔离上下文的 **Guardian 子代理**按风险框架自动裁决审批请求，内置 `tooManyDenials` 熔断器，同时尊重企业托管 `PromptUser` 硬人工检查点不可被自动审查绕过。
3. **三平台全栈 OS 级沙箱 + 网络代理管控**（`codex-rs/sandboxing/src/manager.rs`、`linux-sandbox/`、`windows-sandbox-rs/`、`windows-sandbox-service/`）
   - **Linux**：`bwrap` 命名空间 + `seccompiler` BPF seccomp 拦截逃逸 syscall + 网络命名空间/`managed_tcp` 透明代理控出站，保留 Landlock V5 降级。
   - **macOS**：硬编码 `/usr/bin/sandbox-exec` 防止 PATH 劫持 + 模块化 SBPL 策略。
   - **Windows 双模沙箱**：非提权 `WindowsRestrictedToken`（`CreateRestrictedToken` + `set_default_dacl` + `no_reparse_dir` 防挂载点绕过）；提权 `Elevated` 服务（独立沙箱账号 + NTFS `deny_read_acl` + **WFP 防火墙基于 `FWPM_CONDITION_ALE_USER_ID` 阻断沙箱账号未授权出站** + ConPTY 命名管道）。`WritableRoot` 默认锁死 `.git/hooks` 与 `.codex` 只读防自我提权。
4. **流式 `apply_patch` 与零重读增量 Diff**（`codex-rs/apply-patch/src/{parser.rs, streaming_parser.rs, seek_sequence.rs, text_file.rs}`、`core/src/turn_diff_tracker.rs`）
   - `StreamingPatchParser` 支持工具 JSON 参数流式到达时每 500ms 发射 `PatchApplyUpdatedEvent`；`seek_sequence` 提供四级渐进模糊匹配并逐行记录 `LineEnding`；`TurnDiffTracker` 基于内存增量 delta 实时推送 `turn/diff/updated`（带 100ms 超时降级）。
5. **异步推测式压缩、分层 `AGENTS.md` 与延迟 MCP**（`core/src/compact_remote_v2.rs`、`session/async_compaction.rs`、`core/src/agents_md.rs`、`codex-mcp/src/connection_manager.rs`）
   - `AsyncCompactionState::maybe_start` 在上下文达到阈值时后台推测式触发摘要，到边界即采纳；`agents_md.rs` 沿 `cwd` 向上定位 `.git` 根并按根→目录串联 `AGENTS.md`/`AGENTS.override.md`（不可信工作区跳过）；MCP 支持 `DeferCachedStdio` 延迟冷启动。
6. **Multi-Agent v2 与无间隙断线重连**（`core/src/agent/control/{mailbox,residency,spawn}.rs`、`core/src/session/rollout_reconstruction.rs`、`app-server/src/thread_state.rs`）
   - `spawn_agent` / `send_message` / `followup_task` / `wait_agent` / `interrupt_agent` 赋予子代理持久身份；当空闲子代理被 `try_evict_v2_thread` 驱逐释放内存时，发给它的消息无缝落入 `Mailboxes`，唤醒时按序投递。
   - `RolloutReconstruction` 从最新 `CompactedItem` 检查点起截断重放，支持分页加载；断线重连 `thread/resume` 通过 `SendThreadResumeResponse` 在事件队列内**原子化**同步快照 + 挂起审批 + 实时增量订阅，杜绝漏消息窗口。

---

## 三、现状能力矩阵横向对标表

| 维度 | 和鸣（Heming）现状 | DeepSeek Harness（DSH） | Codex（codex-rs） | 差距与升级优先级 |
| --- | --- | --- | --- | --- |
| **运行时托管位置** | 浏览器/Electron **渲染进程**（`agentStream.ts`）；CLI 复用同一 JS 函数 | **Node 独立宿主/Profile Runner**（`dsh-base`），Web 仅作观察与 RPC 订阅端 | **Rust 核心守护进程 / App-Server**，CLI/IDE/Desktop 全走 JSON-RPC | **P1 核心跃迁**：下沉至桌面主进程/Local Agent Host |
| **通信与事件协议** | WS 仅 3 态事件（`agent_chunk/finish/error`），工具/审批/Diff 不上行 | 三域事件（`SessionEvent` 持久日志 + `agent/*` + 能力事件）+ 瞬态流 `revision` | **Thread / Turn / Item** 强类型协议 + `ServerRequest` 双向审批挂起 | **P0/P1**：统一 `AgentEventV2`（Turn/Item/Approval/Diff） |
| **持久日志与断点恢复** | `rollout/log.ts` 存 `localStorage`（200 条/2000 字有损截断），仅可前缀 Fork | **Append-Only JSONL/SQLite + `SurfaceOp`**（Model-visible ⟺ logged）+ `Repair` | **JSONL Rollout + `CompactedItem` 检查点截断重放** + 原子 `thread/resume` | **P1**：迁移至桌面端加密 JSONL/SQLite，实现真断线恢复 |
| **工具并发与编排** | 只读 3 路并行 + 写串行；`tool_search` 按需发现 + 常驻核工具 | `isConcurrencySafe` 滚动并发池 + 参数 `deepFreeze` + **PTC `run_code`** | 并行调度 + 独立 SandboxManager；支持 `DynamicToolCall` | **P0/P2**：补参数冻结、`isConcurrencySafe` 契约、可选 PTC |
| **命令安全与 ExecPolicy** | `shell-run.js` 仅查 cwd 在写根内；`permissions.json` 仅单串 glob | `SandboxProvider` 统一抽象 + `PermissionPreset` + 实验性 `AutoReview` | **ExecPolicy AST 拆解复合命令** + 禁用壳通配 + **Guardian 自动审查** | **P0 立即见效**：命令词法拆解 ExecPolicy + 保护 `.heming`/`.git/hooks` |
| **OS 级隔离沙箱** | **无 OS 级沙箱**（已实现 `worktree:*` IPC 但未接入业务流） | Linux(`bwrap`/`landlock`) / macOS(`seatbelt`) / Win(`WRITE_RESTRICTED` ACL) | Linux(`bwrap`+`seccomp`+网络代理) / macOS(`seatbelt`) / Win(受限令牌+提权WFP) | **P0/P1**：先打通 Worktree 隔离；再落 Win Restricted Token + macOS/Linux |
| **文件编辑可靠性** | 6 工具 + 3 级锚点匹配 + EOL/BOM 保留 + 干跑原子写 + `/rewind` | Read-Before-Edit CAS（`ObservedStateGate`）防盲写；工作区沙箱校验 | **流式 `StreamingPatchParser`** + 4 级匹配 + **零重读 `TurnDiffTracker`** | **P0**：补 Read-Before-Edit CAS 闸门、流式 Diff 预览、4 级匹配 |
| **上下文与 KV Cache** | `planTurnBudget` 统一账本 + 三段摘要 + `spill`；**动态段与记忆污染 `system` 前缀** | **Cache-Safe**：静态 `system` + 动态 `runtime-context` 尾插 + 复用前缀总结 + 图片卸载 | **异步推测式压缩** + Token 预算留存 + 图片压缩保护 | **P0 立即见效**：剥离动态上下文出 `system`，改尾插增量 `user` 提示 |
| **Skills 与项目规则** | `SKILL.md` TF-IDF 路由全量注入；`AGENTS.md` 只读单层根 | Skill 轻目录 + `skill` 工具按需展开；**读写子目录动态注入局部 `AGENTS.md`** | `$skill` 显式提及 + MCP 依赖绑定；沿 `.git` 根向下合并 `AGENTS.md` | **P0/P1**：Skill 渐进式披露 + 动态子目录 Rules + 根向上合并 |
| **跨会话长期记忆** | **强项**：三层（工作/情景/语义 + BM25 + MMR）+ Vault 双向指针 + CLI `memory.json` | 无独立自动跨会话记忆，靠日志 + Goal + Instructions | `memories` crate 实验性沉淀 + 历史检索 | **保持优势**：保留三层记忆与 Vault 绑定，仅将注入侧改为 Cache-Safe 载体 |
| **子代理与多代理** | `agent_task`（同步/后台+可写开关）、`workflow_run`、`agent_team`（均无持久句柄） | 全树 `ActivationPool` + `maxDepth` + 多后端 + `TeamTaskBoard` + **`Ralph` 外循环** | **Multi-Agent v2**：持久身份 + `send_message` + `wait_agent` + **Evict/Mailbox** | **P1/P2**：全树槽位/深度池 + 有状态子代理/邮箱 + 端内接通 `agent-pipeline` |
| **评测与可观测性** | 50 条 `evals/` + `rollout` v6 + `agent-pipeline` Prometheus/tune（两条线割裂） | **无密钥录制回放快照** + Prompt/Schema Pinning + **长历史 RSS/p99 门禁** + OTel | `otel` crate + `rollout-trace` + `direct-tool-timing` | **P1/P2**：引入 Prompt/Schema 锁定与无密钥回放测试，统一遥测与 `tune` |

---

## 四、整体架构演进蓝图（Mermaid）

### 4.1 运行时拓扑演进（从渲染进程直驱到 Local Agent Host 架构）

```mermaid
flowchart TB
  subgraph Clients["交互层（轻客户端，可随时重连/切页）"]
    WebUI["Web / Electron 渲染进程<br/>packages/web (ChatPage / 灵动岛 / 轨迹面板)"]
    CliUI["无头 CLI / IDE MCP 客户端<br/>packages/cli (run / exec --json / mcp serve)"]
  end

  subgraph Host["Local Agent Host（Electron 主进程 / CLI 宿主进程）"]
    Bus["统一事件总线 (Thread / Turn / Item / Approval / Diff)"]
    Loop["Turn-Step 双层引擎 + Durable Inbox (Steer / Followup)"]
    Ctx["Cache-Safe 上下文投影<br/>静态 System + 动态 Reminder + 3层记忆/Skill"]
    Policy["安全决策中心<br/>ExecPolicy (命令AST) + WorkspaceRules + Guardian(可选)"]
    Patch["文件事务引擎<br/>StreamingPatch + Read-CAS + Worktree 沙箱"]
    Sandbox["OS 级沙箱执行器<br/>Win RestrictedToken / macOS Seatbelt / Linux bwrap"]
    Subagent["多代理与长任务调度<br/>Stateful Subagents + Mailbox + ActivationPool + Pipeline"]
    Store["持久化加密存储<br/>Append-Only SessionLog (JSONL/SQLite) + SurfaceOp + Spill"]
  end

  subgraph Gateways["模型与外部生态"]
    Magpie["本机 Magpie 网关<br/>127.0.0.1:3425/v1"]
    McpSrv["MCP Servers (stdio / HTTP / 延迟按需启动)"]
    CloudSync["和鸣云端 Server (packages/server)<br/>仅存 E2E 密文信封 + 团队协作状态"]
  end

  WebUI <-->|"IPC / Local WS (断线快照+增量原子重放)"| Bus
  CliUI <-->|"In-Process / JSON-RPC"| Bus
  Bus --> Loop
  Loop --> Ctx
  Loop --> Policy
  Policy --> Patch
  Policy --> Sandbox
  Loop --> Subagent
  Subagent --> Loop
  Loop --> Store
  Ctx --> Magpie
  Policy --> McpSrv
  WebUI -.->|"E2E 加密密文 (agent_chunk/finish)"| CloudSync
```

### 4.2 单 Turn/Step Cache-Safe 执行与双层安全流水线

```mermaid
sequenceDiagram
  autonumber
  participant UI as 客户端 (Web/CLI)
  participant Host as Agent Host (Loop)
  participant Log as SessionLog & Surface
  participant Policy as ExecPolicy / HITL / Guardian
  participant Exec as File(CAS+Worktree) / OS Sandbox
  participant LLM as Magpie 网关

  UI->>Host: turn/start (含 userInput / steer)
  Host->>Log: 写 turn/start + inbox/claimed + 强制 flush
  Host->>Log: 校验前缀稳定区(System + Tools) vs 动态增量区(Reminder/Memory)
  Log-->>Host: 导出冻结的 RequestMessages (Surface 投影)
  Host->>LLM: 流式请求 (命中前缀 KV Cache)
  LLM-->>Host: 增量文本 delta / Streaming tool_calls
  Host-->>UI: 推送 item/delta + 实时 StreamingPatch Diff 预览
  Host->>Policy: 批前检查 (read-CAS / ExecPolicy 拆解 / permissions.json / PreToolUse)
  alt 需人工确认且未通过 Guardian 自动审查
    Policy-->>UI: ServerRequest (item/requestApproval)
    UI-->>Policy: 用户允许/拒绝 (支持灵动岛内快捷审批)
  end
  Policy->>Exec: 放行：只读并发(限流) / 写串行(Worktree或根内CAS) / OS沙箱执行命令
  Exec-->>Host: 返回结果 + 增量 TurnDiff (大输出自动 Spill)
  Host->>Policy: PostToolUse 钩子附加检查结论
  Host->>Log: 写 tool/result + step/end + checkpoint flush
```

---

## 五、核心升级方向与和鸣代码改造落地设计

> **设计准则**：所有改造均保留 `packages/web` 既有的纯逻辑可测风格与浏览器降级兼容性（无桌面桥时安全降级），同时将真实桌面能力收敛至统一协议与主进程宿主。

### 方向一：运行时下沉与 Thread / Turn / Item 强类型事件协议

**解决痛点**：渲染进程直驱导致关窗丢失长任务、断线无法恢复进行中状态、CLI 与桌面端虽然共用 `agentStream.ts` 但日志/恢复机制割裂。

1. **统一事件与协议契约（`packages/shared/src/`）**
   - 新增 `packages/shared/src/agentProtocol.ts`，借鉴 Codex `v2/{thread,turn,item,notification}.rs` 与 DSH `SessionEvent`，定义本地与跨进程统一的强类型事件模型：
     - **核心实体**：`ThreadId`、`TurnId`、`ItemId`、强类型 `TurnItem` 联合体（`userMessage | agentMessage(phase: "commentary" | "final") | reasoning | plan | toolCall | fileChange | commandExecution | mcpToolCall | subagentTask | contextCompaction`）。
     - **双向 RPC 原语**：
       - `AgentNotification`（单向事件流，带单调 `seq` 与 `optionalProgress` 标志）：`turn/started`、`item/started`、`item/delta`、`item/completed`、`turn/diffUpdated`、`turn/compacted`、`turn/completed`；
       - `AgentServerRequest`（宿主向 UI 挂起请求）：`approval/request`、`userInput/request`、`mcp/elicitation`。
   - **兼容 `packages/shared/src/schemas.ts`**：云端 WebSocket 仍**只保留**既有的 `agent_chunk / agent_finish / agent_error` 密文信封协议（严守服务端零明文 E2E 红线）；`AgentNotification` 仅走桌面端本地 IPC / Local Host 信道及 CLI `--output-format stream-json`。

2. **Durable SessionLog + SurfaceOp 与崩溃修复（新建 `packages/agent-core/` 或下沉至 `packages/desktop/agent-host/`）**
   - 将 `packages/web/src/lib/agentStream.ts` 的纯编排内核与 `packages/web/src/lib/rollout/` 演进为共享包（建议新建 workspace 包 `@heming/agent-core`，由 `packages/desktop` 主进程宿主和 `packages/cli` 直接运行；浏览器纯网页端保留轻量兼容适配）：
     - **加密 Append-Only 日志**：参照 DSH `session-persistence-jsonl` 与 Codex `RolloutReconstruction`，在桌面端 `userData/sessions/<convId>/session.v1.jsonl` 持久化完整事件（复用 `packages/desktop/secret-store.js` 密钥做本地加密落盘，不落明文），彻底突破 `localStorage` 20 回合 / 2000 字截断限制。
     - **Surface 遮蔽投影**：压缩/裁剪只追加 `SurfaceReplace` 事件，保留完整审计日志；每次恢复从最新完整 `ContextCompaction` 边界读取，避免全量回放卡顿。
     - **崩溃尾部自愈（Repair）**：借鉴 DSH `interruptedTurnClosers()`，重启读取会话时若发现悬空 `tool_call` 或未闭合 `turn_start`，自动生成确定性 `TOOL_OUTCOME_UNKNOWN` / `TOOL_NOT_STARTED` 并闭合 `turn_end`，保证任何异常重启后都能合法续跑。
     - **原子断线重连（`SendThreadResumeResponse` 模式）**：UI 重连或切换会话切回时，宿主在单次序列锁内原子返回 `{ snapshotItems, pendingApprovals, lastSeq }` 并立即订阅 `seq > lastSeq` 增量，消除历史与实时流的丢失窗口。
     - **Durable Inbox**：把 `packages/web/src/lib/agentRuntime/steerQueues.ts` 升级为持久化队列（记录 `inbox/spliced` 事件），支持 `steer`（`next-step`）与 `followup`（`next-turn`）双车道，关窗重启不丢排队指令。

---

### 方向二：OS 级安全沙箱、ExecPolicy 与 Worktree 事务闭环

**解决痛点**：`shell-run.js` 裸跑系统解释器无 OS 隔离；`.heming/permissions.json` 无法拦截复合命令或包装命令；主进程已有的 `worktree:*` 能力在前端闲置。

1. **复合命令 AST/词法拆解与 ExecPolicy（改造 `packages/web/src/lib/hitl/workspaceRules.ts` & `packages/cli/src/workspaceRules.ts`）**
   - 借鉴 Codex `codex-rs/execpolicy/src/lib.rs`，新增 `packages/web/src/lib/hitl/execPolicy.ts`（纯 TS，Web/CLI/Desktop 共用）：
     - 将 `run_command` 传入的命令按 Shell 控制符（`&&`、`||`、`;`、`|`、换行、子命令替换 `` `...` `` / `$(...)`）拆解为多条原子命令段，**逐段判定，取最严裁决（`deny > ask > allow`）**。
     - **禁止宽泛壳包装放行**：参考 `BANNED_PREFIX_SUGGESTIONS`，对 `cmd /c`、`powershell -Command/-EncodedCommand`、`bash -c/-lc`、`sh -c`、`python -c`、`node -e` 禁止生成或匹配前缀 `allow` 规则；如拆解失败（存在未闭合引号/复杂重定向/未知脚本），fail-closed 降级为 `ask`（不自动放行）。
     - **只读高危目录硬保护**：对齐 Codex `WritableRoot` 保护，即便在可写根内，默认对 `.git/hooks/**`、`.heming/permissions.json`、`.heming/hooks.json` 强制升级为 `ask`（防止模型通过改写本地配置或 git hook 实现持久化提权）。

2. **跨平台 OS 级沙箱执行层（改造 `packages/desktop/shell-run.js` & 新增 `packages/desktop/sandbox/`）**
   - 在 `packages/desktop/shell-run.js` 的 `spawn` 前插入沙箱包装层，定义 `SandboxMode = "read-only" | "workspace-write" | "full-access"` 与 `enforcement: "full" | "partial"` 契约（借鉴 DSH `SandboxProvider` **严禁沙箱不可用时静默无沙箱放行**）：
     - **Windows 首期（借鉴 DSH `sandbox-windows-acl` + Codex `windows-sandbox-rs`）**：通过轻量 Rust N-API/子进程 helper（或随安装包内置 `heming-sandbox-win.exe`）创建 `WRITE_RESTRICTED | LUA_TOKEN` + `Low Integrity` 受限令牌，配合**路径确定性 `workspaceWriteSid`**（跨会话复用 ACE，避免每次启动全树重传播 ACL）+ 独立会话临时目录 `tempWriteSid`（会话结束吊销），同时检测 `reparse point` 防软链/Junction 绕过，并诚实标注 `enforcement: "partial"`（网络与读尚未全隔离）。远期可选 WFP 出站阻断（仅阻断沙箱进程）。
     - **macOS**：硬编码 `/usr/bin/sandbox-exec -p <sbpl>`（防 PATH 劫持），按可读/可写根生成 SBPL 规则，默认禁用非授权外网出站（代理白名单除外）。
     - **Linux**：优先 `bwrap`（只读挂载系统目录、绑定可写根、隔离 PID/`/proc`）+ `seccomp` 拦截提权与危险 socket，无 `bwrap` 时降级 `landlock`；两者均不可用时直接返回 `SANDBOX_UNAVAILABLE` 并由 HITL 明示用户。

3. **打通 REQ-024 Worktree 沙箱业务流（打通 `packages/web` 与 `packages/cli`）**
   - 在会话编排条与高风险/并发写子代理调度中接入已有的 `window.__heming_worktrees`（`check/create/diff/merge/discard/list`）：
     - **触发场景**：① 用户在复杂重构前开启「Worktree 隔离运行」开关；② 可写子代理并发写入不同模块时，为每个写子代理分配独立 Worktree；③ 接通 `agent-pipeline` 的 `Adversarial` 自动修 Bug 环时在隔离 Worktree 内反复改代码与跑测试，验收通过后再一次性审阅 Diff 并 `merge` 回主工作树。
     - **事务化命令回滚**：在 Worktree 模式下，`run_command` 产生的一切文件增删改自然留在沙箱分支内，彻底解决当前 `rewindCheckpoints` 无法回滚命令副作用（`commandLost`）的问题。

4. **可选 Guardian 智能体自动审查（新增 `packages/web/src/lib/hitl/guardian.ts`）**
   - 借鉴 Codex `core/src/guardian/` 与 DSH `auto-review`，在安全范围 `auto` 与 `full` 之间新增可选策略「**智能审查（Guardian）**」：
     - 当命令或敏感文件写入命中 `ask`（且未命中 `deny` 和企业强制人工规则）时，先交给一个**只读、无工具调用权、独立隔离上下文**的快速模型实例按风险 rubric 评估（检查是否读取 `.env`/SSH 密钥、是否向外网发敏感数据、是否破坏性删除）。
     - 低风险自动放行并留痕；中高风险仍弹给用户（或灵动岛）；连续拒绝达阈值（`tooManyDenials = 3`）自动熔断退回人工确认。

---

### 方向三：Cache-Safe 上下文工程、渐进式 Skill 与三层记忆协同

**解决痛点**：`runtimePrompt.ts` 导致每轮破坏前缀 KV Cache；Skill 全量路由注入浪费 token；`AGENTS.md` 无法随子目录深挖动态发现；取消工具截断后存在大输出撑爆上下文风险。

1. **System Prompt 与动态 Runtime Context 彻底分层（改造 `packages/web/src/lib/agentRuntime/context.ts` & `runtimePrompt.ts`）**
   - **严格静态前缀（进 `system` 消息，整个会话周期字节不变）**：内置人设（`defaultPrompt.ts`）、稳定运行环境事实（OS/平台/工作区根路径）、顶层 `AGENTS.md`、完整工具 Schema 列表（`CapabilityRegistry` 已按码元排序）+ 轻量 `SkillCatalog`（仅列技能名与一句话描述）。
   - **动态易变上下文（从 `system` 剥离，改用 `RuntimeContextProjection`）**：当前时间（精确到小时/日期而非每分钟变化）、本轮 `todos` 进度、上下文用量告警、活跃子代理状态、团队任务简报、**本轮召回的记忆片段**与**按需激活的 Skill 正文**——全部做结构化 `deepEqual` diff 后，仅在发生变化时以 `<heming-context-update>` 包装追加在最新 `user` 消息尾部（或紧随其后的上下文消息）。
   - **收益**：同一长任务跑 20–40 轮工具循环时，前序 `system + tools + 历史` 字节级完全锁定，magpie 上游 KV Cache 命中率可从当前频繁断链显著跃升，大幅降低首字延迟与成本。

2. **三段式无损上下文瘦身 + Cache-Safe 压缩（改造 `packages/web/src/lib/agentContext/` & `agentStream.ts`）**
   - **Stage 1 · 恢复可控 Spill 门禁**：恢复 `agentStream.ts` 工具结果回灌时的软截断阈值（如 `8000` 字符或按模型窗口动态比例），超过部分自动落入 `packages/web/src/lib/spill/store.ts`，**历史消息中只留头尾摘要 + `spill-<id>` handle**（模型随时可调 `tool_output_read` 精确翻看）。这样既不丢信息（解决 d.350 担忧的“被截断看不全”），又防止单次构建日志直接把上下文打爆。
   - **Stage 2 · 零成本 Tool-Result Pruner**：在触发模型压缩前，先运行确定性 `ToolResultPruner`，对距今超过 3 轮的旧 `role:"tool"` 消息保留首尾与状态头，中段替换为 `[已折叠 N 字符，handle: spill-x]`，不打断 `assistant(tool_calls) ↔ tool` 配对。
   - **Stage 3 · Cache-Safe 异步推测压缩 + 图片卸载**：
     - 改造 `agentContext/history.ts` 的 `summarize` 调用方式：压缩摘要请求**复用当前会话的 `systemPrompt + tools + 待压缩历史前缀`**，仅在末尾追加摘要指令，最大化命中模型侧前缀缓存；
     - 借鉴 Codex `AsyncCompactionState`，在上下文 meter 达到 80%（`CONTEXT_METER_WARN_RATIO`）时后台异步预生成摘要，达到阈值即零等待替换 `SurfaceOp`；
     - 借鉴 DSH `compaction-image-offload`，遇到多模态超限或 413/400 时，先将早期轮次中的 base64 图片消息降级为 `[图片已卸载：路径/尺寸摘要]` 再重试，避免直接丢弃整轮对话文本。

3. **Skills 渐进式披露与分层局部 Rules（改造 `packages/web/src/lib/skills/` & `agentRuntime/projectRules.ts`）**
   - **Skills 渐进式披露**：新增内置只读核心工具 `skill_load`（对标 DSH `tool-skill`）。系统提示词只注入轻量目录；支持用户通过 `$skill-name` 显式点名或模型按需调用 `skill_load` 加载全文（`<skill_content>`），同时支持 Skill 清单声明 `requiredMcpServers`（对齐 Codex `mcp_skill_dependencies.rs`），触发未连接的 MCP 时自动提示或延迟拉起。
   - **Rules 上下双向发现**：
     - 启动时借鉴 Codex `agents_md.rs`：从 `cwd` 向上追溯至 `.git` 根（仅限于已信任工作区），按 `根 → cwd` 合并 `AGENTS.md` / `AGENTS.override.md`；
     - 执行中借鉴 DSH `agent-instructions`：监听 `file_read` / `file_write` / `file_edit` 访问的路径，若进入尚未加载的子目录且存在局部 `AGENTS.md`，自动去重（SHA-256 摘要比对）并注入下一轮 `<heming-context-update>`。

---

### 方向四：文件编辑可靠性与流式 Diff 体验升级

**解决痛点**：盲写缺少强约束；大模型流式吐补丁时 UI 要干等到结束才看到改动；并发写入缺乏统一隔离视图。

1. **Read-Before-Edit CAS 强校验（改造 `packages/web/src/lib/fileEdit/apply.ts` & `toolOps.ts`）**
   - 借鉴 DSH `ObservedStateGate`（`fs-observation-policy`）：在当前会话/宿主维护一张 `observedFileVersions: Map<absPath, { mtimeMs, hash, readAt }>`：
     - 凡调用 `file_read` / `file_glob`（仅读列表不算观测正文）后记录文件版本指纹；
     - 对已存在文件调用 `file_edit` / `file_patch` / `file_write`（覆盖）时，若该文件在本会话从未被 `file_read` 观测过，直接返回可自愈错误码 `FS_NOT_OBSERVED`（「修改前请先用 `file_read` 读取目标文件确认最新内容」）；
     - 落盘前再比对当前磁盘 `hash/mtime` 与观测时是否一致，若被外部编辑器改过则报 `FS_CONCURRENT_MODIFICATION` 阻止静默覆盖。

2. **四级匹配、流式 Patch 解析与零重读增量 Diff（改造 `packages/web/src/lib/fileEdit/`）**
   - **四级匹配**：在 `fileEdit/match.ts` 第 3 级（标点归一）之后补充 Unicode 非常规空白/不可见字符归一（NBSP `\u00A0`、零宽字符等）及文件尾哨兵空行容错（对齐 Codex `seek_sequence`）。
   - **流式解析预览**：借鉴 Codex `StreamingPatchParser`，在 `llmClient` / `agentStream` 收到 `file_patch` / `file_write` 增量 JSON 参数时（节流 300–500ms），实时提取正在生成的目标文件路径与 hunk 增量，推送 `turn/diffUpdated` 事件给会话进度面板或「灵动岛」展示“正在编辑 `src/foo.ts` (+12/-3)”。
   - **TurnDiffTracker**：在内存维护回合基线与累计修改增量（100ms 预算降级），替代部分反复读盘对比，加速确认卡渲染。

---

### 方向五：有状态多代理协作与打通 `agent-pipeline` 长任务闭环

**解决痛点**：`agent_task` / `agent_team` 是一次性无状态调用；`services/agent-pipeline` 与主应用长期割裂；长任务超 30 轮易产生上下文腐化。

1. **有状态子代理生命周期与 Mailbox（改造 `packages/web/src/lib/agentRuntime/subagent.ts` & `subagentJobs.ts`）**
   - 从「一次性函数调用」升级为类似 Codex Multi-Agent v2 与 DSH `SubagentManager` 的**有状态句柄模型**：
     - 暴露标准协调工具集：`agent_spawn`（支持 `fork_from_parent` 截取当前对话前缀 + `agent` 角色预设 + `writable` 权限边界声明）、`agent_send`（向存活或已休眠的子代理投递追问/纠偏，若被内存驱逐则自动从 SessionLog 唤醒并按序投递 `Mailbox` 积压消息）、`agent_wait`（事件驱动阻塞等待指定子代理集合完成，严禁轮询空转）、`agent_stop`。
   - **全树共享 `ActivationPool` 与树深度门禁**：引入可配置的 `maxDepth`（默认 2，允许主→子再派只读孙查询，或按需放开）与全局并发槽位池 `ActivationPool`（默认 6 槽，跨主/子/工作流共享），彻底防止子代理扇出打满 magpie 配额。

2. **端内按需接通 `services/agent-pipeline` 与 Ralph 无腐化外循环**
   - **接通 `agent-pipeline`**：将 `packages/web/src/lib/pipeline/client.ts` 从「冷落接口」接入会话页「长任务 / 严验证模式」（或独立 `/pipeline <goal>` 命令）：
     - 统一两边工具桥协议：让 Python `agent_pipeline` 的 `tools.py` 可通过本地回调或 MCP 复用和鸣的桌面端 `file_*` + `Worktree` + `shell` 能力，而非两套文件操作；
     - 统一审批协议：把 `pipeline` 的 `pending_approvals` 映射到统一的 `AgentServerRequest`（UI 确认卡 + 灵动岛直批），实现“Plan → Execute → Reflect → Critic → Adversarial（Coder ↔ Tester 跑真实单测覆盖率）→ Summarize”在桌面端丝滑闭环。
   - **引入轻量化 Ralph 外循环工具（借鉴 DSH `tool-ralph`）**：针对无需起 Python 服务、但需要跨几十轮重构的场景，在 TS 侧提供可选编排策略：每轮启动全新上下文子代理，仅交接有界的 `RoundReport`（目标、已完成、当前验证结果、下一步阻塞），彻底消除单上下文长对话的“越改越忘”腐化。

---

### 方向六：Harness 评测与可观测性体系升级

**解决痛点**：`evals/` 缺乏系统提示词/Schema 防漂移锁与长历史性能门禁；前端 `rollout` 与后端 `tune` 闭环未打通。

1. **无密钥录制回放快照与 Prompt/Schema Pinning（增强 `evals/runner/`）**
   - 借鉴 DSH `packages/test-support/session-snapshot`，在 `evals/runner/` 新增快照对比器：
     - 支持直接从真实模型跑出的加密脱敏 `SessionLog` 派生回放脚本，锁定每条用例的 **规范化 Session 事件序列 + 最终 Workspace 文件树（`workspace.expected/`）**；
     - 增加 **`system-prompt.pin` 与 `tool-schemas.pin` 校验**：检测静态 `system` 段与核心工具 Schema 是否发生未授权字节变更，直接验证 KV Cache 前缀稳定性。

2. **长历史性能与内存门禁（新增 `evals/bench/`）**
   - 借鉴 DSH `benchmarks/agent-continuation`，新增自动化基准脚本，验证：
     - 500 轮长历史下 `prepareHistory` + `RuntimeContextProjection` 构建耗时 p95 与峰值 RSS；
     - 3000 历史会话列表加载与全文检索延迟；
     - 10 并发子代理下的配额/槽位切换开销。

3. **统一遥测、隐私脱敏与日志驱动 `tune` 闭环（连接 `rollout` 与 `services/agent-pipeline/tune.py`）**
   - 扩展 `RolloutItem`（v7）：补齐 `cacheHitRatio`、`sandboxEnforcement`、`compactionSavedTokens`、`execPolicyVerdict`、`subagentTreeDepth`；
   - 提供**本地脱敏导出 + 按需诊断上报**（借鉴 DSH `FEEDBACK_ONLY` 脱敏管道，默认 100% 本地保留，仅用户点击“导出排障包”时剔除路径用户名/密钥/对话正文后打包 JSONL + OTel trace）；
   - 将本地 `rollout` 中的失败归因样本（`tool_error` / `context_overflow` / `max_rounds`）以脱敏摘要形式喂给 `agent_pipeline/tune.py` 聚类生成 Prompt/Few-shot 优化建议，由人工审核进入发版门禁。

---

## 六、分阶段落地路线图与验收标准

### 6.1 三阶段路线图

| 阶段 | 周期定位 | 核心交付内容 | 关键改造模块 | 量化验收标准（Acceptance Criteria） |
| --- | --- | --- | --- | --- |
| **P0：立即见效** | 1–2 周<br/>（低侵入、高 ROI） | 1. **Cache-Safe 上下文分层**：静态 `system` 锁定，动态状态/记忆/技能激活转尾插 `<heming-context-update>`<br/>2. **恢复可控 Spill + Pruner**：超 8k 字符工具输出恢复转存 `spill` + 无模型 Pruner<br/>3. **Read-Before-Edit CAS** 与 4 级匹配<br/>4. **复合命令 ExecPolicy** + 敏感目录（`.git/hooks`/`.heming`）硬保护<br/>5. **接通 REQ-024 Worktree 沙箱**：会话开关 + 可写子代理默认隔离 Worktree | `packages/web/src/lib/agentRuntime/{context,runtimePrompt}.ts`<br/>`packages/web/src/lib/agentStream.ts`<br/>`packages/web/src/lib/agentContext/toolResults.ts`<br/>`packages/web/src/lib/fileEdit/{apply,match}.ts`<br/>`packages/web/src/lib/hitl/workspaceRules.ts`（新增 `execPolicy.ts`）<br/>`packages/web/src/components/chat/`（接入 `__heming_worktrees`） | - 20 轮以上长任务 `promptCache/breakDetection` 报 `system` 断裂次数降为 **0**（首轮后），实测 KV Cache 命中率提升 ≥ 40%<br/>- `evals` 新增 `cas-001`（未读先改拒止）、`execpolicy-001`（`echo ok && rm -rf /` 拆解拦截）、`worktree-001` 全部通过<br/>- 现有 `evals` 50 条与 `web` / `cli` / `desktop` 单测 100% 全绿 |
| **P1：核心跃迁** | 3–6 周<br/>（架构解耦） | 1. **抽出 `@heming/agent-core` 与 Local Agent Host**：将 ReAct 循环下沉至 Electron 主进程与 CLI 共享宿主<br/>2. **Thread/Turn/Item 事件协议 + 加密 JSONL SessionLog + 断线原子重连**：刷新页面不丢在途任务、挂起审批与后台子代理<br/>3. **流式 Patch 预览 + 增量 `TurnDiffTracker`**<br/>4. **渐进式 Skill (`skill_load`) + 动态局部 `AGENTS.md` + Cache-Safe 异步压缩** | 新建 `packages/agent-core/`<br/>`packages/shared/src/agentProtocol.ts`<br/>`packages/desktop/`（新增 `agent-host.js`）<br/>`packages/web/src/lib/skills/`<br/>`packages/web/src/lib/agentContext/history.ts`<br/>`packages/web/src/store/chat.ts` | - Electron 窗口刷新或关闭主渲染页后重开，在途 Turn/后台子代理自动恢复连接，**0 丢消息、0 丢挂起审批**<br/>- `file_patch` 生成期间 UI 每 ≤500ms 刷新行级增量预览<br/>- `SessionLog` 崩溃尾部修复通过断电/强杀进程实机冒烟测试<br/>- 保持浏览器纯 Web 模式功能不退化 |
| **P2：长期护城河** | 7–12 周<br/>（OS 沙箱与闭环自治） | 1. **跨平台 OS 级沙箱**：Windows `WRITE_RESTRICTED` 受限令牌（复用 `workspaceWriteSid`）、macOS `seatbelt`、Linux `bwrap+seccomp`（fail-closed）<br/>2. **Guardian 智能风险审查**（可选自动审批策略 + 熔断）<br/>3. **有状态子代理 + Mailbox 驱逐恢复 + 全树 `ActivationPool`**<br/>4. **端内无缝接入 `agent-pipeline`（Critic/Adversarial）与 Ralph 外循环**<br/>5. **Prompt/Schema Pinning 快照 + 长历史性能门禁 + 脱敏遥测 `tune` 闭环** | `packages/desktop/shell-run.js` & `sandbox/`<br/>`packages/web/src/lib/hitl/guardian.ts`<br/>`packages/agent-core/`（`subagentControl`/`mailbox`）<br/>`services/agent-pipeline/` & `packages/web/src/lib/pipeline/`<br/>`evals/bench/` | - OS 沙箱渗透测试：`workspace-write` 模式下进程试图写入系统/用户桌面目录返回 `EACCES` 拦截率 **100%**；沙箱失效必报 `SANDBOX_UNAVAILABLE` 不静默裸奔<br/>- 800 轮长会话构建/加载延迟与峰值 RSS 符合 `evals/bench` 硬门禁<br/>- `Adversarial` + Worktree 闭环在 Terminal-Bench 真实任务通过率显著提升 |

---

## 七、和鸣既有架构红线兼容性说明

本方案每一项改造均严格核对并遵循和鸣既有架构红线（见 `README.md`、`docs/HANDOFF.md` 及各模块头注释）：

1. **「唯一内置智能体『和鸣』，严禁回归自建智能体名册」**
   - 升级后的有状态子代理（`agent_spawn` / `agent_send`）与工作区 `.heming/agents/*.md` 角色预设，**仅作为主会话内的临时执行代理与工具能力存在**，不改变产品层面「对话入口只有一个内置智能体和鸣」的极简交互形态，不恢复已被移除的智能体名册 CRUD。
2. **「E2E 端到端加密：服务端零明文可见」**
   - `AgentNotification`、`SessionLog`、工具参数、Diff 与挂起审批**全部仅在本地（桌面主进程 ↔ 渲染进程 IPC、本地加密 JSONL）流转**；上行至和鸣云端 `packages/server` 的 WebSocket 事件**严格维持既有 `agent_chunk / agent_finish / agent_error` 密文信封契约**（`WsClientEventSchema` 校验规则不放宽），严禁将工具轨迹、本地命令或记忆明文上传至云端。
3. **「本机 `magpie` 网关为唯一模型出口」**
   - Cache-Safe 压缩请求、Guardian 审查请求、有状态子代理以及 `agent-pipeline` 接入端内后，模型调用均统一经由 `magpieClient` / `llmRoute` 走本机 `magpie` 网关（`127.0.0.1:3425/v1`），不另起直连各家供应商的 SDK 或绕过 `magpie` 路由与额度统计。
4. **「本地优先、隐私数据不上云、零外部向量库」**
   - 三层记忆、Vault 知识库指针、Skill 池、SessionLog 与遥测导出包全部**默认只存本机加密存储**；`services/agent-pipeline` 的 RAG 延续 SQLite FTS5 + 哈希向量方案，不强制引入外部重型向量库或云端遥测默认上报（仅支持显式人工导出脱敏诊断包）。
5. **「桌面端双层安全边界与 Fail-Closed 铁律」**
   - IPC 通道严格保留 `isTrustedSender` 校验与 `shell:false`；所有新引入的策略（ExecPolicy 解析失败、OS 沙箱启动失败、CAS 版本冲突、Guardian 熔断）一律遵循 **fail-closed（宁可拒绝或转人工确认，绝不静默放行）**；工作区配置文件（`.heming/permissions.json` / `.heming/hooks.json` / `AGENTS.md`）对未信任工作区保持限制不自动提权。
6. **「版本号与测试门禁兼容」**
   - 后续分阶段实施时，遵循 `docs/VERSION-MANAGEMENT.md` 使用 `scripts/version.mjs` 推进版本号，且 `evals/` 既有 `baselines/` 不由 Agent 自动修改，仍由人工复核冻结。
