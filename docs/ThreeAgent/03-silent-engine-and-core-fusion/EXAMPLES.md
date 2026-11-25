# Agent 3 可直接抄写示例代码（EXAMPLES）

> **锚点校验说明**：以下全部文件路径与行号均核对自当前最新源码；代码遵循仓库现有纯函数 / 可注入 / fail-closed 风格，可直接对照落盘。

---

## 示例 1：CLI 架构脱钩重构（切断 `evals/runner/` 与 `web/src/lib/` 反向依赖）

> **锚点**：`packages/cli/package.json`、`packages/cli/src/tooling.ts:18-35,156-296`、`packages/cli/src/mcpCatalog.ts:37-40`、`packages/cli/src/projectRules.ts:22-25`  
> **现状校准**：CLI 编译与 536 条单测当前已全绿，但 `tooling.ts` 等文件仍直接跨包相对路径导入 `evals/runner/` 与 `packages/web/src/lib/`。下沉至 `@heming/agent-core` 后如下接入：

```ts
// packages/cli/package.json（新增 workspace 依赖）
{
  "dependencies": {
    "@heming/agent-core": "workspace:*",
    "@heming/shared": "workspace:*"
  }
}

// packages/cli/src/tooling.ts（重构顶部导入与桥构造，彻底告别 ../../../evals/runner 与 ../../../packages/web/src/lib）
import path from "node:path";
import {
  argDiff,
  assessExecPolicy,
  assessPatchSafety,
  commandOfArgs,
  createNodeFsBridge,
  createNodeToolBridge,
  formatArgDiffStat,
  isFileWriteTool,
  matchWorkspaceRules,
  postHookNoteText,
  SHELL_TOOL,
  targetsOfCall,
  toHitlCall,
  type ArgDiff,
  type FileRoot,
  type GateOutcome,
  type ToolBridge,
  type ToolPostHookNote,
} from "@heming/agent-core";

// createCliGate 内规则顺序与现网 536 条单测保持严格一致：
// -1. readOnly（meta.risk !== "read" 或 run_command 一律拒）
// -0.5. execPolicy deny（即使 --allow-danger 也拒绝 echo ok && rm -rf /）
// 0. workspaceRules（deny > ask > allow，未信任工作区 allow 不生效）
// 1. meta.risk === "danger"（无 --allow-danger 且无 ask → "CLI 未授权危险工具"）
// 2. execPolicy ask（需人工确认时走 ask；无人可问确定性拒绝，守住解释器逃逸测试）
```

---

## 示例 2：拆除 `3×6=18` 嵌套重试风暴，收口为单层 `ModelAutoPilot`

> **锚点**：`packages/web/src/lib/agentStream.ts:451,1921-1972`、`packages/web/src/lib/llmRoute.ts:77-84,507-650`、新增 `packages/web/src/lib/modelAutoPilot.ts`

```ts
// 1. packages/web/src/lib/modelAutoPilot.ts（新增统一零配置调度与前端 3 档映射）
import type { LlmProfile, RouteStrategy } from "../store/llm.js";
import type { ChatMessage } from "./llmClient.js";
import { lookupCapability } from "./modelCaps.js";
import { llmHealth } from "./llmHealth.js";
import { llmSpeed } from "./llmSpeed.js";

export type AutoPilotPreset = "balanced" | "frugal" | "resilient";
export type AutoPilotPurpose = "primary" | "vision" | "background";

export interface AutoFailoverNotice {
  fromModel: string;
  toModel: string;
  reason: "rate_limit" | "quota_exhausted" | "transient" | "vision_required";
}

export const AUTO_PILOT_STRATEGY_MAP: Record<AutoPilotPreset, RouteStrategy> = {
  balanced: "smart",
  frugal: "usage",
  resilient: "order",
};

/** 扫描本轮请求是否包含图片内容片（含 history 与当前 user 轮）。 */
export function hasVisionContent(messages: readonly ChatMessage[]): boolean {
  return messages.some(
    (m) => Array.isArray(m.contentParts) && m.contentParts.some((p) => p.type === "image"),
  );
}

/** 根据用途（主回答 / 识图 / 后台摘要与预检）自动挑选健康候选，失败安全退回原 profile。 */
export function resolveAutoPilotProfile(
  purpose: AutoPilotPurpose,
  primary: LlmProfile | undefined,
  pool: readonly LlmProfile[],
  now = Date.now(),
): LlmProfile | undefined {
  if (!primary) return undefined;
  const healthy = pool.filter(
    (p) => !llmHealth.resting(`acc:${p.id}`, now) && !llmHealth.resting(`mod:${p.id}:${p.model}`, now),
  );
  if (purpose === "vision") {
    const primaryCap = lookupCapability(primary.provider, primary.model);
    if (primaryCap?.supportsVision) return primary;
    return healthy.find((p) => lookupCapability(p.provider, p.model)?.supportsVision) ?? primary;
  }
  if (purpose === "background") {
    // 后台摘要/Guardian：优先选同池已测速 TTFT 最低的非重推理模型
    const measured = healthy
      .map((p) => ({ profile: p, rank: llmSpeed.rankOf(p.id, p.model) }))
      .filter((x): x is { profile: LlmProfile; rank: number } => x.rank !== undefined)
      .sort((a, b) => a.rank - b.rank);
    return measured[0]?.profile ?? healthy[0] ?? primary;
  }
  return primary;
}
```

