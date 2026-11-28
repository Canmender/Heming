import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { IslandCabin } from "./IslandCabin.js";
import type { IslandPresence } from "./DynamicIslandPill.js";
import { boardState, seedBlueprint } from "../blueprint/test-support.js";
import { useBlueprintStore } from "../../store/blueprint.js";

function presence(kind: "team" | "personal" = "team"): IslandPresence {
  const state = boardState();
  return {
    kind,
    spaceName: kind === "team" ? state.teamName : "个人空间",
    onlineCount: kind === "team" ? 2 : 0,
    memberCount: kind === "team" ? state.members.length : 0,
    pendingSeals: state.nodes.filter((node) => node.status === "in_review").length,
    cardCount: state.nodes.length,
    members: kind === "team" ? state.members.map((member) => ({ userId: member.userId, displayName: member.displayName, online: member.online })) : [],
  };
}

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
});

describe("团队协同舱", () => {
  it("按花名册列席位、在线人数与等待落印的卡", () => {
    render(<IslandCabin onClose={() => {}} presence={presence()} />);
    expect(screen.getByTestId("island-cabin")).toHaveAttribute("data-kind", "team");
    expect(screen.getByText(/在线 2\/4/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "聚焦 我" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "聚焦 林晚" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "落印 #W-02" })).toBeInTheDocument();
  });

  it("点名字聚光该人，再点一次取消聚光", () => {
    render(<IslandCabin onClose={() => {}} presence={presence()} />);
    const nameButton = screen.getByRole("button", { name: "聚焦 林晚" });
    fireEvent.click(nameButton);
    expect(boardState().spotlightUserId).toBe("member-lin");
    expect(nameButton).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(nameButton);
    expect(boardState().spotlightUserId).toBeNull();
  });

  it("落印后卡的状态变成已落印，并在舱脚说明", async () => {
    render(<IslandCabin onClose={() => {}} presence={presence()} />);
    fireEvent.click(screen.getByRole("button", { name: "落印 #W-02" }));
    await waitFor(() => {
      expect(boardState().nodes.find((node) => node.id === "w2")?.status).toBe("accepted");
    });
    expect(await screen.findByText(/已落印/)).toBeInTheDocument();
  });

  it("撞车行找到对应仓库卡时给出分列入口", async () => {
    seedConflict(["src/lib/session/"]);
    render(<IslandCabin onClose={() => {}} presence={presence()} />);
    expect(screen.getByText("src/lib/session/store.ts")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /分列工作树 REPO-01/ }));
    expect(await screen.findByText(/当前环境没有工作树能力/)).toBeInTheDocument();
  });

  it("撞车路径没有对应仓库卡时不给死按钮", () => {
    seedConflict(null);
    render(<IslandCabin onClose={() => {}} presence={presence()} />);
    expect(screen.getByText("src/lib/session/store.ts")).toBeInTheDocument();
    expect(screen.getByText(/仓库模块卡未建/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /分列工作树/ })).toBeNull();
  });

  it("底栏只保留四个高频入口，外部编辑器接入不再挤进协同舱", () => {
    render(<IslandCabin onClose={() => {}} presence={presence()} />);
    for (const name of ["团队与好友", "模型网关", "开放平台", "设置"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
    expect(screen.queryByText("外部编辑器接入")).toBeNull();
    expect(screen.queryByText("复制 MCP 配置")).toBeNull();
    expect(screen.queryByText("主题与动效")).toBeNull();
  });

  it("个人态不出现团队席位与待印鉴，只显示私密状态", () => {
    render(<IslandCabin onClose={() => {}} presence={presence("personal")} />);
    expect(screen.getByTestId("island-cabin")).toHaveAttribute("data-kind", "personal");
    expect(screen.getByText("个人私密")).toBeInTheDocument();
    expect(screen.queryByText("在线席位")).toBeNull();
    expect(screen.queryByText("待落印")).toBeNull();
    expect(screen.queryByRole("button", { name: "聚焦 林晚" })).toBeNull();
  });
});
