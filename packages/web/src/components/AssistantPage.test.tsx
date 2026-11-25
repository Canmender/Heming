import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SYSTEM_AGENT, SYSTEM_AGENT_ID } from "@heming/shared";
import { AssistantPage } from "./AssistantPage.js";
import { createMemoryDraftStorage, getDraft, setDraftStorage } from "../lib/drafts.js";
import { useChatStore } from "../store/chat.js";
import { useUiStore } from "../store/ui.js";
import { useAuthStore } from "../store/auth.js";
import { useHitlStore } from "../store/hitl.js";
import { useLlmStore } from "../store/llm.js";
import { useNotificationStore } from "../store/notifications.js";
import { useOnboardingStore } from "../lib/onboarding.js";
import { useTaskStore } from "../lib/tasks/store.js";

/**
 * 会话页（精简外壳后的瘦页面）。
 *
 * - `<h1 class="sr-only">会话</h1>`（页面标题，不再有可见页头/元信息条/Tab）；
 * - 首载失败提示 + 重试；
 * - 有当前会话时渲染 `<ChatPage />`；
 * - 没有会话时给问候语 + 可点示例 + 就地输入栏：发出第一句才自动建会话并投递首条消息。
 *
 * 主操作「+ 新对话」只在侧栏栏头那颗；本页空态不再复制一颗主按钮。
 * ChatPage 换成探针，只验证「什么时候挂载」，不跑对话链路。
 */
vi.mock("./ChatPage.js", () => ({
  ChatPage: () => <div data-testid="chat-page">ChatPage</div>,
}));

/** 内置智能体（shared 的 SYSTEM_AGENT；这里只用到 id/name/avatar）。 */
const systemAgent = {
  id: SYSTEM_AGENT_ID,
  owner_id: null,
  name: SYSTEM_AGENT.name,
  avatar: null,
  description: "和鸣官方预设智能体",
};

const conv1 = {
  id: "c1",
  type: "agent",
  agent: systemAgent,
  unreadCount: 0,
  lastMessageAt: "2026-11-09T03:00:00.000Z",
};
/** openAgent(fresh) 建出来的新会话（id 与 mock 返回值一致）。 */
const convNew = {
  id: "c9",
  type: "agent",
  agent: systemAgent,
  unreadCount: 0,
  lastMessageAt: null,
};

beforeEach(() => {
  localStorage.clear();
  window.sessionStorage.clear();
  setDraftStorage(createMemoryDraftStorage());
  vi.restoreAllMocks();
  useAuthStore.setState({
    user: { id: "u1", username: "alice", displayName: "爱丽丝" },
    status: "authed",
  });
  useUiStore.setState({
    page: "chat",
    pageView: null,
    activeConversationId: null,
    paletteIntent: null,
    newSessionPickerRequest: 0,
    taskDraft: null,
  });
  useChatStore.setState({
    conversations: [] as never,
    messages: {} as never,
    workspaces: [],
    workspaceReady: true,
    workspaceError: "",
    conversationsHasMore: false,
    conversationsLoadingMore: false,
    loadWorkspace: vi.fn(async () => undefined),
    loadMoreConversations: vi.fn(async () => undefined),
    // 模拟 store 建完并选中会话：startNewConversationIn 会从 ui store 读新 id。
    openAgent: vi.fn(async () => {
      useUiStore.setState({ activeConversationId: "c9" });
      return "c9";
    }),
  });
  // d.02 §4.1 胶囊所依赖的四个来源默认清空：首跑引导也默认关掉，
  // 每个用例只打开自己要验证的那一条来源。
  useHitlStore.setState({ pending: null });
  useNotificationStore.setState({ items: [] });
  useLlmStore.setState({ profiles: [{ id: "p1" }] as never });
  useTaskStore.setState({ tasks: [] as never });
  useOnboardingStore.setState({ dismissedAt: Date.now() });
});

afterEach(() => {
  cleanup();
  setDraftStorage(null);
});

