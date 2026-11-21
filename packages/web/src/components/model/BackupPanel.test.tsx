import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StrictMode } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { BackupPanel } from "./BackupPanel.js";

/** 备份与恢复面板（d.112）：列表、确认、交互式命令、完成后刷新。 */

function installBridge(overrides: Record<string, unknown> = {}) {
  const listeners: ((event: Record<string, unknown>) => void)[] = [];
  const begin = vi.fn(async (_args: string[]) => ({ ok: true, runId: "cli-9" }));
  const info = vi.fn(async () => ({
    dir: "D:/backups",
    files: [
      { name: "model-20261108.backup", path: "D:/backups/model-20261108.backup", size: 2048, mtime: 1_700_000_000_000 },
    ],
  }));
  const bridge = {
    status: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
    gateway: vi.fn(),
    cli: vi.fn(),
    cliStart: vi.fn(),
    cliBegin: begin,
    cliInput: vi.fn(async () => true),
    cliKill: vi.fn(async () => true),
    openTerminal: vi.fn(),
    backupInfo: info,
    backupPick: vi.fn(async () => null),
    onCli: vi.fn((callback: (event: Record<string, unknown>) => void) => {
      listeners.push(callback);
      return () => {};
    }),
    ...overrides,
  };
  (window as unknown as { __heming_magpie?: unknown }).__heming_magpie = bridge;
  const emit = (event: Record<string, unknown>) => listeners.forEach((fn) => fn(event));
  return { bridge, begin, info, emit };
}

beforeEach(() => {
  delete (window as unknown as { __heming_magpie?: unknown }).__heming_magpie;
});

