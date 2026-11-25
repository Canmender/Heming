import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { useIslandStore } from "../../store/island.js";
import type {
  IslandHitlActivity,
  IslandTurnProgressActivity,
} from "../../lib/island/types.js";
import { DynamicIslandHost } from "./DynamicIslandHost.js";

const AT = 1_700_000_000_000;

function turnProgress(
  overrides: Partial<IslandTurnProgressActivity> = {},
): IslandTurnProgressActivity {
  return {
    kind: "turn-progress",
    id: "turn-progress:c1",
    priority: 2,
    createdAt: AT,
    ttlMs: null,
    conversationId: "c1",
    conversationLabel: "会话一",
    round: 3,
    phase: "tool",
    toolName: "file_grep",
    startedAt: AT,
    subagentRunningCount: 0,
    subagentQueuedCount: 0,
    ...overrides,
  };
}

function hitl(overrides: Partial<IslandHitlActivity> = {}): IslandHitlActivity {
  return {
    kind: "hitl",
    id: "hitl:r1",
    priority: 0,
    createdAt: AT,
    ttlMs: null,
    requestId: "r1",
    agentName: "小鸣",
    conversationId: "c1",
    conversationLabel: "会话一",
    calls: [],
    previews: {},
    ...overrides,
  };
}

beforeEach(() => {
  useIslandStore.getState().resetForTests();
});

afterEach(() => {
  cleanup();
});

describe("灵动岛宿主（P0 应用内形态）", () => {
  it("没有活动时是安静的墨点，不占交互", () => {
    render(<DynamicIslandHost />);
    expect(screen.getByTestId("dynamic-island")).toHaveAttribute("data-presentation", "dormant");
    expect(screen.getByTestId("island-dormant")).toBeInTheDocument();
    expect(screen.queryByTestId("island-compact")).toBeNull();
  });

  it("轮次活动到达后变 Compact，点击展开", () => {
    render(<DynamicIslandHost />);
    act(() => { useIslandStore.getState().upsertActivity(turnProgress(), AT); });

    const pill = screen.getByTestId("island-compact");
    expect(screen.getByTestId("dynamic-island")).toHaveAttribute("data-presentation", "compact");
    expect(pill.getAttribute("aria-label")).toContain("正在执行 file_grep");

    fireEvent.click(pill);
    expect(screen.getByTestId("dynamic-island")).toHaveAttribute(
      "data-presentation",
      "expanded",
    );
    expect(screen.getByTestId("island-expanded")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "打开会话" })).toBeInTheDocument();
  });

  it("Esc 收起并把形态还给 Compact", () => {
    render(<DynamicIslandHost />);
    act(() => { useIslandStore.getState().upsertActivity(turnProgress(), AT); });
    fireEvent.click(screen.getByTestId("island-compact"));

    fireEvent.keyDown(screen.getByTestId("island-expanded"), { key: "Escape" });
    expect(screen.queryByTestId("island-expanded")).toBeNull();
    expect(screen.getByTestId("island-compact")).toBeInTheDocument();
  });

  it("Ctrl+Shift+I 切换展开，不打断输入框里的打字", () => {
    render(<DynamicIslandHost />);
    act(() => { useIslandStore.getState().upsertActivity(turnProgress(), AT); });

    fireEvent.keyDown(window, { key: "i", ctrlKey: true, shiftKey: true });
    expect(screen.getByTestId("island-expanded")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "i", ctrlKey: true, shiftKey: true });
    expect(screen.queryByTestId("island-expanded")).toBeNull();
  });

  it("点岛外收起，但活动本身不消失", () => {
    render(<DynamicIslandHost />);
    act(() => { useIslandStore.getState().upsertActivity(turnProgress(), AT); });
    fireEvent.click(screen.getByTestId("island-compact"));

    fireEvent.pointerDown(document.body);
    expect(screen.queryByTestId("island-expanded")).toBeNull();
    expect(useIslandStore.getState().activities).toHaveLength(1);
  });

  it("P0 抢占主槽时原主槽退成右侧副岛", () => {
    render(<DynamicIslandHost />);
    act(() => { useIslandStore.getState().upsertActivity(turnProgress(), AT); });
    act(() => { useIslandStore.getState().upsertActivity(hitl(), AT + 1); });

    expect(screen.getByTestId("island-compact").getAttribute("aria-label")).toContain("待审批");
    expect(screen.getByTestId("island-secondary")).toBeInTheDocument();
  });

  it("P0 到达时向读屏播报一次", () => {
    render(<DynamicIslandHost />);
    act(() => { useIslandStore.getState().upsertActivity(hitl(), AT); });

    const live = screen.getByTestId("island-live");
    expect(live).toHaveAttribute("aria-live", "polite");
    expect(live.textContent).toContain("待审批");
  });

  it("关掉应用内岛开关就整块不渲染", () => {
    useIslandStore.getState().updatePreferences({ enabledInApp: false });
    render(<DynamicIslandHost />);
    expect(screen.queryByTestId("dynamic-island")).toBeNull();
  });

  it("设置页改主题后岛跟着换 data-theme", async () => {
    document.documentElement.dataset.theme = "dark";
    try {
      render(<DynamicIslandHost />);
      expect(screen.getByTestId("dynamic-island")).toHaveAttribute("data-theme", "dark");
    } finally {
      await act(async () => {
        delete document.documentElement.dataset.theme;
      });
    }
  });
});



