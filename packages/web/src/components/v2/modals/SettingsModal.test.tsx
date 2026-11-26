/**
 * 设置浮窗：复用设置页的设置卡，工作区与提示音共用既有 store，不新造一份状态。
 * 设置卡本身在别处已测，这里用桩替换，只测浮窗自己的组合与交互。
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../settings/ThemeModeCard.js", () => ({
  ThemeModeCard: () => <div>主题模式卡</div>,
}));
vi.mock("../../settings/IslandSettingsCard.js", () => ({
  IslandSettingsCard: () => <div>灵动岛卡</div>,
}));
vi.mock("../../BootWave.js", () => ({ BOOT_SOUND_KEY: "heming.boot-sound" }));

import { useChatStore } from "../../../store/chat.js";
import { SettingsModal } from "./SettingsModal.js";

const addWorkspace = vi.fn();
const removeWorkspace = vi.fn();
const loadWorkspaces = vi.fn();

function patchChatStore(patch: Record<string, unknown>) {
  useChatStore.setState(patch as unknown as never);
}

beforeEach(() => {
  vi.clearAllMocks();
  addWorkspace.mockResolvedValue(undefined);
  removeWorkspace.mockResolvedValue(undefined);
  loadWorkspaces.mockResolvedValue(undefined);
  patchChatStore({
    workspaces: [{ path: "D:\\项目\\示例", updatedAt: "2026-01-02T00:00:00.000Z" }],
    workspaceReady: true,
    workspaceError: "",
    loadWorkspaces,
    addWorkspace,
    removeWorkspace,
  });
  window.localStorage.clear();
});

describe("SettingsModal", () => {
  it("原样挂上设置页的主题与灵动岛卡片", () => {
    render(<SettingsModal onClose={() => {}} />);
    expect(screen.getByText("主题模式卡")).toBeInTheDocument();
    expect(screen.getByText("灵动岛卡")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "设置" })).toBeInTheDocument();
  });

  it("列出工作区并显示最近更新时间", () => {
    render(<SettingsModal onClose={() => {}} />);
    const list = screen.getByRole("list", { name: "工作区列表" });
    expect(list).toHaveTextContent("D:\\项目\\示例");
    expect(list).toHaveTextContent(/最近更新：/);
  });

  it("添加工作区走 chat store 的同一份动作", async () => {
    render(<SettingsModal onClose={() => {}} />);
    fireEvent.change(screen.getByRole("textbox", { name: "工作区文件夹路径" }), {
      target: { value: "D:\\项目\\新目录" },
    });
    fireEvent.click(screen.getByRole("button", { name: "添加工作区" }));

    await waitFor(() => expect(addWorkspace).toHaveBeenCalledWith("D:\\项目\\新目录"));
    expect(await screen.findByText(/工作区「D:\\项目\\新目录」已加上/)).toBeInTheDocument();
  });

  it("移除工作区失败时给一行中文提示", async () => {
    removeWorkspace.mockRejectedValue(new Error("还有会话"));
    render(<SettingsModal onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "移除工作区 D:\\项目\\示例" }));

    await waitFor(() => expect(removeWorkspace).toHaveBeenCalledWith("D:\\项目\\示例"));
    expect(await screen.findByText(/这个工作区没移除/)).toBeInTheDocument();
  });

  it("启动提示音开关与设置页共用同一把 localStorage 钥匙", () => {
    render(<SettingsModal onClose={() => {}} />);
    const toggle = screen.getByRole("switch", { name: "启动时播放提示音" });
    expect(toggle).toHaveAttribute("aria-checked", "true");

    fireEvent.click(toggle);
    expect(window.localStorage.getItem("heming.boot-sound")).toBe("off");
    expect(toggle).toHaveAttribute("aria-checked", "false");

    fireEvent.click(toggle);
    expect(window.localStorage.getItem("heming.boot-sound")).toBeNull();
    expect(toggle).toHaveAttribute("aria-checked", "true");
  });
});