```ts
// 2. packages/web/src/lib/llmRoute.ts（标注自托管重试，使 agentStream 不再外层套 3 轮）
export const SELF_MANAGED_RETRY_SYMBOL = Symbol.for("heming.streamChat.selfManagedRetry");

export function isSelfManagedStreamChat(fn: unknown): boolean {
  return Boolean(
    fn &&
      (typeof fn === "function" || typeof fn === "object") &&
      (fn as Record<symbol, unknown>)[SELF_MANAGED_RETRY_SYMBOL] === true,
  );
}

(streamChatRouted as unknown as Record<symbol, boolean>)[SELF_MANAGED_RETRY_SYMBOL] = true;

// 注意改造 llmRoute.ts:516：
// 即使初始 chain.length === 1，若 messages 含图且当前不支持视觉，或遇到 429/额度耗尽，
// 允许在 autoFailover 下从同协议/健康候选池无感补位，且总 HTTP 次数严格 <= MAX_ASKS (6)。
```

```ts
// 3. packages/web/src/lib/agentStream.ts:1921-1972（跳过重复外层循环，消除 3×6=18x 放大）
const routedSelfManaged =
  deps.selfManagedRetry ?? isSelfManagedStreamChat(deps.streamChat);
const maxOuterRetries = routedSelfManaged ? 0 : MAX_UPSTREAM_RETRIES;

let upstreamFailure: unknown = null;
for (let attempt = 0; ; attempt += 1) {
  upstreamFailure = null;
  const preAsk = { acc, local, chunks: roundChunks.length, calls: calls.length, reasoning };
  try {
    await askUpstream();
    break;
  } catch (error) {
    upstreamFailure = error;
    if (attempt >= maxOuterRetries) break; // 自托管路由时 maxOuterRetries = 0，直接交由路由单层收敛
    if (aborted || controller.signal.aborted) break;
    if (!isRetryableUpstreamError(error)) break;
    // ...原有未吐字退避逻辑仅服务裸 streamChat 测试桩/单连接兜底
  }
}
if (upstreamFailure) throw upstreamFailure;
```

---

## 示例 3：`llmMask.ts` + `llmClient.ts:321` 公网端点默认脱敏、回环直通

> **锚点**：`packages/web/src/lib/llmMask.ts:47-58`、`packages/web/src/lib/llmClient.ts:321`

```ts
// packages/web/src/lib/llmMask.ts（扩充高置信凭据形状 + 端点回环判别）
const SHAPES: { re: RegExp; reason: MaskReason }[] = [
  { re: /\bsk-ant-[A-Za-z0-9_-]{16,}\b/g, reason: "credential" },
  { re: /\bsk-[A-Za-z0-9_-]{16,}\b/g, reason: "credential" },
  { re: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g, reason: "credential" },
  { re: /\bAKIA[0-9A-Z]{16}\b/g, reason: "credential" },
  { re: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]{4,}\b/g, reason: "credential" },
  { re: /\bBearer\s+[A-Za-z0-9._~+/-]{20,}/gi, reason: "credential" },
  { re: /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, reason: "credential" },
  { re: /\b\d{17}[\dXx]\b/g, reason: "idCard" },
];

export function isLoopbackEndpoint(baseUrl?: string): boolean {
  if (!baseUrl || !baseUrl.trim()) return false; // 未填 baseUrl 走官方公网端点 → 需要脱敏
  try {
    const parsed = new URL(baseUrl.trim());
    const host = parsed.hostname.toLowerCase();
    return host === "127.0.0.1" || host === "localhost" || host === "::1" || host === "[::1]";
  } catch {
    return false; // 解析异常按公网从严处理（fail-closed）
  }
}

export function shouldMaskOutbound(profile: { mask?: boolean; baseUrl?: string }): boolean {
  if (profile.mask === false) return false; // 尊重用户显式关闭
  if (profile.mask === true) return true;
  return !isLoopbackEndpoint(profile.baseUrl); // 公网默认开启，本机回环直通
}
```