describe("会话页结构（精简后只剩标题 + 会话内容）", () => {
  it("只有一个 sr-only 的 h1「会话」，没有 Tab/名册/元信息条，也不再自带会话栏", () => {
    render(<AssistantPage />);

    const heading = screen.getByRole("heading", { level: 1, name: "会话" });
    expect(heading).toHaveClass("sr-only");
    expect(heading).toHaveTextContent("会话");
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
    expect(screen.queryByText("智能体名册")).toBeNull();
    expect(screen.queryByText("协作设置")).toBeNull();
    expect(screen.queryByRole("heading", { name: "会话列表" })).toBeNull();
    expect(screen.queryByText(/与 .* 的会话/)).toBeNull();
    expect(screen.queryByText("模型已绑定")).toBeNull();
    expect(screen.queryByText("未绑定模型")).toBeNull();
  });
});

describe("没有会话：问候语 + 示例 + 就地输入栏", () => {
  it("展示问候语与可点示例，输入栏可用，且本页没有第二颗「新对话」主按钮", () => {
    render(<AssistantPage />);

    expect(screen.getByRole("heading", { level: 2, name: "有什么可以帮你的？" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "对话示例" })).toBeInTheDocument();
    const input = screen.getByRole("textbox", { name: "输入第一条消息" });
    expect(input).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "新建会话" })).toBeNull();
    expect(screen.queryByRole("button", { name: "新对话" })).toBeNull();
    expect(screen.queryByTestId("chat-page")).toBeNull();
  });

  it("点示例只填入输入框并聚焦，不建会话", () => {
    render(<AssistantPage />);
    const list = screen.getByRole("list", { name: "对话示例" });
    const button = list.querySelector("button");
    expect(button).not.toBeNull();
    const text = button!.textContent ?? "";

    fireEvent.click(button!);

    expect((screen.getByRole("textbox", { name: "输入第一条消息" }) as HTMLTextAreaElement).value).toBe(text);
    expect(useChatStore.getState().openAgent).not.toHaveBeenCalled();
    expect(screen.queryByTestId("chat-page")).toBeNull();
  });

  it("第一句就地建会话：落在当前工作区，并把首条消息交给 ChatPage 的发送链路", async () => {
    useChatStore.setState({
      conversations: [conv1] as never,
      workspaces: [{ path: "/ws/default", updatedAt: "2026-11-01T00:00:00.000Z" }],
    });
    render(<AssistantPage />);
    const input = screen.getByRole("textbox", { name: "输入第一条消息" });

    fireEvent.change(input, { target: { value: "帮我看看这份报告" } });
    fireEvent.click(screen.getByRole("button", { name: "发送" }));

    await waitFor(() => expect(useChatStore.getState().openAgent).toHaveBeenCalledTimes(1));
    expect(useChatStore.getState().openAgent).toHaveBeenCalledWith(SYSTEM_AGENT_ID, {
      fresh: true,
      workspace: "/ws/default",
    });
    await waitFor(() => expect(useUiStore.getState().taskDraft).not.toBeNull());
    expect(useUiStore.getState().taskDraft).toMatchObject({
      taskId: "",
      conversationId: "c9",
      text: "帮我看看这份报告",
      mentions: [{ agentId: SYSTEM_AGENT_ID, name: SYSTEM_AGENT.name }],
    });
    expect(getDraft("c9")).toBe("帮我看看这份报告");
    expect(useUiStore.getState().activeConversationId).toBe("c9");
    expect(useUiStore.getState().newSessionPickerRequest).toBe(0);
  });

  it("没有工作区时以未分组建会话；回车发送，Shift+Enter 不发送", async () => {
    useChatStore.setState({ conversations: [convNew] as never });
    render(<AssistantPage />);
    const input = screen.getByRole("textbox", { name: "输入第一条消息" });

    fireEvent.change(input, { target: { value: "第一行" } });
    fireEvent.keyDown(input, { key: "Enter", shiftKey: true });
    expect(useChatStore.getState().openAgent).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "第一句话" } });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => expect(useChatStore.getState().openAgent).toHaveBeenCalledTimes(1));
    expect(useChatStore.getState().openAgent).toHaveBeenCalledWith(SYSTEM_AGENT_ID, { fresh: true });
    expect(useUiStore.getState().taskDraft?.text).toBe("第一句话");
    expect(screen.getByTestId("chat-page")).toBeInTheDocument();
  });

  it("建会话失败时给就地错误提示，不误报成功", async () => {
    useChatStore.setState({
      openAgent: vi.fn(async () => {
        throw new Error("网络断了");
      }),
    });
    render(<AssistantPage />);

    fireEvent.change(screen.getByRole("textbox", { name: "输入第一条消息" }), {
      target: { value: "再试一次" },
    });
    fireEvent.click(screen.getByRole("button", { name: "发送" }));

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("发送失败：网络断了"));
    expect(useUiStore.getState().taskDraft).toBeNull();
    expect(screen.queryByTestId("chat-page")).toBeNull();
  });
});

