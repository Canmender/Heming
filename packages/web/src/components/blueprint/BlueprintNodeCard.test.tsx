/**
 * 蓝图卡：五类卡的类型标签/编号、引脚分组与热区、拖线时的兼容高亮、
 * 撞车报红与「分列 Worktree」。
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { PIN_SLOTS } from "../../lib/v2Contract.js";
import type { BlueprintNodeKind } from "../../lib/v2Contract.js";
import { KIND_LABEL, repoCollisionWires } from "../../lib/blueprint/derive.js";
import { useBlueprintStore } from "../../store/blueprint.js";
import { BlueprintNodeCard } from "./BlueprintNodeCard.js";
import type { BlueprintNodeCardProps } from "./BlueprintNodeCard.js";
import { makeConflict, makeNode, makeWire, resetBlueprintStore, seedDesk } from "./fixtures.test-fixtures.js";

function renderCard(node: BlueprintNodeCardProps["node"], overrides: Partial<BlueprintNodeCardProps> = {}) {
  const props: BlueprintNodeCardProps = {
    node,
    selected: false,
    lit: false,
    dimmed: false,
    conflicted: false,
    connectedPins: new Set<string>(),
    collisionWires: [],
    onCardPointerDown: vi.fn(),
    onCardContextMenu: vi.fn(),
    ...overrides,
  };
  return render(<BlueprintNodeCard {...props} />);
}

afterEach(() => {
  cleanup();
  resetBlueprintStore();
});

describe("蓝图卡 · 五类卡", () => {
  it("五类卡都显示中文类型标签与等宽编号", () => {
    const kinds: BlueprintNodeKind[] = ["work", "review", "repo", "rule", "handoff"];
    for (const kind of kinds) {
      const node = makeNode({ id: `node-${kind}`, kind, title: `关于${kind}的卡`, x: 0, y: 0 });
      const { unmount } = renderCard(node);
      const card = screen.getByTestId(`blueprint-node-node-${kind}`);
      expect(within(card).getByText(KIND_LABEL[kind])).toBeTruthy();
      expect(within(card).getByText(node.code)).toBeTruthy();
      expect(card.getAttribute("data-kind")).toBe(kind);
      expect(card.getAttribute("aria-label")).toContain(node.title);
      unmount();
    }
  });

  it("引脚严格按 PIN_SLOTS 分组：in 在左列、out 在右列，槽位齐全", () => {
    const kinds: BlueprintNodeKind[] = ["work", "review", "repo", "rule", "handoff"];
    for (const kind of kinds) {
      const node = makeNode({ id: `node-${kind}`, kind, x: 0, y: 0 });
      const { unmount } = renderCard(node);
      const card = screen.getByTestId(`blueprint-node-node-${kind}`);
      const slots = Array.from(card.querySelectorAll<HTMLElement>("[data-pin-slot]"));
      expect(slots.map((slot) => slot.dataset.pinSlot)).toEqual(PIN_SLOTS[kind].map((spec) => spec.id));
      for (const spec of PIN_SLOTS[kind]) {
        const slot = card.querySelector(`[data-pin-slot="${spec.id}"]`);
        expect(slot?.getAttribute("data-pin-dir")).toBe(spec.dir);
        expect(slot?.closest("[data-pin-column]")?.getAttribute("data-pin-column")).toBe(spec.dir);
        // 引脚是可点按钮，且中文 aria-label 说清方向与类型。
        expect(slot?.tagName).toBe("BUTTON");
        expect(slot?.getAttribute("type")).toBe("button");
        expect(slot?.getAttribute("aria-label")?.length ?? 0).toBeGreaterThan(4);
      }
      unmount();
    }
  });

  it("引脚形状按类型渲染：执行流五边形、交接圆、约定菱形、代码路径双环", () => {
    const kindTypes: Array<[BlueprintNodeKind, string, string]> = [
      ["work", "flow_in", "polygon"],
      ["work", "handoff_in", "circle"],
      ["rule", "rule_out", "rect"],
      ["repo", "repo_in", "circle"],
    ];
    for (const [kind, pinId, tagName] of kindTypes) {
      const node = makeNode({ id: `shape-${pinId}`, kind, x: 0, y: 0 });
      const { unmount } = renderCard(node);
      const slot = screen.getByTestId(`blueprint-node-shape-${pinId}`).querySelector(`[data-pin-slot="${pinId}"]`);
      expect(slot?.querySelector(tagName)).toBeTruthy();
      unmount();
    }
  });
});

describe("蓝图卡 · 卡面信息", () => {
  it("展示负责人首字、状态、截止与催办次数", () => {
    const node = makeNode({
      id: "work-a",
      kind: "work",
      ownerId: "member-lin",
      status: "active",
      dueLabel: "周四",
      nudgeCount: 2,
    });
    renderCard(node);
    const card = screen.getByTestId("blueprint-node-work-a");
    expect(within(card).getByText("林")).toBeTruthy();
    expect(within(card).getByText("林晚")).toBeTruthy();
    expect(within(card).getByText("进行中")).toBeTruthy();
    expect(within(card).getByText("周四")).toBeTruthy();
    expect(within(card).getByLabelText("已催办 2 次")).toBeTruthy();
  });

  it("即使旧数据带 sample 标记，也不再显示「草图」角标", () => {
    renderCard(makeNode({ id: "work-a", kind: "work", meta: { sample: true } }));
    expect(within(screen.getByTestId("blueprint-node-work-a")).queryByText("草图")).toBeNull();
  });
});

describe("蓝图卡 · 拖线兼容高亮", () => {
  it("拖线中：能接的输入引脚朱砂高亮，接不上的退暗", () => {
    const source = makeNode({ id: "work-a", kind: "work", x: 0, y: 0 });
    const target = makeNode({ id: "work-b", kind: "work", title: "验收续期链路", x: 360, y: 0 });
    seedDesk([source, target]);
    useBlueprintStore.getState().startWire("work-a", "flow_out", { x: 252, y: 155 });

    renderCard(target);
    const card = screen.getByTestId("blueprint-node-work-b");
    const flowIn = card.querySelector('[data-pin-slot="flow_in"]');
    const handoffIn = card.querySelector('[data-pin-slot="handoff_in"]');
    expect(flowIn?.getAttribute("data-compat")).toBe("true");
    expect(flowIn?.className).toContain("bp-pin--compatible");
    expect(handoffIn?.getAttribute("data-compat")).toBe("false");
    expect(handoffIn?.className).toContain("bp-pin--dim");
  });

  it("起线的引脚自己加 source 态，已连接的引脚加 connected 态", () => {
    const source = makeNode({ id: "work-a", kind: "work", x: 0, y: 0 });
    seedDesk([source]);
    useBlueprintStore.getState().startWire("work-a", "flow_out", { x: 252, y: 155 });
    const { unmount } = renderCard(source, { connectedPins: new Set(["repo_out"]) });
    const card = screen.getByTestId("blueprint-node-work-a");
    expect(card.querySelector('[data-pin-slot="flow_out"]')?.className).toContain("bp-pin--source");
    expect(card.querySelector('[data-pin-slot="repo_out"]')?.className).toContain("bp-pin--connected");
    unmount();
  });
});

describe("蓝图卡 · 仓库撞车", () => {
  it("两条代码路径线压在同一张仓库卡上：描边报红并写一句「两条手同时改」", () => {
    const a = makeNode({ id: "work-a", kind: "work", x: 0, y: 0 });
    const b = makeNode({ id: "work-b", kind: "work", x: 360, y: 0 });
    const repo = makeNode({
      id: "repo-a",
      kind: "repo",
      title: "会话模块",
      meta: { path: "src/lib/session/" },
      x: 0,
      y: 400,
    });
    const wires = [
      makeWire("w1", "work-a", "repo_out", "repo-a", "repo_in", "repo"),
      makeWire("w2", "work-b", "repo_out", "repo-a", "repo_in", "repo"),
    ];
    seedDesk([a, b, repo], wires);
    const collisions = repoCollisionWires([a, b, repo], wires).get("repo-a") ?? [];
    expect(collisions).toHaveLength(2);

    renderCard(repo, { conflicted: true, collisionWires: collisions });
    const card = screen.getByTestId("blueprint-node-repo-a");
    expect(card.className).toContain("bp-card--conflict");
    expect(within(card).getByText("两条手同时改 src/lib/session/")).toBeTruthy();
    expect(within(card).getByRole("button", { name: "把 会话模块 分列到独立工作树" })).toBeTruthy();
  });

  it("点「分列 Worktree」把切出的分支与路径写在卡片底部", async () => {
    const repo = makeNode({ id: "repo-a", kind: "repo", title: "会话模块", x: 0, y: 400 });
    seedDesk([repo], [], { conflicts: [makeConflict("src/lib/session/refresh.ts", [{ userId: "member-lin", displayName: "林晚" }])] });
    const splitWorktree = vi.fn(async () => ({ ok: true as const, branch: "v2/W-02", path: ".worktrees/w-02" }));
    useBlueprintStore.setState({ splitWorktree });

    renderCard(repo, { conflicted: true, collisionWires: [] });
    fireEvent.click(screen.getByRole("button", { name: "把 会话模块 分列到独立工作树" }));

    expect(splitWorktree).toHaveBeenCalledWith("repo-a");
    expect(await screen.findByText("已切出 v2/W-02 → .worktrees/w-02")).toBeTruthy();
  });

  it("分列失败时把中文提示原样显示在同一行", async () => {
    const repo = makeNode({ id: "repo-a", kind: "repo", x: 0, y: 400 });
    seedDesk([repo]);
    useBlueprintStore.setState({
      splitWorktree: vi.fn(async () => ({
        ok: false as const,
        message: "当前环境没有工作树能力：在桌面端打开才能分列，网页里只能提醒。",
      })),
    });
    renderCard(repo, { conflicted: true });
    fireEvent.click(screen.getByRole("button", { name: "把 会话续期弱网 分列到独立工作树" }));
    expect(await screen.findByText("当前环境没有工作树能力：在桌面端打开才能分列，网页里只能提醒。")).toBeTruthy();
  });
});