```ts
// packages/web/src/lib/llmClient.ts:321
const outbound = shouldMaskOutbound(profile) ? maskMessages(messages).messages : messages;
```

---

## 示例 4：静默压缩去双写、KV Cache 工具表稳定与零模型 `[来源]`

> **锚点**：`packages/web/src/lib/agentContext/history.ts:7,140,220-268`、`contextMeter.ts:69-71`、`agentStream.ts:1709-1733`、`memory/attribution.ts`

```ts
// 1. packages/web/src/lib/agentContext/contextMeter.ts:66-71（不再催促发 /compact）
const text =
  level === "full"
    ? `${base}，下一轮将自动整理早期对话`
    : level === "warn"
      ? `${base}，将在后台静默整理早期记忆`
      : base;
```

```ts
// 2. packages/web/src/lib/agentContext/history.ts（去掉 heming.contextManual.v1 双写桶，统一归入 SummaryCache）
// 删除 import { peekManualSummary, setManualSummary, takeManualSummary } from "./manualCompact.js";
// 在 prepareHistory L140-141：
const summaryKey = cache && conversationId ? cache.fingerprint(conversationId, plan.older) : "";
let summary = (cache && summaryKey ? cache.get(conversationId, summaryKey) : "") || "";

// compactNow 保留兼容签名（供 ChatPageRuntime 过渡期调用），但直接写入同一个 cache：
export async function compactNow(
  rows: ChatMessage[],
  deps: PrepareHistoryDeps = {},
): Promise<CompactResult> {
  const source = Array.isArray(rows) ? rows : [];
  const messages = await prepareHistory(source, { ...deps, force: true });
  // ...计算 beforeTokens / afterTokens / worthwhile；不再写 manualCompact.ts 桶
}
```

```ts
// 3. packages/web/src/lib/memory/attribution.ts（新增结构化 TurnAttributionSource，零模型调用）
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

export function buildTurnAttribution(input: {
  assistantText: string;
  injected: InjectedItem[];
  toolSources?: readonly { id: string; title: string; detail?: string; kind?: string }[];
}): TurnAttributionSource[] {
  const out: TurnAttributionSource[] = [];
  const matches = matchUsage(input.assistantText, input.injected);
  const byId = new Map(input.injected.map((item) => [item.id, item]));
  for (const m of matches) {
    const item = byId.get(m.id);
    if (!item) continue;
    out.push({
      id: m.id,
      kind: item.id.startsWith("vault:") ? "vault" : "memory",
      title: item.content.slice(0, 60),
      hits: m.hits,
      layer: m.layer,
      excerpt: item.content,
    });
  }
  for (const src of input.toolSources ?? []) {
    out.push({
      id: src.id,
      kind: src.kind === "team_knowledge" ? "team_knowledge" : "vault",
      title: src.title,
      hits: [],
      ...(src.detail ? { excerpt: src.detail } : {}),
    });
  }
  return out;
}
```

---

## 示例 5：`SafeEditTransaction` + Worktree 持久化 GC + `guardian` 接入 `gate.ts`

> **锚点**：`packages/desktop/file-fs.js:1645,1750-1976`、`packages/web/src/lib/shell/tool.ts:515-580`、`packages/web/src/lib/hitl/gate.ts:33-54,161-269`、`packages/web/src/lib/hitl/guardian.ts:37-77`