describe("d.02 §4.1：输入框上方最多一条轻胶囊", () => {
  it("四条来源都为空时不渲染胶囊", () => {
    render(<AssistantPage />);
    expect(screen.queryByTestId("assistant-capsule")).toBeNull();
  });

  it("待确认优先于引导和最近会话，点击回到对应会话", () => {
    useHitlStore.setState({
      pending: { requestId: "r1", agentName: "小鸣", conversationId: "c-pending" } as never,
    });
    const openConversation = vi.fn();
    useUiStore.setState({ openConversation });
    useChatStore.setState({ conversations: [conv1] as never });
    useOnboardingStore.setState({ dismissedAt: null });
    useLlmStore.setState({ profiles: [] });

    render(<AssistantPage />);

    const capsule = screen.getByTestId("assistant-capsule");
    expect(capsule).toHaveTextContent("待你确认 · 小鸣");
    expect(screen.getAllByRole("status", { name: "会话建议" })).toHaveLength(1);
    fireEvent.click(capsule.querySelector("button")!);
    expect(openConversation).toHaveBeenCalledWith("c-pending");
  });

  it("未读通知置顶于引导与最近会话", () => {
    useNotificationStore.setState({
      items: [
        {
          id: "n1",
          kind: "task",
          key: "task:t1:done",
          title: "任务已完成",
          body: "",
          createdAt: 1,
          read: false,
          taskId: "t1",
          conversationId: "c1",
        },
      ] as never,
    });
    const focusTask = vi.fn();
    useUiStore.setState({ focusTask });
    useChatStore.setState({ conversations: [conv1] as never });
    useOnboardingStore.setState({ dismissedAt: null });
    useLlmStore.setState({ profiles: [] });

    render(<AssistantPage />);

    const capsule = screen.getByTestId("assistant-capsule");
    expect(capsule).toHaveTextContent("1 条未读消息");
    fireEvent.click(capsule.querySelector("button")!);
    expect(focusTask).toHaveBeenCalledWith("t1", "c1");
  });

  it("首跑无模型连接时给配置胶囊，点击直达模型页", () => {
    useOnboardingStore.setState({ dismissedAt: null });
    useLlmStore.setState({ profiles: [] });
    const setPage = vi.fn();
    useUiStore.setState({ setPage });

    render(<AssistantPage />);

    const capsule = screen.getByTestId("assistant-capsule");
    expect(capsule).toHaveTextContent("配置模型连接");
    fireEvent.click(capsule.querySelector("button")!);
    expect(setPage).toHaveBeenCalledWith("model");
  });

  it("无待办、引导已关时退回最近会话胶囊", () => {
    useChatStore.setState({ conversations: [conv1] as never });
    const openConversation = vi.fn();
    useUiStore.setState({ openConversation });

    render(<AssistantPage />);

    const capsule = screen.getByTestId("assistant-capsule");
    expect(capsule).toHaveTextContent("接着上次");
    fireEvent.click(capsule.querySelector("button")!);
    expect(openConversation).toHaveBeenCalledWith("c1");
  });
});

describe("有会话：主区渲染 ChatPage", () => {
  it("选中会话时只挂一个独立 ChatPage，不再有空态", () => {
    useChatStore.setState({ conversations: [conv1, convNew] as never });
    useUiStore.setState({ activeConversationId: "c1" });
    render(<AssistantPage />);

    expect(screen.getByTestId("chat-page")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2, name: "有什么可以帮你的？" })).toBeNull();
  });
});

describe("首载失败", () => {
  it("页头下方 alert + 重试按钮", async () => {
    useChatStore.setState({ workspaceReady: false, workspaceError: "网络断了" });
    render(<AssistantPage />);

    expect(screen.getByRole("alert")).toHaveTextContent("会话列表加载失败：网络断了");
    fireEvent.click(screen.getByRole("button", { name: "重试" }));
    await waitFor(() => expect(useChatStore.getState().loadWorkspace).toHaveBeenCalledTimes(1));
  });
});
