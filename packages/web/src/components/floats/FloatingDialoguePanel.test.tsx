import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { FloatingDialoguePanel } from "./FloatingDialoguePanel.js";
import { boardState, seedBlueprint } from "./test-support.js";

beforeEach(() => {
  seedBlueprint();
});

afterEach(() => {
  cleanup();
});

function ask(text: string): void {
  fireEvent.change(screen.getByLabelText("输入快捷指令"), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "发送" }));
}

function transcript(): string {
  return screen.getByRole("log", { name: "快捷指令记录" }).textContent ?? "";
}

describe("和鸣对话悬浮板", () => {
  it("收起后是朱砂方印，印上带等验收计数，点印展开", () => {
    seedBlueprint({ dialogueExpanded: false });
    render(<FloatingDialoguePanel />);

    expect(screen.queryByTestId("floating-dialogue")).toBeNull();
    const orb = screen.getByTestId("dialogue-orb");
    expect(orb.getAttribute("aria-label")).toContain("有 2 张等验收");

    fireEvent.click(orb);
    expect(screen.getByTestId("floating-dialogue")).toBeInTheDocument();
  });

  it("绑定画桌选中的卡，并能解除绑定", () => {
    seedBlueprint({ selectedNodeId: "w1" });
    render(<FloatingDialoguePanel />);

    const bound = screen.getByTestId("dialogue-bound-card");
    expect(bound.textContent).toContain("#W-01");
    expect(bound.textContent).toContain("会话续期");

    fireEvent.click(screen.getByRole("button", { name: "解除绑定" }));

    expect(boardState().selectedNodeId).toBeNull();
    expect(screen.queryByTestId("dialogue-bound-card")).toBeNull();
    expect(screen.getByText("未选中卡片")).toBeInTheDocument();
  });

  it("初始记录区为空，不预置欢迎语或示例卡号", () => {
    render(<FloatingDialoguePanel />);
    expect(transcript()).toBe("");
    expect(screen.getByText("快捷指令")).toBeInTheDocument();
  });

  it("「建一张工作卡」按本机后端建出下一张卡并回执编号", async () => {
    render(<FloatingDialoguePanel />);

    ask("建一张工作卡 队列重试");

    await waitFor(() => {
      expect(transcript()).toContain("建好了：工作项卡 #W-05 · 队列重试。");
    });
    expect(boardState().nodes).toHaveLength(7);
    expect(boardState().nodes.at(-1)?.title).toBe("队列重试");
  });

  it("「把 A 连到 B」按引脚类型接上执行流", async () => {
    render(<FloatingDialoguePanel />);

    ask("把 #W-01 连到 #R-01");

    await waitFor(() => {
      expect(transcript()).toContain("连上了：#W-01 → #R-01（执行流）。");
    });
    expect(boardState().wires).toHaveLength(3);
  });

  it("「催办 卡号」把真实催办结果说回来", async () => {
    render(<FloatingDialoguePanel />);

    ask("催办 #W-01");

    await waitFor(() => {
      expect(transcript()).toContain("催了 林晚 一次：#W-01（第 1 次）。");
    });
    expect(boardState().nodes.find((node) => node.id === "w1")?.nudgeCount).toBe(1);
  });

  it("「落印 卡号」验收通过并把状态改掉", async () => {
    render(<FloatingDialoguePanel />);

    ask("落印 #R-01");

    await waitFor(() => {
      expect(transcript()).toContain("落印了：#R-01");
    });
    expect(boardState().nodes.find((node) => node.id === "r1")?.status).toBe("accepted");
  });

  it("「全队诊断」只报桌上真有的事：被卡住、无人认领、撞车、待落印", async () => {
    render(<FloatingDialoguePanel />);

    ask("全队诊断");

    await waitFor(() => {
      expect(transcript()).toContain("被卡住 2 张");
    });
    expect(transcript()).toContain("无人认领");
    expect(transcript()).toContain("两处以上撞车的路径：session 模块");
    expect(transcript()).toContain("还没落印的编审卡 1 张");
  });

  it("认不出的句子如实说认不出，并原样留在消息流里", async () => {
    render(<FloatingDialoguePanel />);

    ask("今天天气不错");

    await waitFor(() => {
      expect(transcript()).toContain("这句我还接不住");
    });
    expect(transcript()).not.toContain("#W-01");
    expect(screen.getByText("今天天气不错")).toBeInTheDocument();
  });

  it("分列在当前环境做不了时把原因说清楚", async () => {
    render(<FloatingDialoguePanel />);

    ask("分列 REPO-01");

    await waitFor(() => {
      expect(transcript()).toContain("没分列成：当前环境没有工作树能力");
    });
  });
});
