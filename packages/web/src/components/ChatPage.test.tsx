import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor, fireEvent, act, within } from "@testing-library/react";
import { SYSTEM_AGENT_ID, type Message, type User, type WsClientEvent } from "@heming/shared";
import { ChatPage, clampComposerHeight, historyToolText } from "./ChatPage.js";
import { UNBOUND_ADD_SOURCE_LABEL } from "./ux/UnboundModelNotice.js";
import { readChatScroll, writeChatScroll } from "../lib/chatScroll.js";
import { useUiStore } from "../store/ui.js";
import { useChatStore } from "../store/chat.js";
import { useTokenUsageStore } from "../store/tokenUsage.js";
import { useAuthStore } from "../store/auth.js";
import { useLlmStore, type LlmProfile } from "../store/llm.js";
import { setNotificationStorage, useNotificationStore } from "../store/notifications.js";
import { useHitlStore } from "../store/hitl.js";
import { createMemoryStorage } from "../lib/memory/storage.js";
import { TASKS_KEY, useTaskStore } from "../lib/tasks/store.js";
import { rolloutLog } from "../lib/rollout/index.js";
import { streamChat } from "../lib/llmClient.js";
import { visionImageDataUrl } from "../lib/vision/history.js";
import { connectWs, type WsHandlers, type WsHandle } from "../lib/ws.js";
import { memoryStore } from "../lib/memory/index.js";
import { maybeRunReview } from "../lib/memory/reviewRunner.js";
import { mcpRegistry } from "../lib/mcp/store.js";
import { MODEL_CAPS_KEY, setOverride } from "../lib/modelCaps.js";
// REQ-018：能力覆盖层改走 localStore 同步门面（内存 + 异步落盘），
// 只 removeItem(localStorage) 不再清得掉内存里的值，会串到后续用例。
import { localStore } from "../lib/localStore/idb.js";
import { skillPool } from "../lib/skills/index.js";
import { CONTEXT_KEYS, type ContextSettings } from "../lib/agentContext/index.js";
import { hasSubtle, toB64, fromB64 } from "../lib/e2eCrypto.js";
import { sealMessage } from "../lib/e2eSession.js";
import { migrateMsgCache, msgCache, openMessage } from "../lib/e2eSession.js";
import { DEFAULT_WINDOW } from "../lib/messageWindow.js";
import { formatClock, formatDayClock } from "../lib/formatTime.js";
// d.158：任务清单面板的接线用例（清单来自 todo store，渲染在输入栏上方）
import { TODOS_KEY, clearTodos, resetTodoStore, setTodos } from "../lib/todo/store.js";
import {
  peekPluginInstallNotices,
  recordPluginInstall,
  resetPluginInstallNotices,
} from "../lib/plugins/installedNotice.js";
import { GOALS_KEY, getGoal, resetGoalStore } from "../lib/agentRuntime/goal.js";
// d.242：安全范围的「完全」是进程内开关，用例之间必须复位
import { resetDangerAuto } from "../lib/hitl/safetyScope.js";
import {
  isSubagentWriteEnabled,
  resetSubagentWriteStore,
} from "../lib/agentRuntime/subagentWrite.js";
// d.173：计划模式的接线用例（存储 + 提示词 + 按钮 aria 同源）
import { PLAN_MODE_KEY, loadPlanMode, resetPlanMode } from "../lib/agentRuntime/planMode.js";
import { PLAN_EXECUTE_PROMPT } from "../lib/agentRuntime/planMode.js";
import { applySubagentProgress, resetSubagentRuns } from "../lib/agentRuntime/subagentRuns.js";
// d.358：后台子代理在跑的一轮里交回结论，收口时不能被当成「用户插话」清掉
import { enqueueSubagentJob, resetSubagentJobs } from "../lib/agentRuntime/subagentJobs.js";
import { listLiveDrafts, saveLiveDraft } from "../lib/agentRuntime/liveDraft.js";
import { recordContextFold, resetContextFolds } from "../lib/agentContext/contextFold.js";
// d.218：收口后会留下「上一轮」小结，跨用例不清会把上一条用例的数字带进来
import { reloadTurnSummaries, resetTurnProgress } from "../lib/agentRuntime/turnProgress.js";
import { MESSAGE_WARN_TOKENS } from "../lib/agentRuntime/messageBudget.js";
import { getToolFailureStats, resetToolFailureStats } from "../lib/agentRuntime/toolFailureStats.js";
import { resetPanelJobs, syncPanelJobs } from "../lib/shell/jobPanel.js";
// d.290：`/rewind` 的检查点存储（用例直接种检查点，不靠真跑一轮写盘）
import { recordTurnCheckpoint, resetRewindCheckpoints } from "../lib/fileEdit/rewindCheckpoints.js";
vi.mock("../lib/ws.js", () => ({ connectWs: vi.fn() }));
// E2E Task 4：hasSubtle 桩（默认 true，无 subtle 用例按例翻转）；
// sealMessage 桩——cipher 内直接 JSON 明文（形状同真信封，断言可解），
// 真封解密路径由 e2eSession.test 覆盖，组件面只测「经 seal → 发信封」的接线。
vi.mock("../lib/e2eCrypto.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/e2eCrypto.js")>();
  return { ...actual, hasSubtle: vi.fn(() => true) };
});
// MCP 工具执行桩：本文件只用它验证「工具轮的可视化接线」，协议细节由 lib/mcp 自测覆盖。
// 桩客户端的 callTool 返回固定文本，让断言聚焦 DOM 上出现思考过程 / 工具轨迹 / 最终答案。
vi.mock("../lib/mcp/httpClient.js", () => ({
  createHttpMcpClient: () => ({
    sessionId: "sess-1",
    initialize: async () => ({ serverName: "echo-svc", protocolVersion: "2024-11-05" }),
    listTools: async () => [],
    callTool: async (_name: string, args: Record<string, unknown>) => ({
      text: `回声：${String(args.text ?? "")}`,
      isError: false,
      content: [],
    }),
  }),
}));
// 复盘分身接线：这里只验证「成功轮次收尾会触发一次复盘」，复盘本身的行为由
// lib/memory/review.test.ts 覆盖，故把 runner 打桩。
vi.mock("../lib/memory/reviewRunner.js", () => ({
  maybeRunReview: vi.fn(),
}));

// 历史图片解密桩：解密/转 base64 的纯逻辑由 lib/vision/history.test.ts 覆盖，
// 组件面只验证「视觉模型才附内容片、非视觉模型不附」的接线。
vi.mock("../lib/vision/history.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/vision/history.js")>();
  return { ...actual, visionImageDataUrl: vi.fn(async () => "aW1n") };
});

vi.mock("../lib/e2eSession.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/e2eSession.js")>();
  // openMessage / migrateMsgCache 包成 vi.fn：默认走真实实现，个别用例可注入
  // 「duplicate 补齐」「迁移抛错」等路径（P0-5b 接线验收）。
  return {
    ...actual,
    sealMessage: vi.fn(),
    openMessage: vi.fn(actual.openMessage),
    migrateMsgCache: vi.fn(() => 0),
  };
});

/**
 * 闸门故障注入：ChatPage 的 confirmToolCalls 自带 catch，
 * 只有让 `hitlGate.review` 抛错才能覆盖「异常按拒绝」的接线层路径。
 */
const gateState = vi.hoisted(() => ({ failReview: false }));
vi.mock("../lib/hitl/gate.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/hitl/gate.js")>();
  return {
    ...actual,
    createHitlGate: (deps: Parameters<typeof actual.createHitlGate>[0]) => {
      const gate = actual.createHitlGate(deps);
      return {
        review: async (batch: Parameters<typeof gate.review>[0]) => {
          if (gateState.failReview) {
            gateState.failReview = false;
            throw new Error("确认通道断开");
          }
          return gate.review(batch);
        },
      };
    },
  };
});

/** 桩 cipher 解码：btoa(UTF8 JSON) 的逆（seal 桩实现见 beforeEach）。 */
const decodePlain = (cipher: string): Record<string, unknown> =>
  JSON.parse(decodeURIComponent(escape(atob(cipher))));

/**
 * P0-A Cache-Safe 分层：system 只留静态人设 + 项目约定（跨轮逐字节稳定），
 * 运行环境/工具清单/计划/任务清单/记忆/技能等动态段以 `<heming-context-update>`
 * 尾插到最新 user 消息。旧断言把「提示词内容」等同于 system[0]，这里把两段合起来看；
 * 真正要验 system 前缀稳定性的用例仍直接看 rows[0]。
 */
const promptText = (rows: readonly { role: string; content: unknown }[]): string =>
  rows.map((r) => String(r.content ?? "")).join("\n");
/** 取最新 user 行正文，剥掉尾插的动态段（供旧式 toEqual/toContain 精确断言用）。 */
const userBody = (rows: readonly { role: string; content: unknown }[]): string => {
  const last = [...rows].reverse().find((r) => r.role === "user");
  return String(last?.content ?? "")
    .replace(/<heming-context-update>[\s\S]*?<\/heming-context-update>/g, "")
    .trim();
};
/** 取「去掉动态段」的最新 user 消息整行（含 contentParts 的第一个 text 片）。 */
const strictUser = (rows: readonly { role: string; content: unknown }[]): Record<string, unknown> => {
  const last = [...rows].reverse().find((r) => r.role === "user")!;
  const body = userBody(rows);
  const out: Record<string, unknown> = { ...last, content: body };
  const parts = (last as { contentParts?: unknown }).contentParts;
  if (Array.isArray(parts)) {
    out.contentParts = parts.map((p, i) =>
      i === 0 && (p as { type?: string })?.type === "text" ? { ...(p as object), text: body } : p,
    );
  }
  return out;
};

/** 桩封条：明文 JSON 直接 base64（不含任何真实密码学）。 */
let sealN = 0;
const stubSeal = async (conv: { id: string }, plain: unknown, _deps?: unknown) => ({
  type: "send_message" as const,
  conversationId: conv.id,
  payload: { text: "" },
  enc: "e2e" as const,
  cipher: btoa(unescape(encodeURIComponent(JSON.stringify(plain)))),
  chainKid: "test-kid",
  n: sealN++,
});
// 流式打底走本机 streamChat：模块 mock（保留 testConnection/buildRequest 真实现），
// 默认立即回空串——mention 发送用例不至于把 fetch 打到供应商端点
vi.mock("../lib/llmClient.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/llmClient.js")>();
  return { ...actual, streamChat: vi.fn(async () => "") };
});

const me: User = { id: "u1", username: "alice", displayName: "爱丽丝" };
const peer: User = { id: "u2", username: "bob", displayName: "鲍勃" };

const msg = (id: string, text: string, createdAt: string): Message => ({
  id,
  conversationId: "c1",
  senderType: "user",
  senderId: "u2",
  payload: { text },
  createdAt,
  enc: "plain",
});

/** 智能体历史消息（senderType=agent）：d.126-C 的思考/工具转录块只挂在助手消息上。 */
const agentMsg = (id: string, text: string, createdAt: string): Message => ({
  ...msg(id, text, createdAt),
  senderType: "agent",
  senderId: "system-assistant",
});

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * E2E Task 5 测试侧附件密文构造（与 api.ts 的 FILE_ENC_AAD +「12B IV 前置」同口径）：
 * 生产实现改口径而测试没改 → 解密必失败，渲染用例即红（两处常量的可执行锁）。
 */
async function sealAttachment(keyB64: string, plaintext: string): Promise<Blob> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ck = await crypto.subtle.importKey("raw", fromB64(keyB64).buffer as ArrayBuffer, { name: "AES-GCM" }, false, [
    "encrypt",
  ]);
  const ct = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: new TextEncoder().encode("heming.e2e.file.v1") },
      ck,
      new TextEncoder().encode(plaintext),
    ),
  );
  const sealed = new Uint8Array(iv.length + ct.length);
  sealed.set(iv, 0);
  sealed.set(ct, iv.length);
  return new Blob([sealed]);
}

/**
 * 会话 fetch mock：/messages 按调用序返回不同历史（首次 → first，其后 → second ?? first）；
 * /reads、/members 按调用序取 conv 内对应序列（缺省空表 200，避免挂载期 loadReads/fetchMembers 走 404 噪声）；
 * /files/:id/content 走 fetchFileBlobUrl 的同一 fetch 面（默认 200 blob；contentFail 模拟 401）——
 * jsdom 不发真实网络请求，附件断言统一落在 objectURL 桩上。
 */
function mockMessagesFetch(
  first: Message[],
  second?: Message[],
  conv: {
    contentFail?: boolean;
    /** 附件上传（POST /api/files）的返回体；不配则维持 404（多数用例不上传）。 */
    uploadMeta?: unknown;
    /** `/api/team/my-tasks` 的返回体（d.259「我的任务」）。不配则 404。 */
    teamTasks?: unknown[];
    /** `/api/team/my-tasks` 里「队里待认领」那一段（d.260）；与 teamTasks 一起用。 */
    teamClaimable?: unknown[];
  } = {},
) {
  let m = 0;
  return vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
    const url = String(input);
    // REQ-011：冷启动可能带 ?limit=N 窗口参数，这里统一接住。
    if (/^\/api\/conversations\/[^/]+\/messages(?:\?|$)/.test(url)) {
      return Promise.resolve(jsonRes(m++ === 0 ? first : (second ?? first)));
    }
    if (url === "/api/e2e/keys") {
      return Promise.resolve(jsonRes({})); // 公钥上云 PUT/拉取 GET：成功即可（无设备登记）
    }
    const reenc = /^\/api\/messages\/([^/]+)\/reencrypt$/.exec(url);
    if (reenc) {
      // 存量自迁移 PUT：回 e2e 形态（保留原消息身份字段，payload 按服务端语义清占位——
      // migrate 会用本地已知明文经 plainById 回填渲染）
      const orig = first.find((m) => m.id === reenc[1]);
      return Promise.resolve(
        jsonRes({
          ...(orig ?? msg(reenc[1], "", "2026-10-17T00:00:00.000Z")),
          payload: { text: "" },
          enc: "e2e",
          cipher: "QQ==",
          chainKid: "test-kid",
          n: 0,
        }),
      );
    }
    if (/^\/api\/files\/[^/]+\/content$/.test(url)) {
      if (conv.contentFail) return Promise.resolve(jsonRes({ error: "unauthorized" }, 401));
      return Promise.resolve({
        ok: true,
        status: 200,
        blob: async () => new Blob(["bin"]),
      } as unknown as Response);
    }
    if (url === "/api/team/my-tasks" && conv.teamTasks !== undefined)
      return Promise.resolve(
        jsonRes({ tasks: conv.teamTasks, ...(conv.teamClaimable ? { claimable: conv.teamClaimable } : {}) }),
      );
    if (url === "/api/files" && conv.uploadMeta !== undefined)
      return Promise.resolve(jsonRes(conv.uploadMeta, 201));
    return Promise.resolve(jsonRes({ error: "not found" }, 404));
  });
}

/** connectWs 已 vi.mock：返回最近一次注册的 handlers。 */
function lastHandlers(): WsHandlers {
  const calls = vi.mocked(connectWs).mock.calls;
  expect(calls.length).toBeGreaterThan(0);
  return calls[calls.length - 1][0];
}

/**
 * 等最后一条 send_message 落帧并断言其为 e2e 信封（enc/cipher/chainKid/n、payload 占位），
 * 返回解出的明文（桩 cipher = base64(UTF8 JSON)）。E2E Task 4：全部发送路径共用此断言面。
 */
async function lastSealed(send: { mock: { calls: unknown[][] } }): Promise<Record<string, unknown>> {
  await waitFor(() =>
    expect(
      send.mock.calls.some((c) => (c[0] as { type?: string } | undefined)?.type === "send_message"),
    ).toBe(true),
  );
  const ev = send.mock.calls
    .map((c) => c[0] as Record<string, unknown>)
    .filter((e) => e.type === "send_message")
    .at(-1)!;
  expect(ev.enc).toBe("e2e");
  expect(typeof ev.cipher).toBe("string");
  expect(typeof ev.chainKid).toBe("string");
  expect(typeof ev.n).toBe("number");
  expect(ev.payload).toEqual({ text: "" }); // 服务端 e2e 路径不读 payload
  return decodePlain(ev.cipher as string);
}

/** 取 send 里指定 type 的全部密文事件并解出明文（agent_chunk/finish 的信封形态）。 */
function sealedOf(send: { mock: { calls: unknown[][] } }, type: string): Record<string, unknown>[] {
  return send.mock.calls
    .map((c) => c[0] as Record<string, unknown>)
    .filter((e) => e.type === type && typeof e.cipher === "string")
    .map((e) => ({ ...e, plain: decodePlain(e.cipher as string) }));
}

/** 本机 LLM 连接（Key 不出设备）：绑定到会话智能体后发送才会真正触发流式生成。 */
const testProfile: LlmProfile = {
  id: "p1",
  label: "l",
  provider: "openai",
  apiKey: "k",
  model: "m",
};
function bindAssistant() {
  useLlmStore.setState({
    profiles: [testProfile],
    bindings: { "system-assistant": "p1" },
    prompts: { "system-assistant": "你是和小鸣" },
  });
}

/**
 * 助手会话底座：默认 beforeEach 已挂 c1（agent 会话），这里只接 WS 句柄与历史。
 * 一对一里「跟谁说话」由会话本身确定，普通发送即触发会话绑定的智能体。
 */
async function setupAgentChat(
  history: Message[] = [],
  conv: {
    contentFail?: boolean;
    uploadMeta?: unknown;
    teamTasks?: unknown[];
    teamClaimable?: unknown[];
  } = {},
) {
  const send = vi.fn();
  vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
  mockMessagesFetch(history, undefined, conv);
  render(<ChatPage />);
  await act(async () => {}); // 冲刷挂载 effects（fetchMessages 落定）
  return send;
}

describe("ChatPage", () => {
  /** objectURL 桩的序号（每用例归零）：附件断言落在 `blob:mock-N` 上，不依赖真实请求。 */
  let blobSeq = 0;

  beforeEach(() => {
    vi.restoreAllMocks();
    resetDangerAuto();
    // REQ-018 后能力覆盖层同时活在 localStorage 与 localStore 内存门面里；
    // 不清门面会让「模型不支持工具」串到后续用例（本文件曾有 20 条连带失败）。
    localStore.removeItem(MODEL_CAPS_KEY);
    // E2E 存储按 convId 复用：清 msgCache/链/暂挂（cache-first 会跨用例读到旧明文）；
    // 草稿同样按 convId 持久（d.31），不清理会把上一个用例的半截输入带进来。
    for (const k of Object.keys(localStorage)) {
      if (
        k.startsWith("heming.msgCache.") ||
        k.startsWith("heming.e2e.") ||
        k.startsWith("heming.draft.") ||
        // d.126-C：思考/工具转录按消息落盘（按 convId 复用），不清理会把上个用例的块带进来
        k.startsWith("heming.transcript.")
      ) {
        localStorage.removeItem(k);
      }
    }
    // 通知与待确认队列跨用例不残留（d.34 起确认会推通知，泄漏会串到别的断言）。
    useNotificationStore.setState({ items: [] });
    useHitlStore.getState().cancelAll("测试隔离");
    // 主对话进度/收口小结是模块级内存（d.214/d.218）：不清理会把上一条用例的进度行带到下一条
    resetTurnProgress();
    resetToolFailureStats();
    resetPanelJobs();
    // 任务清单也是模块级内存（d.158）：收尾自检（d.232）会读它，串用例会误催。
    resetTodoStore();
    // 刚装插件的告知也是模块级内存（d.241）：串用例会让提示词里多出一段插件说明。
    resetPluginInstallNotices();
    // jsdom 未实现 scrollIntoView
    Element.prototype.scrollIntoView = vi.fn();
    // 附件气泡：createObjectURL 给可区分伪地址，revoke 留给卸载断言（jsdom 原生缺，由 test-setup 补桩）
    blobSeq = 0;
    vi.spyOn(URL, "createObjectURL").mockImplementation(() => `blob:mock-${++blobSeq}`);
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    vi.mocked(connectWs).mockReset();
    vi.mocked(connectWs).mockReturnValue({ send: vi.fn(), close: vi.fn() });
    vi.mocked(hasSubtle).mockReturnValue(true);
    vi.mocked(sealMessage).mockReset();
    vi.mocked(sealMessage).mockImplementation(stubSeal as never);
    // 流式管道复位：streamChat 回空串；llm 绑定默认清空（无绑定 → 发送前拦截路径）；
    // chat store 的 streaming/streamOwner 跨用例不残留
    vi.mocked(streamChat).mockReset();
    vi.mocked(streamChat).mockResolvedValue("");
    vi.mocked(visionImageDataUrl).mockReset();
    vi.mocked(visionImageDataUrl).mockResolvedValue("aW1n");
    useLlmStore.setState({ profiles: [], bindings: {}, prompts: {} });
    useAuthStore.setState({ token: "t1", user: me, status: "authed", error: null });
    useUiStore.setState({
      page: "chat",
      activeConversationId: "c1",
      pendingAttachment: null,
      settingsTab: null,
    });
    useChatStore.setState({
      conversations: [
        {
          id: "c1",
          type: "agent",
          agent: {
            id: "system-assistant",
            name: "和小鸣",
            avatar: null,
            owner_id: null,
            description: "",
          },
          // d.147.4.88：栏头标题改成会话名；旧用例没有 title 时会回落到首条用户消息，
          // 让 `getByText(首条消息)` 撞上栏头。固定会话名，断言各测各的。
          title: "周会纪要",
          unreadCount: 0,
        },
      ],
      messages: {},
      messagesLoading: {},
      messagesError: {},
      streaming: {},
      streamOwner: {},
      plainById: {},
      pendingE2e: {},
    });
    // 本批新增接线：@ 触发会注入记忆/技能段，从而改写系统提示词。既有用例只验证
    // 「原提示词 + 历史」链路（如 I3 的 system 内容严格相等），故把两个模块级单例
    // 内置为静止态（记忆总开关关闭 + 技能全禁用）——既有断言保持原样，不放宽；
    // 本批新增用例（本 describe 末尾）按需临时打开。
    memoryStore.updateSettings({ enabled: false });
    for (const s of skillPool.list()) skillPool.setEnabled(s.id, false);
    // 本批新增接线（上下文预算 · Task B）：@ 触发会把历史交给 prepareHistory 压缩，而
    // `heming.context.v1` 缺省即「开启」（预算 6000 / 保留 8 轮）——既有 fetchHistory 断言
    // （如 I3 的 30 轮原文、撤回剔除用例的逐条内容）会被压缩改写。故此处把本机设置显式置为
    // 「关闭 = 原样发送」（回到加预算之前的行为），既有断言一字不改；本批新增用例按需打开。
    // 摘要缓存键一并清掉，防跨用例命中（本文件内的用例共用 c1）。
    localStorage.setItem(
      CONTEXT_KEYS.settings,
      JSON.stringify({ enabled: false, budgetTokens: 6000, keepRecentTurns: 8, llmSummary: true }),
    );
    localStorage.removeItem(CONTEXT_KEYS.summaries);
  });

  afterEach(() => {
    vi.unstubAllGlobals(); // Task 5 的 MediaRecorder 桩不跨用例
    if (vi.isFakeTimers()) vi.useRealTimers(); // 录音 60s 上限用例即便中途失败也不泄漏假时钟
  });

  it("会话内搜索：命中明文、前后跳转并高亮当前消息", async () => {
    const m1 = msg("m1", "第一条 发布计划", "2026-10-14T01:00:00.000Z");
    const m2 = msg("m2", "第二条 无关", "2026-10-14T01:01:00.000Z");
    const m3 = msg("m3", "第三条 发布复盘", "2026-10-14T01:02:00.000Z");
    mockMessagesFetch([m1, m2, m3]);

    render(<ChatPage />);
    expect(await screen.findByText("第一条 发布计划")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "搜索会话" }));
    const input = screen.getByLabelText("搜索本会话");
    fireEvent.change(input, { target: { value: "发布" } });

    expect(await screen.findByText("1/2")).toBeInTheDocument();
    expect(document.getElementById("msg-m1")?.className).toContain("ring-warn-line");

    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByText("2/2")).toBeInTheDocument();
    expect(document.getElementById("msg-m3")?.className).toContain("ring-warn-line");

    // 再按一次循环回第一条
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByText("1/2")).toBeInTheDocument();

    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByLabelText("搜索本会话")).not.toBeInTheDocument();
  });

  /**
   * d.235：以前只有「2/5」这个计数，要找到想看的那一条只能一路按回车。
   * 现在给一份命中列表：每条一行（序号 / 谁说的 / 命中附近一句），点哪条跳哪条。
   */
  it("会话内搜索：命中列表给出每条的摘要，点哪条跳哪条（d.235）", async () => {
    mockMessagesFetch([
      msg("m1", "第一条 发布计划", "2026-10-14T01:00:00.000Z"),
      msg("m2", "第二条 无关", "2026-10-14T01:01:00.000Z"),
      msg("m3", "第三条 发布复盘", "2026-10-14T01:02:00.000Z"),
    ]);

    render(<ChatPage />);
    expect(await screen.findByText("第一条 发布计划")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "搜索会话" }));
    fireEvent.change(screen.getByLabelText("搜索本会话"), { target: { value: "发布" } });

    const list = await screen.findByTestId("search-hit-list");
    // UPG-CHAT-SELECT-006：命中列表改成 listbox/option 语义（上下键与 aria-activedescendant 要用）
    const rows = within(list).getAllByRole("option");
    expect(rows).toHaveLength(2);
    // 每行都有命中附近的摘要与序号，不是只给一个计数
    expect(rows[0]?.textContent).toContain("#1");
    expect(rows[0]?.textContent).toContain("发布计划");
    expect(rows[1]?.textContent).toContain("#2");
    expect(rows[1]?.textContent).toContain("发布复盘");
    // 当前高亮的是第一条
    expect(rows[0]?.getAttribute("aria-selected")).toBe("true");

    // 点第二条就直接跳过去（不用连按回车）
    fireEvent.click(rows[1]!);
    expect(document.getElementById("msg-m3")?.className).toContain("ring-warn-line");
    expect(within(list).getAllByRole("option")[1]?.getAttribute("aria-selected")).toBe("true");

    // 搜不到东西时不渲染空面板
    fireEvent.change(screen.getByLabelText("搜索本会话"), { target: { value: "根本没有这段" } });
    expect(screen.queryByTestId("search-hit-list")).toBeNull();
  });

  it("会话内搜索：输入框是 combobox，上下键直接走命中（UPG-CHAT-SELECT-006）", async () => {
    mockMessagesFetch([
      msg("m1", "第一条 发布计划", "2026-10-14T01:00:00.000Z"),
      msg("m2", "第二条 发布复盘", "2026-10-14T01:01:00.000Z"),
    ]);

    render(<ChatPage />);
    expect(await screen.findByText("第一条 发布计划")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "搜索会话" }));
    const input = screen.getByLabelText("搜索本会话");
    expect(input).toHaveAttribute("role", "combobox");
    expect(input).toHaveAttribute("aria-autocomplete", "list");

    fireEvent.change(input, { target: { value: "发布" } });
    const list = await screen.findByTestId("search-hit-list");
    expect(input).toHaveAttribute("aria-controls", "chat-search-hit-list");
    expect(input).toHaveAttribute("aria-expanded", "true");
    // 列表一出现就有当前项，combobox 指向它
    expect(input.getAttribute("aria-activedescendant")).toBe("chat-search-hit-m1");

    fireEvent.keyDown(input, { key: "ArrowDown" });
    await waitFor(() => expect(input.getAttribute("aria-activedescendant")).toBe("chat-search-hit-m2"));
    expect(document.getElementById("msg-m2")?.className).toContain("ring-warn-line");

    fireEvent.keyDown(input, { key: "ArrowUp" });
    await waitFor(() => expect(input.getAttribute("aria-activedescendant")).toBe("chat-search-hit-m1"));

    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByTestId("search-hit-list")).toBeNull();
    expect(screen.queryByLabelText("搜索本会话")).not.toBeInTheDocument();
  });

  /**
   * d.198：从左栏搜索点进来 → 落到那条消息并短暂高亮。
   *
   * 这里直接投递 store 槽（等价于 Sidebar 的 `openMessage`），只验证 ChatPage 的消费端：
   * 落位、高亮、消费即清；找不到时如实说一句而不是静默跳个空。
   */
  it("搜索跳转：落到那条消息并高亮，消费后投递槽清空（d.198）", async () => {
    useUiStore.setState({ messageJump: null });
    mockMessagesFetch([
      msg("m1", "第一条 发布计划", "2026-10-14T01:00:00.000Z"),
      msg("m2", "第二条 无关", "2026-10-14T01:01:00.000Z"),
      msg("m3", "第三条 发布复盘", "2026-10-14T01:02:00.000Z"),
    ]);

    render(<ChatPage />);
    expect(await screen.findByText("第二条 无关")).toBeInTheDocument();

    act(() => useUiStore.getState().requestMessageJump("c1", "m2"));

    await waitFor(() =>
      expect(document.getElementById("msg-m2")?.className).toContain("ring-warn-line"),
    );
    expect(useUiStore.getState().messageJump).toBeNull();
    // 只高亮落点那一条：别的消息不该被顺带点亮。
    expect(document.getElementById("msg-m1")?.className).not.toContain("ring-warn-line");
  });

  it("搜索跳转：那条消息已经不在会话里，如实说一句再清掉意图（d.198）", async () => {
    useUiStore.setState({ messageJump: null });
    mockMessagesFetch([msg("m1", "只有这一条", "2026-10-14T01:00:00.000Z")]);

    render(<ChatPage />);
    expect(await screen.findByText("只有这一条")).toBeInTheDocument();

    act(() => useUiStore.getState().requestMessageJump("c1", "gone"));

    expect(await screen.findByText(/那条消息已经不在这个会话里了/)).toBeInTheDocument();
    expect(useUiStore.getState().messageJump).toBeNull();
  });

  it("搜索跳转：投给别的会话的意图不在本会话乱跳（d.198）", async () => {
    useUiStore.setState({ messageJump: null });
    mockMessagesFetch([msg("m1", "本会话的消息", "2026-10-14T01:00:00.000Z")]);

    render(<ChatPage />);
    expect(await screen.findByText("本会话的消息")).toBeInTheDocument();

    act(() => useUiStore.getState().requestMessageJump("c2", "m1"));

    // 意图原样留着（等 c2 打开时再消费），本会话既不高亮也不清空。
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(useUiStore.getState().messageJump).toMatchObject({ conversationId: "c2" });
    expect(document.getElementById("msg-m1")?.className).not.toContain("ring-warn-line");
  });

  /**
   * d.33 · P2-2：消息列表窗口化。
   *
   * 主判据是**渲染出的消息节点数**（确定性），不是耗时——vitest 里的计时断言在
   * 不同机器上极不稳定，只能当粗粒度冒烟。
   */
  it("长会话只渲染初始窗口，点按钮才追加更早的消息（d.33）", async () => {
    const many = Array.from({ length: 200 }, (_, i) =>
      msg(`w${i}`, `第 ${i} 条`, `2026-10-14T0${Math.floor(i / 60)}:${String(i % 60).padStart(2, "0")}:00.000Z`),
    );
    mockMessagesFetch(many);

    const { container } = render(<ChatPage />);
    await waitFor(() => expect(screen.getByText("第 199 条")).toBeInTheDocument());

    const rows = () => container.querySelectorAll('[id^="msg-w"]');
    expect(rows()).toHaveLength(DEFAULT_WINDOW);
    // 窗口贴着最新消息：最早的几条没渲染
    expect(screen.queryByText("第 0 条")).not.toBeInTheDocument();
    expect(screen.getByText("第 199 条")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /加载更早的消息/ }));
    expect(rows()).toHaveLength(DEFAULT_WINDOW * 2);
  });

  it("滚到顶部自动追加一窗历史（d.33）", async () => {
    const many = Array.from({ length: 200 }, (_, i) =>
      msg(`r${i}`, `行 ${i}`, `2026-10-14T0${Math.floor(i / 60)}:${String(i % 60).padStart(2, "0")}:00.000Z`),
    );
    mockMessagesFetch(many);

    const { container } = render(<ChatPage />);
    await waitFor(() => expect(screen.getByText("行 199")).toBeInTheDocument());
    const rows = () => container.querySelectorAll('[id^="msg-r"]');
    expect(rows()).toHaveLength(DEFAULT_WINDOW);

    const scroller = screen.getByTestId("message-list");
    scroller.scrollTop = 0; // 贴顶
    fireEvent.scroll(scroller);

    await waitFor(() => expect(rows()).toHaveLength(DEFAULT_WINDOW * 2));
  });

  it("会话用量药丸：模型报过 usage 才在轮/步后面补「N tokens」（d.355）", async () => {
    mockMessagesFetch([msg("m1", "看过这条", "2026-10-14T00:00:00.000Z")]);
    useTokenUsageStore.getState().reset();
    render(<ChatPage />);
    await waitFor(() => expect(screen.getByText("看过这条")).toBeInTheDocument());

    // 没报过 usage：只写轮与步，不写「0 tokens」假装算过。
    const meter = screen.getByTestId("conversation-meter");
    expect(meter.textContent).toMatch(/^\d+ 轮 · \d+ 步$/);

    // 账本里有一条真实用量 → 同一行补上总量（1 200 → 1.2K）。
    act(() => {
      useTokenUsageStore.getState().record("m", 1_200, undefined, {
        conversationId: "c1",
        input: 900,
        output: 300,
      });
    });
    await waitFor(() =>
      expect(screen.getByTestId("conversation-meter").textContent).toContain("1.2K tokens"),
    );
    // 未上报（tokens=null）的记录不算进总量：它不该把 1.2K 变成别的数
    act(() => {
      useTokenUsageStore.getState().recordUnreported("m", undefined, { conversationId: "c1" });
    });
    expect(screen.getByTestId("conversation-meter").textContent).toContain("1.2K tokens");
  });

  it("d.62 / d.346：消息列居中，输入区/工具栏同宽（UPG-CHAT-DESIGN-007 统一阅读列宽）", async () => {
    mockMessagesFetch([msg("l1", "布局检查", "2026-10-14T00:00:00.000Z")]);
    render(<ChatPage />);
    await waitFor(() => expect(screen.getByText("布局检查")).toBeInTheDocument());

    const columnSelector = ".ui-chat-col";
    const scroller = screen.getByTestId("message-list");
    const column = scroller.querySelector(columnSelector);
    expect(column).not.toBeNull();
    expect(column!.className).toContain("ui-chat-col");
    // 消息行确实在阅读列内部（不是直接挂在滚动容器上）
    expect(column!.querySelector('[id^="msg-l1"]')).not.toBeNull();

    // 输入区、工具栏、快捷键提示共用同一宽度档
    const form = document.querySelector("form");
    const composerWrap = form?.querySelector(columnSelector);
    expect(composerWrap).not.toBeNull();
    expect(screen.getByLabelText("消息输入框").closest(columnSelector)).not.toBeNull();
    expect(screen.getByTestId("conversation-meter").closest(columnSelector)).not.toBeNull();
  });

  it("会话内搜索命中窗口外的老消息：自动扩窗后高亮（d.33）", async () => {
    const many = Array.from({ length: 200 }, (_, i) =>
      msg(
        `s${i}`,
        i === 5 ? "老消息 目标命中" : `条目 ${i}`,
        `2026-10-14T0${Math.floor(i / 60)}:${String(i % 60).padStart(2, "0")}:00.000Z`,
      ),
    );
    mockMessagesFetch(many);

    render(<ChatPage />);
    await waitFor(() => expect(screen.getByText("条目 199")).toBeInTheDocument());
    const list = () => screen.getByTestId("message-list");
    // 窗口外：目标消息一开始没渲染
    expect(within(list()).queryByText("老消息 目标命中")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "搜索会话" }));
    fireEvent.change(screen.getByLabelText("搜索本会话"), { target: { value: "目标命中" } });

    // 扩窗后节点出现且被高亮（d.235 起搜索面板里也有一份摘要，所以按消息列表范围断言）
    await waitFor(() => expect(within(list()).getByText("老消息 目标命中")).toBeInTheDocument());
    expect(document.getElementById("msg-s5")?.className).toContain("ring-warn-line");
  });

  it("切会话后窗口回到初始值（d.33）", async () => {
    const many = Array.from({ length: 200 }, (_, i) =>
      msg(`c${i}`, `切 ${i}`, `2026-10-14T0${Math.floor(i / 60)}:${String(i % 60).padStart(2, "0")}:00.000Z`),
    );
    mockMessagesFetch(many);

    const { container } = render(<ChatPage />);
    await waitFor(() => expect(screen.getByText("切 199")).toBeInTheDocument());
    const rows = () => container.querySelectorAll('[id^="msg-c"]');
    fireEvent.click(screen.getByRole("button", { name: /加载更早的消息/ }));
    expect(rows()).toHaveLength(DEFAULT_WINDOW * 2);

    act(() => {
      useUiStore.setState({ activeConversationId: "c2" });
    });
    await waitFor(() => expect(rows().length).toBeLessThanOrEqual(DEFAULT_WINDOW));
  });

  it("空会话：显示引导文案而不是整片空白", async () => {
    mockMessagesFetch([]);

    render(<ChatPage />);

    expect(await screen.findByText("还没有消息")).toBeInTheDocument();
    expect(screen.getByText("发送第一条消息，开始这段对话。")).toBeInTheDocument();
  });

  it("挂载后收到 message_new：append 到消息列表", async () => {
    mockMessagesFetch([msg("m1", "第一条", "2026-10-14T01:00:00.000Z")]);

    render(<ChatPage />);
    await waitFor(() => expect(screen.getByText("第一条")).toBeInTheDocument());

    act(() => {
      lastHandlers().onEvent({
        type: "message_new",
        message: msg("m2", "断线期间的新消息", "2026-10-14T01:05:00.000Z"),
      });
    });

    expect(screen.getByText("断线期间的新消息")).toBeInTheDocument();
    expect(screen.getByText("第一条")).toBeInTheDocument(); // 历史仍在
    expect(useChatStore.getState().messages.c1.map((m) => m.id)).toEqual(["m1", "m2"]);
  });

  it("触发 onOpen（重连）：补拉 fetchMessages 并用合并结果渲染", async () => {
    const m1 = msg("m1", "旧消息", "2026-10-14T01:00:00.000Z");
    const m3 = msg("m3", "断档消息", "2026-10-14T01:10:00.000Z");
    const fetchMock = mockMessagesFetch([m1], [m1, m3]);

    render(<ChatPage />);
    await waitFor(() => expect(screen.getByText("旧消息")).toBeInTheDocument());
    const messagesCalls = () =>
      fetchMock.mock.calls.filter((c) => String(c[0]).includes("/messages"));
    const callsBefore = messagesCalls().length;

    // 连接期间本地先收到一条（覆盖 WS 与补拉历史交错的合并不变量）
    act(() => {
      lastHandlers().onEvent({
        type: "message_new",
        message: msg("m2", "本地已入列", "2026-10-14T01:07:00.000Z"),
      });
    });

    act(() => {
      lastHandlers().onOpen?.();
    });

    await waitFor(() => {
      const calls = messagesCalls();
      expect(calls.length).toBe(callsBefore + 1);
      expect(String(calls[calls.length - 1][0])).toBe("/api/conversations/c1/messages");
    });
    // 合并结果：历史 + 断档 + 本地独有条目全部渲染
    expect(await screen.findByText("断档消息")).toBeInTheDocument();
    expect(screen.getByText("本地已入列")).toBeInTheDocument();
    expect(screen.getByText("旧消息")).toBeInTheDocument();
    expect(useChatStore.getState().messages.c1.map((m) => m.id)).toEqual(["m1", "m2", "m3"]);
    expect(screen.queryByRole("status")).not.toBeInTheDocument(); // 无发送失败提示
  });

  it("断线显示重连横幅，恢复后横幅消失并短暂提示已恢复", async () => {
    mockMessagesFetch([]);
    render(<ChatPage />);

    act(() => {
      lastHandlers().onClose?.();
    });
    expect(screen.getByRole("status", { name: "" })).toHaveTextContent("连接已断开");
    expect(
      screen.getByText("连接已断开，正在自动重连…消息会排队，恢复后自动补发"),
    ).toBeInTheDocument();

    act(() => {
      lastHandlers().onOpen?.();
    });
    expect(
      screen.queryByText("连接已断开，正在自动重连…消息会排队，恢复后自动补发"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("通道已恢复")).toBeInTheDocument();
    expect(screen.getByText("通道已连接")).toBeInTheDocument();
  });

  it("首次连接不显示「通道已恢复」", async () => {
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});

    act(() => {
      lastHandlers().onOpen?.();
    });
    expect(screen.getByText("通道已连接")).toBeInTheDocument();
    expect(screen.queryByText("通道已恢复")).not.toBeInTheDocument();
  });

  it("恢复提示出现后再断线：提示立刻收起，断线横幅出现", async () => {
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});

    act(() => {
      lastHandlers().onClose?.();
    });
    act(() => {
      lastHandlers().onOpen?.();
    });
    expect(screen.getByText("通道已恢复")).toBeInTheDocument();

    act(() => {
      lastHandlers().onClose?.();
    });
    expect(screen.queryByText("通道已恢复")).not.toBeInTheDocument();
    expect(
      screen.getByText("连接已断开，正在自动重连…消息会排队，恢复后自动补发"),
    ).toBeInTheDocument();
  });

  it("切会话重建连接不误报「通道已恢复」（断线标记不跨会话黏住）", async () => {
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});

    act(() => {
      lastHandlers().onClose?.();
    });
    act(() => {
      lastHandlers().onOpen?.();
    });
    expect(screen.getByText("通道已恢复")).toBeInTheDocument();

    // 切到 c2：WS effect 重建，新连接尚未 open → 回到「通道连接中…」，恢复提示清掉
    act(() => {
      useUiStore.setState({ activeConversationId: "c2" });
    });
    expect(screen.getByText("通道连接中…")).toBeInTheDocument();
    expect(screen.queryByText("通道已恢复")).not.toBeInTheDocument();

    // c2 的连接首次 open 不算「恢复」
    act(() => {
      lastHandlers().onOpen?.();
    });
    expect(screen.getByText("通道已连接")).toBeInTheDocument();
    expect(screen.queryByText("通道已恢复")).not.toBeInTheDocument();
  });

  it("「通道已恢复」3 秒后自动消失", async () => {
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});

    vi.useFakeTimers();
    try {
      act(() => {
        lastHandlers().onClose?.();
      });
      act(() => {
        lastHandlers().onOpen?.();
      });
      expect(screen.getByText("通道已恢复")).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(2999);
      });
      expect(screen.getByText("通道已恢复")).toBeInTheDocument(); // 未满 3 秒仍在

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(screen.queryByText("通道已恢复")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });


  it("连接句柄为 null 时发送：保留草稿并显示「连接未就绪，消息未发送」", async () => {
    vi.mocked(connectWs).mockReturnValue(null as unknown as WsHandle);
    mockMessagesFetch([]);

    render(<ChatPage />);
    bindAssistant(); // 新版发送先过「绑定检查」，再检查 socket 句柄
    await act(async () => {});

    const input = screen.getByPlaceholderText("输入消息…");
    fireEvent.change(input, { target: { value: "还没发出去的话" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    expect(await screen.findByRole("alert")).toHaveTextContent("连接未就绪，消息未发送");
    expect(input).toHaveValue("还没发出去的话"); // 草稿未被清空
  });

  it("句柄就绪时发送：走 handle.send，清空草稿且无失败提示", async () => {
    bindAssistant();
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    mockMessagesFetch([]);

    render(<ChatPage />);
    await act(async () => {});

    const input = screen.getByPlaceholderText("输入消息…");
    fireEvent.change(input, { target: { value: "你好" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    const plain = await lastSealed(send);
    expect(plain).toMatchObject({ kind: "text", text: "你好" }); // 另带会话绑定的 mentions
    const ev = send.mock.calls.at(-1)![0] as Record<string, unknown>;
    expect(ev.conversationId).toBe("c1");
    expect(JSON.stringify(ev)).not.toContain("你好"); // 明文不落帧
    await waitFor(() => expect(input).toHaveValue("")); // 封发异步：等落帧后断言清空
    // 「无失败提示」：不能用 queryByRole("status") 当代理——消息骨架与流式气泡现在也带
    // role=status（③-2 语义补全），这里按失败提示的具体文案断言。
    expect(screen.queryByText(/发送失败/)).not.toBeInTheDocument();
  });

  it("草稿按会话持久：切走再回来各自的字还在，不串会话（d.31）", async () => {
    mockMessagesFetch([]);

    render(<ChatPage />);
    await act(async () => {});

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), {
      target: { value: "给 A 的草稿" },
    });

    // 切到 c2：切会话时会把待写草稿**立即**落盘（不等 300ms 节流），再读 c2 的草稿
    act(() => {
      useUiStore.setState({ activeConversationId: "c2" });
    });
    await waitFor(() => expect(screen.getByPlaceholderText("输入消息…")).toHaveValue(""));

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), {
      target: { value: "给 B 的草稿" },
    });

    // 切回 c1：A 的字回来了——这正是「ChatPage 常驻不卸载」下最容易串的地方
    act(() => {
      useUiStore.setState({ activeConversationId: "c1" });
    });
    await waitFor(() =>
      expect(screen.getByPlaceholderText("输入消息…")).toHaveValue("给 A 的草稿"),
    );
  });

  it("发送成功后清掉落盘的草稿（d.31）", async () => {
    bindAssistant();
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    mockMessagesFetch([]);
    // 预置一条已落盘的草稿（模拟节流窗口已过）
    localStorage.setItem("heming.draft.c1", JSON.stringify({ text: "你好", at: 1 }));

    render(<ChatPage />);
    await act(async () => {});

    const input = screen.getByPlaceholderText("输入消息…");
    await waitFor(() => expect(input).toHaveValue("你好")); // 挂载时读回草稿

    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
    await lastSealed(send);

    await waitFor(() => expect(input).toHaveValue(""));
    expect(localStorage.getItem("heming.draft.c1")).toBeNull(); // 盘上的那份也清了
  });


  /** 在助手会话里发出指定文本（流式用例共用前奏）。 */
  async function pickAndSend(text: string) {
    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: text } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
  }


  it("生成中提示行点中断：abortAll → finish(partial) + aborted 错误行可重试", async () => {
    const send = await setupAgentChat();
    bindAssistant();
    vi.mocked(streamChat).mockImplementation(
      (_p, _m, o) =>
        new Promise<string>((_res, rej) => {
          o.onDelta("半");
          o.signal.addEventListener("abort", () =>
            rej(new DOMException("AbortError", "AbortError")),
          );
        }),
    );

    await pickAndSend("@和小鸣 写段文字");
    await waitFor(() => expect(screen.getByText("生成中：和小鸣")).toBeInTheDocument());
    // UPG-CHAT-MOTION-008：光标改为 .is-streaming 末块伪元素，不再是拼进正文的「▌」
    expect(document.querySelector(".markdown-body.is-streaming")).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "停止生成" }));
    await waitFor(() =>
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({ type: "agent_error", code: "aborted" }),
      ),
    );
    await waitFor(() => expect(sealedOf(send, "agent_finish")).toHaveLength(1));
    expect(sealedOf(send, "agent_finish")[0].plain).toMatchObject({
      kind: "text",
      text: expect.stringContaining("半"),
    });

    const errEv = send.mock.calls.map((c) => c[0]).find((e) => e.type === "agent_error");
    expect(errEv).toMatchObject({ code: "aborted", message: "" }); // fix I2：message 进密文
    act(() => {
      lastHandlers().onEvent(errEv); // 密文回声：本机经出站箱还原原文（fix round 2）
    });
    // 密文回声经出站箱还原原文（异步解密链 → waitFor）；中断文案已中文化（A2）
    await waitFor(() => expect(screen.getByText(/已中断，可继续生成/)).toBeInTheDocument());
    expect(screen.getByText("继续生成")).toBeInTheDocument();
    expect(screen.queryByText("生成中：和小鸣")).not.toBeInTheDocument(); // 不再生成中
  });

  it("「继续生成」是续写而不是重发原提问（不重复用户消息、不重跑工具）", async () => {
    const send = await setupAgentChat();
    bindAssistant();
    vi.mocked(streamChat).mockImplementation(
      (_p, _m, o) =>
        new Promise<string>((_res, rej) => {
          o.onDelta("半");
          o.signal.addEventListener("abort", () =>
            rej(new DOMException("AbortError", "AbortError")),
          );
        }),
    );

    await pickAndSend("@和小鸣 写段文字");
    await waitFor(() => expect(screen.getByText("生成中：和小鸣")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "停止生成" }));
    const errEv = await waitFor(() => {
      const found = send.mock.calls.map((c) => c[0]).find((e) => e.type === "agent_error");
      expect(found).toBeTruthy();
      return found;
    });
    act(() => {
      lastHandlers().onEvent(errEv);
    });
    await waitFor(() => expect(screen.getByText("继续生成")).toBeInTheDocument());

    const before = sealedOf(send, "send_message").length;
    fireEvent.click(screen.getByText("继续生成"));

    await waitFor(() => expect(sealedOf(send, "send_message").length).toBe(before + 1));
    const texts = sealedOf(send, "send_message").map(
      (c) => String((c.plain as { text?: string }).text ?? ""),
    );
    // 续写指令发出去了
    expect(texts.at(-1)).toContain("接着上一轮往下写");
    // 原提问全篇只出现一次（没有被重发成第二条用户消息）
    expect(texts.filter((text) => text.includes("写段文字"))).toHaveLength(1);
  });

  it("他机流：非本机 agent_chunk 按 text 累积渲染，message_new{streamId} 收口移除", async () => {
    await setupAgentChat();

    act(() => {
      lastHandlers().onEvent({
        type: "agent_chunk",
        conversationId: "c1",
        agentId: "system-assistant",
        streamId: "remote-1",
        text: "你",
      });
    });
    act(() => {
      lastHandlers().onEvent({
        type: "agent_chunk",
        conversationId: "c1",
        agentId: "system-assistant",
        streamId: "remote-1",
        text: "好",
      });
    });

    expect(screen.getByText(/你好/)).toBeInTheDocument(); // 累积而非单段
    // d.346：气泡里不再显示「生成中…」，运行状态只在读屏播报与输入框下方的进度行里。
    expect(screen.queryByText("生成中…")).not.toBeInTheDocument();
    expect(screen.queryByText("生成中：和小鸣")).not.toBeInTheDocument(); // 非本机流不占「生成中」行
    expect(useChatStore.getState().streaming["remote-1"]?.text).toBe("你好");

    act(() => {
      lastHandlers().onEvent({
        type: "message_new",
        streamId: "remote-1",
        message: {
          ...msg("mRemote", "你好", "2026-10-14T01:02:00.000Z"),
          senderType: "agent",
          senderId: "system-assistant",
        },
      });
    });
    expect(screen.queryByText("▌")).not.toBeInTheDocument();
    // 收口后不应再留任何流式光标（.is-streaming 只存在于还在写的气泡里）
    expect(document.querySelector(".markdown-body.is-streaming")).toBeNull();
    expect(useChatStore.getState().streaming["remote-1"]).toBeUndefined();
  });

  it("d.244：离开页面不掐断——卸载时在飞的流不被中止、连接先保留，收口后才关", async () => {
    const send = vi.fn();
    const close = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close } satisfies WsHandle);
    mockMessagesFetch([]);
    bindAssistant();
    const captured: { signal?: AbortSignal } = {};
    let release: ((text: string) => void) | null = null;
    vi.mocked(streamChat).mockImplementation(
      (_p, _m, o) =>
        new Promise<string>((res) => {
          captured.signal = o.signal;
          release = res;
          o.onDelta("半");
        }),
    );

    const view = render(<ChatPage />);
    await act(async () => {});
    await pickAndSend("@和小鸣 写段文字");
    await waitFor(() => expect(screen.getByText("生成中：和小鸣")).toBeInTheDocument());

    view.unmount();
    await act(async () => {});

    // 核心：不中止、也不立刻关连接——这一轮要在后台继续跑，回来才接得上实时输出。
    expect(captured.signal?.aborted).toBe(false);
    expect(close).not.toHaveBeenCalled();
    expect(Object.keys(useChatStore.getState().streaming).length).toBeGreaterThan(0);

    // 收口后：收尾帧照常上行（答案能落库），随后才关掉这条保留的连接。
    await act(async () => {
      release?.("半句收尾");
    });
    await waitFor(() => expect(close).toHaveBeenCalled());
    expect(sealedOf(send, "agent_finish")[0]?.plain).toMatchObject({
      kind: "text",
      text: expect.stringContaining("半"),
    });
  });

  it("d.244 挂载不清正在跑的流：只把超时孤儿判死，离开页面继续的那一轮回来还看得见", async () => {
    const now = Date.now();
    useChatStore.setState({
      streaming: {
        live: {
          agentId: "system-assistant",
          conversationId: "c1",
          text: "还在跑",
          status: "streaming",
          lastAt: now,
        },
        stale: {
          agentId: "system-assistant",
          conversationId: "c1",
          text: "没人管的残句",
          status: "streaming",
          lastAt: 0,
        },
        otherConv: {
          agentId: "system-assistant",
          conversationId: "c2",
          text: "他会话的流",
          status: "streaming",
          lastAt: now,
        },
      },
      streamOwner: { live: true, stale: true, otherConv: true },
    });
    mockMessagesFetch([]);

    render(<ChatPage />);
    await act(async () => {}); // 冲刷挂载 effects（含过期清扫）

    const st = useChatStore.getState();
    expect(st.streaming.live?.status).toBe("streaming"); // 在跑的保留：切页回来要接上
    expect(st.streaming.stale?.status).toBe("error"); // 60s 没刷新 → 判死（不静默挂着）
    expect(st.streaming.otherConv?.status).toBe("streaming"); // 他会话的不动
    expect(screen.getAllByText(/还在跑/).length).toBeGreaterThan(0);
  });

  it("I3 fetchHistory 不再硬截 30 条：35 条历史全部进提示词（压缩交给 prepareHistory）", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
        const history = Array.from({ length: 35 }, (_, i) =>
      msg(`m${i + 1}`, `历史${i + 1}`, `2026-10-14T01:00:${String(i).padStart(2, "0")}.000Z`),
    );
    mockMessagesFetch(history);
    render(<ChatPage />);
    await act(async () => {});
    bindAssistant();

    let seen: Parameters<typeof streamChat>[1] | undefined;
    vi.mocked(streamChat).mockImplementation(async (_profile, messages) => {
      seen = messages;
      return "";
    });

    await pickAndSend("@和小鸣 查下上下文");
    await waitFor(() => expect(seen).toBeDefined());

    // 窗口是 120 条 → 35 条全在；末条不等于发送文本故不被剔除
    // （bindAssistant 的系统提示词 unshift 在最前 + 本条 user 轮追加在尾 → 37 条）
    expect(seen).toHaveLength(37);
    // d.154 起提示词 = 静态人设（system，跨轮稳定）+ 运行环境段（最新 user 尾插的动态段）；
    // 原提示词仍必须在 system 最前，动态段用 promptText 合并整轮一起看。
    expect(seen![0].role).toBe("system");
    expect(seen![0].content.startsWith("你是和小鸣")).toBe(true);
    expect(promptText(seen!)).toContain("## 运行环境（本机）");
    // 运行环境段里的工具清单来自**这一轮真正的 capability 桥**（不是理论目录），
    // 至少要有「共 N 个」这一行——这是「它知道自己现在能调什么」的证据。
    expect(promptText(seen!)).toMatch(/## 本轮可用工具（共 \d+ 个）/);
    // d.154 起注入任务清单工具：它在清单里，长任务协议也会点名它（否则模型不会用）
    expect(promptText(seen!)).toContain("todo_write");
    expect(promptText(seen!)).toContain("多步任务");
    // d.162 起再挂一件只读子代理：它必须真的出现在这一轮的工具清单里，
    // 提示词也要说明「翻很多文件时用它、别把原文拉进主对话」。
    expect(promptText(seen!)).toContain("agent_task");
    expect(promptText(seen!)).toContain("只读子代理");
    // d.347 起挂上「派团队」：复杂长任务可以拆成有角色、有依赖的成员一起干，
    // 它同样必须出现在这一轮真实可调的工具清单里。
    expect(promptText(seen!)).toContain("agent_team");
    expect(promptText(seen!)).toContain("派一支小队");
    expect(seen![1]).toEqual({ role: "user", content: "历史1" }); // 第 31 条以前的原话不再被丢
    expect(seen![35]).toEqual({ role: "user", content: "历史35" });
    expect(userBody(seen!)).toBe("@和小鸣 查下上下文");
  });

  it("I3e 用户没写过提示词时用内置人设兜底，而不是空串（d.156）", async () => {
    await setupAgentChat();
    bindAssistant();
    // 首次安装的真实状态：prompts 是空记录，用户从没编辑过提示词
    useLlmStore.setState({ prompts: {} });

    let seen: Parameters<typeof streamChat>[1] | undefined;
    vi.mocked(streamChat).mockImplementation(async (_profile, messages) => {
      seen = messages;
      return "";
    });

    await pickAndSend("@和小鸣 帮我看看这个目录里有什么");
    await waitFor(() => expect(seen).toBeDefined());

    // 底座不是空串：内置人设的第一句必须在 system 最前，运行环境段在动态段里跟在后面
    expect(seen![0].role).toBe("system");
    expect(seen![0].content.startsWith("你是和小鸣，和鸣（Heming）的桌面智能体")).toBe(true);
    expect(promptText(seen!)).toContain("## 运行环境（本机）");
    expect(promptText(seen!)).toContain("todo_write");
  });

  it("I3f 长任务不再有轮次上限：跑 15 轮工具也不会被收口，更不出「已用满 36 轮」（d.350）", async () => {
    await setupAgentChat();
    bindAssistant();
    localStorage.clear();
    resetTodoStore();

    let round = 0;
    const seen: Parameters<typeof streamChat>[1][] = [];
    vi.mocked(streamChat).mockImplementation(async (_profile, messages, opts) => {
      seen.push(messages);
      round += 1;
      if (round <= 15) {
        opts.onToolCalls?.([
          {
            id: `call-${round}`,
            type: "function",
            function: {
              name: "todo_write",
              arguments: JSON.stringify({ todos: [{ content: "已完成的一步", status: "completed" }] }),
            },
          },
        ]);
        return "";
      }
      opts.onDelta("十五轮之后，终于做完了");
      return "十五轮之后，终于做完了";
    });

    await pickAndSend("@和小鸣 帮我跑一个很长的任务");

    await waitFor(() => expect(screen.getByText(/十五轮之后，终于做完了/)).toBeInTheDocument(), {
      timeout: 15_000,
    });
    // 旧实现第 12 轮就强行收口，并给一条「已用满 36 轮工具调用」的继续提示；现在都不该出现。
    expect(screen.queryByText(/已用满/)).toBeNull();
    expect(screen.queryByText(/自动接着做/)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(seen.length).toBeGreaterThanOrEqual(15);
    localStorage.removeItem(TODOS_KEY);
    resetTodoStore();
  }, 40_000);

  it("I3b fetchHistory 带回上一轮工具链：tool_calls 与 role=tool 严格配对", async () => {
    type SentRow = {
      role: string;
      content: string;
      tool_call_id?: string;
      name?: string;
      tool_calls?: { id: string; type: string; function: { name: string; arguments: string } }[];
    };
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    const assistant: Message = {
      ...agentMsg("m2", "我查一下天气。", "2026-10-14T01:00:01.000Z"),
      tools: [
        {
          id: "call_1",
          name: "天气__查询",
          args: '{"city":"杭州"}',
          status: "ok",
          result: "杭州 22℃ 多云",
          startedAt: 1,
          endedAt: 2,
        },
        {
          id: "call_2",
          name: "shell__exec",
          args: '{"cmd":"ls"}',
          status: "denied",
          startedAt: 3,
        },
      ],
    } as Message;
    mockMessagesFetch([msg("m1", "杭州天气怎么样？", "2026-10-14T01:00:00.000Z"), assistant]);
    render(<ChatPage />);
    await act(async () => {});
    bindAssistant();

    let seen: SentRow[] | undefined;
    vi.mocked(streamChat).mockImplementation(async (_profile, messages) => {
      seen = messages as unknown as SentRow[];
      return "";
    });

    await pickAndSend("@和小鸣 接着说");
    await waitFor(() => expect(seen).toBeDefined());

    const rows = seen!;
    const assistantRow = rows.find((r) => (r.tool_calls?.length ?? 0) > 0);
    expect(assistantRow).toBeDefined();
    expect(assistantRow!.role).toBe("assistant");
    expect(assistantRow!.tool_calls!.map((c) => c.id)).toEqual(["call_1", "call_2"]);
    // 名字与参数原样带回：模型才知道上一轮到底调了什么、传了什么
    expect(assistantRow!.tool_calls![0].function).toEqual({
      name: "天气__查询",
      arguments: '{"city":"杭州"}',
    });

    const toolRows = rows.filter((r) => r.role === "tool");
    expect(toolRows.map((r) => r.tool_call_id)).toEqual(["call_1", "call_2"]);
    expect(toolRows[0].content).toContain("杭州 22℃");
    // 被拒绝的调用也要留痕：否则模型会以为那次执行成功过
    expect(toolRows[1].content).toContain("用户拒绝");
  });

  it("I3d 超长工具参数进历史时被换成合法 JSON 说明，不把整轮预算吃掉", async () => {
    type SentRow = {
      role: string;
      content: string;
      tool_calls?: { id: string; type: string; function: { name: string; arguments: string } }[];
    };
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    // 写文件类工具的参数可能有几万字符：历史里原样带回就是一条吃掉整轮预算，
    // 而半截 JSON 又会让校验历史 tool_use 的供应商整轮 400。
    const hugeArgs = JSON.stringify({ path: "a.md", patch: "x".repeat(9000) });
    const assistant: Message = {
      ...agentMsg("m2", "我改一下这个文件。", "2026-10-14T01:00:01.000Z"),
      tools: [
        {
          id: "call_1",
          name: "self__edit",
          args: hugeArgs,
          status: "ok",
          result: "已改 1 处",
          startedAt: 1,
          endedAt: 2,
        },
      ],
    } as Message;
    mockMessagesFetch([msg("m1", "帮我改这个文件", "2026-10-14T01:00:00.000Z"), assistant]);
    render(<ChatPage />);
    await act(async () => {});
    bindAssistant();

    let seen: SentRow[] | undefined;
    vi.mocked(streamChat).mockImplementation(async (_profile, messages) => {
      seen = messages as unknown as SentRow[];
      return "";
    });

    await pickAndSend("@和小鸣 继续");
    await waitFor(() => expect(seen).toBeDefined());

    const assistantRow = seen!.find((r) => (r.tool_calls?.length ?? 0) > 0);
    expect(assistantRow).toBeDefined();
    const args = assistantRow!.tool_calls![0].function.arguments;
    expect(args.length).toBeLessThan(500);
    expect(args).not.toContain("x".repeat(100));
    // 仍是合法 JSON（校验历史 input 的供应商不会因此 400），且说清了为什么省略
    const parsed = JSON.parse(args) as { note?: string };
    expect(parsed.note).toContain("参数过长");
    // 工具结果照旧可读：模型知道那次调用到底做成了什么
    const toolRow = seen!.find((r) => r.role === "tool");
    expect(toolRow!.content).toContain("已改 1 处");
  });
  it("I3c 带附件的同文历史不被当成本轮重复：提示词里只出现一次", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    // 失败重发场景：上一轮同一句话（带文档）已经落库，本轮正文一字不差重发。
    // 旧实现拿 content 比正文，带的附件块让两边永远不相等 → 当前这轮在提示词里出现两遍。
    const echoed: Message = {
      ...msg("m1", "@和小鸣 帮我总结这份报告", "2026-10-14T01:00:00.000Z"),
      payload: {
        text: "@和小鸣 帮我总结这份报告",
        file: {
          id: "f1",
          name: "季度报告.pdf",
          mime: "application/pdf",
          size: 2048,
          text: "本季度营收 1580 万元。",
        },
      },
    };
    mockMessagesFetch([echoed]);
    render(<ChatPage />);
    await act(async () => {});
    bindAssistant();

    let seen: Parameters<typeof streamChat>[1] | undefined;
    vi.mocked(streamChat).mockImplementation(async (_profile, messages) => {
      seen = messages;
      return "";
    });

    await pickAndSend("@和小鸣 帮我总结这份报告");
    await waitFor(() => expect(seen).toBeDefined());

    const same = seen!.filter(
      (m) => m.role === "user" && m.content.includes("帮我总结这份报告"),
    );
    expect(same).toHaveLength(1);
  });

  it("I3d 视觉历史：图片只挂 user 行，带 tool_calls 的助手行 content 保持字符串", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    type SentRow = {
      role: string;
      content: unknown;
      contentParts?: unknown;
      tool_calls?: { id: string }[];
      tool_call_id?: string;
    };
    // 助手行同时带图与工具调用：图片错挂到它身上（content 变数组）会被供应商当非法请求拒掉。
    const assistantWithImage = {
      ...agentMsg("m2", "我看看这张图。", "2026-10-14T01:00:01.000Z"),
      payload: {
        text: "我看看这张图。",
        file: { id: "f7", name: "cat.png", mime: "image/png", size: 900, key: "k7" },
      },
      tools: [
        {
          id: "call_1",
          name: "天气__查询",
          args: '{"city":"杭州"}',
          status: "ok",
          result: "杭州 22℃",
          startedAt: 1,
          endedAt: 2,
        },
      ],
    } as unknown as Message;
    mockMessagesFetch([msg("m1", "这是什么", "2026-10-14T01:00:00.000Z"), assistantWithImage]);
    render(<ChatPage />);
    await act(async () => {});
    useLlmStore.setState({
      profiles: [{ ...testProfile, model: "gpt-4o" }],
      bindings: { "system-assistant": "p1" },
      prompts: { "system-assistant": "你是和小鸣" },
    });

    let seen: SentRow[] | undefined;
    vi.mocked(streamChat).mockImplementation(async (_profile, messages) => {
      seen = messages as unknown as SentRow[];
      return "";
    });

    await pickAndSend("@和小鸣 接着说");
    await waitFor(() => expect(seen).toBeDefined());

    const assistantRow = seen!.find((r) => (r.tool_calls?.length ?? 0) > 0);
    expect(assistantRow).toBeDefined();
    expect(typeof assistantRow!.content).toBe("string");
    expect(assistantRow!.contentParts).toBeUndefined();
    // 工具行仍严格配对（助手行带图也不能破坏 tool_call 链）
    const toolRows = seen!.filter((r) => r.role === "tool");
    expect(toolRows.map((r) => r.tool_call_id)).toEqual(["call_1"]);
  });

  it("附件文本进提示词：模型能看到文件内容，且带清晰边界", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
        // 一条带解析文本的附件消息（模拟已上传成功的 PDF/DOCX 解析结果）
    const withDoc: Message = {
      ...msg("m1", "帮我总结这份报告", "2026-10-14T01:00:00.000Z"),
      payload: {
        text: "帮我总结这份报告",
        file: {
          id: "f1",
          name: "季度报告.pdf",
          mime: "application/pdf",
          size: 2048,
          text: "本季度营收 1580 万元，同比增长 23%。",
        },
      },
    };
    mockMessagesFetch([withDoc]);
    render(<ChatPage />);
    await act(async () => {});
    bindAssistant();

    let seen: Parameters<typeof streamChat>[1] | undefined;
    vi.mocked(streamChat).mockImplementation(async (_profile, messages) => {
      seen = messages;
      return "";
    });

    await pickAndSend("@和小鸣 那增长主要来自哪");
    await waitFor(() => expect(seen).toBeDefined());

    const withAttachment = seen!.find((m) => m.content.includes("季度报告.pdf"));
    expect(withAttachment, "附件文本必须出现在提示词里").toBeDefined();
    // 正文在前、附件块在后；文件名要出现，内容是解析出来的文字
    expect(withAttachment!.content).toContain("帮我总结这份报告");
    expect(withAttachment!.content).toContain("本季度营收 1580 万元");
    expect(withAttachment!.content).toContain("【附件结束】");
    // 角色仍是发起人，不能因为带附件就变成 assistant
    expect(withAttachment!.role).toBe("user");
  });

  it("没有解析文本的附件不污染提示词（只有正文，不出现空附件块）", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
        const noText: Message = {
      ...msg("m1", "看下这个", "2026-10-14T01:00:00.000Z"),
      payload: {
        text: "看下这个",
        file: { id: "f2", name: "photo.png", mime: "image/png", size: 900 },
      },
    };
    mockMessagesFetch([noText]);
    render(<ChatPage />);
    await act(async () => {});
    bindAssistant();

    let seen: Parameters<typeof streamChat>[1] | undefined;
    vi.mocked(streamChat).mockImplementation(async (_profile, messages) => {
      seen = messages;
      return "";
    });
    await pickAndSend("@和小鸣 这是什么");
    await waitFor(() => expect(seen).toBeDefined());
    const row = seen!.find((m) => m.content.includes("看下这个"));
    expect(row!.content).toBe("看下这个");
    expect(row!.content).not.toContain("【附件");
  });

  it("视觉模型：历史图片转成内容片，正文同条保留", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
        const withImage: Message = {
      ...msg("m1", "这是什么", "2026-10-14T01:00:00.000Z"),
      payload: {
        text: "这是什么",
        file: { id: "f9", name: "cat.png", mime: "image/png", size: 900, key: "k9" },
      },
    };
    mockMessagesFetch([withImage]);
    render(<ChatPage />);
    await act(async () => {});
    useLlmStore.setState({
      profiles: [{ ...testProfile, model: "gpt-4o" }],
      bindings: { "system-assistant": "p1" },
      prompts: { "system-assistant": "你是和小鸣" },
    });

    let seen: Parameters<typeof streamChat>[1] | undefined;
    vi.mocked(streamChat).mockImplementation(async (_profile, messages) => {
      seen = messages;
      return "";
    });

    await pickAndSend("@和小鸣 你再看一遍");
    await waitFor(() => expect(seen).toBeDefined());

    const row = seen!.find((m) => m.content === "这是什么");
    expect(row?.contentParts).toEqual([
      { type: "text", text: "这是什么" },
      { type: "image", mime: "image/png", data: "aW1n" },
    ]);
    // 只有声明支持视觉的模型才会去解密读图
    expect(visionImageDataUrl).toHaveBeenCalledWith(expect.objectContaining({ id: "f9" }));
  });

  it("非视觉模型：历史图片不附内容片，也不解密读图", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
        const withImage: Message = {
      ...msg("m1", "看看图", "2026-10-14T01:00:00.000Z"),
      payload: {
        text: "看看图",
        file: { id: "f9", name: "cat.png", mime: "image/png", size: 900, key: "k9" },
      },
    };
    mockMessagesFetch([withImage]);
    render(<ChatPage />);
    await act(async () => {});
    bindAssistant(); // 未知模型 m → 保守判定为不支持视觉

    let seen: Parameters<typeof streamChat>[1] | undefined;
    vi.mocked(streamChat).mockImplementation(async (_profile, messages) => {
      seen = messages;
      return "";
    });

    await pickAndSend("@和小鸣 这是什么");
    await waitFor(() => expect(seen).toBeDefined());

    expect(seen!.some((m) => m.contentParts)).toBe(false);
    expect(visionImageDataUrl).not.toHaveBeenCalled();
  });

  it("图片 + 文字同发：一条消息带正文与附件，模型当轮就看到图", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
        // 回声抢在前面落库的同一张图（同 id）：同发后它不该再作为独立历史行重复送模型
    const echoed: Message = {
      ...msg("m9", "@和小鸣 这张图里有什么", "2026-10-14T01:00:00.000Z"),
      payload: {
        text: "@和小鸣 这张图里有什么",
        file: { id: "f9", name: "cat.png", mime: "image/png", size: 4, key: "k9" },
      },
    };
    mockMessagesFetch([echoed], undefined, {
      uploadMeta: {
        id: "f9",
        owner: "alice",
        name: "cat.png",
        mime: "image/png",
        size: 4,
        updatedAt: "2026-10-17T00:00:00.000Z",
      },
    });
    render(<ChatPage />);
    await act(async () => {});
    useLlmStore.setState({
      profiles: [{ ...testProfile, model: "gpt-4o" }],
      bindings: { "system-assistant": "p1" },
      prompts: { "system-assistant": "你是和小鸣" },
    });

    let seen: Parameters<typeof streamChat>[1] | undefined;
    vi.mocked(streamChat).mockImplementation(async (_profile, messages) => {
      seen = messages;
      return "";
    });

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), {
      target: { value: "@和小鸣 这张图里有什么" },
    });
    captureFilePicker().pick("image/*", new File(["img"], "cat.png", { type: "image/png" }));

    // d.142 E1：选图只进待发列表；正文仍在草稿里，点发送才合成同一条消息
    expect(pendingFiles()).toHaveTextContent("cat.png");
    expect(send).not.toHaveBeenCalledWith(expect.objectContaining({ type: "send_message" }));
    clickSend();

    // ① 同发 = 一条消息同时带正文与附件（不是「正文一条 + 附件一条」两步）
    const plain = await lastSealed(send);
    expect(plain.kind).toBe("file");
    expect(plain.text).toBe("@和小鸣 这张图里有什么");
    expect((plain.file as { id: string }).id).toBe("f9");

    // ② 模型这一轮就读到图：当前 user 行自带内容片
    await waitFor(() => expect(seen).toBeDefined());
    expect(strictUser(seen!)).toEqual({
      role: "user",
      content: "@和小鸣 这张图里有什么",
      contentParts: [
        { type: "text", text: "@和小鸣 这张图里有什么" },
        { type: "image", mime: "image/png", data: "aW1n" },
      ],
    });
    // ③ 同一轮不因「回声已入库」而重复出现
    expect(seen!.filter((r) => r.content.includes("这张图里有什么"))).toHaveLength(1);
    // ④ 同发即发送：草稿与 @ chip 一并清空
    expect(screen.getByPlaceholderText("输入消息…")).toHaveValue("");
  });


  /**
   * d.147.4.90 单框样式：表情/图片/文件/语音收进左下角圆形「更多操作」菜单，
   * 右侧当前模型徽标，最右圆形发送。旧的两行工具行（表情/图片/文件 + mic）已删。
   */
  function openAttachMenu(): HTMLElement {
    fireEvent.click(screen.getByRole("button", { name: "更多操作" }));
    return screen.getByRole("menu", { name: "更多操作菜单" });
  }

  /** 点「更多操作」菜单里的某一项（表情 / 图片（≤6MB） / 文件（≤6MB） / 语音输入）。 */
  function clickAttachItem(name: string | RegExp): void {
    fireEvent.click(within(openAttachMenu()).getByRole("menuitem", { name }));
  }

  /** 打开语音双选项浮层：更多操作 → 语音输入。 */
  function openVoiceChoices(): void {
    clickAttachItem("语音输入");
  }

  it("输入区为单框样式：正文 textarea + 动作行（更多操作 / 当前模型 / 发送）", async () => {
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {}); // 冲刷挂载 effects

    const input = screen.getByPlaceholderText("输入消息…");
    const more = screen.getByRole("button", { name: "更多操作" });
    expect(more).toHaveAttribute("aria-haspopup", "menu");
    expect(more).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("button", { name: /^当前模型：/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "发送" })).toBeInTheDocument();

    // 旧的四个独立入口已删（不再各自是按钮）
    expect(screen.queryByLabelText("表情")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("图片")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("文件")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("语音输入")).not.toBeInTheDocument();

    // 单框：textarea 与动作行同处一个圆角边框容器里，只有一层 border
    // UPG-CHAT-DESIGN-001：单框容器收口到 .ui-composer-shell（--r-lg 20px），不再手写 24px 圆角。
    const box = more.closest(".ui-composer-shell");
    expect(box).not.toBeNull();
    expect(box).toContainElement(input);
    expect(box).toContainElement(screen.getByRole("button", { name: "发送" }));
  });

  it("「更多操作」菜单：aria-expanded 同步、七项齐全，Escape 收起且焦点回到触发器", async () => {
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});

    const more = screen.getByRole("button", { name: "更多操作" });
    expect(more).toHaveAttribute("aria-expanded", "false");
    const menu = openAttachMenu();
    expect(more).toHaveAttribute("aria-expanded", "true");
    expect(within(menu).getAllByRole("menuitem").map((i) => i.textContent?.trim())).toEqual([
      "表情",
      "图片（≤6MB）",
      "文件（≤6MB）",
      // d.175：引用工作区文件（读内容，不是上传）。
      "工作区文件（引用内容，不上传）",
      "语音输入",
      // d.356：整段对话导成 Markdown（正文 + 收起来的过程）。
      "导出这段对话（Markdown）",
      "导出这段对话（JSON）",
    ]);

    // UPG-CHAT-SELECT-001：全屏隐形遮罩已删除，关闭改由 Escape/外部点击负责。
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu", { name: "更多操作菜单" })).not.toBeInTheDocument();
    expect(more).toHaveAttribute("aria-expanded", "false");
    expect(document.activeElement).toBe(more);
  });

  it("更多操作 → 导出这段对话：下载 Markdown，正文与过程都在（d.356）", async () => {
    bindAssistant();
    const blobs: Blob[] = [];
    vi.spyOn(URL, "createObjectURL").mockImplementation((value: Blob | MediaSource) => {
      blobs.push(value as Blob);
      return "blob:export";
    });
    const downloads: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push(this.download);
    });

    // 转录（思考/工具）挂在消息上，`transcriptOf` 按 TranscriptMessage 读；Message 本身不带这两个字段。
    const agent = {
      ...agentMsg("m2", "入口在 app.ts", "2026-11-19T04:01:00.000Z"),
      tools: [
        { id: "t1", name: "file_read", args: "core/app.ts", status: "ok", startedAt: 0, endedAt: 500 },
      ],
      steps: [{ kind: "tool", toolId: "t1" }],
    } as unknown as Message;
    mockMessagesFetch([msg("m1", "登录挂了", "2026-11-19T04:00:00.000Z"), agent]);
    render(<ChatPage />);
    await act(async () => {});
    await screen.findByText("入口在 app.ts");

    clickAttachItem("导出这段对话（Markdown）");

    expect(blobs).toHaveLength(1);
    expect(downloads).toHaveLength(1);
    expect(downloads[0]).toMatch(/^和鸣-.*\.md$/);
    const markdown = await blobs[0]!.text();
    expect(markdown).toContain("登录挂了");
    expect(markdown).toContain("入口在 app.ts");
    expect(markdown).toContain("<summary>过程（1 步）</summary>");
    expect(markdown).toContain("file_read");
    expect(screen.getByText(/已导出这段对话：2 条消息/)).toBeInTheDocument();
  });

  it("更多操作 → 导出这段对话（JSON）：同一个内容，给程序看（d.365）", async () => {
    bindAssistant();
    const blobs: Blob[] = [];
    vi.spyOn(URL, "createObjectURL").mockImplementation((value: Blob | MediaSource) => {
      blobs.push(value as Blob);
      return "blob:export-json";
    });
    const downloads: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push(this.download);
    });
    mockMessagesFetch([
      msg("m1", "登录挂了", "2026-11-19T04:00:00.000Z"),
      agentMsg("m2", "入口在 app.ts", "2026-11-19T04:01:00.000Z"),
    ]);
    render(<ChatPage />);
    await act(async () => {});
    await screen.findByText("入口在 app.ts");

    clickAttachItem("导出这段对话（JSON）");

    expect(blobs).toHaveLength(1);
    expect(downloads).toHaveLength(1);
    expect(downloads[0]).toMatch(/^和鸣-.*\.json$/);
    const doc = JSON.parse(await blobs[0]!.text()) as { version: number; messages: { text: string }[] };
    expect(doc.version).toBe(1);
    expect(doc.messages.map((m) => m.text)).toEqual(["登录挂了", "入口在 app.ts"]);
    expect(screen.getByText(/已导出这段对话：2 条消息（JSON）/)).toBeInTheDocument();
  });
  it("压缩过历史后，列表最上面留一条可展开的说明（d.375）", async () => {
    bindAssistant();
    recordContextFold("c1", 12, Date.now());
    mockMessagesFetch([msg("m1", "先定规矩", "2026-11-19T04:00:00.000Z")]);
    render(<ChatPage />);
    await act(async () => {});

    const marker = await screen.findByTestId("context-fold-marker");
    expect(marker).toHaveTextContent("更早的 12 条消息折成了摘要");
    expect(marker).toHaveTextContent("刚刚");
    expect(marker).toHaveTextContent("折的是发给模型的那份上下文");
    expect(marker).toHaveTextContent("界面里这些消息仍在");

    resetContextFolds();
  });  it("上次生成被中断：重开还能看到那半截草稿，也能丢弃（d.363）", async () => {
    bindAssistant();
    saveLiveDraft(
      "c1",
      {
        streamId: "s9",
        agentId: "system-assistant",
        text: "我先看一下入口文件在哪里，然后把整条调用链都理出来",
      },
      Date.now(),
    );
    mockMessagesFetch([msg("m1", "看看入口", "2026-11-19T04:00:00.000Z")]);
    render(<ChatPage />);
    await act(async () => {});

    const draft = await screen.findByTestId("live-draft-recovered");
    expect(draft).toHaveTextContent("和小鸣");
    expect(draft).toHaveTextContent("上次生成被中断");
    expect(draft).toHaveTextContent("整条调用链");

    fireEvent.click(screen.getByRole("button", { name: "丢弃草稿" }));
    await act(async () => {});
    expect(screen.queryByTestId("live-draft-recovered")).not.toBeInTheDocument();
    expect(listLiveDrafts("c1")).toEqual([]);
  });
  it("中断的草稿可以「继续生成」：半截交给模型续写，草稿随即清掉（d.371）", async () => {
    bindAssistant();
    saveLiveDraft(
      "c1",
      {
        streamId: "s9",
        agentId: "system-assistant",
        text: "我先看一下入口文件在哪里，然后把整条调用链都理出来",
      },
      Date.now(),
    );
    mockMessagesFetch([msg("m1", "看看入口", "2026-11-19T04:00:00.000Z")]);
    render(<ChatPage />);
    await act(async () => {});

    await screen.findByTestId("live-draft-recovered");
    fireEvent.click(screen.getByRole("button", { name: "继续生成" }));
    await act(async () => {});

    // 草稿交出去之后就清掉，不能下次重开又冒出来一份
    expect(listLiveDrafts("c1")).toEqual([]);
    expect(screen.queryByTestId("live-draft-recovered")).not.toBeInTheDocument();
    // 发出去的这一轮要带上「接着写、别重复」和那半截原文
    const sent = JSON.stringify(vi.mocked(streamChat).mock.calls);
    expect(sent).toContain("从断点接着写");
    expect(sent).toContain("整条调用链");
  });

  it("动作行模型徽标：未绑定显示「未绑定模型」，点击就地开切换弹窗（d.195）", async () => {
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});

    fireEvent.click(screen.getByRole("button", { name: "当前模型：未绑定模型" }));
    // d.195 起不再跳设置页：先就地弹窗换模型，「更多设置…」才是去设置页的出口。
    expect(await screen.findByRole("dialog", { name: "切换模型" })).toBeInTheDocument();
    expect(useUiStore.getState().page).not.toBe("model");
  });

  it("动作行模型徽标：已绑定时显示连接名", async () => {
    mockMessagesFetch([]);
    bindAssistant();
    render(<ChatPage />);
    await act(async () => {});

    expect(screen.getByRole("button", { name: "当前模型：l" })).toBeInTheDocument();
  });


  it("点「更多操作」→ 语音输入：无 Web Speech API 的环境提示不支持，不静默", async () => {
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});

    // 单框样式：语音入口收在「更多操作」菜单里，打开后再选「转文字」走原 STT 路径
    openVoiceChoices();
    fireEvent.click(screen.getByRole("menuitem", { name: "语音输入（转文字）" }));
    expect(screen.getByRole("status")).toHaveTextContent("当前环境不支持语音输入");
  });

  it("切 convId 清发送提示：A 会话的语音提示不带进 B 会话", async () => {
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});

    openVoiceChoices();
    fireEvent.click(screen.getByRole("menuitem", { name: "语音输入（转文字）" }));
    expect(screen.getByRole("status")).toHaveTextContent("当前环境不支持语音输入");

    act(() => {
      useUiStore.setState({ activeConversationId: "c2" });
    });
    expect(screen.queryByText("当前环境不支持语音输入")).not.toBeInTheDocument(); // 提示随会话清理
  });

  it("切会话停掉旧识别器：convId 切换调其 stop 并清实例，旧 onend 不清新会话指示", async () => {
    mockMessagesFetch([]);
    const instances: FakeSR[] = [];
    class FakeSR {
      lang = "";
      interimResults = false;
      continuous = false;
      onresult?: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onend?: () => void;
      onerror?: () => void;
      start = vi.fn();
      stop = vi.fn();
      constructor() {
        instances.push(this);
      }
    }
    (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition = FakeSR;
    try {
      render(<ChatPage />);
      await act(async () => {});

      openVoiceChoices();
      fireEvent.click(screen.getByRole("menuitem", { name: "语音输入（转文字）" }));
      expect(instances).toHaveLength(1);
      expect(instances[0].start).toHaveBeenCalledTimes(1);

      // 切会话：旧识别器必须立即停（否则其 onresult 继续回填新会话草稿）
      act(() => {
        useUiStore.setState({ activeConversationId: "c2" });
      });
      expect(instances[0].stop).toHaveBeenCalledTimes(1);

      // 实例已清空：再切会话/卸载不重复 stop 旧实例
      act(() => {
        useUiStore.setState({ activeConversationId: "c3" });
      });
      expect(instances[0].stop).toHaveBeenCalledTimes(1);

      // 新会话重开识别后，旧实例晚到的 onend 不得停掉新实例
      // （单框样式后没有独立 mic 按钮指示识别态，改从识别器实例行为断言）
      openVoiceChoices();
      fireEvent.click(screen.getByRole("menuitem", { name: "语音输入（转文字）" }));
      expect(instances).toHaveLength(2);
      act(() => {
        instances[0].onend?.();
      });
      expect(instances[1].stop).not.toHaveBeenCalled();
      expect(instances[1].start).toHaveBeenCalledTimes(1); // 新实例确在识别
    } finally {
      delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
    }
  });

  it("渲染带 file 的消息为附件卡：非图片显示文件名，链接指向带鉴权取到的 objectURL", async () => {
    const m: Message = {
      ...msg("m1", "", "2026-10-14T01:00:00.000Z"),
      payload: {
        text: "",
        file: { id: "f1", name: "报告.pdf", mime: "application/pdf", size: 10 },
      },
    };
    mockMessagesFetch([m]);

    render(<ChatPage />);
    expect(await screen.findByText("报告.pdf")).toBeInTheDocument();

    const link = screen.getByRole("link", { name: /报告\.pdf/ });
    // content 路由裸链接会 401 → 组件带 Authorization fetch 后落 objectURL 桩
    expect(link).toHaveAttribute("href", "blob:mock-1");
    expect(link).toHaveAttribute("download", "报告.pdf"); // objectURL 上 download 属性仍可用
    expect(link).toHaveTextContent("0.0 KB"); // 10 字节 → 0.0 KB（size 口径）
    expect(screen.queryByRole("img")).not.toBeInTheDocument(); // 非图片不出缩略图
  });

  it("图片附件渲染为缩略图（src 为鉴权 fetch 得到的 objectURL，非裸 content 地址）", async () => {
    const m: Message = {
      ...msg("m1", "看这张图", "2026-10-14T01:00:00.000Z"),
      payload: {
        text: "看这张图",
        file: { id: "f9", name: "a.png", mime: "image/png", size: 1024 },
      },
    };
    mockMessagesFetch([m]);

    render(<ChatPage />);
    const img = (await screen.findByRole("img", { name: "a.png" })) as HTMLImageElement;
    expect(img).toHaveAttribute("src", "blob:mock-1");
    expect(screen.getByText("看这张图")).toBeInTheDocument(); // 文本与附件共存
  });

  it("附件 objectURL：卸载时 revoke（防泄漏），卸载前不销", async () => {
    const m: Message = {
      ...msg("m1", "", "2026-10-14T01:00:00.000Z"),
      payload: {
        text: "",
        file: { id: "f1", name: "报告.pdf", mime: "application/pdf", size: 10 },
      },
    };
    mockMessagesFetch([m]);

    const view = render(<ChatPage />);
    const link = await screen.findByRole("link", { name: /报告\.pdf/ });
    expect(link).toHaveAttribute("href", "blob:mock-1");
    expect(vi.mocked(URL.revokeObjectURL)).not.toHaveBeenCalled(); // 仍在用

    view.unmount();
    expect(vi.mocked(URL.revokeObjectURL)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(URL.revokeObjectURL)).toHaveBeenCalledWith("blob:mock-1");
  });

  it("附件 objectURL 竞态：content fetch 未回即卸载 → 晚到结果取到即销（不渲染不泄漏）", async () => {
    const m: Message = {
      ...msg("m1", "", "2026-10-14T01:00:00.000Z"),
      payload: {
        text: "",
        file: { id: "f1", name: "报告.pdf", mime: "application/pdf", size: 10 },
      },
    };
    // content 请求悬停：由用例掌控 resolve 时机，模拟「fetch 还没回来就已卸载」
    let resolveContent!: (r: Response) => void;
    const pending = new Promise<Response>((res) => {
      resolveContent = res;
    });
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (/\/messages$/.test(url)) return Promise.resolve(jsonRes([m]));
      if (/\/(reads|members)$/.test(url)) return Promise.resolve(jsonRes([]));
      if (url === "/api/e2e/keys") return Promise.resolve(jsonRes({}));
      if (/\/files\/[^/]+\/content$/.test(url)) return pending;
      return Promise.resolve(jsonRes({ error: "not found" }, 404));
    });

    const view = render(<ChatPage />);
    await waitFor(() =>
      expect(
        fetchSpy.mock.calls.some((c) => String(c[0]).includes("/files/f1/content")),
      ).toBe(true), // 附件 effect 已发起 content fetch（响应仍挂起）
    );
    expect(screen.queryByRole("link")).not.toBeInTheDocument(); // 取 blob 期间不渲染

    view.unmount(); // effect cleanup：alive=false，owned 尚空 → 卸载本身不销
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();

    // 晚到的响应：取到即销（无人再用，不 setUrl、不留 objectURL）
    await act(async () => {
      resolveContent({
        ok: true,
        status: 200,
        blob: async () => new Blob(["bin"]),
      } as unknown as Response);
      await new Promise((r) => setTimeout(r, 0)); // 冲刷 fetchFileBlobUrl 的多跳微任务
    });
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock-1");
  });

  it("附件 content 拉取失败（401）：给「加载失败」占位，不出断链 img/链接，可重试", async () => {
    const m: Message = {
      ...msg("m1", "看这张图", "2026-10-14T01:00:00.000Z"),
      payload: {
        text: "看这张图",
        file: { id: "f9", name: "a.png", mime: "image/png", size: 1024 },
      },
    };
    mockMessagesFetch([m], undefined, { contentFail: true });

    render(<ChatPage />);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("加载失败");
    expect(screen.queryByRole("img")).not.toBeInTheDocument(); // 不渲染 src 指向裸地址的断图
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    // ③-3：失败不能只能干看着——给「重试」入口
    expect(within(alert).getByRole("button", { name: "重试" })).toBeInTheDocument();
  });

  it("附件加载失败后点「重试」：重新拉取成功并渲染", async () => {
    let contentAttempt = 0;
    const m: Message = {
      ...msg("m1", "看这张图", "2026-10-14T01:00:00.000Z"),
      payload: {
        text: "看这张图",
        file: { id: "f9", name: "a.png", mime: "image/png", size: 1024 },
      },
    };
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (/\/messages$/.test(url)) return Promise.resolve(jsonRes([m]));
      if (/\/(reads|members)$/.test(url)) return Promise.resolve(jsonRes([]));
      if (url === "/api/e2e/keys") return Promise.resolve(jsonRes({}));
      if (/\/files\/[^/]+\/content$/.test(url)) {
        contentAttempt += 1;
        if (contentAttempt === 1) return Promise.resolve(jsonRes({ error: "denied" }, 401));
        return Promise.resolve({
          ok: true,
          status: 200,
          blob: async () => new Blob(["bin"]),
        } as unknown as Response);
      }
      return Promise.resolve(jsonRes({ error: "not found" }, 404));
    });

    render(<ChatPage />);
    const alert = await screen.findByRole("alert");
    fireEvent.click(within(alert).getByRole("button", { name: "重试" }));

    expect(await screen.findByRole("img", { name: "a.png" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  /**
   * 会话历史 + 自定义附件 content 的 fetch 面（E2E Task 5 渲染组）：
   * content 返回什么字节由用例决定（密文/明文/坏字节），其余端点与 mockMessagesFetch 同口径。
   */
  function mockAttachmentFetch(messages: Message[], content: () => Blob) {
    return vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (/\/messages$/.test(url)) return Promise.resolve(jsonRes(messages));
      if (/\/(reads|members)$/.test(url)) return Promise.resolve(jsonRes([]));
      if (url === "/api/e2e/keys") return Promise.resolve(jsonRes({}));
      if (/\/files\/[^/]+\/content$/.test(url)) {
        return Promise.resolve({
          ok: true,
          status: 200,
          blob: async () => content(),
        } as unknown as Response);
      }
      return Promise.resolve(jsonRes({ error: "not found" }, 404));
    });
  }

  /** objectURL 桩最近一次喂进去的 Blob 字节（断言「渲染的是解密明文还是服务端原字节」）。 */
  async function servedBytes(index = 0): Promise<string> {
    const calls = vi.mocked(URL.createObjectURL).mock.calls;
    const blob = calls.at(-(index + 1))![0] as Blob;
    return new TextDecoder().decode(await blob.arrayBuffer());
  }

  // —— E2E Task 5：附件解密渲染 ——

  it("带 key 的图片附件：解密后渲染 img，objectURL 拿到的是解密明文", async () => {
    const plaintext = "PNG-FAKE-BYTES-端到端附件";
    const key = toB64(crypto.getRandomValues(new Uint8Array(32)));
    const cipher = await sealAttachment(key, plaintext);
    const m: Message = {
      ...msg("m1", "看这张图", "2026-10-14T01:00:00.000Z"),
      payload: {
        text: "看这张图",
        file: { id: "f1", name: "图.png", mime: "image/png", size: 48, key },
      },
    };
    mockAttachmentFetch([m], () => cipher);

    render(<ChatPage />);
    const img = await screen.findByRole("img", { name: "图.png" });
    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalledTimes(1));
    expect(img).toHaveAttribute("src", "blob:mock-1");
    expect(await servedBytes()).toBe(plaintext); // 解密回原文，而非服务端密文字节
    expect(await servedBytes()).not.toBe(new TextDecoder().decode(await cipher.arrayBuffer()));
  });

  it("带 key 的音频附件：AudioBubble 解密后渲染播放器", async () => {
    const plaintext = "audio-bytes";
    const key = toB64(crypto.getRandomValues(new Uint8Array(32)));
    const cipher = await sealAttachment(key, plaintext);
    const m: Message = {
      ...msg("m1", "", "2026-10-14T01:00:00.000Z"),
      payload: {
        text: "",
        file: { id: "f-a", name: "语音.webm", mime: "audio/webm", size: 11, key },
      },
    };
    mockAttachmentFetch([m], () => cipher);

    render(<ChatPage />);
    const audio = (await screen.findByTestId("audio-bubble")) as HTMLAudioElement;
    expect(audio).toHaveAttribute("src", "blob:mock-1");
    expect(await servedBytes()).toBe(plaintext);
    expect(screen.queryByRole("link", { name: /语音\.webm/ })).not.toBeInTheDocument();
  });

  it("带 key 但密钥不匹配：解密失败给「加载失败」占位，不建 objectURL不出断链", async () => {
    const good = toB64(crypto.getRandomValues(new Uint8Array(32)));
    const wrong = toB64(crypto.getRandomValues(new Uint8Array(32)));
    const cipher = await sealAttachment(good, "解不开的内容");
    const m: Message = {
      ...msg("m1", "", "2026-10-14T01:00:00.000Z"),
      payload: {
        text: "",
        file: { id: "f1", name: "图.png", mime: "image/png", size: 48, key: wrong },
      },
    };
    mockAttachmentFetch([m], () => cipher);

    render(<ChatPage />);
    expect(await screen.findByText("加载失败")).toBeInTheDocument();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("无 key 的 legacy 明文附件照旧显示：服务端原字节直通 objectURL（不走解密）", async () => {
    const plain = "LEGACY-PLAIN-BYTES";
    const m: Message = {
      ...msg("m1", "旧附件", "2026-10-14T01:00:00.000Z"),
      payload: {
        text: "旧附件",
        file: { id: "f-old", name: "旧.pdf", mime: "application/pdf", size: 18 },
      },
    };
    mockAttachmentFetch([m], () => new Blob([plain], { type: "application/pdf" }));

    render(<ChatPage />);
    const link = await screen.findByRole("link", { name: /旧\.pdf/ });
    expect(link).toHaveAttribute("href", "blob:mock-1");
    expect(await servedBytes()).toBe(plain); // 原样直通：没有 key 就没有解密步骤
  });

  /**
   * 「更多操作」菜单选文件走 document.createElement("input") 弹系统选择器（jsdom 无文件 UI）：
   * 拦下创建的 input、塞 files、手动触 onchange，等价于「用户选中了文件」。
   */
  function captureFilePicker() {
    const created: HTMLInputElement[] = [];
    const orig = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation(
      ((tag: string) => {
        const el = orig(tag);
        if (tag === "input") created.push(el as HTMLInputElement);
        return el;
      }) as typeof document.createElement,
    );
    return {
      pick(accept: string | undefined, file: File | Partial<File>) {
        clickAttachItem(accept ? /^图片/ : /^文件/);
        const input = created[0];
        expect(input).toBeDefined();
        expect(input.type).toBe("file");
        expect(input.accept).toBe(accept ?? "");
        Object.defineProperty(input, "files", { value: [file], configurable: true });
        // onchange 是直接调用的（不是 fireEvent），要自己包 act，否则 React 19 的
        // 状态更新会拖到下一次 act 才 flush——E1 的「选中即入待发列表」断言会读到旧 DOM。
        act(() => {
          input.onchange?.call(input, new Event("change"));
        });
        return input;
      },
    };
  }

  /** 附件用例的 fetch 面：POST /api/files 回 meta，会话只读端点回空表（其余 404）。 */
  function mockUploadFetch(
    meta = { id: "f1", owner: "alice", name: "a.txt", mime: "text/plain", size: 2, updatedAt: "2026-10-17T00:00:00.000Z" },
  ) {
    return vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = String(input);
      if (url === "/api/files") return Promise.resolve(jsonRes(meta, 201));
      if (/\/(messages|reads|members)$/.test(url)) return Promise.resolve(jsonRes([]));
      if (url === "/api/e2e/keys") return Promise.resolve(jsonRes({}));

      return Promise.resolve(jsonRes({ error: "not found" }, 404));
    });
  }

  /**
   * d.142 E1 契约：选文件 / 粘贴 / 拖拽 / 录音只把附件放进「待发附件」列表，
   * 点发送（或回车）才加密上传并产生 file 消息。
   * 旧契约是「选中即上传即发送」——下面这几条用例原先按旧契约写，现已改到新契约。
   */
  function pendingFiles() {
    return screen.getByRole("list", { name: "待发附件" });
  }

  /** 点输入区发送按钮：附件用例统一走这里，避免每条重复 getByRole。 */
  function clickSend() {
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
  }

  it("选中文件 → 密文上传共享库 → 发纯附件消息（file.key 随密文，POST 体非明文）", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    const fetchSpy = mockUploadFetch();

    render(<ChatPage />);
    await act(async () => {});

    captureFilePicker().pick(
      undefined,
      new File(["HEMING-SECRET"], "a.txt", { type: "text/plain" }),
    );

    // d.142 E1：选中只入列表，此时既没上传也没发送
    expect(pendingFiles()).toHaveTextContent("a.txt");
    expect(fetchSpy.mock.calls.some((c) => String(c[0]) === "/api/files")).toBe(false);
    expect(send).not.toHaveBeenCalledWith(expect.objectContaining({ type: "send_message" }));
    clickSend();

    const plain = await lastSealed(send);
    // 消息侧保留原名/原 mime（气泡按它路由与展示），密钥 key 随明文进密文
    expect(plain).toEqual({
      kind: "file",
      text: "",
      file: {
        id: "f1",
        name: "a.txt",
        mime: "text/plain",
        size: 13, // 原文件字节数（f.size），非服务端密文长度
        key: expect.any(String),
        // 文档解析：txt 直接读出原文，随密文上行供模型使用
        text: "HEMING-SECRET",
      },
    });
    expect(fromB64((plain.file as { key: string }).key)).toHaveLength(32);
    const post = fetchSpy.mock.calls.find(
      (c) => String(c[0]) === "/api/files" && c[1]?.method === "POST",
    );
    expect(post).toBeDefined(); // 附件已落共享库
    const body = JSON.parse(String((post![1] as RequestInit).body)) as {
      name: string;
      mime: string;
      contentBase64: string;
    };
    // 服务端只见密文：mime 降级 octet-stream、name 加 .enc 前缀、正文无原文字节
    expect(body.mime).toBe("application/octet-stream");
    expect(body.name).toBe(".enca.txt");
    const raw = fromB64(body.contentBase64);
    expect(String.fromCharCode(...raw.subarray(12))).not.toContain("HEMING-SECRET");
    expect(screen.queryByRole("status")).not.toBeInTheDocument(); // 成功路径不报错
  });

  it("附件超 6MB：不上传不发送，提示「文件需小于 6MB」；图片入口限定 image/*", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    const fetchSpy = mockUploadFetch();

    render(<ChatPage />);
    await act(async () => {});

    captureFilePicker().pick("image/*", {
      name: "huge.png",
      type: "image/png",
      size: 7 * 1024 * 1024,
    } as unknown as File);

    expect(await screen.findByRole("alert")).toHaveTextContent("文件需小于 6MB");
    expect(send).not.toHaveBeenCalledWith(expect.objectContaining({ type: "send_message" }));
    expect(fetchSpy.mock.calls.some((c) => String(c[0]) === "/api/files")).toBe(false); // 未发起上传
  });

  it("非视觉模型发图片：照常发送，但当场提示「模型读不到内容」", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    useChatStore.setState({
      conversations: [
        {
          id: "c1",
          type: "agent",
          agent: {
            id: "system-assistant",
            owner_id: null,
            name: "和小鸣",
            avatar: null,
            description: "官方",
          },
          unreadCount: 0,
        },
      ],
    });
    mockUploadFetch({
      id: "f9",
      owner: "alice",
      name: "cat.png",
      mime: "image/png",
      size: 4,
      updatedAt: "2026-10-17T00:00:00.000Z",
    });

    render(<ChatPage />);
    await act(async () => {});
    bindAssistant(); // model "m" → 能力未知，按不支持视觉处理

    captureFilePicker().pick("image/*", new File(["img"], "cat.png", { type: "image/png" }));

    // d.142 E1：先入待发列表，点了发送才有「照常发送 + 当场提示」这一轮
    expect(pendingFiles()).toHaveTextContent("cat.png");
    clickSend();

    const status = await screen.findByText(/不支持图片输入/);
    expect(status).toHaveTextContent("绑定的模型不支持图片输入");
    expect(status).toHaveTextContent("和小鸣");
    // 图片照常发出（只是模型读不到），不是拦截
    await waitFor(() =>
      expect(send).toHaveBeenCalledWith(expect.objectContaining({ type: "send_message" })),
    );
  });

  it("视觉模型发图片：不出现「不支持图片输入」提示", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    useChatStore.setState({
      conversations: [
        {
          id: "c1",
          type: "agent",
          agent: {
            id: "system-assistant",
            owner_id: null,
            name: "和小鸣",
            avatar: null,
            description: "官方",
          },
          unreadCount: 0,
        },
      ],
    });
    mockUploadFetch({
      id: "f9",
      owner: "alice",
      name: "cat.png",
      mime: "image/png",
      size: 4,
      updatedAt: "2026-10-17T00:00:00.000Z",
    });

    render(<ChatPage />);
    await act(async () => {});
    useLlmStore.setState({
      profiles: [{ ...testProfile, model: "gpt-4o" }],
      bindings: { "system-assistant": "p1" },
      prompts: { "system-assistant": "你是和小鸣" },
    });

    captureFilePicker().pick("image/*", new File(["img"], "cat.png", { type: "image/png" }));

    // d.142 E1：入列表 → 点发送 → 上传并发出（视觉模型不发「不支持图片」提示）
    expect(pendingFiles()).toHaveTextContent("cat.png");
    clickSend();

    await waitFor(() =>
      expect(send).toHaveBeenCalledWith(expect.objectContaining({ type: "send_message" })),
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("已授权工具但绑定的模型不会调工具：输入区当场说明这次不调工具", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    useChatStore.setState({
      conversations: [
        {
          id: "c1",
          type: "agent",
          agent: {
            id: "system-assistant",
            owner_id: null,
            name: "和小鸣",
            avatar: null,
            description: "官方",
          },
          unreadCount: 0,
        },
      ],
    });
    for (const srv of [...mcpRegistry.servers()]) mcpRegistry.remove(srv.id);
    const server = mcpRegistry.add({
      id: "srv-notice",
      name: "echo-svc",
      transport: "http",
      url: "http://127.0.0.1:9/mcp",
    });
    mcpRegistry.setTools(server.id, [{ name: "echo", description: "回声工具" }]);
    mcpRegistry.setToolEnabled(server.id, "echo", true);
    mockMessagesFetch([]);
    // 能力表 + 覆盖层是判定唯一来源：这里用覆盖层模拟「模型不支持函数调用」
    setOverride("openai", "m", { supportsTools: false });

    render(<ChatPage />);
    await act(async () => {});
    bindAssistant();

    expect(await screen.findByText(/不支持工具调用（和小鸣）/)).toBeInTheDocument();
    // 覆盖层是全局 localStorage + localStore 内存门面：两处都要清，
    // 否则后续用例仍被判成「模型不支持工具」，串味。
    localStorage.removeItem(MODEL_CAPS_KEY);
    localStore.removeItem(MODEL_CAPS_KEY);
    mcpRegistry.remove(server.id);
  });

  it("模型支持工具时，输入区不出现工具降级提示", async () => {
    localStorage.removeItem(MODEL_CAPS_KEY);
    localStore.removeItem(MODEL_CAPS_KEY);
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    useChatStore.setState({
      conversations: [
        {
          id: "c1",
          type: "agent",
          agent: {
            id: "system-assistant",
            owner_id: null,
            name: "和小鸣",
            avatar: null,
            description: "官方",
          },
          unreadCount: 0,
        },
      ],
    });
    for (const srv of [...mcpRegistry.servers()]) mcpRegistry.remove(srv.id);
    const server = mcpRegistry.add({
      id: "srv-notice2",
      name: "echo-svc",
      transport: "http",
      url: "http://127.0.0.1:9/mcp",
    });
    mcpRegistry.setTools(server.id, [{ name: "echo", description: "回声工具" }]);
    mcpRegistry.setToolEnabled(server.id, "echo", true);
    mockMessagesFetch([]);

    render(<ChatPage />);
    await act(async () => {});
    // 绑定要包在 act 里：不冲刷的话，提示仍按「无绑定 → 能力未知」算，负向断言会假阴
    await act(async () => {
      bindAssistant();
    });

    expect(screen.queryByText(/不支持工具调用/)).not.toBeInTheDocument();
    mcpRegistry.remove(server.id);
  });

  it("上传失败：提示上传失败原因，不发消息", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = String(input);
      if (url === "/api/files") return Promise.resolve(jsonRes({ error: "too large" }, 413));
      if (/\/(messages|reads|members)$/.test(url)) return Promise.resolve(jsonRes([]));
      if (url === "/api/e2e/keys") return Promise.resolve(jsonRes({}));

      return Promise.resolve(jsonRes({ error: "not found" }, 404));
    });

    render(<ChatPage />);
    await act(async () => {});

    captureFilePicker().pick(undefined, new File(["ab"], "a.txt", { type: "text/plain" }));
    clickSend();

    expect(await screen.findByRole("alert")).toHaveTextContent("上传失败：too large");
    expect(send).not.toHaveBeenCalledWith(expect.objectContaining({ type: "send_message" }));
    // d.142 E1：失败不回吞附件——列表还留着，用户可就地重试或移除
    expect(pendingFiles()).toHaveTextContent("a.txt");
  });

  it("上传悬停期间切会话：await 后丢弃不发送，提示「已切换会话，文件未发送」", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    // 上传响应由用例掌控：先悬停（模拟慢网络），期间切会话，再让 uploadFile 落定
    let resolveUpload!: (r: Response) => void;
    const pending = new Promise<Response>((res) => {
      resolveUpload = res;
    });
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url === "/api/files") return pending;
      if (/\/(messages|reads|members)$/.test(url)) return Promise.resolve(jsonRes([]));
      if (url === "/api/e2e/keys") return Promise.resolve(jsonRes({}));

      return Promise.resolve(jsonRes({ error: "not found" }, 404));
    });

    render(<ChatPage />);
    await act(async () => {});

    captureFilePicker().pick(undefined, new File(["ab"], "a.txt", { type: "text/plain" }));
    expect(pendingFiles()).toHaveTextContent("a.txt");
    clickSend(); // d.142 E1：点发送才开始上传，慢网络悬停出现在上传阶段
    act(() => {
      useUiStore.setState({ activeConversationId: "c2" }); // await 未返回前已切会话
    });

    await act(async () => {
      resolveUpload(
        jsonRes(
          {
            id: "f1",
            owner: "alice",
            name: "a.txt",
            mime: "text/plain",
            size: 2,
            updatedAt: "2026-10-17T00:00:00.000Z",
          },
          201,
        ),
      );
      await new Promise((r) => setTimeout(r, 0)); // 冲刷 uploadFile → sendFile 收尾
    });

    // 旧闭包的 convId/handle 都过期：不得把附件发进 B 会话
    expect(send).not.toHaveBeenCalledWith(expect.objectContaining({ type: "send_message" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("已切换会话，文件未发送");
    // 切会话已清空列表，失败回写也不该把 c1 的附件塞进 c2 的输入区
    expect(screen.queryByRole("list", { name: "待发附件" })).not.toBeInTheDocument();
  });

  it("消费 pendingAttachment：切到目标会话后经 WS 发送 file 消息", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    mockMessagesFetch([]);
    render(<ChatPage />); // 挂在 c1（beforeEach 口径）
    await act(async () => {});

    // 槽指向 c2：本会话（c1）不发、槽保留
    const file = { id: "f-share", name: "共享.md", mime: "text/markdown", size: 3 };
    act(() => {
      useUiStore.setState({ pendingAttachment: { conversationId: "c2", file } });
    });
    expect(send).not.toHaveBeenCalledWith(expect.objectContaining({ type: "send_message" }));
    expect(useUiStore.getState().pendingAttachment).toEqual({ conversationId: "c2", file });

    // 切到目标会话 → 消费槽，封 e2e 信封发出（file 进密文，事件 conversationId=target）
    act(() => {
      useUiStore.setState({ activeConversationId: "c2" });
    });
    const plain = await lastSealed(send);
    expect(plain).toMatchObject({ kind: "file", file });
    // 规格 §2.4 文件边界：右栏 FileTree 的上传与投递保持明文——不带 key、不走附件加密
    expect((plain.file as { key?: string }).key).toBeUndefined();
    const ev = send.mock.calls.at(-1)![0] as Record<string, unknown>;
    expect(ev.conversationId).toBe("c2");
    expect(useUiStore.getState().pendingAttachment).toBeNull();
  });

  it("pendingAttachment 目标不是本会话时不发送", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    mockMessagesFetch([]);

    render(<ChatPage />);
    await act(async () => {});

    const file = { id: "f-other", name: "别会话.txt", mime: "text/plain", size: 1 };
    act(() => {
      useUiStore.setState({ pendingAttachment: { conversationId: "c-other", file } });
    });
    expect(send).not.toHaveBeenCalledWith(expect.objectContaining({ type: "send_message" }));
    expect(useUiStore.getState().pendingAttachment).toEqual({
      conversationId: "c-other",
      file,
    }); // 槽保留，等目标会话激活时再消费
  });

  // —— 二期 IM Task 4：消息转发 ——


  // —— 二期 IM Task 5：语音消息（录音 → 上传 → audio 气泡） ——

  /**
   * MediaRecorder + getUserMedia 桩（jsdom 均不实现）：实例表供 start/state 断言，
   * track.stop 句柄供「停录必停轨」断言；restore 摘掉 stubGlobal 与 navigator 覆盖
   * （navigator.mediaDevices 是文件级单例，不恢复会跨用例泄漏）。
   * defer：getUserMedia 挂起不 resolve，由 resolveMedia() 手动放行——覆盖「授权等待期」竞态。
   */
  function installFakeMedia(opts: { deny?: boolean; defer?: boolean } = {}) {
    const instances: FakeMediaRecorder[] = [];
    class FakeMediaRecorder {
      state: "inactive" | "recording" = "inactive";
      mimeType = "audio/webm";
      ondataavailable?: (e: { data: Blob }) => void;
      onstop?: () => void;
      constructor() {
        instances.push(this);
      }
      start() {
        this.state = "recording";
      }
      stop() {
        this.state = "inactive";
        this.ondataavailable?.({ data: new Blob(["audio-bytes"], { type: "audio/webm" }) });
        this.onstop?.(); // 浏览器里异步到事件循环；mock 同步触发收尾（onstop 内是幂等收口）
      }
    }
    const trackStop = vi.fn();
    let resolveMedia: (() => void) | null = null;
    const orig = Object.getOwnPropertyDescriptor(navigator, "mediaDevices");
    const getUserMedia = vi.fn((): Promise<{ getTracks: () => { stop: () => void }[] }> => {
      if (opts.deny) return Promise.reject(new Error("denied"));
      const stream = { getTracks: () => [{ stop: trackStop }] };
      if (opts.defer) return new Promise((res) => {
        resolveMedia = () => res(stream);
      });
      return Promise.resolve(stream);
    });
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia },
    });
    vi.stubGlobal("MediaRecorder", FakeMediaRecorder);
    return {
      instances,
      trackStop,
      getUserMedia,
      resolveMedia: () => resolveMedia?.(),
      restore() {
        vi.unstubAllGlobals();
        if (orig) Object.defineProperty(navigator, "mediaDevices", orig);
        else Reflect.deleteProperty(navigator, "mediaDevices");
      },
    };
  }

  it("「更多操作」→ 语音输入：弹双选项浮层", async () => {
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});

    expect(screen.queryByText("语音消息（录音）")).not.toBeInTheDocument(); // 未点开不出浮层
    openVoiceChoices();
    expect(await screen.findByText("语音输入（转文字）")).toBeInTheDocument();
    expect(await screen.findByText("语音消息（录音）")).toBeInTheDocument();
  });

  it("语音识别中在输入框上方显示「识别中…」与停止按钮，点停止后消失", async () => {
    mockMessagesFetch([]);
    class FakeSR {
      lang = "";
      interimResults = false;
      continuous = false;
      onresult?: () => void;
      onend?: () => void;
      onerror?: () => void;
      start = vi.fn();
      // 真实识别器 stop 后异步收尾并触发 onend；ChatPage 的 listening 复位依赖它
      stop = () => {
        this.onend?.();
      };
    }
    (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition = FakeSR;
    try {
      render(<ChatPage />);
      await act(async () => {});

      openVoiceChoices();
      fireEvent.click(screen.getByRole("menuitem", { name: "语音输入（转文字）" }));
      // 独立 mic 按钮删除后，识别态落在这条 status 行上
      expect(screen.getByRole("status")).toHaveTextContent("识别中…说完会自动填进输入框");
      fireEvent.click(screen.getByRole("button", { name: "停止语音输入" }));
      await act(async () => {});
      expect(screen.queryByText("识别中…说完会自动填进输入框")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "停止语音输入" })).not.toBeInTheDocument();
    } finally {
      delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
    }
  });

  it("无 MediaRecorder 时语音消息选项禁用并给提示，转文字入口不受影响", async () => {
    vi.stubGlobal("MediaRecorder", undefined); // 锁死「无该 API」环境（不依赖 jsdom 版本是否自带）
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});

    openVoiceChoices();
    expect(screen.getByRole("menuitem", { name: "语音消息（录音）" })).toBeDisabled();
    expect(screen.getByText("当前环境不支持录音")).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "语音输入（转文字）" })).toBeEnabled();
  });

  it("录音流程：开始→停止→上传→发送 file 消息", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    const fetchSpy = mockUploadFetch({
      id: "f-a",
      owner: "alice",
      name: "语音.webm",
      mime: "audio/webm",
      size: 11,
      updatedAt: "2026-10-17T00:00:00.000Z",
    });
    const media = installFakeMedia();
    // 发送判定按 Date.now 差值（<1s 拒发）：用 now 桩把「录了 2 秒」钉成确定值
    let now = 1_700_000_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    try {
      render(<ChatPage />);
      await act(async () => {});

      openVoiceChoices();
      fireEvent.click(screen.getByRole("menuitem", { name: "语音消息（录音）" }));
      await act(async () => {}); // getUserMedia → MediaRecorder.start 落定
      expect(screen.getByRole("status")).toHaveTextContent("录音中…（最长 60 秒）");
      expect(screen.getByLabelText("停止录音")).toBeInTheDocument();
      expect(screen.getByLabelText("取消录音")).toBeInTheDocument();
      expect(media.instances).toHaveLength(1);
      expect(media.instances[0].state).toBe("recording");

      now += 2000; // 录满 2 秒（越过 <1s 拒发线）
      fireEvent.click(screen.getByLabelText("停止录音"));
      // d.142 E1：停录只把音频放进待发列表，点发送才上传（录音不再停录即发）
      await waitFor(() => expect(pendingFiles()).toHaveTextContent("语音-"));
      clickSend();
      // 上传链含 FileReader 宏任务（jsdom setImmediate 两跳）：单次 act 冲不干净，waitFor 到 send 落定
      const plain = await lastSealed(send);
      // payload 保留录音原名/原 mime（AudioBubble 按 audio/* 路由），key 随密文；
      // 服务端存的则是 .enc 名 + octet-stream 密文（见下方 body 断言）
      expect(plain).toEqual({
        kind: "file",
        text: "",
        file: {
          id: "f-a",
          name: expect.stringMatching(/^语音-\d{6}\.webm$/),
          mime: "audio/webm",
          size: 11, // fake 录音字节（"audio-bytes"）
          key: expect.any(String),
        },
      });
      expect(fromB64((plain.file as { key: string }).key)).toHaveLength(32);
      const post = fetchSpy.mock.calls.find(
        (c) => String(c[0]) === "/api/files" && c[1]?.method === "POST",
      );
      expect(post).toBeDefined();
      const body = JSON.parse(String((post![1] as RequestInit).body)) as {
        name: string;
        mime: string;
      };
      expect(body.mime).toBe("application/octet-stream"); // 语音同样密文上传，不落 audio/webm
      expect(body.name).toMatch(/^\.enc语音-\d{6}\.webm$/); // .enc 前缀 + 原文件名
      expect(screen.queryByRole("status")).not.toBeInTheDocument(); // 录音态退出、无错误提示
      expect(media.trackStop).toHaveBeenCalledTimes(1); // 停录必停麦克风轨
    } finally {
      media.restore();
    }
  });

  it("录音 <1s 停止拒发：不上传不发送，提示录音太短", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    const fetchSpy = mockUploadFetch();
    const media = installFakeMedia();
    try {
      render(<ChatPage />);
      await act(async () => {});

      openVoiceChoices();
      fireEvent.click(screen.getByRole("menuitem", { name: "语音消息（录音）" }));
      await act(async () => {});
      fireEvent.click(screen.getByLabelText("停止录音")); // 开始后立即停：真实时差远小于 1s
      await act(async () => {});

      expect(screen.getByRole("alert")).toHaveTextContent("录音太短，未发送");
      expect(send).not.toHaveBeenCalledWith(expect.objectContaining({ type: "send_message" }));
      expect(fetchSpy.mock.calls.some((c) => String(c[0]) === "/api/files")).toBe(false);
      expect(media.trackStop).toHaveBeenCalledTimes(1); // 拒发也停轨
      expect(screen.queryByText(/录音中/)).not.toBeInTheDocument();
    } finally {
      media.restore();
    }
  });

  it("取消录音：停录停轨、不上传不发送、静默退出录音态", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    const fetchSpy = mockUploadFetch();
    const media = installFakeMedia();
    try {
      render(<ChatPage />);
      await act(async () => {});

      openVoiceChoices();
      fireEvent.click(screen.getByRole("menuitem", { name: "语音消息（录音）" }));
      await act(async () => {});
      expect(screen.getByRole("status")).toHaveTextContent("录音中");

      fireEvent.click(screen.getByLabelText("取消录音"));
      await act(async () => {});

      expect(screen.queryByText(/录音中/)).not.toBeInTheDocument();
      expect(screen.queryByRole("status")).not.toBeInTheDocument(); // 取消是静默的（不弹提示行）
      expect(send).not.toHaveBeenCalledWith(expect.objectContaining({ type: "send_message" }));
      expect(fetchSpy.mock.calls.some((c) => String(c[0]) === "/api/files")).toBe(false);
      expect(media.instances[0].state).toBe("inactive");
      expect(media.trackStop).toHaveBeenCalledTimes(1);
    } finally {
      media.restore();
    }
  });

  it("录音达 60 秒上限自动停止并按正常路径发送", async () => {
    vi.useFakeTimers();
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    mockUploadFetch({
      id: "f-b",
      owner: "alice",
      name: "语音.webm",
      mime: "audio/webm",
      size: 11,
      updatedAt: "2026-10-17T00:00:00.000Z",
    });
    const media = installFakeMedia();
    let now = 1_700_000_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    try {
      render(<ChatPage />);
      await act(async () => {});

      openVoiceChoices();
      fireEvent.click(screen.getByRole("menuitem", { name: "语音消息（录音）" }));
      await act(async () => {});
      expect(screen.getByRole("status")).toHaveTextContent("录音中");

      act(() => {
        now += 60_000;
        vi.advanceTimersByTime(60_000); // 60s 上限到点 → 自动 stop
      });
      // 上传链的 file.arrayBuffer() 走 jsdom FileReader 的两跳 setImmediate（被假时钟接管）：
      // 有界推进 10ms 冲刷这两跳 + 其后的微任务，否则 send 永远到不了（假 setImmediate 不会被 await act 冲掉）。
      // d.38 起 ChatPage 常驻 1s 的 typing 过期 interval，runAllTimersAsync 会把它当成永不收敛的
      // 循环（10000 次后中止）——故不用 runAllTimers，改用有界推进。
      // crypto.subtle 走 I/O 阶段（非微任务），假时钟下不自动完成 → 切回真时钟让 WebCrypto 落地
      await act(async () => {
        await vi.advanceTimersByTimeAsync(10);
      });
      vi.useRealTimers();
      await act(async () => {});
      // d.142 E1：60s 自动停录后同样先进待发列表，按发送才上传（不再自动发出）
      expect(pendingFiles()).toHaveTextContent("语音-");
      clickSend();

      const ev = await waitFor(() => {
        const found = send.mock.calls
          .map((c) => c[0] as Record<string, unknown>)
          .find((e) => e.type === "send_message");
        expect(found).toBeDefined();
        return found!;
      });
      expect(ev!.enc).toBe("e2e"); // 有界推进 + 切回真时钟后封发链已冲刷
      expect(decodePlain(ev!.cipher as string)).toMatchObject({
        kind: "file",
        file: {
          id: "f-b",
          name: expect.stringMatching(/^语音-\d{6}\.webm$/),
          mime: "audio/webm",
          size: 11,
          key: expect.any(String),
        },
      });
      expect(screen.queryByRole("status")).not.toBeInTheDocument(); // 录音态已退出
      expect(media.trackStop).toHaveBeenCalledTimes(1);
      expect(media.instances[0].state).toBe("inactive");
    } finally {
      media.restore();
      vi.useRealTimers();
    }
  });

  it("录音中切会话：中止录音（停轨、放弃发送）并退出录音态", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    const fetchSpy = mockUploadFetch();
    const media = installFakeMedia();
    try {
      render(<ChatPage />);
      await act(async () => {});

      openVoiceChoices();
      fireEvent.click(screen.getByRole("menuitem", { name: "语音消息（录音）" }));
      await act(async () => {});
      expect(screen.getByRole("status")).toHaveTextContent("录音中");

      act(() => {
        useUiStore.setState({ activeConversationId: "c2" });
      });
      expect(media.instances[0].state).toBe("inactive"); // 旧会话录音已停
      expect(media.trackStop).toHaveBeenCalledTimes(1);
      expect(screen.queryByText(/录音中/)).not.toBeInTheDocument();
      // 「放弃发送不落提示」：按错误提示位断言（role=status 现在也被骨架/流式气泡使用）
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      await act(async () => {});
      expect(send).not.toHaveBeenCalledWith(expect.objectContaining({ type: "send_message" }));
      expect(fetchSpy.mock.calls.some((c) => String(c[0]) === "/api/files")).toBe(false);
    } finally {
      media.restore();
    }
  });

  it("有 MediaRecorder 但麦克风不可用（getUserMedia 失败）：提示无法访问麦克风", async () => {
    const media = installFakeMedia({ deny: true });
    try {
      mockMessagesFetch([]);
      render(<ChatPage />);
      await act(async () => {});

      openVoiceChoices();
      fireEvent.click(screen.getByRole("menuitem", { name: "语音消息（录音）" }));
      await act(async () => {});

      expect(screen.getByRole("alert")).toHaveTextContent("无法访问麦克风");
      expect(screen.queryByText(/录音中/)).not.toBeInTheDocument();
      expect(media.instances).toHaveLength(0); // 未创建 recorder，也无需停轨
    } finally {
      media.restore();
    }
  });

  it("授权挂起期间切会话：resolve 后不启动录音、tracks 被 stop、无上传（授权等待期竞态）", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    const fetchSpy = mockUploadFetch();
    const media = installFakeMedia({ defer: true }); // getUserMedia 挂起，等 resolveMedia 手动放行
    try {
      render(<ChatPage />);
      await act(async () => {});

      openVoiceChoices();
      fireEvent.click(screen.getByRole("menuitem", { name: "语音消息（录音）" }));
      await act(async () => {}); // 停在 await getUserMedia（授权弹窗未决）
      expect(media.instances).toHaveLength(0); // 尚未创建 recorder
      expect(screen.queryByText(/录音中/)).not.toBeInTheDocument(); // 也未进录音态 UI

      act(() => {
        useUiStore.setState({ activeConversationId: "c2" }); // 授权等待期切会话
      });
      await act(async () => {
        media.resolveMedia(); // 此刻才授权 resolve
      });

      expect(media.instances).toHaveLength(0); // 已取消：不得创建 recorder、不得启动录音
      expect(media.trackStop).toHaveBeenCalledTimes(1); // 半途拿到的麦克风轨必须停
      expect(screen.queryByText(/录音中/)).not.toBeInTheDocument(); // 新会话不冒出录音态
      expect(screen.queryByRole("status")).not.toBeInTheDocument(); // 静默放弃，不落提示
      await act(async () => {});
      expect(send).not.toHaveBeenCalledWith(expect.objectContaining({ type: "send_message" }));
      expect(fetchSpy.mock.calls.some((c) => String(c[0]) === "/api/files")).toBe(false); // 未上传
    } finally {
      media.restore();
    }
  });

  it("授权挂起期间再次触发录音：第二次立即返回、不并行开两条、首个取消链仍完整", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    const fetchSpy = mockUploadFetch();
    const media = installFakeMedia({ defer: true });
    try {
      render(<ChatPage />);
      await act(async () => {});

      openVoiceChoices();
      fireEvent.click(screen.getByRole("menuitem", { name: "语音消息（录音）" }));
      await act(async () => {}); // 停在 await getUserMedia（授权弹窗挂起，录音态仍为 false）
      expect(screen.queryByText(/录音中/)).not.toBeInTheDocument(); // 危险窗口：浮层未禁用

      // 授权挂起期再开浮层点「录音」：第二次必须原地返回（连 getUserMedia 都不该调）
      openVoiceChoices();
      fireEvent.click(screen.getByRole("menuitem", { name: "语音消息（录音）" }));
      await act(async () => {});
      expect(media.getUserMedia).toHaveBeenCalledTimes(1); // 第二次被 pending 位挡在门外

      await act(async () => {
        media.resolveMedia(); // 首个授权放行
      });
      expect(media.instances).toHaveLength(1); // 仍是唯一 recorder（未并行开第二条）

      act(() => {
        useUiStore.setState({ activeConversationId: "c2" }); // 首实例 cancel 链必须仍完整
      });
      expect(media.instances[0].state).toBe("inactive");
      expect(media.trackStop).toHaveBeenCalledTimes(1); // 麦克风轨被停（无「录音中」泄漏）
      expect(screen.queryByText(/录音中/)).not.toBeInTheDocument();
      await act(async () => {});
      expect(send).not.toHaveBeenCalledWith(expect.objectContaining({ type: "send_message" }));
      expect(fetchSpy.mock.calls.some((c) => String(c[0]) === "/api/files")).toBe(false);
    } finally {
      media.restore();
    }
  });

  it("有 MediaRecorder 但缺 mediaDevices.getUserMedia：录音选项照样禁用（特性检测双条件）", async () => {
    vi.stubGlobal("MediaRecorder", class {} as unknown as typeof MediaRecorder); // 有构造器
    const orig = Object.getOwnPropertyDescriptor(navigator, "mediaDevices");
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: undefined });
    try {
      mockMessagesFetch([]);
      render(<ChatPage />);
      await act(async () => {});

      openVoiceChoices();
      expect(screen.getByRole("menuitem", { name: "语音消息（录音）" })).toBeDisabled();
      expect(screen.getByText("当前环境不支持录音")).toBeInTheDocument();
    } finally {
      if (orig) Object.defineProperty(navigator, "mediaDevices", orig);
      else Reflect.deleteProperty(navigator, "mediaDevices");
      vi.unstubAllGlobals();
    }
  });


  it("音频消息气泡渲染 audio 元素：鉴权 blob src、不出文件卡、卸载 revoke", async () => {
    const m: Message = {
      ...msg("m1", "", "2026-10-14T01:00:00.000Z"),
      payload: { text: "", file: { id: "f-a", name: "语音.webm", mime: "audio/webm", size: 11 } },
    };
    mockMessagesFetch([m]);

    const view = render(<ChatPage />);
    const audio = (await screen.findByTestId("audio-bubble")) as HTMLAudioElement;
    expect(audio.tagName).toBe("AUDIO");
    // UPG-CHAT-DESIGN-010：不再露原生 controls，音频元素退到 sr-only 只当播放器锚点，
    // 可见的是自绘播放条（播放键 + 进度 + 时长）。
    expect(audio).not.toHaveAttribute("controls");
    expect(audio).toHaveClass("sr-only");
    expect(audio).toHaveAttribute("aria-label", "语音消息"); // 无障碍可访问名
    expect(audio).toHaveAttribute("src", "blob:mock-1"); // fetchFileBlobUrl 取到的鉴权 objectURL
    expect(screen.getByRole("button", { name: "播放语音" })).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "语音播放进度" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /语音\.webm/ })).not.toBeInTheDocument(); // 非通用文件卡

    view.unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:mock-1"); // 同附件的卸载即销
  });

  // —— 二期 IM Task 6：表情回应 UI ——


  // —— 二期 IM Task 7：重连补已读 · 群头像 · 定时清扫 ——


  it("定时清扫：15s 后过期他机流变 error 行（阈值内不动）", async () => {
    vi.useFakeTimers();
    vi.mocked(connectWs).mockReturnValue({ send: vi.fn(), close: vi.fn() } satisfies WsHandle);
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {}); // 挂载 effects 落定（含 I1 孤儿清扫，避免误清注入项）

    // 挂载后注入一条 lastAt=0（远古）的他机流，绕开挂载清扫
    act(() => {
      useChatStore.setState({
        streaming: {
          s1: {
            conversationId: "c1",
            agentId: "system-assistant",
            text: "半句",
            status: "streaming",
            lastAt: 0,
          },
        },
      });
    });
    expect(screen.getByText(/半句/)).toBeInTheDocument();
    expect(useChatStore.getState().streaming["s1"].status).toBe("streaming");

    act(() => {
      vi.advanceTimersByTime(15_000); // 清扫 interval 到点
    });

    expect(useChatStore.getState().streaming["s1"].status).toBe("error");
    expect(screen.getByText("长时间无响应，生成可能已中断")).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("watchdog 门控：仅 error 残留（无 streaming 项）不挂 interval，出现 streaming 项才挂", async () => {
    vi.useFakeTimers();
    const sweep = vi.spyOn(useChatStore.getState(), "sweepStaleStreams");
    vi.mocked(connectWs).mockReturnValue({ send: vi.fn(), close: vi.fn() } satisfies WsHandle);
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});

    // 纯 error 残留（本机流 error 行保留、无任何 streaming 项）：门为假 → 不得挂表
    act(() => {
      useChatStore.setState({
        streaming: {
          err: {
            conversationId: "c1",
            agentId: "system-assistant",
            text: "半",
            status: "error",
            errorMessage: "旧原因",
            lastAt: 0,
          },
        },
      });
    });
    act(() => {
      vi.advanceTimersByTime(30_000);
    });
    expect(sweep).not.toHaveBeenCalled(); // 无 streaming 项 → 不起表（不空转、不重复误报）

    // 补一条 streaming 项 → 起表并到点清扫
    act(() => {
      useChatStore.setState({
        streaming: {
          err: {
            conversationId: "c1",
            agentId: "system-assistant",
            text: "半",
            status: "error",
            errorMessage: "旧原因",
            lastAt: 0,
          },
          live: {
            conversationId: "c1",
            agentId: "system-assistant",
            text: "在飞",
            status: "streaming",
            lastAt: Date.now(),
          },
        },
      });
    });
    act(() => {
      vi.advanceTimersByTime(15_000);
    });
    expect(sweep).toHaveBeenCalled();

    sweep.mockRestore();
    vi.useRealTimers();
  });

  it("他机流 watchdog 误报后收到 chunk 自愈：error 行消失、文本续上", async () => {
    await setupAgentChat();
    // 注入被他机 watchdog 误判为中断的流（error 状态 + 文案）
    act(() => {
      useChatStore.setState({
        streaming: {
          "remote-1": {
            conversationId: "c1",
            agentId: "system-assistant",
            text: "半",
            status: "error",
            errorMessage: "长时间无响应，生成可能已中断",
            lastAt: 0,
          },
        },
      });
    });
    expect(screen.getByText("长时间无响应，生成可能已中断")).toBeInTheDocument();

    // 下个 chunk 到达 → 回到 streaming 并清 errorMessage（自愈）
    act(() => {
      lastHandlers().onEvent({
        type: "agent_chunk",
        conversationId: "c1",
        agentId: "system-assistant",
        streamId: "remote-1",
        text: "续",
      });
    });
    expect(useChatStore.getState().streaming["remote-1"].status).toBe("streaming");
    expect(useChatStore.getState().streaming["remote-1"].errorMessage).toBeUndefined();
    expect(screen.queryByText("长时间无响应，生成可能已中断")).not.toBeInTheDocument();
    expect(screen.getByText(/半续/)).toBeInTheDocument();
  });

  // —— 智能体记忆 + 技能池接线（Task 5）：只验证接线本身，不重复记忆/技能内部逻辑 ——


  it("记忆/技能异常静默降级：系统提示词仍是原提示词，发送与流式渲染不受影响", async () => {
    const send = await setupAgentChat();
    bindAssistant();
    // 记忆读设置即抛错（模拟 localStorage 损坏/隐私模式）：注入与写入都必须被吞掉
    vi.spyOn(memoryStore, "getSettings").mockImplementation(() => {
      throw new Error("storage boom");
    });

    let seen: Parameters<typeof streamChat>[1] | undefined;
    vi.mocked(streamChat).mockImplementation(async (_profile, messages, o) => {
      seen = messages;
      o.onDelta("你");
      o.onDelta("好");
      return "你好";
    });

    await pickAndSend("@和小鸣 打个招呼");
    // E2E 合入后发送与三事件上行都要先封信封（异步 sealAndSend → sealMessage），
    // 故先冲刷一次微任务队列再断言（本文件既有风格）
    await act(async () => {});

    expect(send).toHaveBeenCalledWith(expect.objectContaining({ type: "send_message" })); // 消息照发
    await waitFor(() => expect(seen).toBeDefined());
    // 记忆层抛错只丢记忆段；运行环境段（d.154）不依赖记忆，仍应注入，原提示词排最前。
    expect(seen![0].role).toBe("system");
    expect(seen![0].content.startsWith("你是和小鸣")).toBe(true);
    expect(seen![0].content).not.toContain("长期记忆");
    // finish 同走信封（帧上 text 置空），故按信封内明文断言「回复全文已上行」
    await waitFor(() => expect(sealedOf(send, "agent_finish")).toHaveLength(1));
    expect(sealedOf(send, "agent_finish")[0].plain).toMatchObject({ kind: "text", text: "你好" });
    await waitFor(() => expect(screen.getByText(/你好/)).toBeInTheDocument()); // 打字机正常
    expect(send).not.toHaveBeenCalledWith(expect.objectContaining({ type: "agent_error" })); // 写入异常不上行
  });

  // —— 上下文预算接线（Task B）：只验证接线本身，不重复 agentContext 内部逻辑 ——

  /** 本机上下文设置（@ 触发链路读 `heming.context.v1`）：缺省关 LLM 摘要 → 零额外请求的确定性摘要。 */
  function setContextSettings(patch: Partial<ContextSettings>) {
    localStorage.setItem(
      CONTEXT_KEYS.settings,
      JSON.stringify({
        enabled: true,
        budgetTokens: 6000,
        keepRecentTurns: 8,
        llmSummary: false,
        ...patch,
      }),
    );
    localStorage.removeItem(CONTEXT_KEYS.summaries);
  }

  /** 长历史群会话底座（count 条「历史N」+ 已绑定「和小鸣」），返回 ws send。 */
  async function setupLongHistoryChat(count = 6) {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
        const history = Array.from({ length: count }, (_, i) =>
      msg(`m${i + 1}`, `历史${i + 1}`, `2026-10-14T01:00:${String(i).padStart(2, "0")}.000Z`),
    );
    mockMessagesFetch(history);
    render(<ChatPage />);
    await act(async () => {});
    bindAssistant();
    return send;
  }

  /** 某类上行事件（断言「只发一次」「完全没有」）。 */
  const framesOf = (send: ReturnType<typeof vi.fn>, type: string) =>
    send.mock.calls.map((c) => c[0]).filter((e) => e.type === type);

  it("设置里残留的手填预算与轮数不再生效：按 DSH 规则（窗口未知 → 6000 / 8 轮）", async () => {
    await setupLongHistoryChat(6);
    // d.351：预算/轮数已从设置里删掉；旧存档里还写着 2 轮与 4000 token，也必须被忽略。
    setContextSettings({ keepRecentTurns: 2, budgetTokens: 4000, autoBudget: false });

    let seen: Parameters<typeof streamChat>[1] | undefined;
    vi.mocked(streamChat).mockImplementation(async (_profile, messages) => {
      seen = messages;
      return "";
    });

    await pickAndSend("@和小鸣 查下上下文");
    await waitFor(() => expect(seen).toBeDefined());

    expect(streamChat).toHaveBeenCalledTimes(1); // 确定性摘要不发额外请求
    // 合并后的 system + 6 条历史 + 本条 user：短历史没超阈值，一条都不压
    expect(seen).toHaveLength(8);
    expect(seen![0].role).toBe("system");
    expect(seen![0].content).toContain("你是和小鸣");
    expect(seen![0].content).not.toContain("【早期对话摘要】");
    expect(seen!.map((r) => r.content)).toContain("历史1");
  });

  it("d.187 上下文用量：短对话安静不渲染", async () => {
    await setupLongHistoryChat(4);
    expect(screen.queryByLabelText("上下文用量")).toBeNull();
  });

  it("d.187 上下文用量：历史吃满三成预算后显示估算", async () => {
    // 12 条各 2400 个汉字的早期消息（≈ 28.8K tokens，默认自动档预算 38.4K）
    const history = Array.from({ length: 12 }, (_, i) =>
      msg(
        `long-${i + 1}`,
        "上下文测试".repeat(480),
        `2026-10-14T02:00:${String(i).padStart(2, "0")}.000Z`,
      ),
    );
    mockMessagesFetch(history);
    render(<ChatPage />);
    await act(async () => {});
    bindAssistant();

    const meter = await screen.findByLabelText("上下文用量");
    expect(meter).toHaveTextContent("上下文 ≈");
    expect(meter).toHaveTextContent("%");
  });

  it("d.160 自动档：默认设置下历史预算按模型窗口分配，短历史不会被提前压缩", async () => {
    await setupLongHistoryChat(6);
    // 不设置任何预算项 = 默认自动档（autoBudget: true）

    let seen: Parameters<typeof streamChat>[1] | undefined;
    vi.mocked(streamChat).mockImplementation(async (_profile, messages) => {
      seen = messages;
      return "";
    });

    await pickAndSend("@和小鸣 查下上下文");
    await waitFor(() => expect(seen).toBeDefined());

    // 1 条合并后的 system + 6 条历史 + 本条 user；一条都没被压进摘要
    expect(seen).toHaveLength(8);
    expect(seen![0].role).toBe("system");
    expect(seen![0].content).toContain("你是和小鸣");
    expect(seen![0].content).not.toContain("【早期对话摘要】");
    expect(seen!.map((row) => row.content)).toContain("历史1");
  });

  it("LLM 摘要：历史超出 DSH 阈值时，用该 agent 绑定的 profile 调 streamChat（提示词为摘要骨架），结果作背景段且不上行", async () => {
    // d.351：预算不可手调之后，要靠「历史真的超过阈值」触发摘要。
    // 8 条各 1000 个汉字（≈1000 token）远超 6000 的阈值，早期的必然进 older。
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    const filler = "上下文测试".repeat(200);
    const longHistory = Array.from({ length: 8 }, (_, i) =>
      msg(`m${i + 1}`, `历史${i + 1} ${filler}`, `2026-10-14T01:00:0${i}.000Z`),
    );
    mockMessagesFetch(longHistory);
    render(<ChatPage />);
    await act(async () => {});
    bindAssistant();
    setContextSettings({ llmSummary: true });

    const calls: { profile: LlmProfile; messages: Parameters<typeof streamChat>[1] }[] = [];
    vi.mocked(streamChat).mockImplementation(async (profile, messages, o) => {
      calls.push({ profile, messages });
      if (messages[0].content.includes("压缩成背景摘要")) {
        // 摘要请求（非 event-stream 分支整段返回）：只输出三段骨架
        return "【早期对话摘要】\n意图：模型摘要意图\n结论：模型摘要结论\n待办：（未提及）";
      }
      o.onDelta("好");
      return "好";
    });

    await pickAndSend("@和小鸣 查下上下文");
    await waitFor(() => expect(calls).toHaveLength(2)); // 先摘要、再主请求

    expect(calls[0].profile).toEqual(testProfile); // 摘要走该 agent 绑定的连接（Key 不出设备）
    expect(calls[0].messages[0].content).toContain("压缩成背景摘要");
    expect(calls[0].messages[1].content).toContain("用户：");

    const main = calls[1].messages;
    // 摘要段与主提示词合并进同一条 system（供应商对多条 system 兼容性差）
    expect(main.filter((row) => row.role === "system")).toHaveLength(1);
    expect(main[0].content).toContain("你是和小鸣");
    expect(main[0].content).toContain("【早期对话摘要】");
    expect(main[0].content).toContain("意图：模型摘要意图");

    // 摘要不落 WS：chunk / finish 各一次（都是主请求的），也没有错误上行
    await waitFor(() => expect(framesOf(send, "agent_finish")).toHaveLength(1));
    expect(framesOf(send, "agent_chunk")).toHaveLength(1);
    expect(framesOf(send, "agent_error")).toHaveLength(0);
  });

  it("溢出重试接线：首次 400 上下文超限 → 用收紧后的设置重装历史，重试成功只 finish 一次", async () => {
    const send = await setupLongHistoryChat(12);
    setContextSettings({ keepRecentTurns: 8 });

    const seen: Parameters<typeof streamChat>[1][] = [];
    vi.mocked(streamChat).mockImplementation(async (_profile, messages, o) => {
      seen.push(messages);
      if (seen.length === 1) {
        o.onDelta("半"); // 首次尝试的部分文本（已上行）
        throw new Error("provider_error: HTTP 400 maximum context length exceeded");
      }
      o.onDelta("好");
      return "好";
    });

    await pickAndSend("@和小鸣 查下上下文");

    await waitFor(() => expect(framesOf(send, "agent_finish")).toHaveLength(1));
    expect(seen).toHaveLength(2);
    // 首次：保留 8 轮（合并后的 system + 近 8 轮 + 本条 user 轮）
    expect(seen[0]).toHaveLength(10);
    // 重试：aggressive=1 收紧（预算减半、保留轮数 8→4），system 重新前置且已合并
    expect(seen[1]).toHaveLength(6);
    expect(seen[1].filter((row) => row.role === "system")).toHaveLength(1);
    expect(seen[1][0].content).toContain("你是和小鸣");
    expect(strictUser(seen[1])).toEqual({ role: "user", content: "@和小鸣 查下上下文" });
    // 重试期间不重复上行 chunk；finish 只发一次且是重试成功的全文（无首次尝试的「半」）。
    // E2E 合入后 chunk/finish 帧是信封（帧上 text 置空、正文进 cipher），故帧数查形状、
    // 正文按「被封的明文」断言意图（sealMessage 桩的入参即明文）。
    const sealedTexts = (kind: string) =>
      vi
        .mocked(sealMessage)
        .mock.calls.map((c) => c[1] as { kind?: string; text?: string })
        .filter((p) => p.kind === kind)
        .map((p) => p.text);
    // 工具轮下首次尝试的文字**不上行**（它是「我这就去查」这类中间话术的候选，
    // 失败了也未必是答案）。重试成功后 finish 全文是干净的「好」，
    // 用户不会先看到半截话再被覆盖——这比无工具路径更干净。
    // d.362 起工具轮正文也边到边上行：首次尝试的「半」用户看到过，就留在流里；
    // 重试成功后 finish 的全文是重试那次的累积（不含上一次的「半」），气泡以 finish 为准。
    expect(framesOf(send, "agent_chunk")).toHaveLength(1);
    expect(sealedTexts("chunk")).toEqual(["半"]);
    expect(framesOf(send, "agent_finish")).toHaveLength(1); // finish 只发一次
    expect(sealedTexts("text")).toEqual(["@和小鸣 查下上下文", "好"]); // 本条 user 轮 + 重试成功全文
    expect(framesOf(send, "agent_error")).toHaveLength(0);
  });

  // —— E2E Task 4：无 subtle 拦截 / 公钥上云 / 无法解密占位 ——

  it("无 subtle：输入区常驻横幅 + 文本/附件发送拦截（不发不降级，草稿保留）", async () => {
    vi.mocked(hasSubtle).mockReturnValue(false);
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    const fetchSpy = mockMessagesFetch([]);

    render(<ChatPage />);
    await act(async () => {});

    // 常驻横幅（硬验收⑤ / 设计 §2.1）
    expect(screen.getByRole("alert")).toHaveTextContent(
      "当前环境无法加密消息，请在桌面端打开，或使用以 https 开头的网址访问",
    );

    // 文本发送拦截：不发帧、草稿保留；不再叠第二条同文案提示（横幅已是 role=alert）
    const input = screen.getByPlaceholderText("输入消息…");
    fireEvent.change(input, { target: { value: "偷偷发" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
    expect(send).not.toHaveBeenCalledWith(expect.objectContaining({ type: "send_message" }));
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(input).toHaveValue("偷偷发");

    // 附件发送拦截：上传前即拦（不 POST /api/files、不发帧）
    captureFilePicker().pick(undefined, new File(["ab"], "a.txt", { type: "text/plain" }));
    await act(async () => {});
    expect(
      fetchSpy.mock.calls.some((c) => String(c[0]) === "/api/files" && c[1]?.method === "POST"),
    ).toBe(false);
    expect(send).not.toHaveBeenCalledWith(expect.objectContaining({ type: "send_message" }));
  });

  it("挂载即上云身份公钥 PUT /api/e2e/keys（硬验收①：对端 fetchPeerKeys 依赖）", async () => {
    const fetchSpy = mockMessagesFetch([]);
    render(<ChatPage />);
    await waitFor(() =>
      expect(
        fetchSpy.mock.calls.some(
          (c) => String(c[0]) === "/api/e2e/keys" && (c[1] as RequestInit | undefined)?.method === "PUT",
        ),
      ).toBe(true),
    );
    // 公钥体 = exportOwnDeviceKeys 形状（双公钥 + 签名预键）
    const put = fetchSpy.mock.calls.find(
      (c) => String(c[0]) === "/api/e2e/keys" && (c[1] as RequestInit | undefined)?.method === "PUT",
    )!;
    const body = JSON.parse(String((put[1] as RequestInit).body)) as Record<string, unknown>;
    expect(typeof body.ikEcdh).toBe("string");
    expect(typeof body.ikSign).toBe("string");
    expect(body.spk).toMatchObject({ pub: expect.any(String), sig: expect.any(String) });
    expect(typeof (body.spk as { createdAt: unknown }).createdAt).toBe("number"); // epoch ms 约定
  });

  it("解不开的 e2e 信封渲染「本机解不开」占位并写全可能原因（不吞不崩，pending 等 chaindist）", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    // 无 chaindist 的孤儿信封：真 handler → 缺链 defer → 占位（渲染面断言）
    const sealed: Message = {
      ...msg("e-orphan", "", "2026-10-14T01:00:00.000Z"),
      senderId: "u2",
      enc: "e2e",
      cipher: btoa(JSON.stringify({ v: 1, nonce: "AA==", data: "BB==" })),
      chainKid: "no-such-chain",
      n: 0,
    };
    mockMessagesFetch([sealed]);

    render(<ChatPage />);
    await waitFor(() =>
      expect(screen.getByText(/本机解不开这条消息/)).toBeInTheDocument(),
    );
    // 原因要写全（换设备 / 本机清过缓存 / 生成被中断），不能只留一句「无法解密」
    expect(screen.getByText(/本机缓存被清理/)).toBeInTheDocument();
    expect(screen.getByText(/本机解不开这条消息/).closest("div")?.getAttribute("title")).toMatch(
      /本机缓存被清理过/,
    );
    // 挂起等待 chaindist（硬验收③场景的前半段；重试补齐由 chat store 测试覆盖）
    expect(useChatStore.getState().pendingE2e.c1).toEqual(["e-orphan"]);
  });

  it("fetchHistory：解不开的 e2e 信封不进 LLM 提示词（硬验收⑤），明文照常入 prompt", async () => {
    const send = await setupAgentChat();
    bindAssistant();
    const undecryptable: Message = {
      ...msg("e-x", "", "2026-10-14T01:00:00.000Z"),
      senderId: "u2",
      enc: "e2e",
      cipher: btoa(JSON.stringify({ v: 1, nonce: "AA==", data: "BB==" })),
      chainKid: "no-such-chain",
      n: 0,
    };
    mockMessagesFetch([
      msg("m1", "明文历史", "2026-10-14T00:59:00.000Z"),
      undecryptable, // 缺链信封 → handler defer → 占位（payload 恒空）
    ]);

    await pickAndSend("@和小鸣 看历史");
    await waitFor(() => expect(vi.mocked(streamChat)).toHaveBeenCalled());
    const rows = vi.mocked(streamChat).mock.calls.at(-1)![1];
    const contents = rows.map((r) => String(r.content).replace(/<heming-context-update>[\s\S]*?<\/heming-context-update>/g, "").trim());
    expect(contents).toContain("明文历史");
    expect(contents).toContain("@和小鸣 看历史");
    expect(contents).not.toContain(""); // 占位行（空 content）被过滤，不外发模型供应商
    // 本地渲染面同步出占位（提示词与 UI 两面口径一致）
    expect(screen.getByText(/本机解不开这条消息/)).toBeInTheDocument();
  });

  it("挂载后台自迁移：本会话自己 plain 消息 PUT reencrypt，成功后换 e2e 形态且明文仍可渲染", async () => {
    vi.mocked(connectWs).mockReturnValue({ send: vi.fn(), close: vi.fn() } satisfies WsHandle);
    const mine: Message = {
      ...msg("mig-w", "旧明文待重封", "2026-10-14T01:00:00.000Z"),
      senderId: "u1",
    };
    const fetchSpy = mockMessagesFetch([mine]);

    render(<ChatPage />);
    await waitFor(() =>
      expect(
        fetchSpy.mock.calls.some((c) => String(c[0]).includes("/api/messages/mig-w/reencrypt")),
      ).toBe(true),
    );
    // 本地替换为 e2e 形态 + 明文回填（plainById/缓存，见 store migrate 实现）
    await waitFor(() =>
      expect(useChatStore.getState().messages.c1?.find((m) => m.id === "mig-w")?.enc).toBe("e2e"),
    );
    expect(screen.getByText("旧明文待重封")).toBeInTheDocument(); // 不退化成占位
    expect(useChatStore.getState().plainById.c1?.["mig-w"]).toMatchObject({ text: "旧明文待重封" });
  });

  it("fix I2：密文 agent_error 回声解不开 → 降级通用文案 + code 保留（原文不显示）", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});

    act(() => {
      lastHandlers().onEvent({
        type: "agent_error",
        conversationId: "c1",
        agentId: "system-assistant",
        streamId: "s-err",
        code: "provider_error",
        message: "",
        cipher: btoa(unescape(encodeURIComponent(JSON.stringify({ kind: "error", text: "供应商把请求片段吐出来了" })))),
        chainKid: "test-kid",
        n: 0,
      });
    });
    // 桩 cipher 非真信封：真 openMessage 走缺链 defer → handler 非 ok → 通用降级文案
    await waitFor(() =>
      expect(screen.getByText("生成出错（内容无法解密）")).toBeInTheDocument(),
    );
    expect(screen.queryByText(/供应商把请求片段吐出来了/)).not.toBeInTheDocument();
    expect(useChatStore.getState().streaming["s-err"]).toMatchObject({
      status: "error",
      errorMessage: "生成出错（内容无法解密）",
    });
  });

  it("硬验收②：他设备的定向 chaindist 经 isForMe 过滤——不入列不占位不报错", async () => {
    vi.mocked(connectWs).mockReturnValue({ send: vi.fn(), close: vi.fn() } satisfies WsHandle);
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});

    // 外层带 ek/to 的定向信封（to 指向他人身份指纹）：isForMe → skip
    const foreign = btoa(
      JSON.stringify({ v: 1, ek: "BBB", ik: "CCC", to: "someone-else-kid", nonce: "AAA", data: "DDD" }),
    );
    act(() => {
      lastHandlers().onEvent({
        type: "message_new",
        message: {
          ...msg("dist-x", "", "2026-10-14T01:00:00.000Z"),
          senderId: "u2",
          enc: "e2e",
          cipher: foreign,
          chainKid: "someone-else-kid",
          n: 0,
        },
      });
    });
    await act(async () => {});
    expect(useChatStore.getState().messages.c1 ?? []).toHaveLength(0); // 不入列
    expect(useChatStore.getState().pendingE2e.c1 ?? []).toHaveLength(0); // 不挂起
    expect(screen.queryByText(/本机解不开这条消息/)).not.toBeInTheDocument(); // 不占位
  });

  it("硬验收③：同一信封 echo 重放——(chainKid,n) 去重经出站箱/缓存补齐，不重复入列", async () => {
    bindAssistant();
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "只出一条" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
    const plain = await lastSealed(send);
    expect(plain).toMatchObject({ kind: "text", text: "只出一条" });
    // 取最后一条 send_message（绑定后有 chunk/finish 回声，末次调用不一定是正文）
    const ev = send.mock.calls
      .map((c) => c[0] as { type?: string; cipher: string; chainKid: string; n: number })
      .filter((e) => e.type === "send_message")
      .at(-1)!;
    const echo = {
      type: "message_new" as const,
      message: {
        ...msg("m-replay", "", "2026-10-14T01:10:00.000Z"),
        senderId: "u1",
        enc: "e2e" as const,
        cipher: ev.cipher,
        chainKid: ev.chainKid,
        n: ev.n,
      },
    };
    act(() => {
      lastHandlers().onEvent(echo);
    });
    await waitFor(() => expect(screen.getByText("只出一条")).toBeInTheDocument());
    act(() => {
      lastHandlers().onEvent(echo); // 服务端重放同一条信封
    });
    await act(async () => {});
    expect(screen.queryAllByText("只出一条")).toHaveLength(1); // 仍只一条气泡
    expect(useChatStore.getState().messages.c1).toHaveLength(1);
  });

  it("自己发送的 e2e 消息：echo 走出站箱自解渲染并落明文缓存（自发消息无 recv 链）", async () => {
    bindAssistant();
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "自发密文" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
    const plain = await lastSealed(send);
    expect(plain).toMatchObject({ kind: "text", text: "自发密文" });
    // 取最后一条 send_message（绑定后有 chunk/finish 回声，末次调用不一定是正文）
    const ev = send.mock.calls
      .map((c) => c[0] as { type?: string; cipher: string; chainKid: string; n: number })
      .filter((e) => e.type === "send_message")
      .at(-1)!;

    // 服务端回声（信封形态）：自己没有 recv 链 → openMessage 必 defer，须由出站箱接住
    act(() => {
      lastHandlers().onEvent({
        type: "message_new",
        message: {
          ...msg("m-mine", "", "2026-10-14T01:10:00.000Z"),
          senderId: "u1",
          enc: "e2e",
          cipher: ev.cipher,
          chainKid: ev.chainKid,
          n: ev.n,
        },
      });
    });
    await waitFor(() => expect(screen.getByText("自发密文")).toBeInTheDocument());
    expect(screen.queryByText(/本机解不开这条消息/)).not.toBeInTheDocument();
    expect(useChatStore.getState().plainById.c1!["m-mine"]).toMatchObject({ text: "自发密文" });
    // §6 明文缓存落盘：重载后无出站箱也能靠缓存优先自解
    const cached = JSON.parse(localStorage.getItem("heming.msgCache.c1") ?? "[]") as {
      plain: { text?: string };
    }[];
    expect(cached.some((c) => c.plain.text === "自发密文")).toBe(true);
  });

  it("刷新后服务端只剩密文：靠「链键明文缓存」自解，不再掉成「本机解不开」（d.346）", async () => {
    bindAssistant();
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    mockMessagesFetch([]);
    const first = render(<ChatPage />);
    await act(async () => {});

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "重载也要在" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
    expect(await lastSealed(send)).toMatchObject({ kind: "text", text: "重载也要在" });
    const ev = send.mock.calls
      .map((c) => c[0] as { type?: string; cipher: string; chainKid: string; n: number })
      .filter((e) => e.type === "send_message")
      .at(-1)!;

    // 模拟刷新：内存里的消息/明文映射/出站箱全部消失，服务端只剩这条密文。
    first.unmount();
    useChatStore.setState({ messages: {}, plainById: {} });
    mockMessagesFetch([
      {
        ...msg("m-after-reload", "", "2026-10-14T01:20:00.000Z"),
        senderId: "u1",
        enc: "e2e",
        cipher: ev.cipher,
        chainKid: ev.chainKid,
        n: ev.n,
      },
    ]);
    render(<ChatPage />);

    await waitFor(() => expect(screen.getByText("重载也要在")).toBeInTheDocument());
    expect(screen.queryByText(/本机解不开这条消息/)).not.toBeInTheDocument();
  });

  // —— d.35.1.9.0 UX 修补 · A 路（聊天主界面）行为用例 ——
  it("A1 历史三态：加载中出骨架；失败给「加载失败+重试」；重试成功渲染消息", async () => {
    let attempt = 0;
    let releaseRetry: ((r: Response) => void) | null = null;
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      // REQ-011：冷启动可能带 ?limit=N 窗口参数，这里统一接住。
    if (/^\/api\/conversations\/[^/]+\/messages(?:\?|$)/.test(url)) {
        attempt += 1;
        if (attempt === 1) return Promise.reject(new Error("网络中断"));
        if (attempt === 2) return new Promise<Response>((r) => (releaseRetry = r));
        return Promise.resolve(jsonRes([msg("m1", "重试后回来", "2026-10-14T01:00:00.000Z")]));
      }
      if (/\/(reads|members)$/.test(url)) return Promise.resolve(jsonRes([]));
      if (url === "/api/e2e/keys") return Promise.resolve(jsonRes({}));
      return Promise.resolve(jsonRes({ error: "not found" }, 404));
    });

    render(<ChatPage />);
    // 首屏：历史没回来时是骨架，不是「还没有消息」
    expect(screen.getByTestId("messages-skeleton")).toBeInTheDocument();
    expect(await screen.findByText(/加载失败：网络中断/)).toBeInTheDocument();
    expect(screen.queryByText("还没有消息")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "重试" }));
    expect(screen.getByTestId("messages-skeleton")).toBeInTheDocument(); // 重试期间回到加载态
    expect(releaseRetry).not.toBeNull();
    act(() => releaseRetry!(jsonRes([msg("m1", "重试后回来", "2026-10-14T01:00:00.000Z")])));
    expect(await screen.findByText("重试后回来")).toBeInTheDocument();
    expect(screen.queryByTestId("messages-skeleton")).not.toBeInTheDocument();
  });

  it("A1 真空态：只有「加载成功且为空」才显示「还没有消息」", async () => {
    mockMessagesFetch([]);
    render(<ChatPage />);
    expect(screen.getByTestId("messages-skeleton")).toBeInTheDocument();
    expect(await screen.findByText("还没有消息")).toBeInTheDocument();
    expect(screen.queryByTestId("messages-skeleton")).not.toBeInTheDocument();
  });

  it("A3 贴底跟随、上滑不拽底：浮动「↓ 新消息」点回底部", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});

    const list = screen.getByTestId("message-list");
    Object.defineProperty(list, "scrollHeight", { value: 1000, configurable: true });
    Object.defineProperty(list, "clientHeight", { value: 400, configurable: true });
    list.scrollTop = 1000; // 贴底
    fireEvent.scroll(list);

    // 贴底（默认）时新消息继续跟随：只改消息容器的 scrollTop，不调用 scrollIntoView
    act(() => {
      lastHandlers().onEvent({
        type: "message_new",
        message: msg("m8", "贴底新消息", "2026-10-14T01:00:00.000Z"),
      });
    });
    expect(await screen.findByText("贴底新消息")).toBeInTheDocument();
    expect(list.scrollTop).toBe(1000);
    // 关键回归：贴底跟随只改消息容器的 scrollTop，绝不调用 scrollIntoView——
    // 后者会连带滚动 App 里 overflow-hidden 的包裹层，把整页往上顶（「页面异常抬高」）。
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();

    // 用户上滑：距底 500px（>80）→ 不再贴在底部
    list.scrollTop = 100;
    fireEvent.scroll(list);

    act(() => {
      lastHandlers().onEvent({
        type: "message_new",
        message: msg("m9", "离底新消息", "2026-10-14T02:00:00.000Z"),
      });
    });
    expect(await screen.findByText("离底新消息")).toBeInTheDocument();
    expect(list.scrollTop).toBe(100); // 不强行拽底
    const jump = screen.getByRole("button", { name: "滚动到最新消息" });

    fireEvent.click(jump);
    expect(list.scrollTop).toBe(1000); // 点浮动按钮才回到底部
    expect(screen.queryByRole("button", { name: "滚动到最新消息" })).not.toBeInTheDocument();
  });


  it("d.83 刷新/切回会话恢复上次阅读位置；写盘只记位置不记内容", async () => {
    const many = Array.from({ length: 120 }, (_, i) =>
      msg(`s${i}`, `行 ${i}`, `2026-10-14T0${Math.floor(i / 60)}:${String(i % 60).padStart(2, "0")}:00.000Z`),
    );
    mockMessagesFetch(many);
    // 上次停在中段（不是贴底）
    writeChatScroll("c1", { top: 420, atBottom: false, windowCount: 60 });

    render(<ChatPage />);
    const list = screen.getByTestId("message-list");
    Object.defineProperty(list, "scrollHeight", { value: 2000, configurable: true });
    Object.defineProperty(list, "clientHeight", { value: 400, configurable: true });

    await waitFor(() => expect(screen.getByText("行 119")).toBeInTheDocument());
    await waitFor(() => expect(list.scrollTop).toBe(420));

    // 滚动会把新位置写回；存的东西只有位置，没有消息正文
    fireEvent.scroll(list);
    await waitFor(() => {
      const saved = readChatScroll("c1");
      expect(saved).toMatchObject({ atBottom: false });
      expect(saved!.top).toBe(420);
    });
    expect(sessionStorage.getItem("heming.chatScroll.v1:c1")).not.toMatch(/行 119/);
  });

  it("d.83 上次贴着最新消息：切回来仍然从最新看起（不回放旧像素位置）", async () => {
    const many = Array.from({ length: 120 }, (_, i) =>
      msg(`b${i}`, `第 ${i} 条`, `2026-10-14T0${Math.floor(i / 60)}:${String(i % 60).padStart(2, "0")}:00.000Z`),
    );
    mockMessagesFetch(many);
    writeChatScroll("c1", { top: 900, atBottom: true, windowCount: 60 });
    render(<ChatPage />);
    await act(async () => {});
    await waitFor(() => expect(screen.getByText("第 119 条")).toBeInTheDocument());
    // 贴底状态：不恢复旧像素位置（既不设 900，也不该把「↓ 新消息」浮出来）
    expect(screen.queryByRole("button", { name: "滚动到最新消息" })).toBeNull();
    expect(readChatScroll("c1")?.atBottom).toBe(true);
  });

  // —— d.37 连续性对抗用例（adversarial QA 2026-10-28）——


  it("A4 气泡时间戳：每条带 HH:mm；间隔 ≥5 分钟插分隔、连续消息不插", async () => {
    const m1 = msg("m1", "第一条", "2026-10-14T01:00:00.000Z");
    const m2 = msg("m2", "第二条", "2026-10-14T01:02:00.000Z");
    const m3 = msg("m3", "第三条", "2026-10-14T02:00:00.000Z");
    mockMessagesFetch([m1, m2, m3]);

    render(<ChatPage />);
    await screen.findByText("第三条");
    // 气泡内时间（HH:mm / 跨天 MM-DD HH:mm 的口径由 formatClock 决定）
    expect(screen.getAllByText(formatClock(m1.createdAt)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(formatClock(m3.createdAt)).length).toBeGreaterThan(0);
    // 首条插分隔；m2 距 m1 2 分钟不插；m3 距 m2 58 分钟再插
    expect(screen.getByText(formatDayClock(m1.createdAt))).toBeInTheDocument();
    expect(screen.queryByText(formatDayClock(m2.createdAt))).not.toBeInTheDocument();
    expect(screen.getByText(formatDayClock(m3.createdAt))).toBeInTheDocument();
  });

  it("A5 复制整条消息：写剪贴板并短暂显示「已复制」", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    mockMessagesFetch([msg("m1", "要复制的内容", "2026-10-14T01:00:00.000Z")]);

    render(<ChatPage />);
    await screen.findByText("要复制的内容");
    fireEvent.click(screen.getByLabelText("复制消息"));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("要复制的内容"));
    expect(await screen.findByText("已复制")).toBeInTheDocument();
  });

  it("A6 图片附件点击放大：lightbox 显示原图，Esc 关闭", async () => {
    const m: Message = {
      ...msg("m1", "看这张图", "2026-10-14T01:00:00.000Z"),
      payload: {
        text: "看这张图",
        file: { id: "f9", name: "a.png", mime: "image/png", size: 1024 },
      },
    };
    mockMessagesFetch([m]);

    render(<ChatPage />);
    await screen.findByRole("img", { name: "a.png" });
    fireEvent.click(screen.getByRole("button", { name: "查看图片 a.png" }));

    const dialog = screen.getByRole("dialog", { name: "查看图片" });
    const big = within(dialog).getByTestId("image-lightbox") as HTMLImageElement;
    expect(big).toHaveAttribute("src", "blob:mock-1");

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "查看图片" })).not.toBeInTheDocument(),
    );
  });

  it("A7 粘贴截图：进待发列表，点发送后走同一套上传与 file 消息发送", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    const fetchSpy = mockUploadFetch({
      id: "f-paste",
      owner: "alice",
      name: "shot.png",
      mime: "image/png",
      size: 3,
      updatedAt: "2026-10-17T00:00:00.000Z",
    });

    render(<ChatPage />);
    await act(async () => {});

    const input = screen.getByPlaceholderText("输入消息…");
    fireEvent.paste(input, {
      clipboardData: { files: [new File(["img"], "shot.png", { type: "image/png" })] },
    });

    // d.142 E1 契约变化：粘贴的截图先入待发列表，不再粘贴即上传发送
    expect(pendingFiles()).toHaveTextContent("shot.png");
    expect(fetchSpy.mock.calls.some((c) => String(c[0]) === "/api/files")).toBe(false);
    clickSend();

    const plain = await lastSealed(send);
    expect(plain).toMatchObject({
      kind: "file",
      file: { id: "f-paste", name: "shot.png", mime: "image/png" },
    });
    expect(fetchSpy.mock.calls.some((c) => String(c[0]) === "/api/files")).toBe(true);
  });

  it("A7 拖拽文件到消息区：进待发列表，点发送后上传发出", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    mockUploadFetch({
      id: "f-drop",
      owner: "alice",
      name: "拖入.txt",
      mime: "text/plain",
      size: 2,
      updatedAt: "2026-10-17T00:00:00.000Z",
    });

    render(<ChatPage />);
    await act(async () => {});

    const input = screen.getByPlaceholderText("输入消息…");
    fireEvent.keyDown(input, { key: "Escape" }); // 焦点无关，仅确保页面稳定
    fireEvent.drop(screen.getByTestId("message-list"), {
      dataTransfer: {
        types: ["Files"],
        files: [new File(["ab"], "拖入.txt", { type: "text/plain" })],
      },
    });

    // d.142 E1 契约变化：拖进来的文件也只入待发列表，点发送才上传（拖拽不再即传即发）
    expect(pendingFiles()).toHaveTextContent("拖入.txt");
    clickSend();

    const plain = await lastSealed(send);
    expect(plain).toMatchObject({ kind: "file", file: { id: "f-drop", name: "拖入.txt" } });
  });

  it("A8 上传中：图片/文件/语音/发送禁用并提示「上传中…（≤6MB）」，完成后恢复", async () => {
    let releaseUpload: ((r: Response) => void) | null = null;
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url === "/api/files") return new Promise<Response>((r) => (releaseUpload = r));
      if (/\/(messages|reads|members)$/.test(url)) return Promise.resolve(jsonRes([]));
      if (url === "/api/e2e/keys") return Promise.resolve(jsonRes({}));
      return Promise.resolve(jsonRes({ error: "not found" }, 404));
    });

    render(<ChatPage />);
    bindAssistant();
    await act(async () => {});
    fireEvent.change(screen.getByPlaceholderText("输入消息…"), {
      target: { value: "一起传" },
    });
    captureFilePicker().pick("image/*", new File(["img"], "cat.png", { type: "image/png" }));

    // d.142 E1：「上传中」态从点发送开始——选图本身不再上传
    expect(pendingFiles()).toHaveTextContent("cat.png");
    expect(screen.queryByText("上传中…（≤6MB）")).not.toBeInTheDocument();
    clickSend();

    expect(await screen.findByText("上传中…（≤6MB）")).toBeInTheDocument();
    const more = screen.getByRole("button", { name: "更多操作" });
    expect(more).toBeDisabled(); // 图片/文件/语音都收在它里面，一个入口挡住三条路
    expect(screen.getByRole("button", { name: "发送" })).toBeDisabled();
    expect(more.getAttribute("title")).toBe("表情、图片、文件、语音");
    await waitFor(() => expect(releaseUpload).not.toBeNull()); // 等加密/上传真正发起

    act(() =>
      releaseUpload!(
        jsonRes(
          {
            id: "f1",
            owner: "alice",
            name: "cat.png",
            mime: "image/png",
            size: 3,
            updatedAt: "2026-10-17T00:00:00.000Z",
          },
          201,
        ),
      ),
    );
    await waitFor(() =>
      expect(screen.queryByText("上传中…（≤6MB）")).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("button", { name: "更多操作" })).not.toBeDisabled();
    // 发送成功后待发列表清空（附件已随消息发出）
    expect(screen.queryByRole("list", { name: "待发附件" })).not.toBeInTheDocument();
  });

  it("E1 待发附件：chip 可移除（可 Tab 到），移除后不上传也不发送", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    const fetchSpy = mockUploadFetch();
    render(<ChatPage />);
    await act(async () => {});

    captureFilePicker().pick(undefined, new File(["ab"], "a.txt", { type: "text/plain" }));
    expect(pendingFiles()).toHaveTextContent("a.txt");

    // 移除按钮是普通 button（Tab 可达），aria-label 带文件名：读屏能分辨删的是哪一个
    fireEvent.click(screen.getByRole("button", { name: "移除附件 a.txt" }));
    expect(screen.queryByRole("list", { name: "待发附件" })).not.toBeInTheDocument();
    expect(fetchSpy.mock.calls.some((c) => String(c[0]) === "/api/files")).toBe(false);
    expect(screen.getByRole("button", { name: "发送" })).toBeDisabled();
  });

  it("E1 待发附件：回车发送时附件一并发出，草稿与列表一起清空", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    mockUploadFetch({
      id: "f-enter",
      owner: "alice",
      name: "a.txt",
      mime: "text/plain",
      size: 2,
      updatedAt: "2026-10-17T00:00:00.000Z",
    });
    render(<ChatPage />);
    await act(async () => {});
    bindAssistant(); // 正文+附件同发要绑模型（纯附件消息不受此限）
    const input = screen.getByPlaceholderText("输入消息…");
    fireEvent.change(input, { target: { value: "看图" } });
    captureFilePicker().pick(undefined, new File(["ab"], "a.txt", { type: "text/plain" }));
    expect(pendingFiles()).toHaveTextContent("a.txt");

    // 回车走「requestSubmit → submit 事件 → 表单 onSubmit」这条路。
    // jsdom 的 form.requestSubmit() 是 stub（只在 virtual console 打 not implemented，
    // 派发的 submit 不冒泡到 React 的委托监听），所以这里先验键盘没被吞，再直接
    // fireEvent.submit 打同一条表单提交路径——等价于真实浏览器里 requestSubmit 的结果。
    const form = (input as HTMLTextAreaElement).form!;
    fireEvent.keyDown(input, { key: "Enter" }); // Enter 发送、Shift+Enter 换行
    expect(send).not.toHaveBeenCalledWith(expect.objectContaining({ type: "send_message" }));
    fireEvent.submit(form);

    const plain = await lastSealed(send);
    expect(plain).toMatchObject({ kind: "file", text: "看图", file: { id: "f-enter" } });
    expect(input).toHaveValue("");
    await waitFor(() =>
      expect(screen.queryByRole("list", { name: "待发附件" })).not.toBeInTheDocument(),
    );
  });

  it("E1 待发附件：切会话清空列表，不把旧会话的附件带过去", async () => {
    mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});
    captureFilePicker().pick(undefined, new File(["ab"], "a.txt", { type: "text/plain" }));
    expect(pendingFiles()).toHaveTextContent("a.txt");

    act(() => {
      useUiStore.setState({ activeConversationId: "c2" });
    });

    expect(screen.queryByRole("list", { name: "待发附件" })).not.toBeInTheDocument();
  });

  it("A9 文本发送失败：红色 alert + 「重试」；重试成功后清空草稿", async () => {
    bindAssistant();
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    mockMessagesFetch([]);
    vi.mocked(sealMessage).mockRejectedValueOnce(new Error("封条失败"));

    render(<ChatPage />);
    await act(async () => {});
    const input = screen.getByPlaceholderText("输入消息…");
    fireEvent.change(input, { target: { value: "发不出去的话" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("消息发送失败");
    fireEvent.click(within(alert).getByRole("button", { name: "重试" }));

    const plain = await lastSealed(send);
    expect(plain).toMatchObject({ kind: "text", text: "发不出去的话" });
    await waitFor(() => expect(input).toHaveValue(""));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("A10 空草稿发送禁用；无浮层无草稿时 Esc 停止生成", async () => {
    const send = await setupAgentChat();
    bindAssistant();
    vi.mocked(streamChat).mockImplementation(
      (_p, _m, o) =>
        new Promise<string>((_res, rej) => {
          o.onDelta("半");
          o.signal.addEventListener("abort", () =>
            rej(new DOMException("AbortError", "AbortError")),
          );
        }),
    );

    expect(screen.getByRole("button", { name: "发送" })).toBeDisabled(); // 空草稿

    await pickAndSend("@和小鸣 写段文字");
    await waitFor(() => expect(screen.getByText("生成中：和小鸣")).toBeInTheDocument());

    fireEvent.keyDown(document, { key: "Escape" }); // 无浮层、草稿已清空
    await waitFor(() =>
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({ type: "agent_error", code: "aborted" }),
      ),
    );
  });

  // —— d.126-C：对话去头像 + 思考/工具调用转录（历史可展开） ——

  it("d.126-C 消息区不再渲染头像（智能体/用户都不出图片或首字圆底）", async () => {
    // 两端都配了头像：万一还渲染 Avatar，就会在 DOM 里出现图片
    useChatStore.setState({
      conversations: [
        {
          id: "c1",
          type: "agent",
          agent: {
            id: "system-assistant",
            name: "和小鸣",
            avatar: "data:image/png;base64,AGENTAVATAR",
            owner_id: null,
            description: "",
          },
          // 栏头标题取会话名（d.147.4.88）；不给 title 会回落到「用户的话」这条消息。
          title: "周会纪要",
          unreadCount: 0,
        },
      ],
    });
    useAuthStore.setState({ user: { ...me, avatar: "data:image/png;base64,MEAVATAR" } });
    mockMessagesFetch([
      { ...msg("u-1", "用户的话", "2026-10-14T01:00:00.000Z"), senderId: "u1" },
      agentMsg("a-1", "助手的话", "2026-10-14T01:01:00.000Z"),
    ]);

    const { container } = render(<ChatPage />);
    expect(await screen.findByText("助手的话")).toBeInTheDocument();
    expect(screen.getByText("用户的话")).toBeInTheDocument();
    // 无头像：整棵消息树里没有任何图片（历史消息没有附件）
    expect(container.querySelectorAll("img")).toHaveLength(0);
    expect(container.querySelector('img[src*="AGENTAVATAR"]')).toBeNull();
    expect(container.querySelector('img[src*="MEAVATAR"]')).toBeNull();
  });

  it("d.126-C 历史消息：思考块/工具块默认折叠成一行摘要，点击展开（会话结束后仍可见）", async () => {
    // 模拟「上一次会话收口时已落盘」的转录：历史拉取时按消息 id 贴回
    useChatStore.getState().recordTranscript("c1", "a-1", {
      thinking: "先在资料里查一下发布计划",
      tools: [
        {
          id: "t1",
          name: "wiki_search",
          args: '{"q":"发布计划"}',
          status: "ok",
          result: "找到 3 条相关页",
          startedAt: 1000,
          endedAt: 1120,
        },
      ],
    });
    mockMessagesFetch([
      { ...msg("u-1", "帮我查发布计划", "2026-10-14T01:00:00.000Z"), senderId: "u1" },
      agentMsg("a-1", "查到了，共三条", "2026-10-14T01:01:00.000Z"),
    ]);

    render(<ChatPage />);
    expect(await screen.findByText("查到了，共三条")).toBeInTheDocument();

    // 思考块：默认折叠（正文不在 DOM），一行摘要可展开
    const thinking = screen.getByRole("button", { name: "思考过程" });
    expect(thinking).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("先在资料里查一下发布计划")).not.toBeInTheDocument();
    fireEvent.click(thinking);
    expect(screen.getByText("先在资料里查一下发布计划")).toBeInTheDocument();

    // 工具块：默认折叠成「工具调用 · 1 次 / 1 完成」，展开看工具名与结果
    const tools = screen.getByRole("button", { name: "工具调用" });
    expect(tools).toHaveAttribute("aria-expanded", "false");
    expect(tools.textContent).toContain("工具调用 · 1 次");
    expect(tools.textContent).toContain("1 完成");
    expect(screen.queryByText("wiki_search")).not.toBeInTheDocument();
    fireEvent.click(tools);
    expect(screen.getByText("wiki_search")).toBeInTheDocument();
    expect(screen.getByText(/找到 3 条相关页/)).toBeInTheDocument();
    // 落盘仍在：切走再回来还能展开
    expect(localStorage.getItem("heming.transcript.c1")).toContain("先在资料里查一下发布计划");
  });

  it("d.126-C 流式结束后：思考写入该条消息（折叠可展开）并落盘，流气泡收口", async () => {
    const send = await setupAgentChat();
    bindAssistant();
    vi.mocked(streamChat).mockImplementation(async (_p, _m, o) => {
      o.onReasoning?.("先想一下怎么答");
      o.onDelta("答案");
      return "答案";
    });

    await pickAndSend("@和小鸣 答一下");
    const finish = await waitFor(() => {
      const f = framesOf(send, "agent_finish")[0];
      expect(f?.streamId).toBeTruthy();
      return f as { streamId: string };
    });

    // 服务端入库后的 message_new（带 streamId）：ChatPage 在移除流项前快照转录
    act(() => {
      lastHandlers().onEvent({
        type: "message_new",
        streamId: finish.streamId,
        message: agentMsg("a-new", "答案", "2026-10-14T01:05:00.000Z"),
      });
    });
    await waitFor(() => expect(screen.getAllByText("答案").length).toBeGreaterThan(0));
    expect(screen.queryByText("生成中…")).not.toBeInTheDocument(); // 流气泡已收口

    // 转录写进消息：默认折叠，展开可见；且已落盘（刷新后拉历史仍能贴回）
    // d.352：历史消息先把整段过程收成一行「处理过程」，点开才是分步的思考/工具。
    const process = screen.getByRole("button", { name: "处理过程" });
    expect(process).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("先想一下怎么答")).not.toBeInTheDocument();
    fireEvent.click(process);
    const thinking = screen.getByRole("button", { name: "思考过程" });
    expect(thinking).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(thinking);
    expect(screen.getByText("先想一下怎么答")).toBeInTheDocument();
    expect(localStorage.getItem("heming.transcript.c1")).toContain("先想一下怎么答");
    // 消息对象本身带上字段（store 侧口供：渲染层读的就是它）
    const stored = useChatStore.getState().messages.c1.find((m) => m.id === "a-new");
    expect((stored as { thinking?: string } | undefined)?.thinking).toBe("先想一下怎么答");
  });

  it("d.126-C 旧消息没有思考/工具字段：正常渲染、不显示折叠块（向后兼容）", async () => {
    mockMessagesFetch([msg("m1", "旧消息，没有转录", "2026-10-14T01:00:00.000Z")]);

    render(<ChatPage />);
    expect(await screen.findByText("旧消息，没有转录")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "思考过程" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "工具调用" })).not.toBeInTheDocument();
  });


  /**
   * d.199：运行中插话。
   *
   * 以前生成中发消息直接被拒（「先点停止，或等这一轮结束再发」）。点停止会丢掉这一轮
   * 已经做好的部分，等结束又太晚——用户真正要的是「别改文件了，先跑测试」。
   * 这一例锁两件事：消息照常落库/上行；提示改成「已插话」而不是把人挡回去。
   */
  it("运行中插话：生成中照发，消息照常发出并提示「已插话」", async () => {
    bindAssistant();
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    mockMessagesFetch([]);

    render(<ChatPage />);
    await act(async () => {});

    // 模拟本机正在生成（streaming + 归属标记）：这是「运行中」的真实判据
    act(() => {
      useChatStore.setState({
        streaming: {
          s1: {
            conversationId: "c1",
            agentId: "system-assistant",
            text: "半句话",
            status: "streaming",
            lastAt: Date.now(),
          },
        },
        streamOwner: { s1: true },
      });
    });

    const input = screen.getByPlaceholderText("输入消息…");
    fireEvent.change(input, { target: { value: "别改文件了，先跑测试" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    // 消息照常发出（插话不是「先拦住」）：落帧仍是 e2e 信封
    const plain = await lastSealed(send);
    expect(plain).toMatchObject({ kind: "text", text: "别改文件了，先跑测试" });
    // 提示换成「已插话」，旧的「先点停止」文案必须消失
    await waitFor(() => expect(screen.getByText(/已插话/)).toBeInTheDocument());
    expect(screen.queryByText(/先点停止/)).not.toBeInTheDocument();
    await waitFor(() => expect(input).toHaveValue(""));
  });

  /**
   * d.225：按了停止就得停住。
   *
   * d.199 里收口后无条件 `shift()` 再 `startRun`：用户点停止（aborted）时，界面会自己
   * 又开一轮——「停止」按了没停住，还会在错误之上再叠一次大概率仍失败的请求。
   * 这一例锁：停止后不再自动开新轮；但「没发出去」必须说出来（不能静默吞掉）。
   */
  it("I4g /status 里能看到这个会话累计花了多少（d.230）", async () => {
    await setupAgentChat();
    bindAssistant();
    // 用量账本是模块级内存 + localStorage：先清干净，这一例只认自己写的那条
    useTokenUsageStore.getState().reset();
    useTokenUsageStore.getState().record("m", 1_200, undefined, {
      conversationId: "c1",
      input: 900,
      output: 300,
    });

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "/status" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    const line = await screen.findByText(/本会话用量：1 轮/, undefined, { timeout: 8000 });
    expect(line.textContent).toContain("输入 900");
    expect(line.textContent).toContain("输出 300");
    expect(streamChat).not.toHaveBeenCalled();
  }, 30_000);

  it("I4h 点「定位」在资源管理器里选中本轮写出的文件（d.234）", async () => {
    await setupAgentChat();
    bindAssistant();

    const roots = { roots: [{ name: "评测区", path: "D:/评测区", mode: "write" }], outOfRoot: "ask" };
    localStorage.setItem("heming.fileEdit.roots.v1", JSON.stringify(roots));
    const write = vi.fn(async ({ ops }: { ops: { path: string; content?: string }[] }) => ({
      ok: true as const,
      results: ops.map((op) => ({ path: op.path, ok: true })),
      written: ops.length,
    }));
    const reveal = vi.fn(async ({ path }: { path: string }) => ({
      ok: true as const,
      kind: "file" as const,
      path,
    }));
    (window as unknown as { __heming_files?: unknown }).__heming_files = {
      read: vi.fn(async () => ({ ok: false as const, code: "io" as const, error: "不读" })),
      write,
      undo: vi.fn(async () => ({ ok: false as const, error: "测试不撤" })),
      reveal,
      pickRoot: vi.fn(async () => null),
    };

    let round = 0;
    vi.mocked(streamChat).mockImplementation(async (_p, _m, o) => {
      round += 1;
      if (round === 1) {
        o.onToolCalls?.([
          {
            id: "w1",
            type: "function",
            function: {
              name: "file_write",
              arguments: JSON.stringify({ path: "notes/新.md", content: "第一行\n第二行\n" }),
            },
          },
        ]);
        return "";
      }
      o.onDelta?.("写好了。");
      return "写好了。";
    });

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "@和小鸣 写个文件" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    await screen.findByText(/改错了可以撤回/, undefined, { timeout: 5000 });
    fireEvent.click(screen.getByRole("button", { name: "看清单" }));
    fireEvent.click(screen.getByRole("button", { name: "在文件夹里显示 新.md" }));

    await waitFor(() =>
      expect(reveal).toHaveBeenCalledWith(
        expect.objectContaining({ path: "D:/评测区/notes/新.md" }),
      ),
    );
    expect(await screen.findByText(/已在资源管理器里定位这个文件/)).toBeInTheDocument();

    delete (window as unknown as { __heming_files?: unknown }).__heming_files;
    localStorage.removeItem("heming.fileEdit.roots.v1");
  }, 30_000);

  it("I4a 停止时排队里的插话不会自己再跑一轮，但会说清「没发出去」（d.225）", async () => {
    const send = await setupAgentChat();
    bindAssistant();
    vi.mocked(streamChat).mockImplementation(
      (_p, _m, o) =>
        new Promise<string>((_res, rej) => {
          o.onDelta("半句");
          o.signal.addEventListener("abort", () =>
            rej(new DOMException("AbortError", "AbortError")),
          );
        }),
    );

    await pickAndSend("@和小鸣 先做第一件");
    await waitFor(() => expect(screen.getByText("生成中：和小鸣")).toBeInTheDocument());

    // 运行中插一句：进队列（正文照常上行落库，界面提示「已插话」）
    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "插一句：别改文件" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
    await waitFor(() => expect(screen.getByText(/已插话/)).toBeInTheDocument());
    expect(await lastSealed(send)).toMatchObject({ kind: "text", text: "插一句：别改文件" });

    // 点停止：这一轮以 aborted 收口
    fireEvent.click(screen.getByRole("button", { name: "停止生成" }));
    await waitFor(() => expect(screen.getByText(/没有发出去/)).toBeInTheDocument());

    // 关键断言：没有因为它而自动开第二轮
    expect(vi.mocked(streamChat)).toHaveBeenCalledTimes(1);
    // 提示里说清了去向（插话正文已上行，会话历史里能看到）
    expect(screen.getByText(/点「接着做」或重新发送时模型会看到/)).toBeInTheDocument();
  }, 30_000);

  it("I4c 停止后，后台子代理的结论不会跟着插话一起清掉（d.358）", async () => {
    const send = await setupAgentChat();
    bindAssistant();
    const seen: string[] = [];
    vi.mocked(streamChat).mockImplementation(
      (_p, messages, o) => {
        seen.push(messages.map((m) => (typeof m.content === "string" ? m.content : "")).join("\n"));
        return new Promise<string>((_res, rej) => {
          o.onDelta("半句");
          o.signal.addEventListener("abort", () =>
            rej(new DOMException("AbortError", "AbortError")),
          );
        });
      },
    );

    await pickAndSend("@和小鸣 先做第一件");
    await waitFor(() => expect(screen.getByText("生成中：和小鸣")).toBeInTheDocument());

    // 后台子代理在这期间交回结论：进插话队列（没有落库副本）
    let finishJob!: (value: { ok: boolean; text: string; rounds: number; toolCalls: number }) => void;
    act(() => {
      enqueueSubagentJob({
        conversationId: "c1",
        agentId: "a1",
        agentName: "和小鸣",
        label: "查入口",
        task: "查入口在哪",
        taskId: "bg-358",
        run: () =>
          new Promise((resolve) => {
            finishJob = resolve;
          }),
      });
    });
    await act(async () => {
      finishJob({ ok: true, text: "入口在 core/app.ts", rounds: 1, toolCalls: 2 });
    });
    await waitFor(() => expect(screen.getByText(/交回了结论/)).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "停止生成" }));
    await waitFor(() => expect(screen.getByText(/没有存档/)).toBeInTheDocument());
    // 队列里只剩这条结论：条数照实显示，别让它看着像「已经交给模型了」
    expect(screen.getByText(/已排队 1 条插话/)).toBeInTheDocument();
    // 它没有落库副本，所以不能像用户插话那样「从历史里捞回来」——必须留在队列里等下一轮
    expect(screen.queryByText(/点「接着做」或重新发送时模型会看到/)).toBeNull();
    act(() => resetSubagentJobs());
  }, 30_000);

  it("I4b 排队中的插话看得见条数，也能收回：取消后不长出一条新消息，这一轮照常收尾（d.227）", async () => {
    const send = await setupAgentChat();
    bindAssistant();
    let release: () => void = () => {};
    vi.mocked(streamChat).mockImplementation(
      (_p, _m, o) =>
        new Promise<string>((res) => {
          o.onDelta("半句");
          release = () => {
            o.onDelta("做完了。");
            res("做完了。");
          };
        }),
    );

    await pickAndSend("@和小鸣 先做第一件");
    await waitFor(() => expect(screen.getByText("生成中：和小鸣")).toBeInTheDocument());

    // 连发两条插话：两条都上行落库，界面应显示「已排队 2 条插话」
    for (const text of ["插一句：别改文件", "再插一句：先跑测试"]) {
      fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: text } });
      fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
      await waitFor(() => expect(screen.getByText(/已插话/)).toBeInTheDocument());
      expect(await lastSealed(send)).toMatchObject({ kind: "text", text });
    }

    const pending = await screen.findByTestId("steer-pending");
    expect(pending.textContent).toContain("已排队 2 条插话");

    // 收回：排队条消失，并说清「内容还在会话里」
    fireEvent.click(within(pending).getByRole("button", { name: "取消" }));
    await waitFor(() => expect(screen.queryByTestId("steer-pending")).toBeNull());
    expect(screen.getByText(/已取消排队的 2 条插话/)).toBeInTheDocument();

    // 放行这一轮：正常收尾，且没有哪条插话被当成新一轮发出去
    await act(async () => {
      release();
    });
    // 收口的可观察信号（d.218）：进度行落成「上一轮」小结
    await waitFor(
      () => expect(screen.getByTestId("turn-progress").getAttribute("data-done")).toBe("true"),
      { timeout: 4000 },
    );
    expect(vi.mocked(streamChat)).toHaveBeenCalledTimes(1);
  }, 30_000);

  it("I4c 停止只停这一轮：后台还有作业在跑时要说清楚，别让人以为全停了（d.230）", async () => {
    await setupAgentChat();
    bindAssistant();
    // 面板里先放一条在跑的作业（模拟「刚才让它挂了个构建」）
    syncPanelJobs([
      {
        id: "job-1",
        command: "node build.js",
        cwd: "D:/评测区",
        running: true,
        exitCode: null,
        startedAt: Date.now(),
        finishedAt: null,
        bytes: 128,
        dropped: 0,
      },
    ]);
    vi.mocked(streamChat).mockImplementation(
      (_p, _m, o) =>
        new Promise<string>((_res, rej) => {
          o.onDelta("半句");
          o.signal.addEventListener("abort", () => rej(new DOMException("AbortError", "AbortError")));
        }),
    );

    await pickAndSend("@和小鸣 先做第一件");
    await waitFor(() => expect(screen.getByText("生成中：和小鸣")).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "停止生成" }));
    await waitFor(() => expect(screen.getByText(/后台还有作业在跑/)).toBeInTheDocument());
    // 说清了「停止不动它们」，而不是含糊地「已停止」
    expect(screen.getByText(/点停止不会停它们|这一轮的停止不影响它们/)).toBeInTheDocument();
    resetPanelJobs();
  }, 30_000);

  it("I4d 它说做完了、清单却还有没打勾的：让它自己核一遍，别一句话带过（d.232）", async () => {
    await setupAgentChat();
    bindAssistant();
    setTodos("c1", [
      { content: "改 A", status: "pending" },
      { content: "跑测试", status: "in_progress" },
    ]);

    let round = 0;
    vi.mocked(streamChat).mockImplementation(async (_p, _m, o) => {
      round += 1;
      const text = round === 1 ? "都改好了，你可以试试了。" : "补齐了，清单也更新了。";
      o.onDelta(text);
      return text;
    });

    await pickAndSend("@和小鸣 把这两件事做完");

    // 收口那一刻就把矛盾摆到台面上（说清是几项、是哪几项）
    await waitFor(() => expect(screen.getByText(/清单里还有 2 项没打勾/)).toBeInTheDocument());
    // 并且真的自己又核对了一轮：第二条请求带着清单原文
    await waitFor(() => expect(vi.mocked(streamChat)).toHaveBeenCalledTimes(2));
    const rows = vi.mocked(streamChat).mock.calls.at(-1)![1];
    const joined = rows.map((row) => String(row.content ?? "")).join("\n");
    expect(joined).toContain("【收尾自检】");
    expect(joined).toContain("改 A");
    expect(joined).toContain("跑测试");
    expect(joined).toContain("todo_write");
    // 等这一轮自检也收口，再把清单清干净（否则下一条用例一进来就看见清单面板）。
    await waitFor(() =>
      expect(screen.getAllByText(/补齐了，清单也更新了。/).length).toBeGreaterThan(0),
    );
    act(() => {
      clearTodos("c1");
      resetTodoStore();
    });
  }, 30_000);

  it("I4e 清单全都打勾了就不追问（没有可核对的东西）（d.232）", async () => {
    await setupAgentChat();
    bindAssistant();
    setTodos("c1", [
      { content: "改 A", status: "completed" },
      { content: "跑测试", status: "completed" },
    ]);
    vi.mocked(streamChat).mockImplementation(async (_p, _m, o) => {
      const text = "都做完了。";
      o.onDelta(text);
      return text;
    });

    await pickAndSend("@和小鸣 做完了吗");
    await waitFor(() => expect(screen.getAllByText(/都做完了。/).length).toBeGreaterThan(0));
    // 给收尾自检一点时间：不该再发一轮
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 60));
    });
    expect(vi.mocked(streamChat)).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/【收尾自检】/)).toBeNull();
    act(() => {
      clearTodos("c1");
      resetTodoStore();
    });
  }, 30_000);

  it("I4f 超长消息先提醒一次，再点一次才真发（d.233）", async () => {
    const send = await setupAgentChat();
    bindAssistant();
    vi.mocked(streamChat).mockImplementation(async (_p, _m, o) => {
      const text = "收到了，分段看。";
      o.onDelta(text);
      return text;
    });

    // 12,000 个中文 ≈ 12,000 tokens，正好压在提醒线上
    const longText = "啊".repeat(MESSAGE_WARN_TOKENS);
    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: longText } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    await waitFor(() => expect(screen.getByText(/比一般消息大得多/)).toBeInTheDocument());
    // 第一下什么都没发出去：不静默截断，也不偷偷发
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 40));
    });
    expect(
      send.mock.calls.filter((call) => (call[0] as { type?: string })?.type === "send_message"),
    ).toHaveLength(0);
    expect(vi.mocked(streamChat)).not.toHaveBeenCalled();

    // 第二下照发，且内容一个字没改
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
    await waitFor(() => expect(vi.mocked(streamChat)).toHaveBeenCalledTimes(1));
    expect(await lastSealed(send)).toMatchObject({ kind: "text", text: longText });
  }, 30_000);

  it("I4i 工作区自定义命令：面板里看得见，发出去时换成那段提示词（d.240）", async () => {
    await setupAgentChat();
    bindAssistant();

    const roots = { roots: [{ name: "评测区", path: "D:/评测区", mode: "write" }], outOfRoot: "ask" };
    localStorage.setItem("heming.fileEdit.roots.v1", JSON.stringify(roots));
    (window as unknown as { __heming_files?: unknown }).__heming_files = {
      glob: async ({ pattern }: { pattern: string }) =>
        pattern.includes(".heming/commands")
          ? { ok: true as const, paths: [".heming/commands/review.md"] }
          : { ok: true as const, paths: [] },
      read: async ({ path }: { path: string }) =>
        path.includes("review.md")
          ? { ok: true as const, content: "# 复盘\n> 按我们的风格复盘\n先读 diff，再找漏测。", bytes: 30 }
          : { ok: false as const, code: "not-found" as const, error: "没有这个文件" },
      write: async () => ({ ok: true as const, results: [], written: 0 }),
      pickRoot: async () => null,
    };

    vi.mocked(streamChat).mockImplementation(async (_p, _m, o) => {
      const text = "复盘完了。";
      o.onDelta(text);
      return text;
    });

    // 面板里要能看到它：说明 `.heming/commands/*.md` 真被读到并合进了命令列表
    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "/" } });
    expect(await screen.findByText("/review")).toBeInTheDocument();

    // 发出去时换成那段提示词（会落库、会调工具，不是本地动作）
    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "/review" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
    await waitFor(() => expect(vi.mocked(streamChat)).toHaveBeenCalledTimes(1));
    const rows = vi.mocked(streamChat).mock.calls[0][1];
    const joined = rows.map((row) => String(row.content ?? "")).join("\n");
    expect(joined).toContain("先读 diff，再找漏测。");
    expect(joined).not.toContain("/review");

    delete (window as unknown as { __heming_files?: unknown }).__heming_files;
    localStorage.removeItem("heming.fileEdit.roots.v1");
  }, 30_000);
});


describe("输入栏高度（clampComposerHeight）", () => {
  it("默认 144，夹在 96–480 之间并取整", () => {
    expect(clampComposerHeight(Number.NaN)).toBe(144);
    expect(clampComposerHeight(10)).toBe(96);
    expect(clampComposerHeight(999)).toBe(480);
    expect(clampComposerHeight(150.6)).toBe(151);
  });
});


describe("历史工具结果文本（historyToolText）", () => {
  it("超长结果按码点截断，不在 emoji 代理对中间劈出落单代理（d.412 回归）", () => {
    const base = { id: "t1", name: "file_read", args: "{}", startedAt: 1 };
    // 让第 1200 个 UTF-16 单位正好是一个 emoji 的高代理（前 1199 是 ASCII）。
    const result = "a".repeat(1199) + "😀" + "tail";
    const text = historyToolText({ ...base, status: "ok", result });
    // 逐 UTF-16 单位扫，确保没有落单代理。
    let lone = false;
    for (let i = 0; i < text.length; i += 1) {
      const c = text.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff) {
        const n = text.charCodeAt(i + 1);
        if (!(n >= 0xdc00 && n <= 0xdfff)) { lone = true; break; }
      } else if (c >= 0xdc00 && c <= 0xdfff) {
        // 前一个是高代理则合法
        const p = text.charCodeAt(i - 1);
        if (!(p >= 0xd800 && p <= 0xdbff)) { lone = true; break; }
      }
    }
    expect(lone).toBe(false);
    // emoji 应当被整体丢弃（因其高代理正落在切点），截断后不含完整 😀。
    expect(text).not.toContain("😀");
    expect(text).toContain("结果过长，已截断");
  });
});


describe("ChatPage 工具轮可视化接线", () => {
  /** 本 describe 不继承主 describe 的 beforeEach：助手会话与流式状态各就位。 */
  beforeEach(() => {
    // 隔离自足：单独跑本 describe（-t）时没有主 describe 的 beforeEach 兜底，
    // 必须自己复位 auth/滚动桩/通知与待确认队列，否则发送链路直接静默不跑（6 例同红）。
    vi.restoreAllMocks();
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    setNotificationStorage(createMemoryStorage());
    useNotificationStore.setState({ items: [] });
    useHitlStore.getState().cancelAll("测试隔离");
    useAuthStore.setState({ token: "t1", user: me, status: "authed", error: null });
    useUiStore.setState({ page: "chat", activeConversationId: "c1" });
    useChatStore.setState({
      conversations: [
        {
          id: "c1",
          type: "agent",
          agent: {
            id: "system-assistant",
            name: "和小鸣",
            avatar: null,
            owner_id: null,
            description: "",
          },
          unreadCount: 0,
        },
      ],
      messages: {},
      streaming: {},
      streamOwner: {},
      plainById: {},
      pendingE2e: {},
    });
    vi.mocked(hasSubtle).mockReturnValue(true);
    // E2E 封条桩：主 describe 的 beforeEach 会装它，单独跑本 describe 时没有，
    // 不装则发送路径在 sealMessage 处抛错、整条工具轮链路静默不跑。
    vi.mocked(sealMessage).mockReset();
    vi.mocked(sealMessage).mockImplementation(stubSeal as never);
    vi.mocked(visionImageDataUrl).mockReset();
    vi.mocked(visionImageDataUrl).mockResolvedValue("aW1n");
    vi.mocked(streamChat).mockReset(); // 调用计数跨用例累积会误伤「第 2 轮」断言
    // 每次清掉上一个用例可能留下的 MCP 服务（含预置的），保证 armEchoServer 独占
    for (const s of [...mcpRegistry.servers()]) mcpRegistry.remove(s.id);
    // 系统能力（stdio）在 jsdom 里没有桌面桥，先标记为「已探测、无工具」：
    // 否则发送前的 autoConnectAll 预检会拿桩客户端的空 listTools 覆盖 armEchoServer 的工具授权。
    for (const s of mcpRegistry.servers()) {
      if (mcpRegistry.isSystem(s.id)) mcpRegistry.setTools(s.id, []);
    }
  });

  /** 与 ChatPage describe 内同名助手等价（那个是块内私有，这里用局部版）。 */
  async function pickAndSend(text: string) {
    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: text } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
  }

  /** 起一个已连接、工具已授权的 MCP 服务（用完即删，避免污染其他用例）。 */
  function armEchoServer() {
    const server = mcpRegistry.add({
      id: "srv-viz",
      name: "echo-svc",
      transport: "http",
      url: "http://127.0.0.1:9/mcp",
    });
    mcpRegistry.setTools(server.id, [{ name: "echo", description: "回声工具" }]);
    mcpRegistry.setToolEnabled(server.id, "echo", true);
    return () => mcpRegistry.remove(server.id);
  }

  it("工具轮：思考过程与工具轨迹进流气泡，最终答案照常上行", async () => {
    const dispose = armEchoServer();
    try {
      const send = vi.fn();
      vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
      mockMessagesFetch([]);      render(<ChatPage />);
      // 等 WS 句柄就绪：输入栏在 connected 之后才渲染。
      // 单次 act 可能不足以冲掉队列里的连接回调，故显式等它出现。
      await waitFor(() =>
        expect(screen.getByPlaceholderText("输入消息…")).toBeInTheDocument(),
      );
      bindAssistant();

      // 第 1 轮：只思考 + 要工具（无正文）；第 2 轮：给答案
      let round = 0;
      vi.mocked(streamChat).mockImplementation(async (_p, _m, o) => {
        if (round++ === 0) {
          o.onReasoning?.("先确认要查什么");
          o.onToolCalls?.([
            {
              id: "call-1",
              type: "function",
              function: { name: "echo-svc__echo", arguments: '{"text":"hi"}' },
            },
          ]);
          return "";
        }
        o.onDelta("回声：hi");
        return "回声：hi";
      });

      await pickAndSend("@和小鸣 用 echo 查一下");

      // 思考过程即时可见（d.350 分步渲染：每段思考是一个可展开的块）
      await waitFor(() => expect(screen.getByTestId("agent-steps")).toBeInTheDocument());
      fireEvent.click(screen.getAllByRole("button", { name: "思考过程" })[0]!);
      expect(screen.getByText("先确认要查什么")).toBeInTheDocument();

      // 工具轨迹：命名空间化工具名 + 成功态
      //（HITL 闸门会先弹确认框，同一工具名在框里也出现一次，故用 getAllByText）
      await waitFor(() =>
        expect(screen.getAllByText("echo-svc · echo").length).toBeGreaterThanOrEqual(1),
      );
      // 确认框出现 = 未知工具按 write 处理、必问（设计 T01「未知工具 = write」）
      await waitFor(() =>
        expect(screen.getByRole("dialog", { name: /请求调用工具/ })).toBeInTheDocument(),
      );
      // 放行：只有勾上的项才执行
      fireEvent.click(screen.getByLabelText("允许 echo-svc · echo"));
      fireEvent.click(screen.getByRole("button", { name: /允许选中/ }));
      await waitFor(() => expect(screen.getByText("完成")).toBeInTheDocument());

      // 工具结果与最终答案都出现（同一句文本，故用 getAllByText）
      await waitFor(() => expect(screen.getAllByText(/回声：hi/).length).toBeGreaterThanOrEqual(2));

      // 工具轮的中间话术没有上行，最终只发答案
      // （密文会话下 finish 的 text 置空、内容在 cipher 里，两种都收）
      const finishes = send.mock.calls
        .map(([e]) => e as { type: string; text?: string; cipher?: string })
        .filter((e) => e.type === "agent_finish");
      expect(finishes.length).toBeGreaterThan(0);
      const last = finishes[finishes.length - 1];
      const finalText = last.text || (last.cipher ? String(decodePlain(last.cipher).text) : "");
      expect(finalText).toBe("回声：hi");
    } finally {
      dispose();
    }
  });

  it("闸门异常：不弹确认框、工具不执行，回灌文案不说「用户拒绝」", async () => {
    const dispose = armEchoServer();
    try {
      const send = vi.fn();
      vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
      mockMessagesFetch([]);
      render(<ChatPage />);
      await waitFor(() =>
        expect(screen.getByPlaceholderText("输入消息…")).toBeInTheDocument(),
      );
      bindAssistant();

      gateState.failReview = true;
      const seen: { role: string; content: unknown }[][] = [];
      let round = 0;
      vi.mocked(streamChat).mockImplementation(async (_p, messages, o) => {
        seen.push(messages as { role: string; content: unknown }[]);
        if (round++ === 0) {
          o.onToolCalls?.([
            {
              id: "call-err",
              type: "function",
              function: { name: "echo-svc__echo", arguments: '{"text":"hi"}' },
            },
          ]);
          return "";
        }
        o.onDelta("好的");
        return "好的";
      });

      await pickAndSend("@和小鸣 用 echo 查一下");

      // 闸门抛错 → UI 不应弹窗（用户根本没被问到）
      await waitFor(() => expect(streamChat).toHaveBeenCalledTimes(2));
      expect(screen.queryByRole("dialog", { name: /请求调用工具/ })).not.toBeInTheDocument();

      // 第二轮请求里必须有等长的 tool 消息，且文案说明「确认流程异常」而非「用户拒绝」
      const toolMsg = seen[1]?.find((m) => m.role === "tool");
      expect(toolMsg?.content).toContain("确认流程异常");
      expect(String(toolMsg?.content)).not.toContain("用户拒绝");

      // 轨迹显式标「已拒绝」，对话本身继续（第二轮请求已断言）
      await waitFor(() => expect(screen.getAllByText("已拒绝").length).toBeGreaterThanOrEqual(1));
    } finally {
      gateState.failReview = false;
      dispose();
    }
  });

  /**
   * d.34：待确认不再「切会话 = 拒绝」，且跨会话请求进通知中心。
   */

  it("确认超时 → 按拒绝收口、审计写明「超时未确认」、通知换成超时提示（d.34）", async () => {
    localStorage.removeItem("heming.selfAudit.v1");
    const dispose = armEchoServer();
    try {
      const send = vi.fn();
      vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
      mockMessagesFetch([]);
      // 超时注入成极短值：生产 60 分钟，测试没必要等。
      render(<ChatPage hitlTimeoutMs={60} />);
      await waitFor(() =>
        expect(screen.getByPlaceholderText("输入消息…")).toBeInTheDocument(),
      );
      bindAssistant();

      let round = 0;
      vi.mocked(streamChat).mockImplementation(async (_p, _m, o) => {
        if (round++ === 0) {
          o.onToolCalls?.([
            {
              id: "call-t1",
              type: "function",
              function: { name: "echo-svc__echo", arguments: '{"text":"hi"}' },
            },
          ]);
          return "";
        }
        o.onDelta("好的");
        return "好的";
      });

      await pickAndSend("@和小鸣 用 echo 查一下");
      await waitFor(() =>
        expect(screen.getByRole("dialog", { name: /请求调用工具/ })).toBeInTheDocument(),
      );

      // 不点任何按钮，等它超时。
      await waitFor(
        () =>
          expect(
            screen.queryByRole("dialog", { name: /请求调用工具/ }),
          ).not.toBeInTheDocument(),
        { timeout: 3000 },
      );

      // 审计：拒绝 + 原因写明超时（与用户手动拒绝可区分）。
      const audit = JSON.parse(localStorage.getItem("heming.selfAudit.v1") ?? "[]") as {
        action: string;
        rejected?: string;
        target?: string;
      }[];
      expect(audit.some((e) => e.action === "deny" && e.rejected === "超时未确认")).toBe(true);
      // 留痕里的工具名与确认弹窗同一口径：`服务__工具` → `服务 · 工具`
      const audited = audit.find((e) => e.action === "deny");
      expect(audited?.target).toContain("echo-svc · echo");
      expect(audited?.target ?? "").not.toContain("__");

      // 通知：原来的「待确认」被替换成超时提示（不会留一个已经结束的请求）。
      const keys = useNotificationStore.getState().items.map((n) => n.key);
      expect(keys.some((k) => k.startsWith("approval:"))).toBe(false);
      expect(keys.some((k) => k.startsWith("approval-timeout:"))).toBe(true);
      await act(async () => {});
    } finally {
      dispose();
    }
  });

  /** 取出指定类型的上行帧（主 describe 里的同名助手是块内私有，这里用局部版）。 */
  const framesOf = (send: ReturnType<typeof vi.fn>, type: string) =>
    send.mock.calls.map((c) => c[0]).filter((e) => e.type === type);

  it("工具轮下最终答案仍逐片上行（打字机效果不丢）", async () => {
    // 回归：工具轮曾把模型输出拼成一整段再发，用户看到的是「文字突然整块蹦出来」。
    // 现在按片攒、按片发，chunk 数与模型的分片数一致。
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
        mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});
    bindAssistant();

    const callsBefore = vi.mocked(streamChat).mock.calls.length;
    vi.mocked(streamChat).mockImplementation(async (_p, _m, o) => {
      o.onDelta("你");
      // REQ-012(b)：封条按 75ms 窗口合批；两片分处两个窗口才能验「逐片上行」。
      await new Promise((r) => setTimeout(r, 80));
      o.onDelta("好");
      return "你好";
    });

    await pickAndSend("@和小鸣 打个招呼");
    await waitFor(() => expect(screen.getByText(/你好/)).toBeInTheDocument());

    const mine = vi.mocked(streamChat).mock.calls.slice(callsBefore);
    expect(mine.length).toBeGreaterThan(0);
    // 确实带了 tools（走的是工具轮路径）
    const tools = (mine[0][2] as { tools?: unknown[] }).tools ?? [];
    expect(tools.length).toBeGreaterThan(0);
    // 但文本仍逐片上行：两片 → 两个 chunk
    await waitFor(() => expect(framesOf(send, "agent_chunk")).toHaveLength(2));
  });

  it("工具轮中断时已产出的文字不丢（partial 兜底）", async () => {
    // 回归：工具轮里模型的输出先进缓冲、不上行；中断时若不兜底，
    // 用户一个字都看不到（模型明明已经吐了「半」）。
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
        mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});
    bindAssistant();

    vi.mocked(streamChat).mockImplementation(
      (_p, _m, o) =>
        new Promise<string>((_res, rej) => {
          o.onDelta("半");
          o.signal.addEventListener("abort", () =>
            rej(new DOMException("AbortError", "AbortError")),
          );
        }),
    );

    await pickAndSend("@和小鸣 写段文字");
    await waitFor(() => expect(screen.getByText("生成中：和小鸣")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "停止生成" }));

    await waitFor(() => expect(framesOf(send, "agent_finish")).toHaveLength(1));
    const sealedTexts = (kind: string) =>
      vi
        .mocked(sealMessage)
        .mock.calls.map((c) => c[1] as { kind?: string; text?: string })
        .filter((p) => p.kind === kind)
        .map((p) => p.text);
    // partial 里带着「半」——一个字都没丢；工具轮的缓冲不能当最终答案落库，
    // 因此会补一句「以上是中断前的过程说明」（P1-5）。
    const sealed = sealedTexts("text");
    expect(sealed.some((t) => (t ?? "").includes("半"))).toBe(true);
    expect(sealed.some((t) => (t ?? "").includes("不是最终答案"))).toBe(false);
  });

  it("显式关掉自我优化时不注入 self 工具（旧版配置仍生效），chart 工具照常在", async () => {
    // d.148.4.95 起自我优化默认开启、只有旧版显式关掉过的不注入。
    window.localStorage.setItem(
      "heming.selfEdit.v1",
      JSON.stringify({ [SYSTEM_AGENT_ID]: { enabled: false } }),
    );
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
        mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});
    bindAssistant();

    // 记录窗口起点：上一个用例的触发是即发即忘，收尾可能落在本用例里
    const callsBefore = vi.mocked(streamChat).mock.calls.length;
    vi.mocked(streamChat).mockImplementation(async (_p, _m, o) => {
      o.onDelta("直接回答");
      return "直接回答";
    });

    await pickAndSend("@和小鸣 打个招呼");
    await waitFor(() => expect(screen.getByText(/直接回答/)).toBeInTheDocument());

    // 只看本用例窗口内的调用：上一个用例的触发是「即发即忘」，其收尾可能落在本用例里
    const mine = vi.mocked(streamChat).mock.calls.slice(callsBefore);
    expect(mine.length).toBeGreaterThan(0);
    const namesOf = (call: (typeof mine)[number]): string[] =>
      ((call[2] as { tools?: { function?: { name?: string } }[] }).tools ?? []).map(
        (t) => t.function?.name ?? "",
      );
    for (const call of mine) {
      const names = namesOf(call);
      // 自我优化未授权 → 一个 self_* 工具都不该出现
      expect(names.filter((n) => n.startsWith("self_"))).toEqual([]);
      // 图表工具是内容产出、无副作用，默认提供
      expect(names.filter((n) => n.startsWith("chart_")).length).toBeGreaterThan(0);
    }
    expect(screen.queryByText("思考过程")).not.toBeInTheDocument();
    expect(screen.queryByText("调用中")).not.toBeInTheDocument();
  });

});


describe("ChatPage 复盘分身接线", () => {
  /** 与文件内既有的群会话底座一致：本群含「和小鸣」，绑定 LLM 后 @ 可触发。 */
  async function setup() {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    // d.244：离开页面不再清流，上一个用例卸载时留下的「生成中」会跨用例残留
    // （store 是模块级），这里显式重置，避免 send 被「生成中」挡住。
    useChatStore.setState({ streaming: {}, streamOwner: {} });
        mockMessagesFetch([]);
    render(<ChatPage />);
    await act(async () => {});
    bindAssistant();
    return send;
  }

  async function pickAndSendLocal(text: string) {
    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: text } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
  }

  it("成功轮次收尾后触发一次复盘，并带上本轮内容与工具调用数", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    vi.mocked(maybeRunReview).mockClear();
    memoryStore.updateSettings({ enabled: true }); // 前面的用例关过总开关，这里显式复原
    await setup();
    vi.mocked(streamChat).mockImplementation(async (_p, _m, o) => {
      o.onDelta("跑完了");
      return "跑完了";
    });

    await pickAndSendLocal("帮我生成周报");
    await waitFor(() => expect(vi.mocked(maybeRunReview)).toHaveBeenCalledTimes(1));

    const payload = vi.mocked(maybeRunReview).mock.calls[0][0];
    expect(payload.agentId).toBe("system-assistant");
    expect(payload.userText).toContain("帮我生成周报");
    expect(payload.assistantText).toContain("跑完了");
    expect(payload.conversationId).toBe("c1");
    expect(payload.toolCallCount).toBe(0);
    // 复盘素材带上最近若干轮工作记忆
    expect(Array.isArray(payload.recentTurns)).toBe(true);
    expect(payload.profile?.id).toBe("p1");
  });

  it("记忆总开关关着：不触发复盘", async () => {
    Element.prototype.scrollIntoView = vi.fn();
    vi.mocked(maybeRunReview).mockClear();
    await setup();
    vi.mocked(streamChat).mockImplementation(async (_p, _m, o) => {
      o.onDelta("跑完了");
      return "跑完了";
    });
    memoryStore.updateSettings({ enabled: false });
    try {
      await pickAndSendLocal("再跑一次");
      await waitFor(() => expect(screen.getByText(/跑完了/)).toBeInTheDocument());
      expect(vi.mocked(maybeRunReview)).not.toHaveBeenCalled();
    } finally {
      memoryStore.updateSettings({ enabled: true });
    }
  });
});

describe("ChatPage 任务区接线", () => {
  const agentConv = {
    id: "c1",
    type: "agent",
    agent: { id: "system-assistant", owner_id: null, name: "和小鸣", avatar: null, description: "官方" },
    // d.147.4.88：栏头标题取会话名；固定 title 避免回落到首条消息撞断言。
    title: "周会纪要",
    unreadCount: 0,
  };

  // 本 describe 在主 describe 之外，不继承它的 beforeEach：封条/WS/流式桩各就位。
  beforeEach(() => {
    localStorage.removeItem(TASKS_KEY);
    Element.prototype.scrollIntoView = vi.fn();
    vi.mocked(sealMessage).mockReset();
    vi.mocked(sealMessage).mockImplementation(stubSeal as never);
    vi.mocked(hasSubtle).mockReturnValue(true);
    vi.mocked(connectWs).mockReset();
    vi.mocked(connectWs).mockReturnValue({ send: vi.fn(), close: vi.fn() });
    vi.mocked(streamChat).mockReset();
    vi.mocked(streamChat).mockResolvedValue("");
    vi.mocked(migrateMsgCache).mockReset();
    vi.mocked(migrateMsgCache).mockReturnValue(0);
    useLlmStore.setState({ profiles: [], bindings: {}, prompts: {} });
    useAuthStore.setState({ token: "t1", user: me, status: "authed", error: null });
    useTaskStore.setState({ tasks: [] });
    useChatStore.setState({
      conversations: [agentConv] as never,
      messages: {},
      messagesLoading: {},
      messagesError: {},
      streaming: {},
      streamOwner: {},
      plainById: {},
      pendingE2e: {},
    });
    // 任务视图已并入智能体页：页 = chat，视图 = tasks
    useUiStore.setState({ page: "chat", pageView: "tasks", activeConversationId: "c1", taskDraft: null });
    setNotificationStorage(createMemoryStorage());
    useNotificationStore.setState({ items: [] });
    bindAssistant();
    mockMessagesFetch([]);
  });

  it("任务投递：自动发送目标、工具步骤落档、完成时收口 done", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    // 第 1 轮要一个只读工具（chart_types 默认可放行），第 2 轮给最终答案
    let round = 0;
    vi.mocked(streamChat).mockImplementation(async (_p, _m, o) => {
      if (round++ === 0) {
        o.onToolCalls?.([
          {
            id: "call-t1",
            type: "function",
            function: { name: "chart_types", arguments: "{}" },
          },
        ]);
        return "";
      }
      o.onDelta("任务完成");
      return "任务完成";
    });

    const taskId = useTaskStore.getState().create({
      conversationId: "c1",
      agentId: "system-assistant",
      agentName: "和小鸣",
      prompt: "看看有哪些图表",
    });
    useUiStore.getState().setTaskDraft({
      taskId,
      conversationId: "c1",
      text: "看看有哪些图表",
      mentions: [{ agentId: "system-assistant", name: "和小鸣" }],
    });

    render(<ChatPage />);
    await act(async () => {});
    // 首次挂载 connected 为 false，任务投递要等 WS 就绪
    act(() => lastHandlers().onOpen?.());

    await waitFor(() =>
      expect(send.mock.calls.some(([e]) => (e as { type?: string }).type === "send_message")).toBe(
        true,
      ),
    );
    // 目标走 e2e 密文，payload 只留占位
    expect(await lastSealed(send)).toMatchObject({ kind: "text", text: "看看有哪些图表" });

    await waitFor(() => {
      expect(useTaskStore.getState().tasks.find((t) => t.id === taskId)?.status).toBe("done");
    });
    const task = useTaskStore.getState().tasks.find((t) => t.id === taskId)!;
    expect(task.steps).toHaveLength(1);
    expect(task.steps[0]).toMatchObject({ name: "chart_types", status: "ok" });
    expect(task.result).toContain("任务完成");
    expect(useUiStore.getState().taskDraft).toBeNull();
    // 任务收尾进通知中心：发起后切去别处的用户回来能在铃铛看到结果
    const notes = useNotificationStore.getState().items;
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatchObject({ kind: "task", taskId, conversationId: "c1" });
    expect(notes[0].title).toContain("已完成");
    expect(notes[0].body).toContain("任务完成");
  });

  it("分叉投递：来源回合的前缀被重建进请求（assistant.tool_calls + 等长 tool 结果）", async () => {
    type WireMessage = {
      role: string;
      content: string;
      tool_calls?: { id: string }[];
      tool_call_id?: string;
    };
    const requests: WireMessage[][] = [];
    vi.mocked(connectWs).mockReturnValue({ send: vi.fn(), close: vi.fn() } satisfies WsHandle);
    vi.mocked(streamChat).mockImplementation(async (_p, messages, o) => {
      requests.push(messages as unknown as WireMessage[]);
      o.onDelta("继续");
      return "继续";
    });

    // 来源回合（v2 日志）：一次工具调用 + 结果，然后被中断 → 可从那条结果之后分叉
    const sourceStream = "s-fork-source";
    rolloutLog.append({
      type: "turn_start",
      conversationId: "c1",
      streamId: sourceStream,
      agentId: "system-assistant",
      userText: "梳理依赖",
    });
    rolloutLog.append({ type: "tool_call", streamId: sourceStream, id: "t1", name: "chart_types", args: "{}" });
    rolloutLog.append({
      type: "tool_result",
      streamId: sourceStream,
      id: "t1",
      name: "chart_types",
      ok: true,
      text: "图表目录",
    });
    rolloutLog.append({ type: "turn_end", streamId: sourceStream, status: "aborted" });

    const originId = useTaskStore.getState().create({
      conversationId: "c1",
      agentId: "system-assistant",
      agentName: "和小鸣",
      prompt: "梳理依赖",
    });
    useTaskStore.getState().bindStream(originId, sourceStream);
    useTaskStore.getState().settle(originId, { status: "cancelled" });
    const forkedId = useTaskStore
      .getState()
      .forkFrom(originId, { streamId: sourceStream, seq: 2 })!;
    useUiStore.getState().setTaskDraft({
      taskId: forkedId,
      conversationId: "c1",
      text: "梳理依赖",
      mentions: [{ agentId: "system-assistant", name: "和小鸣" }],
    });

    render(<ChatPage />);
    await act(async () => {});
    act(() => lastHandlers().onOpen?.());

    // 请求里带上了重建前缀，且形状合法：tool_calls 与 tool 消息等长同序、在 user 轮之前
    await waitFor(() => expect(requests.length).toBeGreaterThan(0));
    const first = requests[0]!;
    const toolCalls = first.flatMap((m) => m.tool_calls ?? []);
    const toolMessages = first.filter((m) => m.role === "tool");
    expect(toolCalls.map((c) => c.id)).toEqual(["t1"]);
    expect(toolMessages.map((m) => m.tool_call_id)).toEqual(["t1"]);
    expect(toolMessages[0]!.content).toBe("图表目录");
    expect(first.findIndex((m) => m.role === "tool")).toBeLessThan(
      first.findIndex((m) => m.role === "user"),
    );

    // 新回合的日志首条带上来源：任务卡与回放都能看出「这是从哪分叉出来的」
    await waitFor(() =>
      expect(useTaskStore.getState().tasks.find((t) => t.id === forkedId)?.streamId).toBeTruthy(),
    );
    const newStream = useTaskStore.getState().tasks.find((t) => t.id === forkedId)!.streamId!;
    expect(rolloutLog.read(newStream)[0]).toMatchObject({
      type: "turn_start",
      forkedFrom: { streamId: sourceStream, seq: 2 },
    });
  });

  it("分叉降级：来源日志读不到时按普通重跑执行，并显示原因（不静默）", async () => {
    type WireMessage = { role: string; content: string; tool_calls?: { id: string }[] };
    const requests: WireMessage[][] = [];
    vi.mocked(connectWs).mockReturnValue({ send: vi.fn(), close: vi.fn() } satisfies WsHandle);
    vi.mocked(streamChat).mockImplementation(async (_p, messages, o) => {
      requests.push(messages as unknown as WireMessage[]);
      o.onDelta("好的");
      return "好的";
    });

    const originId = useTaskStore.getState().create({
      conversationId: "c1",
      agentId: "system-assistant",
      agentName: "和小鸣",
      prompt: "梳理依赖",
    });
    // 来源回合日志不存在（被清理/换设备）：分叉记录还在，但前缀重建不出来
    useTaskStore.getState().bindStream(originId, "s-fork-missing");
    useTaskStore.getState().settle(originId, { status: "cancelled" });
    const forkedId = useTaskStore
      .getState()
      .forkFrom(originId, { streamId: "s-fork-missing", seq: 2 })!;
    useUiStore.getState().setTaskDraft({
      taskId: forkedId,
      conversationId: "c1",
      text: "梳理依赖",
      mentions: [{ agentId: "system-assistant", name: "和小鸣" }],
    });

    render(<ChatPage />);
    await act(async () => {});
    act(() => lastHandlers().onOpen?.());

    await waitFor(() => expect(requests.length).toBeGreaterThan(0));
    // 不伪造前缀：请求里没有任何 tool 消息
    expect(requests[0]!.some((m) => m.role === "tool")).toBe(false);
    expect(requests[0]!.some((m) => (m.tool_calls ?? []).length > 0)).toBe(false);
    // 明确告知降级原因，而不是静默变成重跑
    expect(screen.getByText(/本次按普通重跑执行/)).toBeInTheDocument();
    // 来源仍如实记录（任务卡/日志表达「这是一次分叉尝试」）
    await waitFor(() =>
      expect(useTaskStore.getState().tasks.find((t) => t.id === forkedId)?.streamId).toBeTruthy(),
    );
    const newStream = useTaskStore.getState().tasks.find((t) => t.id === forkedId)!.streamId!;
    expect(rolloutLog.read(newStream)[0]).toMatchObject({
      forkedFrom: { streamId: "s-fork-missing", seq: 2 },
    });
  });

  it("打开会话触发一次 msgCache 明文迁移（P0-5b 接线）", async () => {
    render(<ChatPage />);
    await act(async () => {});
    expect(vi.mocked(migrateMsgCache)).toHaveBeenCalledWith("c1");
    expect(vi.mocked(migrateMsgCache)).toHaveBeenCalledTimes(1);
  });

  it("迁移抛错不影响消息渲染与输入", async () => {
    mockMessagesFetch([msg("m1", "历史消息", "2026-10-14T01:00:00.000Z")]);
    vi.mocked(migrateMsgCache).mockImplementation(() => {
      throw new Error("迁移失败");
    });

    render(<ChatPage />);
    await act(async () => {});

    expect(screen.getByText("历史消息")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("输入消息…")).toBeInTheDocument();
  });

  it("两处缓存读取都走定点 get，不再全量 list（P0-5b）", async () => {
    render(<ChatPage />);
    await act(async () => {});
    const handler = useChatStore.getState().openHandler!;
    expect(handler).toBeTruthy();

    const cachedPlain = { kind: "text", text: "缓存命中", senderId: "u1", at: 0 } as never;
    const getSpy = vi.spyOn(msgCache, "get");
    const listSpy = vi.spyOn(msgCache, "list");
    listSpy.mockClear(); // 忽略渲染期其它读，只看下面两条补齐路径

    try {
      // ① 缓存优先命中：只按 id 取一条
      getSpy.mockReturnValueOnce({ id: "m-get", senderId: "u1", at: 0, plain: cachedPlain });
      const hit = await handler(
        { id: "m-get", senderId: "u1", cipher: "坏密文", chainKid: "k", n: 1 } as never,
        undefined,
      );
      expect(hit).toMatchObject({ status: "ok" });
      expect(getSpy).toHaveBeenCalledWith("c1", "m-get");

      // ② duplicate 补齐分支：缓存 miss → openMessage 返回 duplicate → 再定点 get 一次
      vi.mocked(openMessage).mockResolvedValueOnce("duplicate");
      getSpy.mockReturnValueOnce(null);
      getSpy.mockReturnValueOnce({ id: "m-dup", senderId: "u1", at: 0, plain: cachedPlain });
      const dup = await handler(
        { id: "m-dup", senderId: "u1", cipher: "坏密文", chainKid: "k", n: 2 } as never,
        undefined,
      );
      expect(dup).toMatchObject({ status: "ok" });
      expect(getSpy).toHaveBeenCalledWith("c1", "m-dup");

      // 这两条路径不再全量读（list 只留给迁移/调试入口）
      expect(listSpy.mock.calls.filter(([id]) => id === "c1")).toHaveLength(0);
    } finally {
      getSpy.mockRestore();
      listSpy.mockRestore();
    }
  });
});

/**
 * UX-A：未绑定模型前置提示、禁用发送、空态示例（只填不发）与快捷键提示。
 * 单独一个 describe：复用文件级 helper，但状态独立，避免污染既有 100+ 用例。
 */
describe("UX-A 未绑定模型与对话空态", () => {
  beforeEach(() => {
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    vi.mocked(connectWs).mockReset();
    vi.mocked(connectWs).mockReturnValue({ send: vi.fn(), close: vi.fn() });
    vi.mocked(hasSubtle).mockReturnValue(true);
    vi.mocked(sealMessage).mockReset();
    vi.mocked(sealMessage).mockImplementation(stubSeal as never);
    vi.mocked(streamChat).mockReset();
    vi.mocked(streamChat).mockResolvedValue("");
    useLlmStore.setState({ profiles: [], bindings: {}, prompts: {} });
    useAuthStore.setState({ token: "t1", user: me, status: "authed", error: null });
    useUiStore.setState({ page: "chat", activeConversationId: "c1", taskDraft: null });
    useChatStore.setState({
      conversations: [
        {
          id: "c1",
          type: "agent",
          agent: { id: "system-assistant", name: "和小鸣", avatar: null, owner_id: null, description: "" },
          unreadCount: 0,
        },
      ] as never,
      messages: {},
      messagesLoading: {},
      messagesError: {},
      streaming: {},
      streamOwner: {},
      plainById: {},
      pendingE2e: {},
    });
    useNotificationStore.setState({ items: [] });
    mockMessagesFetch([]);
  });

  it("未绑定模型：输入区上方出现统一提示、发送禁用、点「去模型页添加来源」跳模型页", async () => {
    render(<ChatPage />);
    await act(async () => {});

    const notice = await screen.findByText(/当前智能体还没有绑定模型连接/);
    expect(notice.textContent).toContain("和小鸣");
    const noticeBox = document.getElementById("unbound-model-notice")!;
    expect(noticeBox).not.toBeNull();

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "你好" } });
    const send = screen.getByRole("button", { name: "发送" });
    expect(send).toBeDisabled();
    expect(send.getAttribute("title") ?? "").toContain("还没有绑定模型连接");

    fireEvent.click(within(noticeBox).getByRole("button", { name: UNBOUND_ADD_SOURCE_LABEL }));
    expect(useUiStore.getState().page).toBe("model");
  });

  it("本机已有连接但未绑定：提示条里直接选一个就能绑上（d.82）", async () => {
    useLlmStore.setState({ profiles: [testProfile], bindings: {}, prompts: {} });
    render(<ChatPage />);
    await act(async () => {});

    const noticeBox = document.getElementById("unbound-model-notice")!;
    expect(noticeBox).not.toBeNull();
    const picker = within(noticeBox).getByLabelText("选择要绑定的模型连接");
    fireEvent.change(picker, { target: { value: "p1" } });

    // 绑定写进本机绑定表，提示条随之消失（同一判定驱动）
    expect(useLlmStore.getState().bindings["system-assistant"]).toBe("p1");
    await waitFor(() =>
      expect(screen.queryByText(/当前智能体还没有绑定模型连接/)).toBeNull(),
    );
    // 拿不准管理连接时仍可去设置：按钮改叫「管理连接」
    expect(screen.queryByRole("button", { name: UNBOUND_ADD_SOURCE_LABEL })).toBeNull();
  });

  it("通道状态只描述实时通道，不与「未绑定模型」互相矛盾（P1-3）", async () => {
    render(<ChatPage />);
    await act(async () => {});

    // 未绑定：橙色提示条出现、发送禁用
    expect(await screen.findByText(/当前智能体还没有绑定模型连接/)).toBeInTheDocument();
    act(() => {
      lastHandlers().onOpen?.();
    });
    // 通道连上是事实，但措辞必须点明是「通道」，不能被读成「智能体已连上模型」
    expect(screen.getByText("通道已连接")).toBeInTheDocument();
    // 旧文案「已连接」（裸说法）不再出现，避免与模型就绪混淆
    expect(screen.queryByText("已连接")).not.toBeInTheDocument();
  });

  it("绑定模型后提示消失、发送可用（同一判定驱动提示与禁用）", async () => {
    bindAssistant();
    render(<ChatPage />);
    await act(async () => {});
    expect(screen.queryByText(/当前智能体还没有绑定模型连接/)).toBeNull();

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "你好" } });
    expect(screen.getByRole("button", { name: "发送" })).toBeEnabled();
  });

  it("对话空态：3 条示例可点，只填入输入框、不发任何请求", async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    render(<ChatPage />);
    await act(async () => {});

    const list = await screen.findByRole("list", { name: "对话示例" });
    const buttons = within(list).getAllByRole("button");
    expect(buttons).toHaveLength(3);

    fireEvent.click(buttons[1]!);
    const input = screen.getByPlaceholderText("输入消息…") as HTMLTextAreaElement;
    expect(input.value).toBe(buttons[1]!.textContent);
    // 没发请求：没有 send_message、也没启动模型流
    expect(send.mock.calls.some(([e]) => (e as { type?: string }).type === "send_message")).toBe(
      false,
    );
    expect(streamChat).not.toHaveBeenCalled();
    expect(screen.getByText("还没有消息")).toBeInTheDocument();
  });

  it("底部不再常驻快捷键提示（d.350）", async () => {
    bindAssistant();
    render(<ChatPage />);
    await act(async () => {});
    // 快捷键改由 placeholder 提示一次：底部那行常驻小字已按用户要求删掉。
    expect(screen.queryByLabelText("输入快捷键提示")).not.toBeInTheDocument();
    expect(screen.queryByText(/Shift\+Enter 换行/)).not.toBeInTheDocument();
  });

  /**
   * d.147.4.88：栏头从「智能体名」改成「会话名」——名字已经在侧栏左下角的账户区，
   * 顶部复读「和鸣」既占位又像产品自夸；会话名才是这里该回答的问题。
   */
  it("栏头标题取会话名（不再复读智能体名）", async () => {
    useChatStore.setState({
      conversations: [
        {
          id: "c1",
          type: "agent",
          agent: {
            id: "system-assistant",
            name: "和鸣",
            avatar: null,
            owner_id: null,
            description: "",
          },
          title: "周会纪要",
          unreadCount: 0,
        },
      ],
    });
    mockMessagesFetch([]);
    render(<ChatPage />);

    expect(await screen.findByRole("heading", { level: 2, name: "周会纪要" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "和鸣" })).toBeNull();
  });

  it("没有会话名也没有历史时，栏头回落「新的对话」", async () => {
    useChatStore.setState({
      conversations: [
        {
          id: "c1",
          type: "agent",
          agent: {
            id: "system-assistant",
            name: "和鸣",
            avatar: null,
            owner_id: null,
            description: "",
          },
          unreadCount: 0,
        },
      ],
    });
    mockMessagesFetch([]);
    render(<ChatPage />);

    expect(await screen.findByRole("heading", { level: 2, name: "新的对话" })).toBeInTheDocument();
  });

  /**
   * 会话进度栏（d.147.4.88）：开合收在 ChatPage header 右上角，不再挂在全局顶栏。
   * 收起时整条不渲染（主区自然铺满），开合状态进 `aria-expanded` 让读屏也能感知。
   */
  it("「会话进度」按钮开合右侧面板：aria-expanded 同步，关闭/再点都能收起", async () => {
    mockMessagesFetch([]);
    render(<ChatPage />);

    const toggle = await screen.findByRole("button", { name: "会话进度" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("complementary", { name: "会话进度" })).toBeNull();

    fireEvent.click(toggle);
    const panel = await screen.findByRole("complementary", { name: "会话进度" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(within(panel).getByRole("heading", { level: 2, name: "会话进度" })).toBeInTheDocument();
    expect(
      within(panel).getByRole("heading", { level: 2, name: "这一轮还没有进度" }),
    ).toBeInTheDocument();

    fireEvent.click(within(panel).getByRole("button", { name: "关闭会话进度" }));
    await waitFor(() =>
      expect(screen.queryByRole("complementary", { name: "会话进度" })).toBeNull(),
    );
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    // 按钮本身也是开合开关：再点打开、再点收起
    fireEvent.click(toggle);
    expect(await screen.findByRole("complementary", { name: "会话进度" })).toBeInTheDocument();
    fireEvent.click(toggle);
    await waitFor(() =>
      expect(screen.queryByRole("complementary", { name: "会话进度" })).toBeNull(),
    );
  });

  /**
   * d.147.4.90：导出/下载整条链删除（导出文件与平台能力重叠，且会暴露明文落盘）。
   * 会话语义只保留「在会话内搜索」。
   */
  it("导出/下载链已删除：没有导出入口、没有消息多选工具条，会话内搜索保留", async () => {
    mockMessagesFetch([msg("m1", "第一条", "2026-10-14T01:00:00.000Z")]);
    render(<ChatPage />);
    // 栏头标题会回落成首条用户消息，所以「第一条」会出现两次（栏头 + 消息体）。
    await screen.findAllByText("第一条");

    expect(screen.queryByRole("button", { name: "导出会话" })).toBeNull();
    expect(screen.queryByRole("button", { name: "选择消息导出" })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: /导出/ })).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(screen.queryByText(/已导出/)).toBeNull();

    // 会话内搜索不是导出，保留
    expect(screen.getByRole("button", { name: "搜索会话" })).toBeInTheDocument();
  });
});

/**
 * T32：编排条 + 三个视图页签（对话 / 轨迹 / 上下文）。
 *
 * 这里验证「壳层接线」：默认停在对话、切页签换面板、chips 反映真实计数并跳页、
 * 以及「切走再切回输入框草稿仍在」——它依赖 chat 面板用 hidden 保活而不是卸载。
 * 三个页签内部各自的内容（轨迹文案、上下文预算口径）由
 * components/chat/{OrchestrationBar,TrajectoryView,ContextView}.test.tsx 覆盖。
 */
describe("ChatPage · 编排条与视图页签（T32）", () => {
  const setup = async () => {
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    mockMessagesFetch([]);
    render(<ChatPage />);
    await waitFor(() =>
      expect(screen.getByPlaceholderText("输入消息…")).toBeInTheDocument(),
    );
    bindAssistant();
    return send;
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
    vi.mocked(connectWs).mockReset();
    vi.mocked(connectWs).mockReturnValue({ send: vi.fn(), close: vi.fn() });
    vi.mocked(hasSubtle).mockReturnValue(true);
    vi.mocked(sealMessage).mockReset();
    vi.mocked(sealMessage).mockImplementation(stubSeal as never);
    vi.mocked(streamChat).mockReset();
    vi.mocked(streamChat).mockResolvedValue("");
    useLlmStore.setState({ profiles: [], bindings: {}, prompts: {} });
    useAuthStore.setState({ token: "t1", user: me, status: "authed", error: null });
    useUiStore.setState({ page: "chat", activeConversationId: "c1" });
    useChatStore.setState({
      conversations: [
        {
          id: "c1",
          type: "agent",
          agent: {
            id: "system-assistant",
            name: "和小鸣",
            avatar: null,
            owner_id: null,
            description: "",
          },
          title: "周会纪要",
          unreadCount: 0,
        },
      ],
      messages: {},
      messagesLoading: {},
      messagesError: {},
      streaming: {},
      streamOwner: {},
      plainById: {},
      pendingE2e: {},
    });
  });

  it("默认停在「对话」：页签 aria-selected 正确、对话面板可见（无 hidden）", async () => {
    await setup();
    expect(screen.getByRole("tab", { name: "对话" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "轨迹" })).toHaveAttribute("aria-selected", "false");
    expect(screen.getByRole("tab", { name: "上下文" })).toHaveAttribute("aria-selected", "false");

    const chatPanel = document.getElementById("chat-view-panel-chat")!;
    expect(chatPanel).toHaveAttribute("role", "tabpanel");
    expect(chatPanel.className).not.toContain("hidden");
    expect(screen.queryByRole("tabpanel", { name: "轨迹" })).toBeNull();
    expect(screen.queryByRole("tabpanel", { name: "上下文" })).toBeNull();
  });

  it("切「轨迹」：出轨迹面板与空态文案，对话面板保留在 DOM 里但 hidden（草稿不丢）", async () => {
    await setup();
    fireEvent.change(screen.getByPlaceholderText("输入消息…"), {
      target: { value: "还没发出去的草稿" },
    });

    fireEvent.click(screen.getByRole("tab", { name: "轨迹" }));
    const trail = await screen.findByRole("tabpanel", { name: "轨迹" });
    expect(within(trail).getByRole("heading", { level: 2, name: "还没有轨迹" }))
      .toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "轨迹" })).toHaveAttribute("aria-selected", "true");

    // 对话面板不卸载：只加 hidden，所以草稿/滚动/搜索状态都还在
    const chatPanel = document.getElementById("chat-view-panel-chat")!;
    expect(chatPanel.className).toContain("hidden");
    expect(screen.getByPlaceholderText("输入消息…")).toHaveValue("还没发出去的草稿");
  });

  it("切「上下文」：出上下文面板，窗口占用条 aria-valuenow 是数字、明细三行齐全", async () => {
    await setup();
    fireEvent.click(screen.getByRole("tab", { name: "上下文" }));
    const context = await screen.findByRole("tabpanel", { name: "上下文" });
    const bar = within(context).getByRole("progressbar", { name: "上下文窗口占用" });
    expect(Number(bar.getAttribute("aria-valuenow"))).toBeGreaterThanOrEqual(0);
    expect(within(context).getByRole("list", { name: "上下文明细" })).toBeInTheDocument();
  });

  it("chips 反映真实计数；没有模式 chip，也没有协作页入口", async () => {
    await setup();
    const orchestration = await screen.findByTestId("chat-orchestration");
    expect(within(orchestration).getByRole("heading", { level: 2, name: "周会纪要" }))
      .toBeInTheDocument();
    expect(document.querySelector('[data-chip="tools"]')!.textContent).toMatch(/^\d+ 个工具调用$/);
    expect(document.querySelector('[data-chip="tasks"]')!.textContent).toMatch(/^\d+ 个后台任务$/);
    // d.346：没有模式区分（标准/其他），「标准模式」chip 已删除。
    expect(document.querySelector('[data-chip="mode"]')).toBeNull();
    expect(screen.queryByText("标准模式")).not.toBeInTheDocument();
    // d.409：派发在对话里完成，那个挂名「多智能体协作」的接入页已删除。
    expect(document.querySelector('[data-chip="collab"]')).toBeNull();
    expect(screen.queryByRole("button", { name: "多智能体协作" })).toBeNull();
  });

  it("切走再切回：输入框草稿仍在（面板 hidden 保活，不是重新挂载）", async () => {
    await setup();
    const input = screen.getByPlaceholderText("输入消息…");
    fireEvent.change(input, { target: { value: "草稿：明天再发" } });
    expect(input).toHaveValue("草稿：明天再发");

    fireEvent.click(screen.getByRole("tab", { name: "轨迹" }));
    await screen.findByRole("tabpanel", { name: "轨迹" });
    fireEvent.click(screen.getByRole("tab", { name: "对话" }));

    const again = screen.getByPlaceholderText("输入消息…");
    expect(again).toBe(input);
    expect(again).toHaveValue("草稿：明天再发");
    expect(document.getElementById("chat-view-panel-chat")!.className).not.toContain("hidden");
  });

  it("任务清单渲染在输入栏上方：模型写入后立刻出现，清空后消失（d.158）", async () => {
    await setup();
    localStorage.removeItem(TODOS_KEY);
    resetTodoStore();
    expect(screen.queryByRole("region", { name: "任务清单" })).toBeNull();

    // 流式过程中写清单：不重新挂载组件，靠订阅刷新（长任务时用户当场就能看见进度）。
    act(() => {
      setTodos("c1", [
        { content: "读一遍现有实现", status: "completed" },
        { content: "改三个文件", status: "in_progress" },
        { content: "跑测试", status: "pending" },
      ]);
    });
    const panel = await screen.findByRole("region", { name: "任务清单" });
    expect(within(panel).getByText("改三个文件")).toBeInTheDocument();
    expect(within(panel).getByRole("status").textContent).toBe("已完成 1/3 · 进行中 1");
    // 位置在输入框之前（DOM 顺序），不是浮在消息流里
    const input = screen.getByPlaceholderText("输入消息…");
    expect(panel.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    act(() => clearTodos("c1"));
    expect(screen.queryByRole("region", { name: "任务清单" })).toBeNull();
    localStorage.removeItem(TODOS_KEY);
    resetTodoStore();
  });

  it("I3g 计划模式默认关闭：普通对话的系统提示词不能写成只读（d.173）", async () => {
    await setupAgentChat();
    bindAssistant();
    localStorage.clear();
    resetPlanMode();

    const seen: Parameters<typeof streamChat>[1][] = [];
    vi.mocked(streamChat).mockImplementation(async (_profile, messages) => {
      seen.push(messages);
      return "";
    });

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "@和小鸣 先别改，看看现状" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
    await waitFor(() => expect(seen.length).toBe(1));
    expect(seen[0][0].content).not.toContain("## 计划模式");
    expect(screen.getByRole("button", { name: /计划模式/ })).toHaveAttribute("aria-pressed", "false");
    localStorage.removeItem(PLAN_MODE_KEY);
    resetPlanMode();
  });

  it("I3g2 计划模式开启：这一轮的系统提示词写明只读，按钮 aria 与存储同步（d.173）", async () => {
    await setupAgentChat();
    bindAssistant();
    localStorage.clear();
    resetPlanMode();

    const toggle = screen.getByRole("button", { name: /计划模式/ });
    fireEvent.click(toggle);
    await waitFor(() => expect(toggle).toHaveAttribute("aria-pressed", "true"));
    expect(loadPlanMode("c1")).toBe(true);

    const seen: Parameters<typeof streamChat>[1][] = [];
    vi.mocked(streamChat).mockImplementation(async (_profile, messages) => {
      seen.push(messages);
      return "";
    });

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "@和小鸣 那就先出方案" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
    await waitFor(() => expect(seen.length).toBe(1));
    expect(promptText(seen[0])).toContain("## 计划模式（本轮只读，不改东西）");
    expect(promptText(seen[0])).toContain("不是权限坏了，是用户选的");

    // 关掉：存储清掉、aria 复位（提示词形态由 runtimePrompt 的单测覆盖）
    fireEvent.click(toggle);
    await waitFor(() => expect(toggle).toHaveAttribute("aria-pressed", "false"));
    expect(loadPlanMode("c1")).toBe(false);
    localStorage.removeItem(PLAN_MODE_KEY);
    resetPlanMode();
  });
  it("I3h 计划就绪：一键「接受计划，开始执行」会关掉计划模式并发出执行口令（d.173）", async () => {
    await setupAgentChat();
    bindAssistant();
    localStorage.clear();
    resetPlanMode();

    // 先开计划模式（真实按钮：state / 存储 / 桥缓存三处一起变）
    const toggle = screen.getByRole("button", { name: /计划模式/ });
    fireEvent.click(toggle);
    await waitFor(() => expect(loadPlanMode("c1")).toBe(true));

    const seen: Parameters<typeof streamChat>[1][] = [];
    vi.mocked(streamChat).mockImplementation(async (_profile, messages) => {
      seen.push(messages);
      return "计划：先改 A，再跑测试。";
    });

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "@和小鸣 给个改法计划" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    // 这一轮只给方案 → 输入区上方出现「计划模式：这一轮只给了方案」
    const bar = await screen.findByText(/这一轮只给了方案/, undefined, { timeout: 5000 });
    expect(bar).toBeInTheDocument();
    expect(promptText(seen[0])).toContain("## 计划模式");

    // 点执行：计划模式关掉、存储清掉，并作为一条新用户消息发出执行口令
    fireEvent.click(screen.getByRole("button", { name: "接受计划，开始执行" }));
    await waitFor(() => expect(toggle).toHaveAttribute("aria-pressed", "false"));
    expect(loadPlanMode("c1")).toBe(false);
    await waitFor(() => expect(seen.length).toBe(2));
    // d.173：执行口令是 user 行正文；动态段尾插其后，按剥掉动态段的正文比对。
    expect(userBody(seen[1])).toBe(PLAN_EXECUTE_PROMPT);
    // 执行口令的这一轮不再是只读：提示词里没有计划模式那一段
    expect(promptText(seen[1])).not.toContain("## 计划模式");
    await waitFor(() => expect(screen.queryByText(/这一轮只给了方案/)).toBeNull());

    localStorage.removeItem(PLAN_MODE_KEY);
    resetPlanMode();
  });


  it("I3j 大段工具结果不再触发预算收口：照常跑完，不出「工具返回的内容太多」（d.350）", async () => {
    await setupAgentChat();
    bindAssistant();

    // 两次 file_read 各回 13000 字：旧实现在这里按累计 token 收口，逼用户点「继续」。
    localStorage.setItem(
      "heming.fileEdit.roots.v1",
      JSON.stringify({ roots: [{ name: "评测区", path: "D:/评测区", mode: "read" }], outOfRoot: "ask" }),
    );
    const big = "字".repeat(13000);
    (window as unknown as { __heming_files?: unknown }).__heming_files = {
      read: async ({ path }: { path: string }) => ({
        ok: true as const,
        content: big,
        bytes: big.length * 3,
        path,
      }),
      write: async () => ({ ok: false as const, error: "测试不写" }),
      pickRoot: async () => null,
    };

    let round = 0;
    vi.mocked(streamChat).mockImplementation(async (_profile, _messages, opts) => {
      round += 1;
      if (round === 1) {
        opts?.onToolCalls?.([
          { id: "r1", type: "function", function: { name: "file_read", arguments: JSON.stringify({ path: "a.md" }) } },
          { id: "r2", type: "function", function: { name: "file_read", arguments: JSON.stringify({ path: "b.md" }) } },
        ]);
        return "";
      }
      opts?.onDelta?.("两个文件都看完了，先给结论。");
      return "两个文件都看完了，先给结论。";
    });

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "@和小鸣 看看这两个文件" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    await waitFor(() => expect(screen.getByText(/两个文件都看完了/)).toBeInTheDocument(), { timeout: 8000 });
    expect(screen.queryByText(/工具返回的内容太多/)).toBeNull();
    expect(screen.queryByText(/回复「继续」/)).toBeNull();
    expect(round).toBe(2);

    delete (window as unknown as { __heming_files?: unknown }).__heming_files;
    localStorage.removeItem("heming.fileEdit.roots.v1");
  });

  it("I3i 本轮改过文件就出现「撤回本轮改动」，点一下真的走 file:undo（d.176）", async () => {
    await setupAgentChat();
    bindAssistant();

    // 一条可写根 + 假桌面桥：让文件工具真的被注入、真的被调用。
    const roots = { roots: [{ name: "评测区", path: "D:/评测区", mode: "write" }], outOfRoot: "ask" };
    localStorage.setItem("heming.fileEdit.roots.v1", JSON.stringify(roots));
    const undo = vi.fn(async ({ path }: { path: string }) => ({
      ok: true as const,
      path,
      restoredFrom: "2026-11-16T00:00:00.000Z",
      bytes: 3,
    }));
    const write = vi.fn(async ({ ops }: { ops: { path: string; content?: string }[] }) => ({
      ok: true as const,
      results: ops.map((op) => ({ path: op.path, ok: true })),
      written: ops.length,
    }));
    (window as unknown as { __heming_files?: unknown }).__heming_files = {
      read: async ({ path }: { path: string }) => ({
        ok: false as const,
        code: "not-found" as const,
        error: "文件不存在",
      }),
      write,
      undo,
      pickRoot: async () => null,
    };

    const seen: Parameters<typeof streamChat>[1][] = [];
    let round = 0;
    vi.mocked(streamChat).mockImplementation(async (_profile, messages, opts) => {
      seen.push(messages);
      round += 1;
      if (round === 1) {
        opts?.onToolCalls?.([
          {
            id: "w1",
            type: "function",
            function: { name: "file_write", arguments: JSON.stringify({ path: "notes/新.md", content: "你好\n" }) },
          },
        ]);
        return "";
      }
      return "写好了。";
    });

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "@和小鸣 建个说明文件" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    const bar = await screen.findByText(/改错了可以撤回/, undefined, { timeout: 5000 });
    expect(bar).toBeInTheDocument();
    expect(write).toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "撤回本轮改动" }));
    await waitFor(() => expect(undo).toHaveBeenCalledTimes(1));
    expect(undo.mock.calls[0][0]).toMatchObject({ path: "D:/评测区/notes/新.md" });
    await waitFor(() => expect(screen.queryByText(/改错了可以撤回/)).toBeNull());

    delete (window as unknown as { __heming_files?: unknown }).__heming_files;
    localStorage.removeItem("heming.fileEdit.roots.v1");
  });

  it("I3u 点「改动」能看清改成了什么：改动前来自备份、改动后来自当前文件（d.207.4.110）", async () => {
    await setupAgentChat();
    bindAssistant();

    const roots = { roots: [{ name: "评测区", path: "D:/评测区", mode: "write" }], outOfRoot: "ask" };
    localStorage.setItem("heming.fileEdit.roots.v1", JSON.stringify(roots));
    const write = vi.fn(async ({ ops }: { ops: { path: string; content?: string }[] }) => ({
      ok: true as const,
      results: ops.map((op) => ({ path: op.path, ok: true })),
      written: ops.length,
    }));
    const backupPreview = vi.fn(async ({ path }: { path: string }) => ({
      ok: true as const,
      path,
      at: "2026-11-17T00:00:00.000Z",
      bytes: 24,
      truncated: false,
      binary: false,
      text: "旧第一行\n旧第二行\n",
    }));
    const read = vi.fn(async ({ path }: { path: string }) => {
      // 只认目标文件：其它路径（例如 `.heming/hooks.json`）按真实桌面端回「没有这个文件」，
      // 否则 mock 会把正文喂给任何读取方（hooks 配置解析失败 → fail-closed 全拒）。
      if (!path.endsWith("notes/新.md")) {
        return { ok: false as const, code: "not-found", error: "没有这个文件" };
      }
      return { ok: true as const, content: "新第一行\n旧第二行\n", bytes: 24, path };
    });
    (window as unknown as { __heming_files?: unknown }).__heming_files = {
      read,
      write,
      undo: async () => ({ ok: false as const, error: "测试不撤" }),
      backupPreview,
      pickRoot: async () => null,
    };

    let round = 0;
    vi.mocked(streamChat).mockImplementation(async (_profile, _messages, opts) => {
      round += 1;
      if (round === 1) {
        // P0-B CAS：写文件前必须先读过同一路径，否则写会被闸门拦下（真实桌面端也是这样）。
        opts?.onToolCalls?.([
          {
            id: "r0",
            type: "function",
            function: { name: "file_read", arguments: JSON.stringify({ path: "notes/新.md" }) },
          },
        ]);
        return "";
      }
      if (round === 2) {
        opts?.onToolCalls?.([
          {
            id: "w1",
            type: "function",
            function: { name: "file_write", arguments: JSON.stringify({ path: "notes/新.md", content: "新第一行\n旧第二行\n" }) },
          },
        ]);
        return "";
      }
      return "写好了。";
    });

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "@和小鸣 改一下那行字" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    await screen.findByText(/改错了可以撤回/, undefined, { timeout: 5000 });
    fireEvent.click(screen.getByRole("button", { name: "看清单" }));
    fireEvent.click(screen.getByRole("button", { name: "看 新.md 改成了什么" }));

    const dialog = await screen.findByTestId("change-diff", undefined, { timeout: 5000 });
    // 改动前必须走备份预览（只读、不消费），改动后必须读当前文件
    expect(backupPreview).toHaveBeenCalledWith(
      expect.objectContaining({ path: "D:/评测区/notes/新.md" }),
    );
    expect(read).toHaveBeenCalledWith(expect.objectContaining({ path: "D:/评测区/notes/新.md" }));
    expect(dialog.textContent).toContain("新增 1 行 · 删除 1 行");
    expect(screen.getByTestId("diff-row-del").textContent).toContain("旧第一行");
    expect(screen.getByTestId("diff-row-add").textContent).toContain("新第一行");

    fireEvent.click(screen.getByRole("button", { name: "知道了" }));
    await waitFor(() => expect(screen.queryByTestId("change-diff")).toBeNull());

    delete (window as unknown as { __heming_files?: unknown }).__heming_files;
    localStorage.removeItem("heming.fileEdit.roots.v1");
  });

  it("引用里没读到的文件，界面上直说「模型看不到」（d.222）", async () => {
    await setupAgentChat();
    bindAssistant();

    const roots = { roots: [{ name: "评测区", path: "D:/评测区", mode: "write" }], outOfRoot: "ask" };
    localStorage.setItem("heming.fileEdit.roots.v1", JSON.stringify(roots));
    (window as unknown as { __heming_files?: unknown }).__heming_files = {
      // 选择器只用 glob 列路径；内容由发送路径上的 read 读，这里故意读失败（文件被删/移走）
      glob: async () => ({ ok: true as const, paths: ["D:/评测区/notes/旧.md"] }),
      read: async () => ({ ok: false as const, code: "not-found", error: "没有这个文件" }),
      write: async () => ({ ok: true as const, results: [], written: 1 }),
      pickRoot: async () => null,
    };

    vi.mocked(streamChat).mockImplementation(async (_profile, _messages, opts) => {
      opts?.onDelta?.("没看到那份文件。");
      return "没看到那份文件。";
    });

    fireEvent.click(screen.getByRole("button", { name: "更多操作" }));
    fireEvent.click(
      within(screen.getByRole("menu", { name: "更多操作菜单" })).getByRole("menuitem", {
        name: "工作区文件（引用内容，不上传）",
      }),
    );
    const picker = await screen.findByRole("dialog", { name: "引用工作区文件" });
    fireEvent.click(await within(picker).findByRole("checkbox", { name: /旧\.md/ }));
    fireEvent.click(within(picker).getByRole("button", { name: "确定引用" }));

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "@和小鸣 看看引用的文件" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    const issue = await screen.findByTestId("file-ref-issue", undefined, { timeout: 5000 });
    // 说清是哪个文件、说清后果（模型这一轮确实没看到），而不是沉默
    expect(issue.textContent).toContain("旧.md");
    expect(issue.textContent).toContain("没读进来");
    expect(issue.textContent).toContain("模型看不到这些内容");

    delete (window as unknown as { __heming_files?: unknown }).__heming_files;
    localStorage.removeItem("heming.fileEdit.roots.v1");
  });

  it("I3k `/compact` 本地压缩历史：不产生用户消息，结果写成提示（d.183）", async () => {
    const long = "……".repeat(300);
    await setupAgentChat([
      msg("c1", `第一轮 ${long}`, "2026-10-14T01:00:00.000Z"),
      { ...msg("c2", `第一段回答 ${long}`, "2026-10-14T01:01:00.000Z"), senderType: "agent", senderId: "system-assistant" },
      msg("c3", `第二轮 ${long}`, "2026-10-14T01:02:00.000Z"),
      { ...msg("c4", `第二段回答 ${long}`, "2026-10-14T01:03:00.000Z"), senderType: "agent", senderId: "system-assistant" },
    ]);
    bindAssistant();
    vi.mocked(streamChat).mockResolvedValue("意图：压缩历史；结论：早期内容已归档；待办：无");

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "/compact" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    expect(await screen.findByText(/已压缩 \d+ 条早期消息/, undefined, { timeout: 8000 })).toBeInTheDocument();
    // 命令本身不落库：界面上不该出现「/compact」这条用户消息
    expect(screen.queryByText("/compact")).toBeNull();
    // 摘要写进手动键，下一次真正发请求时一次性生效（不是依赖缓存命中）
    const saved = JSON.parse(localStorage.getItem("heming.contextManual.v1") ?? "{}") as Record<string, unknown>;
    expect(Object.keys(saved)).toContain("c1");
  }, 30_000);

  it("I3l 输入 `/` 弹出命令面板；补全后执行，且不把命令当消息发出去（d.184）", async () => {
    const long = "……".repeat(300);
    await setupAgentChat([
      msg("d1", `第一轮 ${long}`, "2026-10-14T01:00:00.000Z"),
      { ...msg("d2", `回答 ${long}`, "2026-10-14T01:01:00.000Z"), senderType: "agent", senderId: "system-assistant" },
      msg("d3", `第二轮 ${long}`, "2026-10-14T01:02:00.000Z"),
      { ...msg("d4", `回答 ${long}`, "2026-10-14T01:03:00.000Z"), senderType: "agent", senderId: "system-assistant" },
    ]);
    bindAssistant();
    vi.mocked(streamChat).mockResolvedValue("意图：压缩；结论：归档；待办：无");

    const input = screen.getByPlaceholderText("输入消息…");
    fireEvent.change(input, { target: { value: "/" } });
    expect(await screen.findByRole("listbox", { name: "可用命令" })).toBeInTheDocument();

    // 第一次 Enter：补全成完整命令，面板收起（此时还没执行）
    fireEvent.keyDown(input, { key: "Enter" });
    expect((input as HTMLTextAreaElement).value).toBe("/compact");
    expect(screen.queryByRole("listbox", { name: "可用命令" })).toBeNull();

    // 第二次 Enter：执行本地命令，结果写进提示位，不产生用户消息
    fireEvent.keyDown(input, { key: "Enter" });
    expect(await screen.findByText(/已压缩 \d+ 条早期消息/, undefined, { timeout: 15_000 })).toBeInTheDocument();
    expect(screen.queryByText("/compact")).toBeNull();
  }, 30_000);

  it("I3m 展开清单后可以只撤一个文件，其余保留（d.185）", async () => {
    await setupAgentChat();
    bindAssistant();

    const roots = { roots: [{ name: "评测区", path: "D:/评测区", mode: "write" }], outOfRoot: "ask" };
    localStorage.setItem("heming.fileEdit.roots.v1", JSON.stringify(roots));
    const undo = vi.fn(async ({ path }: { path: string }) => ({
      ok: true as const,
      path,
      restoredFrom: "2026-11-16T00:00:00.000Z",
      bytes: 3,
    }));
    const write = vi.fn(async ({ ops }: { ops: { path: string; content?: string }[] }) => ({
      ok: true as const,
      results: ops.map((op) => ({ path: op.path, ok: true })),
      written: ops.length,
    }));
    (window as unknown as { __heming_files?: unknown }).__heming_files = {
      read: async ({ path }: { path: string }) => ({ ok: false as const, code: "not-found" as const, error: "文件不存在" }),
      write,
      undo,
      pickRoot: async () => null,
    };

    let round = 0;
    vi.mocked(streamChat).mockImplementation(async () => {
      round += 1;
      return round === 1 ? "" : "两个都写好了。";
    });
    // 第一轮返回两个工具调用：两个文件都落盘，清单里应有两行。
    const original = vi.mocked(streamChat).getMockImplementation();
    vi.mocked(streamChat).mockImplementation(async (_profile, messages, opts) => {
      round += 1;
      if (round === 1) {
        opts?.onToolCalls?.([
          {
            id: "w1",
            type: "function",
            function: { name: "file_write", arguments: JSON.stringify({ path: "notes/a.md", content: "甲\n" }) },
          },
          {
            id: "w2",
            type: "function",
            function: { name: "file_write", arguments: JSON.stringify({ path: "notes/b.md", content: "乙\n" }) },
          },
        ]);
        return "";
      }
      return original ? await original(_profile, messages, opts) : "两个都写好了。";
    });

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "@和小鸣 建两个文件" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    await screen.findByText(/改错了可以撤回/, undefined, { timeout: 5000 });
    fireEvent.click(screen.getByRole("button", { name: "看清单" }));
    expect(screen.getByRole("list", { name: "本轮改动的文件" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "撤回 a.md" }));
    await waitFor(() => expect(undo).toHaveBeenCalledTimes(1));
    expect(undo.mock.calls[0][0]).toMatchObject({ path: "D:/评测区/notes/a.md" });

    // 只撤一个：提示说明其它改动保留，清单里只剩 b.md
    expect(await screen.findByText(/已撤回 a\.md，本轮其它改动保留/)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("button", { name: "撤回 a.md" })).toBeNull());
    expect(screen.getByRole("button", { name: "撤回 b.md" })).toBeInTheDocument();

    delete (window as unknown as { __heming_files?: unknown }).__heming_files;
    localStorage.removeItem("heming.fileEdit.roots.v1");
  }, 30_000);

  it("I3n 任务清单回灌进本轮提示词：压缩/重启后模型仍有进度基线（d.192）", async () => {
    await setupAgentChat();
    bindAssistant();

    setTodos("c1", [
      { content: "读三份文档", status: "completed" },
      { content: "改 config.md", status: "in_progress" },
      { content: "跑测试", status: "pending" },
    ]);

    vi.mocked(streamChat).mockResolvedValue("好，接着改。");
    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "@和小鸣 接着做" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    await waitFor(() => expect(streamChat).toHaveBeenCalled());
    const firstCall = vi.mocked(streamChat).mock.calls[0];
    // d.192：清单随动态段尾插到本轮 user 消息，不再写在 system 里；整轮合起来看。
    const systemPrompt = promptText(firstCall[1]);
    expect(systemPrompt).toContain("## 当前任务清单（1/3 已完成，1 项进行中）");
    expect(systemPrompt).toContain("- [x] 读三份文档");
    expect(systemPrompt).toContain("- [>] 改 config.md");
    expect(systemPrompt).toContain("- [ ] 跑测试");

    localStorage.removeItem(TODOS_KEY);
    resetTodoStore();
  }, 30_000);

  it("I3o `/status` 本地自检：不发请求、命令不落库，结果列清环境（d.193）", async () => {
    await setupAgentChat();
    bindAssistant();
    vi.mocked(streamChat).mockClear();

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "/status" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    expect(await screen.findByText(/环境自检/, undefined, { timeout: 8000 })).toBeInTheDocument();
    // 自检是本地命令：不发给模型，也不在历史里留一条「/status」
    expect(streamChat).not.toHaveBeenCalled();
    expect(screen.queryByText("/status")).toBeNull();
    expect(screen.getByText(/计划模式：/)).toBeInTheDocument();
    expect(screen.getByText(/可撤回改动：/)).toBeInTheDocument();
  }, 30_000);

  /**
   * d.287：`/status` 也要报「工作区定义了几个自定义子代理」。
   *
   * 定义文件躺在仓库里，用户不打开 `/status` 就没有别的入口知道「可以让子代理按
   * 某份专门要求干活」；这一例把「effect 读定义 → 计数进自检」这条线钉住。
   */
  it("I3z `/status` 报工作区自定义子代理个数（d.287）", async () => {
    await setupAgentChat();
    bindAssistant();
    vi.mocked(streamChat).mockClear();

    const roots = { roots: [{ name: "评测区", path: "D:/评测区", mode: "write" }], outOfRoot: "ask" };
    localStorage.setItem("heming.fileEdit.roots.v1", JSON.stringify(roots));
    let agentsRead = 0;
    (window as unknown as { __heming_files?: unknown }).__heming_files = {
      glob: async ({ pattern }: { pattern: string }) =>
        pattern.includes(".heming/agents")
          ? { ok: true as const, paths: [".heming/agents/review.md"] }
          : { ok: true as const, paths: [] },
      read: async ({ path }: { path: string }) => {
        if (path.includes("review.md")) {
          agentsRead += 1;
          return {
            ok: true as const,
            content: "# 安全审查\n> 只挑能被利用的问题\n按威胁模型逐条对入口、权限、数据落点。",
            bytes: 30,
          };
        }
        return { ok: false as const, code: "not-found" as const, error: "没有这个文件" };
      },
      write: async () => ({ ok: true as const, results: [], written: 0 }),
      pickRoot: async () => null,
    };

    // 先打个字触发重渲染（根目录键变了，读定义的 effect 才会跑），等它真读完再自检——
    // 否则 /status 会比定义先算出来，淘汰掉的就成了「功能没生效」的假红。
    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "/" } });
    await waitFor(() => expect(agentsRead).toBeGreaterThan(0), { timeout: 8000 });
    await act(async () => {
      await Promise.resolve();
    });

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "/status" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    expect(await screen.findByText(/另有 1 个自定义子代理/, undefined, { timeout: 8000 })).toBeInTheDocument();
    expect(screen.getByText(/\.heming\/agents\/\*\.md/)).toBeInTheDocument();

    delete (window as unknown as { __heming_files?: unknown }).__heming_files;
    localStorage.removeItem("heming.fileEdit.roots.v1");
  }, 30_000);

  /**
   * d.290：`/rewind` 也是本地命令，且「没有检查点」时要说清怎么才会有。
   *
   * 这条线容易退化成静默失败：用户打 `/rewind` 却什么都没发生，会以为功能坏了。
   */
  it("I3-rewind `/rewind` 没有检查点时讲清怎么产生，不发模型（d.290）", async () => {
    await setupAgentChat();
    bindAssistant();
    vi.mocked(streamChat).mockClear();
    resetRewindCheckpoints();

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "/rewind" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    expect(await screen.findByText(/还没有可回滚的检查点/, undefined, { timeout: 8000 })).toBeInTheDocument();
    expect(streamChat).not.toHaveBeenCalled();
  }, 30_000);

  /**
   * d.290：`/rewind 1` 真把检查点里的原文写回去。
   *
   * 种一条检查点 → 发命令 → 断言写盘请求里有「原内容」且没有多余 op，
   * 同时确认退回去的那轮记账被丢掉了（不然可以无限重退同一轮）。
   */
  it("I3-rewind `/rewind 1` 把文件写回原内容并丢掉那轮的记账（d.290）", async () => {
    await setupAgentChat();
    bindAssistant();
    vi.mocked(streamChat).mockClear();
    resetRewindCheckpoints();
    localStorage.setItem(
      "heming.fileEdit.roots.v1",
      JSON.stringify({ roots: [{ name: "评测区", path: "D:/评测区", mode: "write" }], outOfRoot: "ask" }),
    );
    recordTurnCheckpoint("c1", {
      at: Date.now() - 60_000,
      files: [{ path: "D:/评测区/a.ts", before: "旧内容" }],
    });
    const write = vi.fn(async (_payload: { ops: unknown[] }) => ({
      ok: true as const,
      results: [],
      written: 1,
      deleted: 0,
    }));
    (window as unknown as { __heming_files?: unknown }).__heming_files = {
      read: async () => ({ ok: false as const, code: "not-found" as const, error: "没有这个文件" }),
      write,
      pickRoot: async () => null,
    };

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "/rewind 1" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    expect(await screen.findByText(/已退回 1 轮：还原 1 个文件/, undefined, { timeout: 8000 })).toBeInTheDocument();
    expect(write).toHaveBeenCalledTimes(1);
    expect(vi.mocked(write).mock.calls[0]![0]).toMatchObject({
      ops: [{ kind: "write", path: "D:/评测区/a.ts", content: "旧内容" }],
    });
    expect(streamChat).not.toHaveBeenCalled();

    // 已退过：再发一次就「没有 1 轮可退」
    await act(async () => {
      fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "/rewind 1" } });
      fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
    });
    expect(await screen.findByText(/没有 1 轮可退/, undefined, { timeout: 8000 })).toBeInTheDocument();

    delete (window as unknown as { __heming_files?: unknown }).__heming_files;
    localStorage.removeItem("heming.fileEdit.roots.v1");
    resetRewindCheckpoints();
  }, 30_000);

  /**
   * d.335：命令造成的改动没有原文，`/rewind` 必须把它说出来。
   *
   * 只跑命令、没走写工具的那一轮以前连检查点都不留，于是 `/rewind` 会说「都退回去了」——
   * 用户以为脚本生成/删除的东西也回来了。这一例锁两件事：命令进检查点、回执里点名。
   */
  it("I3-rewind `/rewind 1` 会讲清命令改的东西退不回去（d.335）", async () => {
    await setupAgentChat();
    bindAssistant();
    vi.mocked(streamChat).mockClear();
    resetRewindCheckpoints();
    localStorage.setItem(
      "heming.fileEdit.roots.v1",
      JSON.stringify({ roots: [{ name: "评测区", path: "D:/评测区", mode: "write" }], outOfRoot: "ask" }),
    );
    // 只跑了命令、一个文件也没写工具改过——正是最容易被误以为「退干净了」的那一轮
    recordTurnCheckpoint("c1", { at: Date.now() - 60_000, files: [], commands: ["pnpm build", "rm -rf dist"] });
    // 有桥才走得到回退流程（这一轮没有文件要写，write 不该被调用）
    const write = vi.fn(async () => ({ ok: true as const, results: [], written: 0, deleted: 0 }));
    (window as unknown as { __heming_files?: unknown }).__heming_files = {
      read: async () => ({ ok: false as const, code: "not-found" as const, error: "没有这个文件" }),
      write,
      pickRoot: async () => null,
    };

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "/rewind 1" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    expect(await screen.findByText(/跑过 2 条命令/, undefined, { timeout: 8000 })).toBeInTheDocument();
    expect(screen.getByText(/命令改了哪些文件这里看不到，也没有原文，退不回去/)).toBeInTheDocument();
    expect(screen.getByText(/`pnpm build`、`rm -rf dist`/)).toBeInTheDocument();
    expect(streamChat).not.toHaveBeenCalled();

    delete (window as unknown as { __heming_files?: unknown }).__heming_files;
    localStorage.removeItem("heming.fileEdit.roots.v1");
    resetRewindCheckpoints();
  }, 30_000);

  /**
   * d.292：`/rewind 1` 连对话一起退。
   *
   * 只退文件是半个回滚——用户得自己翻上去删掉那几轮、再把说过的话重新打一遍。
   * 这一例锁三件事：边界之后的消息真的删了（服务端接口 + 本地镜像）、
   * 当时的提问被放回输入框、老检查点（没记边界）绝不当作「空会话全删」。
   */
  it("I3-rewind `/rewind 1` 把对话也退到那一轮之前，并把提问放回输入框（d.292）", async () => {
    await setupAgentChat([msg("m1", "第一轮的问题", "2026-10-14T01:00:00.000Z"), msg("m2", "第二轮的问题", "2026-10-14T01:01:00.000Z")]);
    bindAssistant();
    vi.mocked(streamChat).mockClear();
    resetRewindCheckpoints();
    localStorage.setItem(
      "heming.fileEdit.roots.v1",
      JSON.stringify({ roots: [{ name: "评测区", path: "D:/评测区", mode: "write" }], outOfRoot: "ask" }),
    );
    recordTurnCheckpoint("c1", {
      at: Date.now() - 60_000,
      files: [{ path: "D:/评测区/a.ts", before: "旧内容" }],
      afterMessageId: "m1",
      prompt: "把这段改成异步",
    });
    (window as unknown as { __heming_files?: unknown }).__heming_files = {
      read: async () => ({ ok: false as const, code: "not-found" as const, error: "没有这个文件" }),
      write: vi.fn(async () => ({ ok: true as const, results: [], written: 1, deleted: 0 })),
      pickRoot: async () => null,
    };
    // 在底座 fetch 上补一条删除接口，并记下请求体（既有分支原样转发）
    const deletes: { convId: string; ids: string[] }[] = [];
    const baseFetch = vi.mocked(globalThis.fetch).getMockImplementation()!;
    vi.mocked(globalThis.fetch).mockImplementation((input, init) => {
      const url = String(input);
      const match = /^\/api\/conversations\/([^/]+)\/messages\/delete$/.exec(url);
      if (match) {
        const body = JSON.parse(String(init?.body ?? "{}")) as { ids: string[] };
        deletes.push({ convId: match[1]!, ids: body.ids });
        return Promise.resolve(jsonRes({ ok: true, removed: body.ids.length }));
      }
      return baseFetch(input, init) as Promise<Response>;
    });

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "/rewind 1" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    expect(await screen.findByText(/对话退了 1 条，你那句提问已放回输入框/, undefined, { timeout: 8000 })).toBeInTheDocument();
    expect(deletes).toEqual([{ convId: "c1", ids: ["m2"] }]);
    // 本地镜像同步摘掉：不刷新也不该再看到第二轮
    expect(screen.queryByText("第二轮的问题")).not.toBeInTheDocument();
    expect(screen.getByText("第一轮的问题")).toBeInTheDocument();
    expect((screen.getByPlaceholderText("输入消息…") as HTMLTextAreaElement).value).toBe("把这段改成异步");
    expect(streamChat).not.toHaveBeenCalled();

    delete (window as unknown as { __heming_files?: unknown }).__heming_files;
    localStorage.removeItem("heming.fileEdit.roots.v1");
    resetRewindCheckpoints();
  }, 30_000);

  /**
   * d.294：单条消息重答。
   *
   * 这一例锁「最后一轮不用二次确认」：用户点重答的意思已经很明确，再问一句只是挡路。
   * 同时锁住删除范围必须是**成对的**（提问 + 回答）——只删回答会留下一句没人答的提问，
   * 再把同一句发一遍就变成问了两遍。
   */
  it("I3-regen 最后一个回答：点重答就撤掉这一问一答并重新答（d.294）", async () => {
    await setupAgentChat([
      msg("m1", "把登录改成扫码", "2026-10-14T01:00:00.000Z"),
      agentMsg("m2", "改好了", "2026-10-14T01:01:00.000Z"),
    ]);
    bindAssistant();
    vi.mocked(streamChat).mockClear();
    const deletes: string[][] = [];
    const deleted = new Set<string>();
    const baseFetch = vi.mocked(globalThis.fetch).getMockImplementation()!;
    vi.mocked(globalThis.fetch).mockImplementation(async (input, init) => {
      const url = String(input);
      const match = /^\/api\/conversations\/([^/]+)\/messages\/delete$/.exec(url);
      if (match) {
        const body = JSON.parse(String(init?.body ?? "{}")) as { ids: string[] };
        deletes.push(body.ids);
        body.ids.forEach((id) => deleted.add(id));
        return jsonRes({ ok: true, removed: body.ids.length });
      }
      const response = (await baseFetch(input, init)) as Response;
      // 删过的消息不该再出现在历史接口里（真服务端就是这样；否则重答后会「复活」）
      if (deleted.size > 0 && /\/messages(?:\?|$)/.test(url)) {
        const rows = (await response.clone().json()) as { id: string }[];
        return jsonRes(rows.filter((row) => !deleted.has(row.id)));
      }
      return response;
    });

    fireEvent.click(screen.getByLabelText("重新回答这一轮"));
    await waitFor(() => expect(deletes).toEqual([["m1", "m2"]]), { timeout: 8000 });
    // 本地镜像同步摘掉：不刷新也不该再看到刚才那句回答
    await waitFor(() => expect(screen.queryByText("改好了")).not.toBeInTheDocument(), { timeout: 8000 });
    expect(await screen.findByText("正在重答。", undefined, { timeout: 8000 })).toBeInTheDocument();
    // 真的又发了一次同一句提问（不是「删完就完了」）
    await waitFor(() => expect(vi.mocked(streamChat)).toHaveBeenCalled(), { timeout: 8000 });
    const outbound = vi.mocked(streamChat).mock.calls.at(-1)![1].map((r) => String(r.content ?? "")).join("\n");
    expect(outbound).toContain("把登录改成扫码");
  }, 30_000);

  /**
   * d.294：中间那条回答的重答要二次确认。
   *
   * 删掉后面几轮是不可撤销的（服务端没有软删除），所以先把「会删几条」说具体；
   * 取消必须真的什么都不做——不能先删后问。
   */
  it("I3-regen 中间的回答：先问清会删后面几条，取消则什么都不动（d.294）", async () => {
    await setupAgentChat([
      msg("m1", "第一问", "2026-10-14T01:00:00.000Z"),
      agentMsg("m2", "第一答", "2026-10-14T01:01:00.000Z"),
      msg("m3", "第二问", "2026-10-14T01:02:00.000Z"),
      agentMsg("m4", "第二答", "2026-10-14T01:03:00.000Z"),
    ]);
    bindAssistant();
    vi.mocked(streamChat).mockClear();
    const deletes: string[][] = [];
    const baseFetch = vi.mocked(globalThis.fetch).getMockImplementation()!;
    vi.mocked(globalThis.fetch).mockImplementation((input, init) => {
      const match = /^\/api\/conversations\/([^/]+)\/messages\/delete$/.exec(String(input));
      if (match) {
        const body = JSON.parse(String(init?.body ?? "{}")) as { ids: string[] };
        deletes.push(body.ids);
        return Promise.resolve(jsonRes({ ok: true, removed: body.ids.length }));
      }
      return baseFetch(input, init) as Promise<Response>;
    });

    fireEvent.click(screen.getAllByLabelText("重新回答这一轮")[0]!);
    const group = await screen.findByRole("group", { name: "重答确认" }, { timeout: 8000 });
    expect(group).toHaveTextContent("后面还有 2 条消息");

    fireEvent.click(within(group).getByRole("button", { name: "取消" }));
    await waitFor(() => expect(screen.queryByRole("group", { name: "重答确认" })).not.toBeInTheDocument(), {
      timeout: 8000,
    });
    expect(deletes).toEqual([]);
    expect(streamChat).not.toHaveBeenCalled();

    // 再点一次、这次确认：删的是这条提问之后的全部消息
    fireEvent.click(screen.getAllByLabelText("重新回答这一轮")[0]!);
    const again = await screen.findByRole("group", { name: "重答确认" }, { timeout: 8000 });
    fireEvent.click(within(again).getByRole("button", { name: "确认重答" }));
    await waitFor(() => expect(deletes).toEqual([["m1", "m2", "m3", "m4"]]), { timeout: 8000 });
    expect(await screen.findByText(/已撤掉这一轮和它后面的 2 条/, undefined, { timeout: 8000 })).toBeInTheDocument();
  }, 30_000);

  /**
   * d.300：断线期间的删除收不到广播（`messages_deleted` 是广播，不在线就错过了）。
   * 重连必须对一次齐——把「服务端已经没有」的那几条摘掉，而不是只做合并。
   */
  it("I3-resync 断线重连按服务端对齐：别处删掉的几条消失并提示（d.300）", async () => {
    const m1 = msg("m1", "第一轮的问题", "2026-10-14T02:00:00.000Z");
    const m2 = agentMsg("m2", "第一轮的回答", "2026-10-14T02:01:00.000Z");
    const m3 = agentMsg("m3", "第二轮的回答", "2026-10-14T02:02:00.000Z");
    const send = vi.fn();
    vi.mocked(connectWs).mockReturnValue({ send, close: vi.fn() } satisfies WsHandle);
    // 首拉三条；重连那一拉只剩两条（m3 在断线期间被别处删了）
    mockMessagesFetch([m1, m2, m3], [m1, m2]);
    render(<ChatPage />);
    await act(async () => {});
    expect(await screen.findByText("第二轮的回答", undefined, { timeout: 8000 })).toBeInTheDocument();

    // 断线 → 重连（同一条 handlers，`hadClosed` 由此置位）
    await act(async () => {
      lastHandlers().onClose?.();
    });
    await act(async () => {
      lastHandlers().onOpen?.();
    });

    await waitFor(() => expect(screen.queryByText("第二轮的回答")).not.toBeInTheDocument(), {
      timeout: 8000,
    });
    expect(screen.getByText("第一轮的回答")).toBeInTheDocument();
    expect(
      await screen.findByText(/断线期间别处删掉了 1 条消息/, undefined, { timeout: 8000 }),
    ).toBeInTheDocument();
  }, 30_000);

  /**
   * d.219：`/init` 与其它 `/` 命令不是一类东西。
   *
   * `/status`、`/goal` 是本地动作（不发模型、不落库）；`/init` 要模型真去读仓库再写
   * AGENTS.md，所以它必须换成任务描述后**照常发出去**。这一例锁的就是这条分界：
   * 如果哪天有人把它当本地命令处理，模型一行代码都没看就「生成了约定」，那才是灾难。
   */
  it("I3y `/init` 不是本地命令：换成任务描述照常发给模型（d.219）", async () => {
    await setupAgentChat();
    bindAssistant();
    vi.mocked(streamChat).mockClear();

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "/init" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    // 真任务：确实调了模型（与 /status、/goal 这类本地命令相反）
    await waitFor(() => expect(vi.mocked(streamChat)).toHaveBeenCalled(), { timeout: 8000 });
    const rows = vi.mocked(streamChat).mock.calls.at(-1)![1];
    const outbound = rows.map((r) => String(r.content ?? "")).join("\n");
    expect(outbound).toContain("AGENTS.md");
    expect(outbound).toContain("file_glob");
    expect(outbound).toContain("先 file_read 读一遍");
    // 命令本身不上行、也不作为消息留在界面上
    expect(outbound).not.toContain("/init");
    expect(screen.queryByText("/init")).toBeNull();
  }, 30_000);

  /**
   * d.221：失败归因。
   *
   * 单次失败提示只看得到「这一次」；真正难诊断的是**反复卡在同一件事**上。
   * 这一例跑一次失败的 file_read（文件不存在），再发 `/status`，要求它把
   * 「这个会话失败几次、哪个错误码、哪个工具」数出来——而且错误码来自
   * `toolError.ts` 契约里的英文 kebab-case，不是我另编的分类。
   */
  it("I3z 工具失败在 /status 里按错误码归因：几次、什么错、哪个工具（d.221）", async () => {
    await setupAgentChat();
    bindAssistant();

    const roots = { roots: [{ name: "评测区", path: "D:/评测区", mode: "write" }], outOfRoot: "ask" };
    localStorage.setItem("heming.fileEdit.roots.v1", JSON.stringify(roots));
    const read = vi.fn(async () => ({
      ok: false as const,
      code: "not-found" as const,
      error: "没有这个文件",
    }));
    (window as unknown as { __heming_files?: unknown }).__heming_files = {
      read,
      write: async () => ({ ok: false as const, code: "io", error: "测试不写" }),
      undo: async () => ({ ok: false as const, error: "测试不撤" }),
      pickRoot: async () => null,
    };

    let round = 0;
    vi.mocked(streamChat).mockImplementation(async (_profile, _messages, opts) => {
      round += 1;
      if (round === 1) {
        opts?.onToolCalls?.([
          {
            id: "r1",
            type: "function",
            function: { name: "file_read", arguments: JSON.stringify({ path: "notes/没有这个文件.md" }) },
          },
        ]);
        return "";
      }
      // 界面靠增量渲染：只 return 不推 delta，气泡里永远看不到这句话
      opts?.onDelta?.("读不到。");
      return "读不到。";
    });

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "@和小鸣 读一下笔记" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
    expect(await screen.findByText(/读不到。/, undefined, { timeout: 8000 })).toBeInTheDocument();
    // 工具确实走的是失败路径（假桥明确回了 not-found）
    expect(read).toHaveBeenCalled();
    // 先确认「记账」这一步确实发生，再验它出现在 /status 里（分开断言，红在哪一步一目了然）
    expect(getToolFailureStats("c1")?.codes).toContainEqual({ code: "not-found", count: 1 });

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "/status" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    // 全量跑时前一个用例的迟到事件可能也记进 c1，所以只认「有这一项」而不是精确总数；
    // 「次数/前三条/最多」的排版细节由 statusReport.test.ts 单测覆盖。
    const line = await screen.findByText(/工具失败：本会话 \d+ 次/, undefined, { timeout: 8000 });
    expect(line.textContent).toContain("not-found ×1");

    delete (window as unknown as { __heming_files?: unknown }).__heming_files;
    localStorage.removeItem("heming.fileEdit.roots.v1");
  }, 30_000);

  it("I3s `/goal` 设目标：本地生效、写进提示词、命令本身不落库（d.201）", async () => {
    localStorage.removeItem(GOALS_KEY);
    resetGoalStore();
    await setupAgentChat();
    bindAssistant();
    vi.mocked(streamChat).mockClear();

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), {
      target: { value: "/goal 把登录改成扫码" },
    });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    expect(await screen.findByText(/已设为目标：把登录改成扫码/, undefined, { timeout: 8000 })).toBeInTheDocument();
    // 本地命令：不发模型、不在历史里留一条「/goal …」
    expect(streamChat).not.toHaveBeenCalled();
    expect(screen.queryByText("/goal 把登录改成扫码")).toBeNull();
    expect(getGoal("c1")?.text).toBe("把登录改成扫码");
    expect(await screen.findByTestId("goal-bar")).toHaveTextContent("把登录改成扫码");

    // 「完成」把目标从存储里摘掉，条也消失
    fireEvent.click(screen.getByRole("button", { name: "完成" }));
    expect(getGoal("c1")).toBeNull();
    await waitFor(() => expect(screen.queryByTestId("goal-bar")).toBeNull());
  }, 30_000);

  it("I3t `/subagent write on` 授权子代理写盘：本地生效、命令不落库（d.202）", async () => {
    localStorage.removeItem("heming.subagentWrite.v1");
    resetSubagentWriteStore();
    await setupAgentChat();
    bindAssistant();
    vi.mocked(streamChat).mockClear();
    expect(isSubagentWriteEnabled("c1")).toBe(false);

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), {
      target: { value: "/subagent write on" },
    });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    expect(await screen.findByText(/已允许子代理改文件/, undefined, { timeout: 8000 })).toBeInTheDocument();
    // 本地命令：不发模型、也不在历史里留一条命令
    expect(streamChat).not.toHaveBeenCalled();
    expect(screen.queryByText("/subagent write on")).toBeNull();
    expect(isSubagentWriteEnabled("c1")).toBe(true);

    // 再发 write off 收回：提示如实说恢复只读
    fireEvent.change(screen.getByPlaceholderText("输入消息…"), {
      target: { value: "/subagent write off" },
    });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
    expect(await screen.findByText(/已收回子代理写盘授权/, undefined, { timeout: 8000 })).toBeInTheDocument();
    expect(isSubagentWriteEnabled("c1")).toBe(false);
  }, 30_000);

  it("I3q 点模型名就地换模型：绑定写回、提示生效时机，且不跳设置页（d.195）", async () => {
    await setupAgentChat();
    useLlmStore.setState({
      profiles: [testProfile, { ...testProfile, id: "p2", label: "二号模型", model: "m2" }],
      bindings: { "system-assistant": "p1" },
    });

    fireEvent.click(screen.getByRole("button", { name: /当前模型：/ }));
    const dialog = await screen.findByRole("dialog", { name: "切换模型" });
    expect(within(dialog).getByText("二号模型")).toBeInTheDocument();

    fireEvent.click(within(dialog).getByText("二号模型"));

    expect(useLlmStore.getState().bindings["system-assistant"]).toBe("p2");
    expect(await screen.findByText(/已切换到 二号模型，下一轮对话生效/)).toBeInTheDocument();
    // 就地切换：不离开对话
    expect(useUiStore.getState().page).not.toBe("model");
    expect(screen.queryByRole("dialog", { name: "切换模型" })).toBeNull();
  }, 30_000);

  it("I3p 空输入框按 ↑ 调出上一条，↓↓ 走回草稿（d.194）", async () => {
    await setupAgentChat([
      msg("h1", "第一句", "2026-10-14T01:00:00.000Z"),
      { ...msg("h2", "回答", "2026-10-14T01:01:00.000Z"), senderType: "agent", senderId: "system-assistant" },
      msg("h3", "第二句", "2026-10-14T01:02:00.000Z"),
    ]);
    bindAssistant();
    const box = screen.getByPlaceholderText("输入消息…") as HTMLTextAreaElement;

    fireEvent.keyDown(box, { key: "ArrowUp" });
    expect(box.value).toBe("第二句");
    fireEvent.keyDown(box, { key: "ArrowUp" });
    expect(box.value).toBe("第一句");
    // 到顶再按仍停在最早一条
    fireEvent.keyDown(box, { key: "ArrowUp" });
    expect(box.value).toBe("第一句");
    fireEvent.keyDown(box, { key: "ArrowDown" });
    expect(box.value).toBe("第二句");
    fireEvent.keyDown(box, { key: "ArrowDown" });
    expect(box.value).toBe("");

    // 有文字时按 ↑ 不劫持（多行草稿里的光标移动要正常）
    fireEvent.change(box, { target: { value: "我正在写" } });
    fireEvent.keyDown(box, { key: "ArrowUp" });
    expect(box.value).toBe("我正在写");
  }, 30_000);

  it("I3r 并行子代理在跑时出现状态条：说清第几轮、在调什么，停止只断子代理（d.200）", async () => {
    bindAssistant();
    render(<ChatPage />);
    expect(screen.queryByTestId("subagent-runs")).toBeNull();

    act(() => {
      applySubagentProgress({ taskId: "sub-1", task: "查 docs 的安装说明", phase: "start", round: 0 });
      applySubagentProgress({
        taskId: "sub-1",
        task: "查 docs 的安装说明",
        phase: "tool",
        round: 2,
        tool: "file_grep",
      });
    });
    expect(screen.getByTestId("subagent-runs")).toBeInTheDocument();
    expect(screen.getByText(/第 2 轮 · 正在 file_grep/)).toBeInTheDocument();

    // 点「停止」只是发信号（没有在跑的子代理时不报错、也不假装清空）
    fireEvent.click(screen.getByRole("button", { name: "停止" }));
    expect(screen.getByTestId("subagent-runs")).toBeInTheDocument();

    // 收口/切会话后清空，面板不该常驻
    act(() => resetSubagentRuns());
    expect(screen.queryByTestId("subagent-runs")).toBeNull();
  });
});

describe("ChatPage 中断/关闭后接着做（d.189）", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
    localStorage.clear();
    useNotificationStore.setState({ items: [] });
    useHitlStore.getState().cancelAll("测试隔离");
    vi.spyOn(URL, "createObjectURL").mockImplementation(() => "blob:mock-d189");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    vi.mocked(connectWs).mockReset();
    vi.mocked(connectWs).mockReturnValue({ send: vi.fn(), close: vi.fn() });
    vi.mocked(hasSubtle).mockReturnValue(true);
    vi.mocked(sealMessage).mockReset();
    vi.mocked(sealMessage).mockImplementation(stubSeal as never);
    vi.mocked(visionImageDataUrl).mockReset();
    vi.mocked(visionImageDataUrl).mockResolvedValue("aW1n");
    vi.mocked(streamChat).mockReset();
    vi.mocked(streamChat).mockResolvedValue("");
    useLlmStore.setState({ profiles: [], bindings: {}, prompts: {} });
    useAuthStore.setState({ token: "t1", user: me, status: "authed", error: null });
    useUiStore.setState({
      page: "chat",
      activeConversationId: "c1",
      pendingAttachment: null,
      settingsTab: null,
    });
    useChatStore.setState({
      conversations: [
        {
          id: "c1",
          type: "agent",
          agent: {
            id: "system-assistant",
            name: "和小鸣",
            avatar: null,
            owner_id: null,
            description: "",
          },
          title: "周会纪要",
          unreadCount: 0,
        },
      ],
      messages: {},
      messagesLoading: {},
      messagesError: {},
      streaming: {},
      streamOwner: {},
      plainById: {},
      pendingE2e: {},
    });
    memoryStore.updateSettings({ enabled: false });
    for (const s of skillPool.list()) skillPool.setEnabled(s.id, false);
  });

  /** 发送一段文本（本 describe 自己的前奏，不依赖外层 describe 里的同名 helper）。 */
  function sendText(text: string) {
    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: text } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
  }

  it("点「停止生成」后给一次「继续」：接着跑不重发原提问", async () => {
    await setupAgentChat();
    bindAssistant();
    let calls = 0;
    vi.mocked(streamChat).mockImplementation(
      (_p, _m, o) =>
        new Promise<string>((_resolve, reject) => {
          calls += 1;
          o.onDelta("半");
          o.signal.addEventListener("abort", () =>
            reject(new DOMException("AbortError", "AbortError")),
          );
        }),
    );

    sendText("@和小鸣 写段文字");
    await waitFor(() => expect(screen.getByText("生成中：和小鸣")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "停止生成" }));

    // 停止之后不该只剩一个停住的对话：要有明确入口
    const bar = await screen.findByRole("status", { name: "继续上次的任务" });
    expect(bar).toHaveTextContent("这一轮被你停下了");

    fireEvent.click(screen.getByRole("button", { name: "继续" }));
    await waitFor(() => expect(calls).toBe(2));
    // 续写口令作为一条新用户消息上行，而不是把原提问复制一遍
    await waitFor(() => {
      const lastMessages = vi.mocked(streamChat).mock.calls.at(-1)?.[1] ?? [];
      expect(
        lastMessages.some(
          (m) => m.role === "user" && String(m.content).includes("接着上一轮往下写"),
        ),
      ).toBe(true);
    });
    expect(screen.queryByRole("status", { name: "继续上次的任务" })).toBeNull();
  }, 20_000);

  it("应用重启后：没收口的标记还在 → 提示「上次没跑完」，可一键接着做", async () => {
    localStorage.setItem(
      "heming.resumePoint.v1",
      JSON.stringify({
        conversationId: "c1",
        streamId: "lost-stream",
        agentId: "system-assistant",
        agentName: "和小鸣",
        startedAt: Date.now(),
      }),
    );
    await setupAgentChat();
    bindAssistant();
    vi.mocked(streamChat).mockImplementation(async () => "接着写完了。");

    const bar = await screen.findByRole("status", { name: "继续上次的任务" });
    expect(bar).toHaveTextContent("上次这一轮没有跑完");

    fireEvent.click(screen.getByRole("button", { name: "继续" }));
    // 重启过的进程没有 streamMeta，只能重发续写口令——同样不重发原提问
    await waitFor(() => expect(streamChat).toHaveBeenCalled());
    expect(screen.queryByRole("status", { name: "继续上次的任务" })).toBeNull();
    localStorage.removeItem("heming.resumePoint.v1");
  }, 20_000);
  it("I3v 窗口在后台时，一轮跑完弹系统通知；/notify off 之后开关落库（d.208）", async () => {
    await setupAgentChat();
    bindAssistant();
    const message = vi.fn();
    (window as unknown as { __heming_notify?: unknown }).__heming_notify = {
      message,
      onOpen: () => () => {},
    };
    // 窗口不在前台：系统通知的三个前提之一
    const focus = vi.spyOn(document, "hasFocus").mockReturnValue(false);
    vi.mocked(streamChat).mockImplementation(async () => "构建也过了，可以收工。");

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "@和小鸣 跑一下构建" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    await waitFor(() => expect(message).toHaveBeenCalled(), { timeout: 8000 });
    expect(message).toHaveBeenCalledWith(
      expect.objectContaining({ title: "和小鸣 这一轮做完了", conversationId: "c1" }),
    );

    // /notify off：本地生效、命令不落库、开关真的写进存储
    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "/notify off" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
    await screen.findByText(/已关闭系统通知/);
    expect(localStorage.getItem("heming.desktopNotify.v1")).toBe("0");
    // 关掉之后同一轮再收口也不弹（这里的重跑由单元测试覆盖，界面只验开关落库）

    focus.mockRestore();
    delete (window as unknown as { __heming_notify?: unknown }).__heming_notify;
    localStorage.removeItem("heming.desktopNotify.v1");
  }, 20_000);
  it("I3w 会话改动有台账：跑完出现「查看改动」，点开能逐个文件对照（d.210）", async () => {
    await setupAgentChat();
    bindAssistant();

    const roots = { roots: [{ name: "评测区", path: "D:/评测区", mode: "write" }], outOfRoot: "ask" };
    localStorage.setItem("heming.fileEdit.roots.v1", JSON.stringify(roots));
    const write = vi.fn(async ({ ops }: { ops: { path: string; content?: string }[] }) => ({
      ok: true as const,
      results: ops.map((op) => ({ path: op.path, ok: true })),
      written: ops.length,
    }));
    const backupPreview = vi.fn(async ({ path }: { path: string }) => ({
      ok: true as const,
      path,
      at: "2026-11-17T00:00:00.000Z",
      bytes: 12,
      truncated: false,
      binary: false,
      text: "旧台账行\n",
    }));
    const read = vi.fn(async ({ path }: { path: string }) => {
      // 工作区规则（.heming/permissions.json）与 hooks 配置必须按「不存在」回答：
      // 假桥对任何路径都回台账内容会让规则解析失败，闸门 fail-closed 把这一批工具全拒。
      if (path.includes("/.heming/")) {
        return { ok: false as const, code: "not-found", error: "没有这个文件" };
      }
      return { ok: true as const, content: "新台账行\n", bytes: 12, path };
    });
    (window as unknown as { __heming_files?: unknown }).__heming_files = {
      read,
      write,
      undo: async () => ({ ok: false as const, error: "测试不撤" }),
      backupPreview,
      pickRoot: async () => null,
    };

    let round = 0;
    vi.mocked(streamChat).mockImplementation(async (_profile, _messages, opts) => {
      round += 1;
      if (round === 1) {
        // P0-B CAS：先读再写，否则 file_write 会被拦，台账里只会留下更早用例的文件。
        opts?.onToolCalls?.([
          {
            id: "r0",
            type: "function",
            function: { name: "file_read", arguments: JSON.stringify({ path: "notes/台账.md" }) },
          },
        ]);
        return "";
      }
      if (round === 2) {
        opts?.onToolCalls?.([
          {
            id: "w1",
            type: "function",
            function: { name: "file_write", arguments: JSON.stringify({ path: "notes/台账.md", content: "新台账行\n" }) },
          },
        ]);
        return "";
      }
      return "写好了。";
    });

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "@和小鸣 记一下这个" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    // 收口后出现会话级台账（d.350：台账移到右侧「会话进度」栏，输入框上方不再挂改动）
    fireEvent.click(screen.getByRole("button", { name: "会话进度" }));
    const bar = await screen.findByTestId("session-changes", undefined, { timeout: 5000 });
    expect(bar.textContent).toContain("本会话改过 台账.md");

    fireEvent.click(screen.getByRole("button", { name: "查看改动" }));
    await screen.findByTestId("change-diff", undefined, { timeout: 5000 });
    expect(screen.getByTestId("change-diff-files")).toBeInTheDocument();
    // 打开时已经为第一个文件取了对照（备份预览 + 读当前文件）
    expect(backupPreview).toHaveBeenCalledWith(expect.objectContaining({ path: "D:/评测区/notes/台账.md" }));
    expect(screen.getByTestId("diff-row-add").textContent).toContain("新台账行");

    fireEvent.click(screen.getByRole("button", { name: "知道了" }));
    await waitFor(() => expect(screen.queryByTestId("change-diff")).toBeNull());

    delete (window as unknown as { __heming_files?: unknown }).__heming_files;
    localStorage.removeItem("heming.fileEdit.roots.v1");
  }, 20_000);

  it("I3x 主对话在跑时显示第几轮、在调什么，收口即消失（d.214）", async () => {
    await setupAgentChat();
    bindAssistant();

    const roots = { roots: [{ name: "评测区", path: "D:/评测区", mode: "write" }], outOfRoot: "ask" };
    localStorage.setItem("heming.fileEdit.roots.v1", JSON.stringify(roots));
    // 工具调用卡在这儿：制造一个「正在执行 file_read」的窗口，界面这时才能被观察到。
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const read = vi.fn(async ({ path }: { path: string }) => {
      // 规则/hooks 的配置文件不能被这道「卡住的门」拦住，也不能回假内容（会让闸门 fail-closed）。
      if (path.includes("/.heming/")) {
        return { ok: false as const, code: "not-found", error: "没有这个文件" };
      }
      await gate;
      return { ok: true as const, content: "文件内容", bytes: 12, path };
    });
    (window as unknown as { __heming_files?: unknown }).__heming_files = {
      read,
      write: async () => ({ ok: true as const, results: [], written: 0 }),
      undo: async () => ({ ok: false as const, error: "测试不撤" }),
      pickRoot: async () => null,
    };

    let round = 0;
    vi.mocked(streamChat).mockImplementation(async (_profile, _messages, opts) => {
      round += 1;
      if (round === 1) {
        opts?.onToolCalls?.([
          {
            id: "r1",
            type: "function",
            function: { name: "file_read", arguments: JSON.stringify({ path: "notes/读.md" }) },
          },
        ]);
        return "";
      }
      opts?.onDelta?.("读到了。");
      return "读到了。";
    });

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "@和小鸣 读一下那个文件" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    // 工具还没返回：进度行必须说清「第 1 步 · 正在执行 file_read」，而不是一句静态的「生成中」
    // d.361：跑动中的那一行在消息流末尾，所以按容器取——文件里别的用例可能留下一条收口小结。
    const line = await waitFor(
      () => within(screen.getByTestId("message-list")).getByTestId("turn-progress"),
      { timeout: 5000 },
    );
    expect(line.getAttribute("data-placement")).toBe("stream");
    expect(line.textContent).toContain("第 1 步");
    expect(line.textContent).toContain("正在执行 file_read");
    expect(line.textContent).toContain("已跑");

    // d.346：这一行不属于输入框内部；d.361 起「跑动中」的状态行挪到消息流末尾——
    // 用户的眼睛在后面那条回答上，状态跟着回答走。
    const composer = screen.getByLabelText("消息输入框").closest("div.ui-composer-shell");
    expect(composer).not.toBeNull();
    expect(composer!.contains(line)).toBe(false);
    expect(line.getAttribute("data-placement")).toBe("stream");
    expect(screen.getByTestId("message-list").contains(line)).toBe(true);

    release();
    // 收口后不能再显示「正在执行 / 已跑」（那是还在跑的意思），但也不能空着——
    // d.218：换成一行小结，说清这一轮跑了几轮、几次工具、用了多久。
    // 小结在输入框**下方**（仍在表单内），按表单取能避开别的用例可能留下的旧行。
    const form = screen.getByLabelText("消息输入框").closest("form")!;
    await waitFor(
      () => {
        const settled = within(form).getByTestId("turn-progress");
        expect(settled.getAttribute("data-done")).toBe("true");
        expect(settled.textContent).toContain("上一轮");
        expect(settled.textContent).not.toContain("已跑");
      },
      { timeout: 5000 },
    );
    expect(within(form).getByTestId("turn-progress").textContent).toContain("1 步");
    // 收口后同一条状态行回到输入框下方：这里回答的是「上一轮」，不属于正在读的正文。
    const settledLine = within(form).getByTestId("turn-progress");
    expect(settledLine.getAttribute("data-placement")).toBe("composer");
    expect(screen.getByTestId("message-list").contains(settledLine)).toBe(false);
    expect(
      screen.getByLabelText("消息输入框").compareDocumentPosition(settledLine) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await screen.findByText(/读到了/);

    // d.359：重开应用（内存清空、只从落盘重放）之后，这一行小结还得在——
    // 「刚才那一轮跑了多少」是真实发生过的事，不该因为重启就消失。
    reloadTurnSummaries();
    const restored = await screen.findByTestId("turn-progress");
    expect(restored.getAttribute("data-done")).toBe("true");
    expect(restored.textContent).toContain("上一轮");
    expect(restored.textContent).toContain("1 步");
    expect(restored.textContent).not.toContain("正在执行");


    delete (window as unknown as { __heming_files?: unknown }).__heming_files;
    localStorage.removeItem("heming.fileEdit.roots.v1");
  }, 20_000);
/**
   * d.236：Ctrl+F / Cmd+F 唤起会话内搜索（以前只能点顶部放大镜），Esc 关闭。
   */
  it("I5a Ctrl+F 唤起会话内搜索并聚焦，Esc 关闭（d.236）", async () => {
    mockMessagesFetch([msg("m1", "第一条 发布计划", "2026-10-14T01:00:00.000Z")]);
    render(<ChatPage />);
    expect(await screen.findByText("第一条 发布计划")).toBeInTheDocument();
    // 快捷键得写出来，否则没人会去试
    expect(screen.getByRole("button", { name: "搜索会话" })).toHaveAttribute(
      "title",
      "搜索会话（Ctrl+F）",
    );

    fireEvent.keyDown(document, { key: "f", ctrlKey: true });
    const input = await screen.findByLabelText("搜索本会话");
    expect(document.activeElement).toBe(input);

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByLabelText("搜索本会话")).toBeNull());
  });

  /**
   * d.236：搜索要覆盖工具轨迹——「那次 grep 到底搜到了什么」以前只能在工具行里一层层翻。
   */
  it("I5b 会话内搜索覆盖工具轨迹（d.236）", async () => {
    useChatStore.getState().recordTranscript("c1", "a-1", {
      thinking: "",
      tools: [
        {
          id: "t1",
          name: "file_grep",
          args: '{"pattern":"UNIQUE_GREP_TERM"}',
          status: "ok",
          result: "src/main.ts:42: UNIQUE_GREP_TERM 在这里",
          startedAt: 1000,
          endedAt: 1100,
        },
      ],
    });
    mockMessagesFetch([
      { ...msg("u-1", "读一下项目结构", "2026-10-14T01:00:00.000Z"), senderId: "u1" },
      agentMsg("a-1", "看完了", "2026-10-14T01:00:10.000Z"),
    ]);
    render(<ChatPage />);
    expect(await screen.findByText("看完了")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "搜索会话" }));
    fireEvent.change(screen.getByLabelText("搜索本会话"), { target: { value: "UNIQUE_GREP_TERM" } });

    // 正文里没有这个词，只有工具结果里有 → 必须命中
    expect(await screen.findByText(/1\/1/)).toBeInTheDocument();
    const list = await screen.findByTestId("search-hit-list");
    expect(list.textContent).toContain("UNIQUE_GREP_TERM");
  });

  it("I5c 刚装的插件会写进本轮提示词，正常收口后不再重复（d.241）", async () => {
    await setupAgentChat();
    bindAssistant();
    recordPluginInstall({
      pluginId: "com.example.charts",
      name: "图表增强",
      version: "1.2.0",
      at: Date.now(),
      updated: false,
      servers: ["plugin:com.example.charts:charts"],
      skills: ["画图"],
    });

    vi.mocked(streamChat).mockResolvedValue("好，我用图表增强来做。");
    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "@和小鸣 画个图" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    await waitFor(() => expect(streamChat).toHaveBeenCalled());
    const rows = vi.mocked(streamChat).mock.calls.at(-1)![1] as Array<{ role: string; content: string }>;
    // d.241：新装插件的通知跟动态段一起进本轮 user 消息，不再写进 system 提示词。
    const systemPrompt = promptText(rows);
    expect(systemPrompt).toContain("## 能力与配合");
    expect(systemPrompt).toContain("「图表增强」v1.2.0（新装）");
    expect(systemPrompt).toContain("tool_search 搜「图表增强」");

    // 这一轮已经告知过：收口后清空，下一轮不再重复说（否则变成每轮噪音）。
    await waitFor(() => expect(peekPluginInstallNotices()).toHaveLength(0));
  });

  it("I5d 左下角安全范围：三档可切，「完全」要点两次；打开后不再挂常驻提示条（d.346）", async () => {
    await setupAgentChat();
    bindAssistant();

    // 默认「自动」：不打扰，但危险操作仍会问
    expect(screen.getByTestId("safety-scope-label").textContent).toBe("自动");
    expect(screen.queryByTestId("safety-full-banner")).toBeNull();

    // 菜单里三档都在（先确认它们能被发现，而不是只有当前档位）
    fireEvent.click(screen.getByRole("button", { name: "安全范围：自动" }));
    const menu = await screen.findByTestId("safety-scope-menu");
    expect(within(menu).getByTestId("safety-scope-manual")).toBeTruthy();
    expect(within(menu).getByTestId("safety-scope-auto")).toBeTruthy();
    const fullItem = within(menu).getByTestId("safety-scope-full");

    // 第一次点「完全」：只提醒代价，状态不动
    fireEvent.click(fullItem);
    await waitFor(() => expect(screen.getByText(/再点一次「完全」/)).toBeTruthy());
    expect(screen.getByTestId("safety-scope-label").textContent).toBe("自动");
    expect(screen.queryByTestId("safety-full-banner")).toBeNull();

    // 第二次才真的打开；用户要求选完「完全」后底部不再有任何提示，
    // 开着的状态只由左下角这个按钮自己表达（警告色 + 「完全」文案）。
    fireEvent.click(fullItem);
    await waitFor(() => expect(screen.getByTestId("safety-scope-label").textContent).toBe("完全"));
    expect(screen.queryByTestId("safety-full-banner")).toBeNull();
    expect(screen.queryByText(/危险操作也会直接执行/)).toBeNull();

    // 切回「自动」仍走同一个菜单
    fireEvent.click(screen.getByRole("button", { name: "安全范围：完全" }));
    fireEvent.click(await screen.findByTestId("safety-scope-auto"));
    await waitFor(() => expect(screen.getByTestId("safety-scope-label").textContent).toBe("自动"));
    expect(screen.queryByTestId("safety-full-banner")).toBeNull();

    // 切到「手动」后 /status 如实写出当前档位
    fireEvent.click(screen.getByRole("button", { name: "安全范围：自动" }));
    fireEvent.click(await screen.findByTestId("safety-scope-manual"));
    await waitFor(() => expect(screen.getByTestId("safety-scope-label").textContent).toBe("手动"));
    fireEvent.change(screen.getByPlaceholderText("输入消息…"), { target: { value: "/status" } });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });
    await waitFor(() => expect(screen.getByText(/安全范围：手动/)).toBeTruthy());

    // 收尾：恢复「自动」，避免影响同文件后续用例（档位是模块级存储）
    fireEvent.click(screen.getByRole("button", { name: "安全范围：手动" }));
    fireEvent.click(await screen.findByTestId("safety-scope-auto"));
  });
  it("I5e 智能体可以自己打开会话进度栏（d.245）：把理由写在栏头下面", async () => {
    await setupAgentChat();
    bindAssistant();
    let round = 0;
    vi.mocked(streamChat).mockImplementation(async (_p, _m, o) => {
      round += 1;
      if (round === 1) {
        o.onToolCalls?.([
          {
            id: "pn1",
            type: "function",
            function: {
              name: "panel_show",
              arguments: JSON.stringify({ reason: "我列了三步计划，想让你看着进度走" }),
            },
          },
        ]);
        return "";
      }
      o.onDelta?.("按计划开始。");
      return "按计划开始。";
    });

    fireEvent.change(screen.getByPlaceholderText("输入消息…"), {
      target: { value: "@和小鸣 按计划做三步" },
    });
    fireEvent.keyDown(screen.getByPlaceholderText("输入消息…"), { key: "Enter" });

    // 侧栏被打开，且说清「谁打开、为什么」——用户不会以为栏在自己弹。
    const note = await screen.findByTestId("progress-agent-note", undefined, { timeout: 5000 });
    expect(note.textContent).toContain("智能体打开了这一栏");
    expect(note.textContent).toContain("我列了三步计划");
    expect(screen.getByRole("complementary", { name: "会话进度" })).toBeTruthy();

    // 用户关掉后栏内理由一并消失。
    fireEvent.click(screen.getByRole("button", { name: "关闭会话进度" }));
    await waitFor(() =>
      expect(screen.queryByRole("complementary", { name: "会话进度" })).toBeNull(),
    );
  }, 15_000);

  it("I5f 布局不再互相挤压（d.246）：浮标在消息区内、署名可省略、动作行会换行", async () => {
    await setupAgentChat([agentMsg("a-1", "这是一条助手消息", "2026-10-14T01:00:00.000Z")]);

    // ① 消息区自成定位上下文：浮标挂在消息区外壳里，不再相对整个会话面板定位——
    //    否则输入区一长（附件 / 排队条 / 提示条 / 安全范围黄条）浮标就压到输入框上。
    const list = screen.getByTestId("message-list");
    const shell = list.parentElement;
    expect(shell?.className).toContain("relative");
    expect(shell?.className).toContain("flex-1");
    expect(list.className).not.toContain("relative");

    Object.defineProperty(list, "scrollHeight", { value: 1000, configurable: true });
    Object.defineProperty(list, "clientHeight", { value: 400, configurable: true });
    list.scrollTop = 0;
    fireEvent.scroll(list);
    act(() => {
      lastHandlers().onEvent({
        type: "message_new",
        message: msg("m-new", "底下多了一条", "2026-10-14T02:00:00.000Z"),
      });
    });
    const jump = await screen.findByRole("button", { name: "滚动到最新消息" });
    expect(jump.parentElement).toBe(shell);

    // ② d.248：气泡里不再显示「我」/智能体名（名字在同一段对话里是恒定信息，
    //    每条都重复只会挤占正文宽度）；消息区里既没有「我」也没有智能体名。
    const visibleNames = Array.from(list.querySelectorAll("span")).filter(
      (node) => node.textContent === "和小鸣" || node.textContent === "我",
    );
    expect(visibleNames).toHaveLength(0);

    // ③ 动作行会换行：窄窗口里安全范围 / 计划 / 模型不会被挤出可视区。
    expect(screen.getByTestId("composer-actions").className).toContain("flex-wrap");
  });

  it("I5g 新建的会话只渲染自己的消息：桶里混进别的会话的记录也不显示（d.248）", async () => {
    mockMessagesFetch([]);
    // 故意制造脏数据：c2 的桶里混着一条属于 c1 的消息。
    const foreign = { ...agentMsg("a-foreign", "上一段对话的记录", "2026-10-14T01:00:00.000Z"), conversationId: "c1" };
    useChatStore.setState({
      messages: { c2: [foreign] },
      messagesLoading: {},
      messagesError: {},
    });
    useUiStore.setState({ page: "chat", activeConversationId: "c2" });

    render(<ChatPage />);

    // 新的会话里不该出现任何别的会话的内容（哪怕存储层写错了桶）。
    expect(await screen.findByText(/还没有消息|开始对话/)).toBeInTheDocument();
    expect(screen.queryByText("上一段对话的记录")).toBeNull();
  });

  it("I5h 我的任务（d.259）：点一下把派到我名下的团队任务发给和鸣", async () => {
    await setupAgentChat();
    bindAssistant();
    mockMessagesFetch([], undefined, {
      teamTasks: [
        {
          teamId: "t1",
          teamName: "产品组",
          task: {
            id: "k1",
            title: "整理接口文档",
            detail: "把 v2 的接口整理成一份 md",
            status: "todo",
            dueAt: null,
            assigneeId: "u2",
          },
        },
      ],
    });

    const wsCallsBefore = vi.mocked(connectWs).mock.calls.length;
    // d.259：点任务现在会新建专属会话；fetch 桩没有建会话/全量刷新接口，
    // 把这两步换成 store 桩，让投递落到一条可观察的新会话上。
    const taskConvId = "c-task";
    useChatStore.setState({
      loadWorkspace: vi.fn(async () => undefined),
      openAgent: vi.fn(async () => {
        useChatStore.setState((s) => ({
          conversations: [
            ...s.conversations,
            {
              id: taskConvId,
              type: "agent",
              agent: {
                id: "system-assistant",
                owner_id: null,
                name: "和小鸣",
                avatar: null,
                description: "",
              },
              title: "团队任务",
              unreadCount: 0,
            },
          ],
        }));
        return taskConvId;
      }),
    });

    fireEvent.click(screen.getByRole("button", { name: "我的任务" }));
    fireEvent.click(await screen.findByTestId("my-task-k1"));

    // d.259：任务先建/切到专属会话，再由 taskDraft 自动发送；那一段要等新会话
    // 的 WS onOpen 才发，不能像旧版那样点完就断言 streamChat 已被调用。
    await waitFor(() => expect(useUiStore.getState().activeConversationId).toBe(taskConvId));
    await waitFor(() =>
      expect(vi.mocked(connectWs).mock.calls.length).toBeGreaterThan(wsCallsBefore),
    );
    act(() => {
      lastHandlers().onOpen?.();
    });
    await waitFor(() => expect(vi.mocked(streamChat)).toHaveBeenCalled());
    // d.259：收尾自检会再发一轮，把「我的任务」口令从本次所有调用的整段文本里找，
    // 不能只看最后一次（那是自检轮，user 行为空）。
    const text = vi
      .mocked(streamChat)
      .mock.calls.flatMap((c) => c[1].map((r) => String(r.content ?? "")))
      .join("\n");
    expect(text).toContain("请接着做这条团队任务");
    expect(text).toContain("整理接口文档");
    expect(text).toContain("k1");
  });

  it("I5i 我的任务角标（d.263）：派到名下与待认领分开数，都写进按钮名字", async () => {
    const assignedTask = (id: string, title: string) => ({
      teamId: "t1",
      teamName: "产品组",
      task: { id, title, detail: "", status: "todo", dueAt: null, assigneeId: "u2" },
    });
    await setupAgentChat([], {
      teamTasks: [assignedTask("k1", "整理接口文档"), assignedTask("k2", "补设计稿")],
      teamClaimable: [assignedTask("k3", "谁接都行")],
    });

    // 角标是视觉提示（aria-hidden），数量必须同时出现在按钮名字里。
    expect(await screen.findByTestId("my-task-badge")).toHaveTextContent("3");
    expect(
      screen.getByRole("button", { name: "我的任务：2 项待办 · 1 项可接" }),
    ).toHaveAttribute("aria-expanded", "false");
  });

  it("I5j 我的任务角标（d.263）：没有活时不显示角标", async () => {
    await setupAgentChat([], { teamTasks: [] });

    expect(screen.queryByTestId("my-task-badge")).toBeNull();
    expect(screen.getByRole("button", { name: "我的任务" })).toBeInTheDocument();
  });

});

