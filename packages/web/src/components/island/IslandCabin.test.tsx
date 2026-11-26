/**
 * 团队指挥舱的行为测试。
 *
 * 数据夹具复用 floats 的 test-support（它已经把内存后端、花名册和一张有代表性的小桌
 * 都搭好了：林晚进行中、周叙待验收、沈迟被卡住、仓库卡一张），这里只补指挥舱自己
 * 特有的入口：聚光、落印、撞车分列、六个外围入口、复制接入码。
 */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { IslandCabin } from "./IslandCabin.js";
import { boardState, seedBlueprint } from "../floats/test-support.js";
import { useBlueprintStore } from "../../store/blueprint.js";

/** 撞车行按 filePath 前缀去找仓库卡：给仓库卡补 meta.path，再写一条两人撞车。 */
function seedConflict(repoFiles: string[] | null): void {
  const state = boardState();
  const nodes =
    repoFiles === null
      ? state.nodes.filter((node) => node.kind !== "repo")
      : state.nodes.map((node) =>
          node.kind === "repo" ? { ...node, meta: { ...node.meta, path: repoFiles[0] } } : node,
        );
  useBlueprintStore.setState({
    nodes,
    conflicts: [
      {
        repoFingerprint: "repo-fp",
        filePath: "src/lib/session/store.ts",
        actors: [
          { userId: "member-lin", displayName: "林晚", branch: "feat/session", clientKind: "desktop" },
          { userId: "member-zhou", displayName: "周叙", branch: "feat/seat", clientKind: "cli" },
        ],
      },
    ],
  });
}

beforeEach(() => {
  seedBlueprint();
});

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(navigator, "clipboard");
  vi.restoreAllMocks();
});

describe("团队指挥舱", () => {
  it("按花名册列席位、在线人数与等待落印的卡", () => {
    render(<IslandCabin onClose={() => {}} />);

    expect(screen.getByTestId("island-cabin")).toBeInTheDocument();
    expect(screen.getByText(/在线 2\/4/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "聚焦 我" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "聚焦 林晚" })).toBeInTheDocument();
    // 林晚手上有一张进行中的卡，沈迟一张被卡住。
    expect(screen.getAllByText(/未完成 1 · 待验收 0/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/未完成 1 · 待验收 0 · 卡住 1/)).toBeInTheDocument();
    // 周叙与我都有一张 in_review。
    expect(screen.getByRole("button", { name: "落印 #W-02" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "落印 #R-01" })).toBeInTheDocument();
  });

  it("点名字聚光该人，再点一次取消聚光", () => {
    render(<IslandCabin onClose={() => {}} />);
    const nameButton = screen.getByRole("button", { name: "聚焦 林晚" });

    fireEvent.click(nameButton);
    expect(boardState().spotlightUserId).toBe("member-lin");
    expect(nameButton).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(nameButton);
    expect(boardState().spotlightUserId).toBeNull();
    expect(nameButton).toHaveAttribute("aria-pressed", "false");
  });

  it("落印后卡的状态变成已落印，并在舱脚说明解锁了几张下游卡", async () => {
    render(<IslandCabin onClose={() => {}} />);

    fireEvent.click(screen.getByRole("button", { name: "落印 #W-02" }));

    await waitFor(() => {
      expect(boardState().nodes.find((node) => node.id === "w2")?.status).toBe("accepted");
    });
    expect(await screen.findByText(/已落印/)).toBeInTheDocument();
  });

  it("撞车行找到对应仓库卡时给出分列入口，没有工作树能力就说清原因", async () => {
    seedConflict(["src/lib/session/"]);
    render(<IslandCabin onClose={() => {}} />);

    expect(screen.getByText("src/lib/session/store.ts")).toBeInTheDocument();
    expect(screen.getByText(/林晚·feat\/session \/ 周叙·feat\/seat/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /分列工作树 REPO-01/ }));

    expect(
      await screen.findByText(/当前环境没有工作树能力：在桌面端打开才能分列/),
    ).toBeInTheDocument();
  });

  it("撞车路径没有对应仓库卡时只提示「仓库卡未建」，不给死按钮", () => {
    seedConflict(null);
    render(<IslandCabin onClose={() => {}} />);

    expect(screen.getByText("src/lib/session/store.ts")).toBeInTheDocument();
    expect(screen.getByText(/仓库模块卡未建/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /分列工作树/ })).toBeNull();
  });

  it("六个外围入口分别打开大浮层与模态浮窗", () => {
    const { rerender } = render(<IslandCabin onClose={() => {}} />);

    fireEvent.click(screen.getByRole("button", { name: "打开脉络" }));
    expect(boardState().overlay).toBe("knowledge");
    expect(boardState().modal).toBeNull();
    expect(boardState().cabinOpen).toBe(false);

    rerender(<IslandCabin onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "打开设置" }));
    expect(boardState().modal).toBe("settings");
    expect(boardState().overlay).toBeNull();

    rerender(<IslandCabin onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "打开开放平台" }));
    expect(boardState().modal).toBe("openPlatform");
  });

  it("复制 MCP 配置时把当前团队号一起写进剪贴板", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<IslandCabin onClose={() => {}} />);

    fireEvent.click(screen.getByRole("button", { name: "复制 MCP 配置" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    const payload = String(writeText.mock.calls[0]?.[0]);
    expect(payload).toContain('"args": ["mcp", "serve"]');
    expect(payload).toContain(`"HEMING_TEAM_ID": "${boardState().teamId}"`);
    expect(await screen.findByText(/已复制 MCP 配置/)).toBeInTheDocument();
  });
});
