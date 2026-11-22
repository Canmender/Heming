import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemorySettingsPanel } from "./MemorySettingsPanel.js";
import { GLOBAL_AGENT_ID, MemoryStore } from "../../lib/memory/index.js";

/** REQ-017：记忆管理面板的 CRUD / 置顶 / 搜索 / 批量删除 / 工作记忆视图。 */
beforeEach(() => {
  localStorage.clear();
});
afterEach(() => cleanup());

function newStore(): MemoryStore {
  // 纯内存 StorageLike：用例间零串味，也不碰全局 localStore 单例。
  return new MemoryStore({
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  });
}

function seed(store: MemoryStore) {
  store.upsertSemantic({
    agentId: "agent-a",
    key: "语言偏好",
    value: "喜欢用中文交流",
    source: "manual",
  });
  store.upsertSemantic({
    agentId: "agent-b",
    key: "发布窗口",
    value: "每周四 20:00 发布",
    source: "manual",
  });
  store.addEpisodic({ agentId: "agent-a", conversationId: "c1", summary: "上次讨论了发布窗口" });
  store.addEpisodic({ agentId: "agent-b", conversationId: "c2", summary: "调试搜索服务" });
  store.appendTurn({
    conversationId: "c1",
    agentId: "agent-a",
    userText: "记得周四发布",
    assistantText: "好的",
  });
}

describe("MemorySettingsPanel · 浏览与搜索（REQ-017 §1）", () => {
  it("默认按语义偏好列出条目，支持按工作区筛选与关键词搜索", () => {
    const store = newStore();
    seed(store);
    render(<MemorySettingsPanel store={store} />);

    expect(screen.getByRole("tablist", { name: "记忆分类" })).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "记忆条目" });
    expect(within(list).getByText(/语言偏好：喜欢用中文交流/)).toBeInTheDocument();
    expect(within(list).getByText(/发布窗口：每周四 20:00 发布/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("搜索记忆"), { target: { value: "中文" } });
    expect(within(list).getByText(/语言偏好：喜欢用中文交流/)).toBeInTheDocument();
    expect(within(list).queryByText(/发布窗口/)).toBeNull();

    fireEvent.change(screen.getByLabelText("搜索记忆"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("按工作区筛选"), { target: { value: "agent-b" } });
    // 按工作区筛选：只剩 agent-b 的语义条目
    expect(within(list).getByText(/发布窗口：每周四 20:00 发布/)).toBeInTheDocument();
    expect(within(list).queryByText(/语言偏好/)).toBeNull();
  });

  it("切换到情景记忆与工作记忆视图，条目来自对应层", () => {
    const store = newStore();
    seed(store);
    render(<MemorySettingsPanel store={store} />);

    fireEvent.click(screen.getByRole("tab", { name: "情景记忆" }));
    const list = screen.getByRole("list", { name: "记忆条目" });
    expect(within(list).getByText("上次讨论了发布窗口")).toBeInTheDocument();
    expect(within(list).getByText("调试搜索服务")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "工作记忆" }));
    const working = screen.getByRole("list", { name: "记忆条目" });
    expect(within(working).getByText("记得周四发布")).toBeInTheDocument();
    // 工作记忆只读：没有编辑按钮
    expect(within(working).queryByRole("button", { name: "编辑" })).toBeNull();
  });
});

describe("MemorySettingsPanel · CRUD / 置顶 / 批量删除（REQ-017 §1）", () => {
  it("手动新增语义记忆后立即可见并可搜索", () => {
    const store = newStore();
    render(<MemorySettingsPanel store={store} />);

    fireEvent.click(screen.getByRole("button", { name: "新增" }));
    fireEvent.change(screen.getByLabelText("新记忆主题"), { target: { value: "称呼" } });
    fireEvent.change(screen.getByLabelText("新记忆内容"), { target: { value: "叫我小明" } });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));

    const list = screen.getByRole("list", { name: "记忆条目" });
    expect(within(list).getByText(/称呼：叫我小明/)).toBeInTheDocument();
    expect(store.findSemantic(GLOBAL_AGENT_ID, "称呼")?.value).toBe("叫我小明");
  });

  it("行内编辑语义记忆后，存储值随之更新", () => {
    const store = newStore();
    seed(store);
    render(<MemorySettingsPanel store={store} />);

    const list = screen.getByRole("list", { name: "记忆条目" });
    const row = within(list).getByText(/语言偏好：喜欢用中文交流/).closest("li")!;
    fireEvent.click(within(row).getByRole("button", { name: "编辑" }));
    fireEvent.change(screen.getByLabelText("编辑记忆内容"), { target: { value: "改用英文交流" } });
    fireEvent.click(within(row).getByRole("button", { name: "保存" }));

    expect(store.findSemantic(GLOBAL_AGENT_ID, "语言偏好")?.value).toBe("改用英文交流");
    expect(within(list).getByText(/语言偏好：改用英文交流/)).toBeInTheDocument();
  });

  it("置顶切换反映到 store；单条遗忘与批量删除真的删数据", () => {
    const store = newStore();
    seed(store);
    render(<MemorySettingsPanel store={store} />);

    const list = screen.getByRole("list", { name: "记忆条目" });
    const pinnedRow = within(list).getByText(/语言偏好/).closest("li")!;
    fireEvent.click(within(pinnedRow).getByRole("button", { name: "置顶" }));
    expect(store.findSemantic(GLOBAL_AGENT_ID, "语言偏好")?.pinned).toBe(true);

    // 单条遗忘
    fireEvent.click(within(pinnedRow).getByRole("button", { name: /遗忘此条/ }));
    expect(store.findSemantic(GLOBAL_AGENT_ID, "语言偏好")).toBeUndefined();

    // 批量删除剩下的全部
    fireEvent.click(screen.getByRole("checkbox", { name: "全选当前记忆" }));
    fireEvent.click(screen.getByRole("button", { name: /删除所选/ }));
    expect(store.allSemantic()).toHaveLength(0);
    expect(screen.getByText("没有匹配的记忆。")).toBeInTheDocument();
  });
});
