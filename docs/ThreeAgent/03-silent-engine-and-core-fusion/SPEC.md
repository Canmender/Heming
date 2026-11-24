# Agent 3 可执行规格书：后台静默引擎 × 安全事务 × 零配置 Auto-Pilot 与核心下沉

> **并行分工归属**：Agent 3（`D:\Heming\docs\ThreeAgent\03-silent-engine-and-core-fusion\`）  
> **上游依据**：`docs/creativity/04-simplicity-first-top10.md`、`05-existing-codebase-simplification-audit.md`、`06-radical-feature-fusion-blueprint.md`、`docs/levelup/01-agent-upgrade-plan.md`  
> **核心目标**：把复杂度锁进后台、不降性能反提效；修齐现有 CLI/Progress 红灯，拆除 18 倍嵌套重试放大，实现零配置 Auto-Pilot、80% 静默 Cache-Safe 压缩、Worktree 统一事务闭环，并将纯逻辑内核下沉至 `@heming/agent-core`。

---

## Step 0：先修现网红灯与跨 Agent 兼容前置

> **原则**：先止血复绿再做架构改造；本步全部改动均为精确点修，不改变交互外观。

### 0.1 修复 `@heming/cli` 两处 TS2345 编译错误

1. **`packages/cli/src/tooling.ts:179`**
   - **现状根因**：`input.ask` 返回 `Promise<ApprovalChoice | null>`（L168–178），`choice` 在 `input.ask` 缺省或取消时可能为 `null`；而 `input.onApproval?: (choice: ApprovalChoice) => void` 不接受 `null`，L179 直接调用 `input.onApproval?.(choice)` 触发 TS2345。
   - **修复方案**：仅在 `choice` 非空时通知审计回调：
     ```ts
     if (choice) input.onApproval?.(choice);
     ```
2. **`packages/cli/src/tooling.test.ts:194`**
   - **现状根因**：测试 `"有人可问时，问到人才放行"` 调用 `createCliGate({ roots: () => ROOTS, metaOf: ..., ask: approver })` 时缺少必填字段 `allowDanger: boolean`（`tooling.ts:107`），触发 TS2345。
   - **修复方案**：按该测试语义补充 `allowDanger: false`（验证无人授权 `--allow-danger` 时，由 `ask` 交互确认后放行）。

### 0.2 修复 `packages/cli/src/run.test.ts:154` 安全门禁顺序冲突

- **现状根因**：
  - `packages/cli/src/tooling.ts:156-194` 将 `-0.5 复合命令 ExecPolicy` 放在危险工具 `--allow-danger` 门禁（L276-296）之前。
  - `run.test.ts:137-155` 在 `allowDanger: false` 且无 `ask` 时调用 `node -e "require('node:fs')..."`，该命令属于 `execPolicy` 的禁止宽泛前缀/解释器包装类（`verdict: "ask"`），因而提前命中 L189 返回 `"复合命令需要人工确认，CLI 没有人可以确认，按拒绝处理"`，导致期待 `"CLI 未授权危险工具"` 的断言（L154）失败。
- **修复方案（保持所有安全约束不放松）**：
  1. `-1`：`readOnly` 最先判；
  2. `-0.5`：对 `run_command` 先跑 `assessExecPolicy(...)`，**仅当 `assessment.verdict === "deny"` 时立即拒绝**（即使 `--allow-danger` 也挡不住 `echo ok && rm -rf /`，守住 `tooling.test.ts:178`）；
  3. `0`：`workspaceRules` 正常判 `deny > ask > allow`（`rules.allowActive` 产出 `relaxedByRule`）；
  4. `meta.risk === "danger"` 检查：若 `!(dangerOpen || relaxedByRule)` 且 `!input.ask`，立即返回 `"CLI 未授权危险工具（需要 --allow-danger）"`（修复 `run.test.ts:154`）；
  5. 若经过步骤 4 后进入执行/询问阶段（即 `dangerOpen || relaxedByRule || Boolean(input.ask)`），且此前 `execPolicy` 判为 `"ask"`：
     - 有 `input.ask` 时，走 `execPolicy` 人工确认（守住 `tooling.test.ts:192` `"有人可问时，问到人才放行"`）；
     - 无 `input.ask`（例如传了 `--allow-danger` 但命令含 `bash -c` 等壳逃逸）时，**仍由 `execPolicy` 确定性拒绝**（守住 `tooling.test.ts:185` `"解释器逃逸在无人可问时确定性拒绝"`）。

### 0.3 对齐 `TurnProgress` 以兼容 Agent 1 灵动岛适配器

- **现状根因**：`packages/web/src/lib/island/adapters.ts:140,148,152,153`（由 Agent 1 维护）直接读取 `progress.conversationId`，而 `packages/web/src/lib/agentRuntime/turnProgress.ts:16-58` 的 `TurnProgress` 接口未声明 `conversationId`，导致 `@heming/web` 出现 4 处 TS2339。
- **修复方案**（严格不改 `adapters.ts`）：
  1. 在 `TurnProgress` 接口（`turnProgress.ts:16`）补充可选字段：
     ```ts
     /** 所属会话 id（供灵动岛等全局视图识别来源会话）。 */
     conversationId?: string;
     ```
  2. 在 `recordTurnProgress(conversationId, ...)`（L238）与 `hydrateTurnSummaries()`（L176）构造 `TurnProgress` 时真实写入 `conversationId`，确保 `listTurnProgress()` 返回的每条记录运行时均携带真实 `conversationId`；
  3. 同步导出/保持 `turnProgress.ts` 现有纯函数签名，不影响单测或既有调用方手动构造的 `TurnProgress` 对象。

---

## 模块一：隐形自愈大脑路由（Zero-Config Auto-Pilot）

### 1.1 拆除 3×6=18 倍嵌套重试放大风暴

- **现状根因**：
  - `ChatPageRuntime.tsx:3084` 将 `deps.streamChat` 装配为 `streamChatRouted`（`packages/web/src/lib/llmRoute.ts:507`），`llmRoute.ts` 内层自带最多 `MAX_ASKS = 6` 次候选/瞬时退避循环（`TRANSIENT_REASKS = 2`）；
  - `packages/web/src/lib/agentStream.ts:1738-1792` 外层又包了一层 `for (let attempt = 0; ; attempt += 1)`（`MAX_UPSTREAM_RETRIES = 2`，共 3 轮）。
  - 单次 `429` 或瞬时断流下，外层 3 轮 × 内层 6 次 = **最高 18 次上游请求放大风暴**。
- **工程设计**：收口为单层 `ModelAutoPilot`（硬顶 **`MAX_ASKS = 6`**）：
  1. 在 `llmRoute.ts` / 新增 `packages/web/src/lib/modelAutoPilot.ts`（或 `@heming/agent-core` 纯路由策略内核）中统一托管重试与故障切换，**为 `streamChatRouted` 标注路由自托管标记**（例如函数属性 `STREAM_CHAT_ROUTED_MANAGES_RETRIES` 或在 `TriggerDeps` 增加可选 `selfManagedRetry?: boolean`，由 `streamChatRouted` 默认具备、并在 `agentStream.ts` 自动识别 `isRoutedStreamChat(deps.streamChat)`）。
  2. 当 `agentStream.ts:1743` 检测到 `deps.streamChat` 为自托管路由时，**跳过外层 `MAX_UPSTREAM_RETRIES` 循环（仅执行 1 次）**，把退避、429 切号、配额冷却与 `onUpstreamRetry` 通知全部收口进单层路由状态机：
     - 同一候选瞬时错误（未吐字前）：按 `PAUSE_LADDER`（`1s / 2s / 4s`）退避，受总预算 `asks < MAX_ASKS (6)` 严格封顶；
     - 超过 `LONGEST_PAUSE (8000ms)` 或返回 `429` / 额度耗尽 / `auth` / `modelGone`：立即标记 `llmHealth` 冷却账本并切换下一健康候选，不再对死号无效等待；
     - 已吐字（`surfaced === true`）后绝不换候选或重发，直接抛出异常。
  3. 保留 `agentStream.ts` 外层重试对「裸单连接/测试桩 `streamChat`」的兼容兜底，不破坏既有 `agentStream` 单元测试。

### 1.2 视觉模型自动识别、后台轻任务选脑与 429 同池无感切号

- **视觉模型自动识别（取消手动绑定）**：
  - 在 `AutoPilot`（`llmRoute.ts` / `modelAutoPilot.ts`）发请求前扫描 `messages`，检测是否存在 `contentParts?.some(p => p.type === "image")`（或兼容 `image_url`）。
  - 若消息带图：自动用 `resolveCapability(cand.profile).supportsVision` 过滤候选链（单连接不支持视觉且同网关目录存在其他 `supportsVision: true` 候选时，自动从 `useLlmStore.getState().profiles` 挑选健康视觉候选补位；若全部不支持视觉，立即给出清晰诊断错误而不是盲发 400）。
- **后台轻任务自动选脑（取消 `BackgroundModelCard` 依赖）**：
  - 新增统一解析函数 `resolveAutoPilotProfile(purpose, context?)`（`purpose: "primary" | "vision" | "background"`）：
    - `"background"`（供 80% 静默摘要、记忆提炼、Guardian 预检调用）：自动从健康模型池选择满足工具/上下文要求且 **TTFT 最低（`llmSpeed`）或轻量档（上下文适中、非重推理模型）** 的模型，无轻量模型时退回当前绑定主模型，全程零配置。
- **429 / 额度耗尽同厂商池自动无感切号**：
  - 当候选返回 `429`（`rateLimit`）或余额/额度耗尽（`quota` / `402` / 特定 `403`）且 `surfaced === false` 时：
    - 若在同网关/同系列（`provider` 相同或同一模型家族）存在其他健康候选，立即记入 `llmHealth` 冷却并无缝切号重试（总次数仍受 `MAX_ASKS = 6` 硬顶约束）；
    - 若当前已是单模型配置但同网关目录内有同系列备用模型，允许在 `autoFailover` 策略下自动发现同池健康替补并记录 `onAttempt` 留痕；
    - 向外发射非阻塞提示事件（供 Agent 1 灵动岛轻提示，不打断用户当前输入）。

### 1.3 `llmMask.ts` 公网端点默认开启脱敏、回环直通

- **现状根因**：`packages/web/src/lib/llmClient.ts:321` 为 `const outbound = profile.mask ? maskMessages(messages).messages : messages;`，默认关闭脱敏。
- **改造方案**：
  1. 在 `llmMask.ts`（及其下沉至 `@heming/agent-core` 的纯函数部分）新增：
     - `isLoopbackEndpoint(baseUrl?: string): boolean`：解析 URL hostname，命中 `127.0.0.1`、`localhost`、`[::1]`、`::1`（以及桌面本地默认托管网关 `DEFAULT_GATEWAY` 回环端口）返回 `true`，其余公网域名/IP（含未填但走公网默认底座时）返回 `false`。
     - `shouldMaskOutbound(profile: Pick<LlmProfile, "mask" | "baseUrl">): boolean`：
       - `profile.mask === false` → `false`（保留用户显式关闭权限）；
       - `profile.mask === true` → `true`；
       - `profile.mask === undefined` → `!isLoopbackEndpoint(profile.baseUrl)`（**公网端点默认开启，本地回环默认直通**）。
  2. `llmClient.ts:321` 改为使用 `shouldMaskOutbound(profile)`。
  3. 保持 `llmMask.ts` 三条硬约束不变：只改出站副本、不还原流式回复、不猜常规词（仅扩充明确高置信凭据形状如 `sk-ant-*` / `AKIA[0-9A-Z]{16}` / 私钥头 `-----BEGIN ... PRIVATE KEY-----` 等带严格边界的正则）。

---

## 模块二：100% 后台静默压缩与 Cache-Safe 统一大脑

### 2.1 80% 安全水位自动后台静默压缩（消除 `manualCompact.ts` 双写负担）

- **现状痛点**：`agentContext/history.ts` 与 `manualCompact.ts` 维护着独立的一次性覆盖桶 `heming.contextManual.v1`，`contextMeter.ts` 在 ≥80% 时催促用户手动打 `/compact`。
- **改造方案**：
  1. **移除双写桶**：删除 `history.ts` 中对 `takeManualSummary` / `peekManualSummary` / `setManualSummary`（`heming.contextManual.v1`）的读写分支，全部压缩摘要统一收敛到单一 `SummaryCache`（`agentContext/store.ts`）。
  2. **80% 水位后台推测式预压缩**：
     - 在 `agentContext/history.ts` 新增 `maybePrecompactHistory(rows, deps)`（或集成在统一后台预热调度中）：当 `contextMeter(used, budget).ratio >= CONTEXT_METER_WARN_RATIO (0.8)` 且历史可切出 `older.length > 0`、且 `SummaryCache` 尚未命中当前指纹时，**后台异步**调用 `AutoPilot("background")`（**并复用当前静态 `systemPrompt` + `tools` 前缀发起 Cache-Safe 摘要**）生成摘要并写入 `SummaryCache`。
     - 到达预算阈值或下一轮 `prepareHistory` 触发折叠时，直接秒级命中 `SummaryCache`，零等待替换旧历史。
  3. **更新提示口径与兼容过渡**：
     - 更新 `packages/web/src/lib/agentContext/contextMeter.ts:66-71`：`warn` 档（≥80%）不再文案催促 `"可以发 /compact 压一次"`，改为中性客观事实（如 `"上下文 ≈ ...，已自动在后台整理早期记忆"` / `"即将自动整理早期对话"`）。
     - **并行兼容护栏**：因 `ChatPageRuntime.tsx`（Agent 2 独占）目前仍 import `COMPACT_COMMAND` 与 `compactNow`，Agent 3 在 `agentContext/index.ts` 与 `history.ts` 保留 `compactNow`（内部直接复用 `SummaryCache`，不再写 `manualCompact.ts` 桶）及 `@deprecated export const COMPACT_COMMAND = "/compact"` 兼容导出，等 Agent 2 清理 UI 入口后再统一摘除，确保并行期间 `pnpm typecheck` 零断链。

### 2.2 冻结静态 `systemPrompt` + 核心工具表防 KV Cache 击穿

- **现状根因**：`cacheSafeContext.ts` 已拆分 `systemPrompt`（`baseSection + rulesSection`）与 `dynamicUpdate`（`<heming-context-update>`），但仍需在编排链上锁死以下两点防击穿：
  1. **静态前缀双锁**：
     - 会话级 `systemPrompt` 严禁包含 `now`、动态 `todos`、动态 `teamBrief` 任务计数、每轮变更的记忆/技能正文；只保留人设与工作区 `AGENTS.md`（若子目录局部规则增量发现，必须进 `<heming-context-update>` 而非回改初始 `systemPrompt`）。
     - `toolsForRequest()` 在单会话工具循环内保持**稳定、字典序冻结**（核心工具集 + `tool_search` 延迟发现句柄）；按需激活的 Skill 或延迟 MCP 能力通过工具返回正文注入，**严禁中途增删请求 `tools` 数组**。
  2. **历史 `<heming-context-update>` 逐字节冻结，仅末轮尾插**：
     - `agentStream.ts` 与 `cacheSafeContext.ts` 组装请求消息时，动态上下文（`runtimeSection`、团队 `teamBrief` / 当前绑定任务 `acceptanceCriteria` & `constraints`、本轮记忆召回、加载的 `SKILL.md`）**只调用 `appendContextUpdate` 尾插在最新一条 `user` 消息末尾**；
     - 历史回合中已存在的 `<heming-context-update>` 片段在工具多轮循环（`round > 0`）中**逐字节保持不变**，仅在压缩边界折叠。
  3. **前缀指纹测试守卫**：补充多轮工具循环单元测试，验证 `promptCache/breakDetection.ts` 的 `observeFingerprint` 在连续 5 轮工具调用 + 动态 `todos`/`teamBrief` 变化后 `detected === false`。

### 2.3 接通 `attribution.ts` 零模型调用输出 `[来源]` 数据

- **改造方案**：
  1. 复用 `packages/web/src/lib/memory/attribution.ts` 的确定性字符串级 `matchUsage(answer, injected)`（零额外 LLM 调用）与工具调用阶段收集的 `sources[]`（如 `team_knowledge_*` 与 Vault 本地混合检索结果）；
  2. 新增确定性聚合函数（如 `buildTurnAttribution({ assistantText, injected, toolSources })`），输出结构化 `TurnAttributionSource[]`（含 `id`、`kind: "memory" | "vault" | "team_knowledge"`、`title`、`excerpt`、`hits`、可选 `path` / `line` / `layer`）；
  3. 通过 `TriggerDeps` 新增可选回调 `onAttribution?: (streamId: string, sources: TurnAttributionSource[]) => void`（及 `RecallRecorder.settle` 对齐），**不在正文末尾拼接原始文本脚注**（遵守 d.350 结论），只输出干净结构化数据供前端 Agent 2 渲染可点 `[来源]` 角标。

---

## 模块三：隐形安全事务引擎（`SafeEditTransaction`）与核心下沉 `@heming/agent-core`

### 3.1 `file-fs.js` 的 `WORKTREE_SESSIONS` 落盘 `sessions.json` + 启动自动 GC 孤儿分支

- **改造文件**：`packages/desktop/file-fs.js`
- **具体方案**：
  1. **原子落盘 `sessions.json`**：
     - 状态路径：`path.join(stateDir, "sessions.json")`（`worktreeStateDir` 默认 `path.join(os.tmpdir(), WORKTREE_STATE_DIRNAME)` 或由 `main.js` 传入的 `userData/worktrees`）。
     - 每次 `createWorktree`、`mergeWorktree`、`discardWorktree` 变更 `WORKTREE_SESSIONS` 后，通过 `tmp + fsync + rename` 原子写回 `sessions.json`（保留 `id, repoRoot, workspace, worktreePath, branch, baseBranch, patchPath, createdAt, conversationId?`）。
     - 同步检查软链安全（`lstat` 拒绝符号链接 stateDir/sessions.json）。
  2. **启动自动 GC（`gcOrphanWorktrees`）**：
     - 在 `registerFileIpc` 启动或显式导出 `hydrateAndGcWorktrees(opts)` 时读取 `sessions.json` 并加载回 `WORKTREE_SESSIONS`：
     - 对每条记录检查 `worktreePath` 是否存在以及 `git status --porcelain`（或与 `HEAD` diff）是否有未合入改动：
       - 若目录已丢失或工作树完全干净（无未合入改动）且超过安全宽限期（如重启后孤儿且无活跃关联），自动执行 `git worktree remove` + 删除 `heming/wt-*` 临时分支 + 清理记录；
       - 若存在未合入改动（`hasDiff: true`），保留记录并更新元数据，通过 `worktree:list` 暴露给主窗口/灵动岛供用户选择「合入」或「丢弃」。

### 3.2 Git 仓库下自动 Worktree 统一接管 `file_*` 与 `shell:run` + 严守 `isTrustedSender`

- **解决痛点**：`rewindCheckpoints.ts:19-20` 无法回滚 `run_command` 的文件副作用；当前 Worktree 只靠 UI 按钮手动触发。
- **在 `@heming/agent-core` 新增 `SafeEditTransaction` 状态机（与 `web/lib/worktree`、`desktop/shell-run.js` 联调）**：
  1. **状态流转**：`idle -> isolated (worktree | checkpoint) -> settled (committed | rolled_back)`。
  2. **懒激活隔离（Lazy Isolation）**：
     - 单轮对话中，在**首个写文件工具（`file_write`/`file_edit`/`file_patch`）或首个 `run_command`（`shell:run`）执行之前**，探测工作区是否为 Git 仓库（`worktree:check`）：
       - **Git 仓库且无 detached HEAD**：静默自动调用 `worktree:create({ roots, path, conversationId })`，拿到 `worktreePath`；
       - **非 Git 目录或无桌面 Worktree 桥**：自动回退为 `rewindCheckpoints` 写前快照模式，并如实记录本轮执行过的 `commands[]` 清单。
  3. **统一接管 `file_*` 与 `shell:run` 工作目录**：
     - 一旦事务处于 `worktree` 模式，本轮后续所有 `file_read/write/edit/patch/glob/grep` 与 `run_command`（`packages/desktop/shell-run.js` `cwd` 参数）**统一重定向至 `worktreePath` 沙箱根目录**（同步为 `shell-run.js` / `file-fs.js` 传入含 `worktreePath` 的事务根，使 `run_command` 产生的代码改动与构建产物全部锁在临时分支内，不再污染主工作区）。
     - 取消单独的 `/subagent write` 独立开关语义：可写子代理在同事务内继承当前会话 `SafetyScope` 与 `SafeEditTransaction` 隔离根。
  4. **二元结算（只暴露「合入」与「撤回」）**：
     - `commit()`（「合入」）：先跑 `worktree:diff` 确认 `truncated !== true`（若超大 diff 阻断盲合并并提示人工审阅），再执行 `worktree:merge` 合并回主分支并清理沙箱；
     - `rollback()`（「撤回」）：`worktree` 模式直接执行 `worktree:discard` 连带 `run_command` 副作用一并原子清除；非 Git 模式执行 `rewindCheckpoints` 回滚并诚实列出曾执行的 `commands`。
  5. **信任域绝对红线**：
     - **严禁修改或放宽 `packages/desktop/file-fs.js:1995` 与 `shell-run.js` 中的 `isTrustedSender` 检查**；
     - 悬浮窗 / `QuickAsk` / 插件窗口永远不得直接调用 `file:*`、`shell:*`、`worktree:*`；它们发出的「合入/撤回/审批」决策只能通过受约束的 `IslandRemoteAction` 交由主窗口信任域代为执行。

### 3.3 `guardian.ts` 接入 `hitl/gate.ts` + 只读静默并发 + 不可动摇的安全红线

- **改造文件**：`packages/web/src/lib/hitl/gate.ts`（并同步下沉纯逻辑至 `@heming/agent-core`）
- **接线规则**：
  1. 在 `HitlGateDeps` 新增可选注入：`guardian?: ReturnType<typeof createGuardian>`。
  2. 在 `gate.ts` 判定流程中：
     - `1. workspaceRules deny` & `2. remembered deny` → **直接拒绝，绝不调 Guardian**；
     - `2.5 execPolicy deny` → **直接拒绝，绝不调 Guardian**；
     - `3. workspaceRules ask`（团队/仓库显式规则要求人工确认） & `execPolicy ask`（不可拆解或壳逃逸复合命令）→ **必须进人工 `pending`，绝不用 Guardian 绕过硬人工规则**；
     - 其余因 `policy.allowed(...)` 返回 `"ask"` 的常规待确认项（例如工作区外未记住的路径写、默认 `guarded` 下未授权的写操作或普通 `danger` 命令，且未在 `denied` 指纹黑名单中）：若注入了 `deps.guardian` 且当前非 `strict` 强制逐次确认档，调用 `await deps.guardian.assess({ tool, summary, risk })`：
       - 仅当返回 `verdict === "allow"` 时自动放行（写入 `auto` 并留存 `GuardianDecision` 审计记录，**不持久化为永久 allow 规则**）；
       - 任何 `"ask"` / `"fallback"` / `"breaker"`（连续 3 次拒绝熔断）一律 fail-closed 放入 `pending` 交由人工 `ask(batch)` 弹窗或灵动岛 P0 审批。
     - 当用户在 UI 拒绝某项调用时，同步通知 `deps.guardian?.recordDenial()` 推进熔断计数。
  3. **只读并发与夹紧红线**：
     - 保持 `agentStream.ts:214` `MAX_PARALLEL_READS = 3`：仅内置只读工具（`risk === "read"` 且非未受信动态工具）默认静默并发执行；
     - 保持 `hitl/policy.ts` 的 `FLOORS = ["read", "write"]` 夹紧逻辑，**`HitlPolicy.floor` 绝不允许大于 `"write"`**，绝不提供「全放行」档位。

### 3.4 纯逻辑核心下沉至 `@heming/agent-core`，彻底切断 CLI 架构倒挂

- **现状痛点**：`packages/cli/src/` 中有 13+ 个文件通过 `../../../packages/web/src/lib/...` 反向导入前端源码，且 `tooling.ts:28-29`、`mcpCatalog.ts:40`、`projectRules.ts:25` 直接导入测试目录 `../../../evals/runner/fsBridge.js` 与 `../../../evals/runner/tools.js`。
- **分步下沉清单（保证 Web/CLI/Test 全程可编译）**：
  1. **新建 `@heming/agent-core` 子域模块**（`packages/agent-core/src/`，仅依赖 `@heming/shared` 与 Node/标准 Web API，零 React/DOM/Zustand 依赖）：
     - `hitl/`：`types.ts`、`classify.ts`、`policy.ts`、`execPolicy.ts`、`workspaceRules.ts`、`guardian.ts`、`gate.ts`；
     - `fileEdit/`：`paths.ts`、`ruleTargets.ts`、`safety.ts`、`argDiff.ts`、`safeEditTransaction.ts`；
     - `context/`：`tokens.ts`、`cacheSafeContext.ts`；
     - `security/`：`llmMaskCore.ts`（纯脱敏匹配与端点回环判断，可注入存储适配器）；
     - `bridge/`：`nodeFsBridge.ts`、`nodeToolBridge.ts`（将生产级 Node 文件桥与工具桥从 `evals/runner/fsBridge.js` & `tools.js` 剥离沉淀为 `@heming/agent-core` 正式实现，`evals/runner/` 后续也可反向复用它）。
  2. **切断 CLI 倒挂**：
     - `packages/cli/package.json` 确认依赖 `"@heming/agent-core": "workspace:*"`；
     - `packages/cli/src/tooling.ts`、`mcpCatalog.ts`、`projectRules.ts` 等移除全部 `../../../evals/runner/...` 导入，改用 `@heming/agent-core`；
     - 逐步将 CLI 对 `packages/web/src/lib/` 的纯逻辑导入替换为 `@heming/agent-core`（至少先清空对 `evals/runner/` 的 100% 依赖，并将 `hitl/*`、`fileEdit/*`、`cacheSafeContext`、`SafeEditTransaction`、`llmMask` 切至 `@heming/agent-core`）。
  3. **Web 端零破坏兼容**：
     - `packages/web/src/lib/hitl/*`、`fileEdit/*`、`agentRuntime/cacheSafeContext.ts`、`llmMask.ts` 改为从 `@heming/agent-core` 重导出核心类型与纯函数（仅在 Web 侧保留 `localStorage`/`window` 适配器封装），保证 Agent 1 和 Agent 2 的既有 import 路径 100% 稳定。

---

## 验收门禁（Definition of Done）

所有改动完成后必须实跑以下全部门禁且 exit 0：
1. `pnpm typecheck`（覆盖 `@heming/shared`、`@heming/agent-core`、`@heming/cli`、`@heming/web` 全仓构建与类型检查）
2. `pnpm --filter @heming/cli test`（含 `tooling.test.ts` 与 `run.test.ts` 全绿）
3. `pnpm --filter @heming/agent-core test`（含 `SafeEditTransaction`、`execPolicy`、`guardian`、`cacheSafeContext`、`llmMask`、Node 桥单测）
4. `pnpm --filter @heming/web test`（覆盖 `llmRoute`、429 压测上限 ≤6、`llmMask` 公网默认脱敏、`agentContext`、`attribution`、`hitl/gate`、`turnProgress`）
5. `node --test packages/desktop/file-fs.test.js packages/desktop/shell-run.test.js`（覆盖 `sessions.json` 持久化、启动 GC 孤儿 worktree、`isTrustedSender` 拒绝非主窗、worktree `cwd` 统一注入）。