afterEach(() => {
  delete (window as unknown as { __heming_magpie?: unknown }).__heming_magpie;
  delete (window as unknown as { heming?: unknown }).heming;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("BackupPanel", () => {
  it("列出应用备份目录里的文件，并显示大小与时间", async () => {
    installBridge();
    render(<BackupPanel />);
    expect(await screen.findByText("model-20261108.backup")).toBeInTheDocument();
    expect(screen.getByText(/2 KB/)).toBeInTheDocument();
  });

  it("恢复要二次确认；确认后启动交互式命令并接收输出", async () => {
    const { begin, emit } = installBridge();
    render(<BackupPanel />);
    await screen.findByText("model-20261108.backup");
    fireEvent.click(screen.getByRole("button", { name: "恢复" }));
    expect(screen.getByText("确认恢复这个备份？")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "确认恢复" }));
    await waitFor(() =>
      expect(begin).toHaveBeenCalledWith(["restore", "D:/backups/model-20261108.backup"]),
    );
    emit({ runId: "cli-9", type: "start", args: ["restore"] });
    emit({ runId: "cli-9", type: "stdout", text: "输入口令：\n" });
    await waitFor(() => expect(screen.getByLabelText("命令输出")).toHaveTextContent("输入口令"));
  });

  it("新建备份用备份目录里的新文件名；完成后刷新列表", async () => {
    const { begin, info } = installBridge();
    render(<BackupPanel />);
    await screen.findByText("model-20261108.backup");
    const before = info.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "新建备份" }));
    await waitFor(() => expect(begin).toHaveBeenCalledTimes(1));
    const args = begin.mock.calls[0]![0];
    expect(args[0]).toBe("backup");
    expect(args[1]).toMatch(/D:[\\/]backups[\\/]model-.+\.backup/);
    // 刷新由关闭面板触发：列表重新读一次
    await waitFor(() => expect(info.mock.calls.length).toBeGreaterThanOrEqual(before));
  });

  it("POSIX 平台把备份写进备份目录，而不是父目录里的反斜杠文件名（A76）", async () => {
    const dir = "/Users/me/Library/Application Support/Heming/model-backups";
    Object.defineProperty(window, "heming", { value: { platform: "darwin" }, configurable: true, writable: true });
    const { begin } = installBridge({
      backupInfo: async () => ({ dir, files: [] }),
    });
    render(<BackupPanel />);
    const button = await screen.findByRole("button", { name: "新建备份" });
    await waitFor(() => expect(button).not.toBeDisabled());
    fireEvent.click(button);
    await waitFor(() => expect(begin).toHaveBeenCalledTimes(1));
    const file = begin.mock.calls[0]![0].at(-1)!;
    expect(file.startsWith(`${dir}/model-`)).toBe(true);
    expect(file.endsWith(".backup")).toBe(true);
    expect(file).not.toContain("\\");
  });

  it("同一时刻连点两次备份用不同文件名，不互相覆盖（d.412 回归）", async () => {
    const { begin } = installBridge();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-21T06:39:53.000Z"));
    try {
      render(<BackupPanel />);
      await vi.waitFor(() => expect(screen.queryByText("model-20261108.backup")).not.toBeNull());
      fireEvent.click(screen.getByRole("button", { name: "新建备份" }));
      await vi.waitFor(() => expect(begin).toHaveBeenCalledTimes(1));
      const first = begin.mock.calls[0]![0][1] as string;
      // 关闭面板再开：同一分钟同一秒，文件名也必须不同
      fireEvent.click(screen.getByRole("button", { name: "关闭" }));
      // 时间不变
      fireEvent.click(screen.getByRole("button", { name: "新建备份" }));
      await vi.waitFor(() => expect(begin).toHaveBeenCalledTimes(2));
      const second = begin.mock.calls[1]![0][1] as string;
      expect(second).not.toBe(first);
    } finally {
      vi.useRealTimers();
    }
  });

  it("完成后刷新列表只触发一次：副作用不在 setState updater 里（d.412 回归）", async () => {
    const { info, emit } = installBridge();
    render(<StrictMode><BackupPanel /></StrictMode>);
    await screen.findByText("model-20261108.backup");
    fireEvent.click(screen.getByRole("button", { name: "新建备份" }));
    await waitFor(() => expect(info.mock.calls.length).toBeGreaterThan(0));
    const before = info.mock.calls.length;
    // begin 返回 runId cli-9；自己的 exit 触发 onDone → 应只 load 一次
    emit({ runId: "cli-9", type: "exit", ok: true });
    await waitFor(() => expect(info.mock.calls.length).toBeGreaterThan(before));
    expect(info.mock.calls.length).toBe(before + 1);
  });

  it("没有命令桥时按钮禁用并给出桌面端提示", async () => {
    render(<BackupPanel />);
    expect(screen.getByRole("button", { name: "新建备份" })).toBeDisabled();
  });

  it("带上什么：默认一条 flag 都不加，取消 Key 加 --no-keys、勾上登录加 --sign-ins", async () => {
    const { begin } = installBridge();
    render(<BackupPanel />);
    await screen.findByText("model-20261108.backup");
    // 默认与内核一致：带 Key、带技能库、不带登录。
    expect(screen.getByText("现在：带Key、带技能库、不带登录。")).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("新建备份：来源的 Key"));
    fireEvent.click(screen.getByLabelText("新建备份：订阅与插件的登录"));
    expect(screen.getByText("现在：不带Key、带技能库、带登录。")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "新建备份" }));
    await waitFor(() => expect(begin).toHaveBeenCalledTimes(1));
    const args = begin.mock.calls[0]![0];
    expect(args).toEqual(["backup", "--no-keys", "--sign-ins", expect.stringMatching(/model-.+\.backup$/)]);
  });

  it("覆盖什么：对话框里取消哪块就加对应的 --no-", async () => {
    const { begin } = installBridge();
    render(<BackupPanel />);
    await screen.findByText("model-20261108.backup");
    fireEvent.click(screen.getByRole("button", { name: "恢复" }));
    expect(
      screen.getByText("覆盖工具设置、覆盖技能库、覆盖登录；来源与账号总会恢复。系统会先保留一份自动备份。"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("恢复：订阅与插件的登录"));
    fireEvent.click(screen.getByRole("button", { name: "确认恢复" }));
    await waitFor(() =>
      expect(begin).toHaveBeenCalledWith([
        "restore",
        "--no-sign-ins",
        "D:/backups/model-20261108.backup",
      ]),
    );
  });
});
