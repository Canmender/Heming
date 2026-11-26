import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FloatingTeamBoard } from "./FloatingTeamBoard.js";
import { boardState, seedBlueprint } from "./test-support.js";

beforeEach(() => {
  seedBlueprint();
});

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(navigator, "clipboard");
  vi.restoreAllMocks();
});

describe("悬浮团队看板", () => {
  it("按人列出席位与在线人数，未选中卡时给出提示", () => {
    render(<FloatingTeamBoard />);

    expect(screen.getByTestId("floating-team-board")).toBeInTheDocument();
    expect(screen.getByText("团队看板")).toBeInTheDocument();
    expect(screen.getByText(/2 人在线/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "我" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "林晚" })).toBeInTheDocument();
    expect(screen.getByText(/先在画桌上点一张卡/)).toBeInTheDocument();

    const row = screen.getByRole("button", { name: "林晚" }).closest("li");
    expect(row).not.toBeNull();
    expect(within(row as HTMLElement).getByText(/未完成 1 · 待验收 0 · 卡住 0/)).toBeInTheDocument();
  });

  it("点名字聚光该人，再点一次取消", () => {
    render(<FloatingTeamBoard />);
    const nameButton = screen.getByRole("button", { name: "林晚" });

    fireEvent.click(nameButton);
    expect(boardState().spotlightUserId).toBe("member-lin");
    expect(nameButton).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(nameButton);
    expect(boardState().spotlightUserId).toBeNull();
    expect(nameButton).toHaveAttribute("aria-pressed", "false");
  });

  it("催办成功后行内说明催的是哪张卡、第几次", async () => {
    render(<FloatingTeamBoard />);

    fireEvent.click(screen.getByRole("button", { name: "催办 林晚" }));

    expect(await screen.findByText(/已催办 #W-01（第 1 次）/)).toBeInTheDocument();
    expect(boardState().nodes.find((node) => node.id === "w1")?.nudgeCount).toBe(1);
  });

  it("催办被冷却挡住时，把 store 的真实提示落在行内而不是弹窗", async () => {
    seedBlueprint({ nudgedAt: { w1: Date.now() } });
    render(<FloatingTeamBoard />);

    fireEvent.click(screen.getByRole("button", { name: "催办 林晚" }));

    expect(
      await screen.findByText("刚催过：同一个人同一件事，半小时内只提醒一次。"),
    ).toBeInTheDocument();
  });

  it("派活把当前选中卡改到该人名下", async () => {
    seedBlueprint({ selectedNodeId: "w4" });
    render(<FloatingTeamBoard />);

    fireEvent.click(screen.getByRole("button", { name: "派活给 林晚" }));

    expect(await screen.findByText(/派给了 林晚：#W-04/)).toBeInTheDocument();
    expect(boardState().nodes.find((node) => node.id === "w4")?.ownerId).toBe("member-lin");
  });

  it("没有选中卡时派活只提示先点一张卡", async () => {
    render(<FloatingTeamBoard />);
    const row = screen.getByRole("button", { name: "林晚" }).closest("li") as HTMLElement;

    fireEvent.click(screen.getByRole("button", { name: "派活给 林晚" }));

    await waitFor(() => {
      expect(within(row).getByText("先在画桌上点一张卡")).toBeInTheDocument();
    });
    expect(boardState().nodes.find((node) => node.id === "w4")?.ownerId).toBeNull();
  });

  it("认领把选中卡认到自己名下", async () => {
    seedBlueprint({ selectedNodeId: "w4" });
    render(<FloatingTeamBoard />);

    fireEvent.click(screen.getByRole("button", { name: "认领" }));

    expect(await screen.findByText(/认下了：#W-04 · 离线草稿/)).toBeInTheDocument();
    expect(boardState().nodes.find((node) => node.id === "w4")?.ownerId).toBe("member-you");
  });

  it("收起后变成贴右缘的实体球，球上有未完成计数，点球重新展开", () => {
    render(<FloatingTeamBoard />);

    fireEvent.click(screen.getByRole("button", { name: "收起团队看板" }));
    expect(screen.queryByTestId("floating-team-board")).toBeNull();

    const orb = screen.getByTestId("team-board-orb");
    expect(orb.getAttribute("aria-label")).toContain("还有 4 件没做完");
    expect(within(orb).getByText("4")).toBeInTheDocument();

    fireEvent.click(orb);
    expect(screen.getByTestId("floating-team-board")).toBeInTheDocument();
  });

  it("本周周报展开只读预览，含固定小节", () => {
    render(<FloatingTeamBoard />);

    fireEvent.click(screen.getByRole("button", { name: "本周周报" }));
    const preview = screen.getByTestId("board-report-preview");

    expect(preview.textContent).toContain("# 团队看板 · 本周周报");
    expect(preview.textContent).toContain("## 本周落印（0）");
    expect(preview.textContent).toContain("## 在办（3）");
    expect(preview.textContent).toContain("## 被卡住（2）");
    expect(preview.textContent).toContain("## 按人分组的未完成");
    expect(preview.textContent).toContain("`#W-01` 会话续期");
  });

  it("复制周报写入剪贴板并给行内回执", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<FloatingTeamBoard />);

    fireEvent.click(screen.getByRole("button", { name: "复制周报" }));

    expect(await screen.findByText("周报已复制，可以直接贴进周会材料。")).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledTimes(1);
    const payload = writeText.mock.calls[0]?.[0] as string;
    expect(payload).toContain("# 团队看板 · 本周周报");
  });

  it("剪贴板写不进去时行内说明原因", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("没权限")) },
    });
    render(<FloatingTeamBoard />);

    fireEvent.click(screen.getByRole("button", { name: "复制周报" }));

    expect(await screen.findByText("复制没成：没权限")).toBeInTheDocument();
  });

  it("拖动抓取条把位移写回 store", () => {
    render(<FloatingTeamBoard />);
    const panel = screen.getByTestId("floating-team-board");

    fireEvent.pointerDown(screen.getByTestId("team-board-drag"), {
      pointerId: 1,
      button: 0,
      clientX: 100,
      clientY: 100,
    });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 140, clientY: 120 });

    expect(panel.getAttribute("data-offset")).toBe("40,20");

    fireEvent.pointerMove(window, { pointerId: 1, clientX: 60, clientY: 80 });
    expect(panel.getAttribute("data-offset")).toBe("-40,-20");

    fireEvent.pointerUp(window, { pointerId: 1 });
  });
});
