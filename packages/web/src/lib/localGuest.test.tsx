import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import type { Message } from "@heming/shared";
import { setToken } from "./api.js";
import {
  LOCAL_GUEST_USER,
  isDesktop,
  isLocalGuest,
  isLocalGuestActive,
  loadGuestConversations,
  loadGuestMessages,
  loadGuestWorkspaces,
  readGuestIdentity,
} from "./localGuest.js";
import { useAuthStore } from "../store/auth.js";
import { useChatStore } from "../store/chat.js";

/** 造一个带 token 的真实登录态（用于「真实用户仍走服务端」的对照用例）。 */
function signInRealUser() {
  localStorage.setItem("heming.token", "real-token");
  setToken("real-token");
  useAuthStore.setState({
    token: "real-token",
    user: { id: "u1", username: "alice", displayName: "爱丽丝" },
    status: "authed",
    error: null,
    restoreError: null,
  });
}

const okJson = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

describe("REQ-007 · 本地单机身份入口", () => {
  beforeEach(() => {
    localStorage.clear();
    setToken(null);
    vi.restoreAllMocks();
    useAuthStore.setState({
      token: null,
      user: null,
      status: "idle",
      error: null,
      restoreError: null,
    });
  });

  it("进入本机模式写入受限制的 LocalGuestUser（无 token、id=local-guest、localGuest 标记）", () => {
    useAuthStore.getState().enterLocalGuest();
    const s = useAuthStore.getState();
    expect(isLocalGuest(s.user)).toBe(true);
    expect(s.user).toEqual(LOCAL_GUEST_USER);
    expect(s.token).toBeNull();
    expect(s.status).toBe("authed");
    expect(localStorage.getItem("heming.token")).toBeNull();
    expect(readGuestIdentity()).toEqual(LOCAL_GUEST_USER);
    expect(isLocalGuestActive()).toBe(true);
  });

  it("桌面判定只在 window.heming 存在时为真；isDesktop 在浏览器环境返回 false", () => {
    expect(isDesktop()).toBe(false);
    const w = window as Window & { heming?: unknown };
    w.heming = { platform: "test" };
    expect(isDesktop()).toBe(true);
    delete w.heming;
  });

  it("真实登录会清掉访客身份（不会把 guest 标记带进真实账号）", async () => {
    useAuthStore.getState().enterLocalGuest();
    expect(readGuestIdentity()).not.toBeNull();
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      okJson({ token: "real-token", user: { id: "u1", username: "alice", displayName: "爱丽丝" } }),
    );
    await useAuthStore.getState().login("alice", "secret123");
    expect(readGuestIdentity()).toBeNull();
    expect(isLocalGuestActive()).toBe(false);
    expect(useAuthStore.getState().user).not.toHaveProperty("localGuest");
  });

  it("退出登录也会清掉访客身份（幂等）", () => {
    useAuthStore.getState().enterLocalGuest();
    useAuthStore.getState().logout();
    expect(readGuestIdentity()).toBeNull();
    expect(isLocalGuestActive()).toBe(false);
  });

  it("退出单机模式回到未登录（LoginPage 重新出现），身份从本机清除", () => {
    useAuthStore.getState().enterLocalGuest();
    useAuthStore.getState().exitLocalGuest();
    const s = useAuthStore.getState();
    expect(s.user).toBeNull();
    expect(s.status).toBe("idle");
    expect(readGuestIdentity()).toBeNull();
    expect(isLocalGuestActive()).toBe(false);
  });
});

