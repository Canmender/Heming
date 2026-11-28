/**
 * 极简万能卡片：1 种通用形态（完成圈 + 行内可编辑标题 + 四边连线点 + 按需印章 + 撞车高亮）。
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { BlueprintNodeKind } from "../../lib/v2Contract.js";
import { KIND_LABEL } from "../../lib/blueprint/derive.js";
import { useBlueprintStore } from "../../store/blueprint.js";
import { BlueprintNodeCard } from "./BlueprintNodeCard.js";
import type { BlueprintNodeCardProps } from "./BlueprintNodeCard.js";
import { makeNode, resetBlueprintStore, seedDesk } from "./fixtures.test-fixtures.js";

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

describe("极简万能卡片", () => {
  it("五类数据统一渲染为极简卡，无旧版色条与引脚列", () => {
    const kinds: BlueprintNodeKind[] = ["work", "review", "repo", "rule", "handoff"];
    for (const kind of kinds) {
      const node = makeNode({ id: `node-${kind}`, kind, title: `关于${kind}的卡`, x: 0, y: 0 });
      const { unmount } = renderCard(node);
      const card = screen.getByTestId(`blueprint-node-node-${kind}`);
      expect(card.className).toContain("bp-card--minimal");
      expect(card.getAttribute("data-kind")).toBe(kind);
      expect(card.getAttribute("aria-label")).toContain(KIND_LABEL[kind]);
      expect(within(card).getByText(node.title)).toBeTruthy();
      expect(card.querySelectorAll("[data-pin-slot]")).toHaveLength(0);
      unmount();
    }
  });

  it("四边居中悬停连线点齐全，按下任意圆点即可起线", () => {
    const node = makeNode({ id: "work-a", kind: "work", x: 0, y: 0 });
    seedDesk([node]);
    renderCard(node);
    const card = screen.getByTestId("blueprint-node-work-a");
    for (const side of ["top", "right", "bottom", "left"]) {
      expect(card.querySelector(`.bp-edge-dot--${side}`)).toBeTruthy();
    }
    const rightDot = card.querySelector<HTMLElement>(".bp-edge-dot--right")!;
    fireEvent.pointerDown(rightDot, { button: 0, clientX: 268, clientY: 60 });
    expect(useBlueprintStore.getState().pending?.fromNode).toBe("work-a");
  });

  it("有负责人或印章时才渲染印章区，无印章时不留占位栏", () => {
    const emptyNode = makeNode({ id: "work-empty", kind: "work", ownerId: "", ownerName: "" });
    const { unmount } = renderCard(emptyNode);
    expect(screen.getByTestId("blueprint-node-work-empty").querySelector(".bp-card-stamps")).toBeNull();
    unmount();

    const stamped = makeNode({
      id: "work-a",
      kind: "work",
      ownerId: "member-lin",
      ownerName: "林晚、周叙",
      meta: {
        ownerIdsJson: JSON.stringify([
          { userId: "member-lin", displayName: "林晚" },
          { userId: "member-zhou", displayName: "周叙" },
        ]),
      },
    });
    renderCard(stamped);
    const card = screen.getByTestId("blueprint-node-work-a");
    expect(card.querySelector(".bp-card-stamps")).toBeTruthy();
    expect(within(card).getByText("林晚")).toBeTruthy();
    expect(within(card).getByText("周叙")).toBeTruthy();
  });

  it("即使旧数据带 sample 标记，也不再显示「草图」角标", () => {
    renderCard(makeNode({ id: "work-a", kind: "work", meta: { sample: true } }));
    expect(within(screen.getByTestId("blueprint-node-work-a")).queryByText("草图")).toBeNull();
  });

  it("双击卡片或标题进入卷宗编辑页；撞车时标红 bp-card--conflict", () => {
    const node = makeNode({ id: "repo-a", kind: "repo", title: "会话模块" });
    seedDesk([node]);
    renderCard(node, { conflicted: true });
    const card = screen.getByTestId("blueprint-node-repo-a");
    expect(card.className).toContain("bp-card--conflict");
    fireEvent.doubleClick(within(card).getByText("会话模块"));
    expect(useBlueprintStore.getState().dossierNodeId).toBe("repo-a");
  });
});