```js
// 1. packages/desktop/file-fs.js（WORKTREE_SESSIONS 原子落盘 sessions.json + 启动 GC）
const WORKTREE_INDEX_FILE = "sessions.json";

async function persistWorktreeSessions(stateDir) {
  if (!stateDir) return;
  const target = path.join(stateDir, WORKTREE_INDEX_FILE);
  const tmp = `${target}.tmp-${process.pid}-${Date.now()}`;
  const st = await fsp.lstat(target).catch(() => null);
  if (st && st.isSymbolicLink()) throw new Error("sessions.json 不能是软链");
  const rows = [...WORKTREE_SESSIONS.values()].map((s) => ({
    id: s.id,
    repoRoot: s.repoRoot,
    workspace: s.workspace,
    worktreePath: s.worktreePath,
    branch: s.branch,
    baseBranch: s.baseBranch,
    stateDir: s.stateDir,
    patchPath: s.patchPath,
    createdAt: s.createdAt,
  }));
  await fsp.writeFile(tmp, JSON.stringify({ version: 1, sessions: rows }, null, 2), "utf8");
  await fsp.rename(tmp, target);
}

async function hydrateAndGcWorktrees(opts = {}) {
  const stateDir = path.resolve(opts.stateDir || path.join(os.tmpdir(), WORKTREE_STATE_DIRNAME));
  const indexFile = path.join(stateDir, WORKTREE_INDEX_FILE);
  const raw = await fsp.readFile(indexFile, "utf8").catch(() => "");
  if (!raw) return { restored: 0, cleaned: 0 };
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { restored: 0, cleaned: 0 };
  }
  const git = createGitRunner(opts.execFile);
  let restored = 0;
  let cleaned = 0;
  for (const s of Array.isArray(parsed?.sessions) ? parsed.sessions : []) {
    if (!s || typeof s.id !== "string" || typeof s.worktreePath !== "string") continue;
    const exists = await fsp.stat(s.worktreePath).then((x) => x.isDirectory()).catch(() => false);
    const status = exists ? await git(s.worktreePath, ["status", "--porcelain"]) : { ok: false, stdout: "" };
    if (!exists || (status.ok && !status.stdout.trim())) {
      // 无未合入改动的孤儿：自动摘除 worktree 与临时分支
      await git(s.repoRoot, ["worktree", "remove", "--force", s.worktreePath]).catch(() => undefined);
      await git(s.repoRoot, ["worktree", "prune"]).catch(() => undefined);
      await git(s.repoRoot, ["branch", "-d", s.branch]).catch(() => undefined);
      cleaned += 1;
      continue;
    }
    WORKTREE_SESSIONS.set(s.id, { ...s, diff: null, diffTruncated: false });
    restored += 1;
  }
  await persistWorktreeSessions(stateDir).catch(() => undefined);
  return { restored, cleaned };
}
```

```ts
// 2. packages/web/src/lib/hitl/gate.ts（接入 guardian：绝不绕过 deny 与强规则 ask）
export interface HitlGateDeps {
  policy: HitlPolicyStore;
  ask: (batch: HitlBatch) => Promise<HitlVerdict[]>;
  workspaceRules?: () => Promise<WorkspaceRulesLoad | null>;
  dangerAuto?: () => boolean;
  /** 可选只读模型预检：仅评估原本走 policy.allowed === "ask" 的常规确认项。 */
  guardian?: ReturnType<typeof createGuardian>;
}

// 在 batch.calls 分流后（pending 入队前）：
// - workspaceRules deny / remembered deny / execPolicy deny → 已直接 return deny，绝不触达这里
// - workspaceRules ask / execPolicy ask / 未信任工作区 allow → 直接 push 到 pending，不走 Guardian
// - 其余因 policy.allowed === "ask" 待确认且非 strict 档、且未在 denied 指纹黑名单的项：
const guardianPending: { index: number; call: HitlCall }[] = [];
for (const item of candidateForGuardian) {
  if (deps.guardian && current.mode !== "strict") {
    const decision = await deps.guardian.assess({
      tool: item.call.name,
      summary: item.call.preview,
      risk: item.call.risk,
    });
    if (decision.verdict === "allow") {
      // 单次自动放行：进 auto，绝不调用 rememberDecision 持久化永久 allow
      auto.push(item.call);
      outcomes[item.index] = { kind: "allow", call: item.call };
      continue;
    }
  }
  guardianPending.push(item);
}
// 当用户在 UI 拒绝（v.decision === "deny" && !gateFailed）时：
deps.guardian?.recordDenial();
```

```ts
// 3. packages/web/src/lib/shell/tool.ts:504-535（接入 SafeEditTransaction 统一工作目录）
export interface ShellToolDeps {
  bridge: ShellBridge;
  roots: () => FileRoot[];
  newRunId?: () => string;
  /** 可选事务钩子：首次执行命令前懒创建 Worktree，并返回隔离后的 cwd 根。 */
  transaction?: {
    ensureIsolated: (kind: "file" | "shell", targetRoot: string) => Promise<string>;
    effectiveCwd: (fallbackCwd: string) => string;
    recordCommand?: (command: string) => void;
  };
}
// 在 runCommand 中：
// await deps.transaction?.ensureIsolated("shell", root.path);
// const txRoot = deps.transaction ? deps.transaction.effectiveCwd(root.path) : root.path;
// 并将 txRoot 传给 bridge.run({ ..., roots: [{ ...root, path: txRoot }, ...], cwd: cwdAbs })
```