describe("REQ-007 · 本机数据持久化与服务端旁路", () => {
  beforeEach(() => {
    localStorage.clear();
    setToken(null);
    vi.restoreAllMocks();
    useAuthStore.setState({
      token: null,
      user: null,
      status: "idle",
      error: null,
      restoreError: null,
    });
    useChatStore.setState({
      conversations: [],
      messages: {},
      workspaces: [],
      workspaceReady: false,
      workspaceError: null,
      conversationsHasMore: false,
    });
    useAuthStore.getState().enterLocalGuest();
  });

  it("工作区 / 会话 / 消息写入 heming.localGuest.*，模拟刷新后仍可读回", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(okJson([]));
    await useChatStore.getState().addWorkspace("/tmp/heming-local");

    const convId = await useChatStore.getState().openAgent("system-assistant");
    await useChatStore.getState().renameConversation(convId, "本机对话");
    const message: Message = {
      id: "m-local-1",
      conversationId: convId,
      senderType: "user",
      senderId: "local-guest",
      payload: { text: "只存在这台设备" },
      createdAt: "2026-11-22T00:00:00.000Z",
      enc: "plain",
    };
    useChatStore.getState().appendMessage(message);

    // 服务端接口一次都不该打
    expect(fetchMock).not.toHaveBeenCalled();
    expect(loadGuestWorkspaces().map((w) => w.path)).toEqual(["/tmp/heming-local"]);
    expect(loadGuestConversations()[0]?.title).toBe("本机对话");
    // REQ-021：访客消息落盘时可能带分支标记；核心字段必须逐字保留。
    expect(loadGuestMessages(convId)).toEqual([expect.objectContaining(message)]);

    // 模拟刷新：丢掉内存 store，只保留 localStorage，再走一遍读取路径
    useChatStore.setState({
      conversations: [],
      messages: {},
      workspaces: [],
      workspaceReady: false,
      conversationsHasMore: false,
    });
    await useChatStore.getState().loadWorkspaces();
    await useChatStore.getState().loadWorkspace();
    await useChatStore.getState().loadMessages(convId);
    expect(useChatStore.getState().workspaces.map((w) => w.path)).toEqual(["/tmp/heming-local"]);
    expect(useChatStore.getState().conversations[0]?.id).toBe(convId);
    expect(useChatStore.getState().messages[convId]).toEqual([expect.objectContaining(message)]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("删除会话会同时清掉本机消息，不留跨刷新残留", async () => {
    const convId = await useChatStore.getState().openAgent("system-assistant");
    useChatStore.getState().appendMessage({
      id: "m-del",
      conversationId: convId,
      senderType: "user",
      senderId: "local-guest",
      payload: { text: "待删" },
      createdAt: "2026-11-22T00:00:00.000Z",
      enc: "plain",
    });
    await useChatStore.getState().deleteConversation(convId);
    expect(loadGuestConversations()).toEqual([]);
    expect(loadGuestMessages(convId)).toEqual([]);
    expect(useChatStore.getState().messages[convId]).toBeUndefined();
  });

  it("真实登录用户（有 token）仍走 /api/*：会话与消息来自服务端", async () => {
    useAuthStore.getState().exitLocalGuest();
    signInRealUser();
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/conversations?") || url === "/api/conversations") {
          return okJson([]);
        }
        if (url.endsWith("/messages")) return okJson([]);
        return okJson([]);
      });

    await useChatStore.getState().loadWorkspace();
    await useChatStore.getState().loadMessages("server-conv");
    expect(fetchMock).toHaveBeenCalled();
    const urls = fetchMock.mock.calls.map((c) => String(c[0]));
    expect(urls.some((u) => u.includes("/api/conversations"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/api/conversations/server-conv/messages"))).toBe(true);
    // 真人不碰本机命名空间
    expect(localStorage.getItem("heming.localGuest.conversations")).toBeNull();
  });
});

describe("REQ-007 · 首页在单机模式不打探活/团队接口", () => {
  beforeEach(() => {
    localStorage.clear();
    setToken(null);
    vi.restoreAllMocks();
    useAuthStore.setState({
      token: null,
      user: null,
      status: "idle",
      error: null,
      restoreError: null,
    });
    useChatStore.setState({ conversations: [], workspaceReady: false, workspaceError: null });
  });

  it("访客模式挂载首页：fetch 零调用，显示软提示且没有阻塞错误", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(okJson([]));
    useAuthStore.getState().enterLocalGuest();
    const { HomePage } = await import("../components/HomePage.js");
    render(<HomePage />);
    await waitFor(() =>
      expect(screen.getAllByText(/本地单机模式/).length).toBeGreaterThan(0),
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("真实登录首页仍会探活 /api/health（100% 保持原行为）", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/api/team/activities")) return okJson({ activities: [] });
      if (url.includes("/api/team")) return okJson({ members: [], onlineCount: 0 });
      if (url.includes("/api/conversations")) return okJson([]);
      if (url.includes("/api/health")) return okJson({ ok: true });
      return okJson({});
    });
    signInRealUser();
    const { HomePage } = await import("../components/HomePage.js");
    render(<HomePage />);
    await waitFor(() =>
      expect(fetchMock.mock.calls.some((c) => String(c[0]).endsWith("/api/health"))).toBe(true),
    );
    // 真实用户依旧会拉团队数据（这正是单机模式要旁路的接口）
    expect(fetchMock.mock.calls.some((c) => String(c[0]).includes("/api/team"))).toBe(true);
  });
});
