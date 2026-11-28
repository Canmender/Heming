/**
 * 画桌行为：右键建卡、拖线连线、悬空松手建卡并自动连线、断线、
 * 选卡、双击潜入卷宗、撞车与聚光。
 *
 * 坐标口径：jsdom 里画桌量不到尺寸，组件回落到 1280×800、缩放 1、pan 0，
 * 因此指针的 clientX/Y 就等于世界坐标，用例直接用 `pinWorldPoint()` 算引脚位置。
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useBlueprintStore } from "../../store/blueprint.js";
import { BlueprintDesk } from "./BlueprintDesk.js";
import { cardHeight, pinWorldPoint } from "./geometry.js";
import {
  makeNode,
  makeWire,
  resetBlueprintStore,
  seedDesk,
  twoWorkNodes,
} from "./fixtures.test-fixtures.js";

function pinPoint(nodeId: string, pinId: string): { x: number; y: number } {
  const node = useBlueprintStore.getState().nodes.find((entry) => entry.id === nodeId);
  if (!node) throw new Error(`找不到卡片 ${nodeId}`);
  const point = pinWorldPoint(node, pinId);
  if (!point) throw new Error(`找不到引脚 ${pinId}`);
  return point;
}

function pinElement(nodeId: string, pinId: string): HTMLElement {
  const card = screen.getByTestId(`blueprint-node-${nodeId}`);
  const sideClass = pinId.endsWith("_in") ? ".bp-edge-dot--left" : ".bp-edge-dot--right";
  const slot = card.querySelector<HTMLElement>(sideClass);
  if (!slot) throw new Error(`卡片 ${nodeId} 上没有 ${sideClass}`);
  return slot;
}

function dragWire(from: { x: number; y: number }, to: { x: number; y: number }): void {
  fireEvent.pointerDown(pinElement("work-a", "flow_out"), {
    button: 0,
    pointerId: 1,
    clientX: from.x,
    clientY: from.y,
  });
  fireEvent.pointerMove(window, { pointerId: 1, clientX: to.x, clientY: to.y });
  fireEvent.pointerUp(window, { pointerId: 1, clientX: to.x, clientY: to.y });
}

afterEach(() => {
  cleanup();
  resetBlueprintStore();
});

describe("画桌 · 选中与聚光", () => {
  it("画桌是 application 角色，无右下角工具条", () => {
    seedDesk(twoWorkNodes());
    render(<BlueprintDesk />);
    const desk = screen.getByTestId("blueprint-desk");
    expect(desk.getAttribute("role")).toBe("application");
    expect(desk.getAttribute("aria-label")).toBe("蓝图共创桌");
    expect(within(desk).queryByText("本机草图")).toBeNull();
    expect(desk.querySelector(".bp-tools")).toBeNull();
    expect(screen.getByTestId("blueprint-canvas")).toBeTruthy();
  });

  it("点卡片选中、点空白取消选中", () => {
    seedDesk(twoWorkNodes());
    render(<BlueprintDesk />);
    fireEvent.pointerDown(screen.getByTestId("blueprint-node-work-a"), {
      button: 0,
      clientX: 40,
      clientY: 40,
    });
    expect(useBlueprintStore.getState().selectedNodeId).toBe("work-a");
    expect(screen.getByTestId("blueprint-node-work-a").getAttribute("data-selected")).toBe("true");

    fireEvent.pointerDown(screen.getByTestId("blueprint-desk"), {
      button: 0,
      clientX: 1000,
      clientY: 700,
    });
    expect(useBlueprintStore.getState().selectedNodeId).toBeNull();
  });

  it("聚光某个队友：他的卡亮着，别人的卡退暗", () => {
    seedDesk(twoWorkNodes(), [], { spotlightUserId: "member-lin" });
    render(<BlueprintDesk />);
    const lit = screen.getByTestId("blueprint-node-work-a");
    const dimmed = screen.getByTestId("blueprint-node-work-b");
    expect(lit.className).toContain("bp-card--lit");
    expect(dimmed.getAttribute("data-dimmed")).toBe("true");
  });
});

describe("画桌 · 右键平移不建卡", () => {
  it("空白右键弹出万能卡/便签菜单，但不直接新建卡片", async () => {
    seedDesk([]);
    render(<BlueprintDesk />);
    fireEvent.contextMenu(screen.getByTestId("blueprint-desk"), { clientX: 400, clientY: 300 });

    expect(screen.queryByTestId("node-palette")).toBeNull();
    expect(screen.getByTestId("desk-context-menu")).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "新建万能卡" })).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "新建便签" })).toBeTruthy();
    expect(useBlueprintStore.getState().nodes).toHaveLength(0);
    expect(useBlueprintStore.getState().wires).toHaveLength(0);
  });

  it("右键选择新建便签，并拖到万能卡上装入且拉长卡片", async () => {
    const universal = makeNode({ id: "work-a", kind: "work", title: "目标万能卡", x: 300, y: 200 });
    seedDesk([universal]);
    render(<BlueprintDesk />);

    fireEvent.contextMenu(screen.getByTestId("blueprint-desk"), { clientX: 120, clientY: 120 });
    fireEvent.click(screen.getByRole("menuitem", { name: "新建便签" }));

    await waitFor(() => expect(useBlueprintStore.getState().nodes).toHaveLength(2));
    const sticky = useBlueprintStore.getState().nodes.find((n) => n.meta?.cardType === "sticky");
    expect(sticky).toBeTruthy();
    const stickyEl = screen.getByTestId(`blueprint-node-${sticky!.id}`);
    expect(stickyEl.getAttribute("data-card-type")).toBe("sticky");

    // 模拟将便签拖到万能卡上松手
    const targetEl = screen.getByTestId("blueprint-node-work-a");
    fireEvent.pointerDown(stickyEl, { button: 0, pointerId: 9, clientX: sticky!.x + 20, clientY: sticky!.y + 20 });
    fireEvent.pointerMove(window, { pointerId: 9, clientX: universal.x + 80, clientY: universal.y + 40 });
    fireEvent.pointerUp(window, { pointerId: 9, clientX: universal.x + 80, clientY: universal.y + 40 });

    await waitFor(() => expect(useBlueprintStore.getState().nodes).toHaveLength(1));
    const updatedUniversal = useBlueprintStore.getState().nodes[0];
    expect(updatedUniversal.meta?.stickyNotesJson).toBeTruthy();
    expect(targetEl.className).toContain("bp-card--has-stickies");
  });
});

describe("画桌 · 拖线", () => {
  it("从执行流出口拖到兼容入口：落一条线，两端引脚都变实心", async () => {
    seedDesk(twoWorkNodes());
    render(<BlueprintDesk />);
    dragWire(pinPoint("work-a", "flow_out"), pinPoint("work-b", "flow_in"));

    await waitFor(() => expect(useBlueprintStore.getState().wires).toHaveLength(1));
    const wire = useBlueprintStore.getState().wires[0];
    expect(wire.type).toBe("flow");
    expect(wire.fromNode).toBe("work-a");
    expect(wire.toNode).toBe("work-b");
    expect(screen.getByTestId(`blueprint-wire-${wire.id}`)).toBeTruthy();
  });

  it("从输入引脚反向拉到输出引脚，仍按 out→in 落线", async () => {
    seedDesk(twoWorkNodes());
    render(<BlueprintDesk />);
    const from = pinPoint("work-b", "flow_in");
    const to = pinPoint("work-a", "flow_out");
    fireEvent.pointerDown(pinElement("work-b", "flow_in"), {
      button: 0,
      pointerId: 21,
      clientX: from.x,
      clientY: from.y,
    });
    fireEvent.pointerMove(window, { pointerId: 21, clientX: to.x, clientY: to.y });
    fireEvent.pointerUp(window, { pointerId: 21, clientX: to.x, clientY: to.y });

    await waitFor(() => expect(useBlueprintStore.getState().wires).toHaveLength(1));
    expect(useBlueprintStore.getState().wires[0]).toMatchObject({
      fromNode: "work-b",
      fromPin: "flow_out",
      toNode: "work-a",
      toPin: "flow_in",
      type: "flow",
    });
  });

  it("卡片上下边端口也能正常连线并记录 fromSide / toSide", async () => {
    const topCard = makeNode({ id: "work-top", kind: "work", x: 100, y: 0 });
    const bottomCard = makeNode({ id: "work-bottom", kind: "work", x: 100, y: 300 });
    seedDesk([topCard, bottomCard]);
    render(<BlueprintDesk />);

    const cardTopEl = screen.getByTestId("blueprint-node-work-top");
    const bottomDot = cardTopEl.querySelector<HTMLElement>(".bp-edge-dot--bottom")!;
    fireEvent.pointerDown(bottomDot, { button: 0, pointerId: 31, clientX: 234, clientY: 248 });
    fireEvent.pointerMove(window, { pointerId: 31, clientX: 234, clientY: 300 });
    fireEvent.pointerUp(window, { pointerId: 31, clientX: 234, clientY: 300 });

    await waitFor(() => expect(useBlueprintStore.getState().wires).toHaveLength(1));
    expect(useBlueprintStore.getState().wires[0]).toMatchObject({
      fromNode: "work-top",
      toNode: "work-bottom",
      meta: { fromSide: "bottom", toSide: "top" },
    });
  });
  it("拖到空白松手：直接新建一张通用卡片并自动连线", async () => {
    seedDesk([makeNode({ id: "work-a", kind: "work", x: 0, y: 0 })]);
    render(<BlueprintDesk />);
    const from = pinPoint("work-a", "flow_out");
    dragWire(from, { x: 700, y: 600 });

    await waitFor(() => expect(useBlueprintStore.getState().wires).toHaveLength(1));
    expect(screen.queryByTestId("node-palette")).toBeNull();
    const created = useBlueprintStore.getState().nodes.find((node) => node.id !== "work-a");
    expect(created).toBeTruthy();
    if (!created) return;
    expect(created.kind).toBe("work");
    expect(created.x).toBe(712);
    expect(created.y).toBe(612);
    const wire = useBlueprintStore.getState().wires[0];
    expect(wire.fromNode).toBe("work-a");
    expect(wire.toNode).toBe(created.id);
    expect(wire.toPin).toBe("flow_in");
    expect(useBlueprintStore.getState().pending).toBeNull();
  });

  it("双击连线中点可写关系备注并持久化到 wire.meta", async () => {
    seedDesk(
      twoWorkNodes(),
      [makeWire("wire-label", "work-a", "flow_out", "work-b", "flow_in", "flow")],
    );
    render(<BlueprintDesk />);
    const pad = screen.getByRole("button", { name: /会话续期弱网 到 验收续期链路/ });
    fireEvent.doubleClick(pad);

    const input = await screen.findByLabelText("连线关系备注");
    fireEvent.change(input, { target: { value: "交付前置" } });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => {
      expect(useBlueprintStore.getState().wires[0]?.meta?.wireLabel).toBe("交付前置");
    });
    expect(await screen.findByText("交付前置")).toBeInTheDocument();
  });
  it("拖线中按 Esc：草线撤掉、不新建卡片", async () => {
    seedDesk([makeNode({ id: "work-a", kind: "work", x: 0, y: 0 })]);
    render(<BlueprintDesk />);
    const from = pinPoint("work-a", "flow_out");
    fireEvent.pointerDown(pinElement("work-a", "flow_out"), {
      button: 0,
      pointerId: 1,
      clientX: from.x,
      clientY: from.y,
    });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 800, clientY: 640 });
    expect(useBlueprintStore.getState().pending).not.toBeNull();

    fireEvent.keyDown(screen.getByTestId("blueprint-desk"), { key: "Escape" });
    fireEvent.pointerUp(window, { pointerId: 1, clientX: 800, clientY: 640 });
    expect(useBlueprintStore.getState().pending).toBeNull();
    expect(useBlueprintStore.getState().wires).toHaveLength(0);
    expect(useBlueprintStore.getState().nodes).toHaveLength(1);
  });
});

describe("画桌 · 断线", () => {
  it("连线单击只选中，Delete 才断开，避免误触", async () => {
    const nodes = twoWorkNodes();
    const wires = [makeWire("wire-1", "work-a", "flow_out", "work-b", "flow_in", "flow")];
    seedDesk(nodes, wires);
    render(<BlueprintDesk />);
    const line = screen.getByTestId("blueprint-wire-wire-1");
    const hit = within(line).getByRole("button");
    expect(hit.getAttribute("aria-label")).toBe("选中 会话续期弱网 到 验收续期链路 的执行流，按 Delete 断开");
    expect(hit.getAttribute("tabindex")).toBe("0");
    fireEvent.click(hit);
    expect(useBlueprintStore.getState().wires).toHaveLength(1);
    fireEvent.keyDown(hit, { key: "Delete" });
    await waitFor(() => expect(useBlueprintStore.getState().wires).toHaveLength(0));
  });

  it("右键连线可弹出菜单：加粗连线与断开连线", async () => {
    const nodes = twoWorkNodes();
    const wires = [makeWire("wire-1", "work-a", "flow_out", "work-b", "flow_in", "flow")];
    seedDesk(nodes, wires);
    render(<BlueprintDesk />);

    const line = screen.getByTestId("blueprint-wire-wire-1");
    const hit = within(line).getByRole("button");
    fireEvent.contextMenu(hit, { clientX: 200, clientY: 100 });

    const menu = await screen.findByRole("menu", { name: "连线操作" });
    fireEvent.click(within(menu).getByRole("menuitem", { name: "加粗连线" }));
    await waitFor(() => expect(useBlueprintStore.getState().wires[0]?.meta?.bold).toBe(true));

    fireEvent.contextMenu(hit, { clientX: 200, clientY: 100 });
    const menu2 = await screen.findByRole("menu", { name: "连线操作" });
    fireEvent.click(within(menu2).getByRole("menuitem", { name: "断开连线" }));
    await waitFor(() => expect(useBlueprintStore.getState().wires).toHaveLength(0));
  });
});

describe("画桌 · 卡片右键无冗余菜单", () => {
  it("右键卡片不弹出旧版认领/编辑菜单", () => {
    seedDesk(twoWorkNodes());
    render(<BlueprintDesk />);
    const card = screen.getByTestId("blueprint-node-work-a");
    fireEvent.contextMenu(card, { clientX: 80, clientY: 80 });
    expect(screen.queryByTestId("node-context-menu")).toBeNull();
  });
});

describe("画桌 · 双击潜入卷宗", () => {
  it("双击工作项卡打开双页卷宗，Esc 关闭", async () => {
    seedDesk([makeNode({ id: "work-a", kind: "work", title: "会话续期弱网", x: 0, y: 0 })]);
    render(<BlueprintDesk />);
    fireEvent.doubleClick(screen.getByTestId("blueprint-node-work-a"));
    const dossier = await screen.findByTestId("dossier");
    expect(dossier.getAttribute("aria-modal")).toBe("true");
    expect(within(dossier).getByText("工程记录")).toBeTruthy();
    expect(within(dossier).getByText("便签墙")).toBeTruthy();

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByTestId("dossier")).toBeNull());
    expect(useBlueprintStore.getState().dossierNodeId).toBeNull();
  });

  it("双击约定卡也打开同一套可编辑卷宗", async () => {
    seedDesk([makeNode({ id: "rule-a", kind: "rule", title: "提交前跑测试", x: 0, y: 0 })]);
    render(<BlueprintDesk />);
    fireEvent.doubleClick(screen.getByTestId("blueprint-node-rule-a"));
    expect(await screen.findByTestId("dossier")).toBeTruthy();
    expect(screen.getByDisplayValue("提交前跑测试")).toBeTruthy();
  });
});

describe("画桌 · 缩放与平移", () => {
  it("滚轮以指针为锚缩放，画布变换跟着变", () => {
    seedDesk(twoWorkNodes());
    render(<BlueprintDesk />);
    const canvas = screen.getByTestId("blueprint-canvas");
    expect(canvas.style.transform).toContain("scale(1)");
    fireEvent.wheel(screen.getByTestId("blueprint-desk"), {
      deltaY: -200,
      deltaMode: 0,
      clientX: 640,
      clientY: 400,
    });
    expect(canvas.style.transform).not.toContain("scale(1)");
  });

  it("空白处默认拉框；Space + 左键拖动才平移画桌", () => {
    seedDesk(twoWorkNodes());
    render(<BlueprintDesk />);
    const desk = screen.getByTestId("blueprint-desk");

    fireEvent.pointerDown(desk, { button: 0, pointerId: 2, clientX: 20, clientY: 20 });
    fireEvent.pointerMove(window, { pointerId: 2, clientX: 500, clientY: 400 });
    expect(document.querySelector(".bp-marquee")).not.toBeNull();
    fireEvent.pointerUp(window, { pointerId: 2, clientX: 500, clientY: 400 });
    expect(document.querySelector(".bp-marquee")).toBeNull();
    expect(useBlueprintStore.getState().selectedNodeIds.length).toBeGreaterThan(0);

    fireEvent.keyDown(window, { code: "Space", key: " " });
    fireEvent.pointerDown(desk, { button: 0, pointerId: 3, clientX: 900, clientY: 700 });
    fireEvent.pointerMove(window, { pointerId: 3, clientX: 1000, clientY: 760 });
    fireEvent.pointerUp(window, { pointerId: 3, clientX: 1000, clientY: 760 });
    expect(screen.getByTestId("blueprint-canvas").style.transform).toContain("translate(740px, 460px)");

    fireEvent.pointerDown(desk, { button: 0, pointerId: 4, clientX: 900, clientY: 700 });
    fireEvent.pointerMove(window, { pointerId: 4, clientX: 902, clientY: 701 });
    fireEvent.pointerUp(window, { pointerId: 4, clientX: 902, clientY: 701 });
    // 抖动没有超过 4px，画桌不该跟着挪。
    expect(screen.getByTestId("blueprint-canvas").style.transform).toContain("translate(740px, 460px)");
    fireEvent.keyUp(window, { code: "Space", key: " " });
  });
});

describe("画桌 · 极简手势", () => {
  it("双击空白处落一张工作卡并直接进入标题编辑", async () => {
    seedDesk([]);
    render(<BlueprintDesk />);
    fireEvent.doubleClick(screen.getByTestId("blueprint-desk"), { clientX: 640, clientY: 400 });

    await waitFor(() => expect(useBlueprintStore.getState().nodes).toHaveLength(1));
    const node = useBlueprintStore.getState().nodes[0]!;
    expect(node).toMatchObject({ kind: "work", x: 506, y: 376 });
    expect(document.querySelector(".bp-card-title-input")).toBeInTheDocument();
  });

  it("选中卡片后 Tab 建下游并自动连线，Enter 在下方建同级", async () => {
    seedDesk(twoWorkNodes());
    render(<BlueprintDesk />);
    useBlueprintStore.getState().select("work-a");

    fireEvent.keyDown(screen.getByTestId("blueprint-desk"), { key: "Tab" });
    await waitFor(() => expect(useBlueprintStore.getState().nodes).toHaveLength(3));
    const tabNode = useBlueprintStore.getState().nodes.find((node) => node.id !== "work-a" && node.id !== "work-b")!;
    expect(tabNode.x).toBe(320);
    expect(useBlueprintStore.getState().wires).toHaveLength(1);
    expect(useBlueprintStore.getState().selectedNodeId).toBe(tabNode.id);

    useBlueprintStore.getState().select("work-a");
    fireEvent.keyDown(screen.getByTestId("blueprint-desk"), { key: "Enter" });
    await waitFor(() => expect(useBlueprintStore.getState().nodes).toHaveLength(4));
    const enterNode = useBlueprintStore.getState().nodes.find(
      (node) => node.id !== "work-a" && node.id !== "work-b" && node.id !== tabNode.id,
    )!;
    expect(enterNode.y).toBe(cardHeight("work") + 28);
    expect(useBlueprintStore.getState().wires).toHaveLength(1);
  });

  it("拖拽距对齐线 6px 内会吸附并显示朱砂辅助线", () => {
    seedDesk([
      makeNode({ id: "align-a", kind: "work", x: 0, y: 0 }),
      makeNode({ id: "align-b", kind: "work", x: 360, y: 60 }),
    ]);
    render(<BlueprintDesk />);

    fireEvent.pointerDown(screen.getByTestId("blueprint-node-align-a"), {
      button: 0,
      pointerId: 9,
      clientX: 10,
      clientY: 10,
    });
    fireEvent.pointerMove(window, { pointerId: 9, clientX: 10, clientY: 73 });

    expect(useBlueprintStore.getState().nodes.find((node) => node.id === "align-a")?.y).toBe(60);
    expect(document.querySelector(".bp-align-guide--h")).not.toBeNull();

    fireEvent.pointerUp(window, { pointerId: 9, clientX: 10, clientY: 73 });
    expect(document.querySelector(".bp-align-guide--h")).toBeNull();
  });
  it("拖动任一已选卡片时整组同步移动", () => {
    seedDesk(twoWorkNodes());
    render(<BlueprintDesk />);
    useBlueprintStore.getState().selectMany(["work-a", "work-b"]);

    fireEvent.pointerDown(screen.getByTestId("blueprint-node-work-a"), {
      button: 0,
      pointerId: 8,
      clientX: 20,
      clientY: 20,
    });
    fireEvent.pointerMove(window, { pointerId: 8, clientX: 60, clientY: 40 });
    fireEvent.pointerUp(window, { pointerId: 8, clientX: 60, clientY: 40 });

    const nodes = useBlueprintStore.getState().nodes;
    expect(nodes.find((node) => node.id === "work-a")).toMatchObject({ x: 40, y: 20 });
    expect(nodes.find((node) => node.id === "work-b")).toMatchObject({ x: 400, y: 20 });
  });
});
describe("画桌 · 磨砂分组框", () => {
  it("多选后 Ctrl+G 建框、拖标题整体移动、解散只删框", async () => {
    seedDesk(twoWorkNodes());
    render(<BlueprintDesk />);
    act(() => useBlueprintStore.getState().selectMany(["work-a", "work-b"]));

    expect(screen.getByRole("toolbar", { name: "框选建组操作" })).toBeInTheDocument();
    expect(document.querySelector(".bp-selection-bar")).toBeNull();
    fireEvent.keyDown(screen.getByTestId("blueprint-desk"), { key: "g", ctrlKey: true });

    await waitFor(() => expect(document.querySelector(".bp-frame")).not.toBeNull());
    const frame = document.querySelector<HTMLElement>(".bp-frame")!;
    const frameId = frame.getAttribute("data-frame-id");
    expect(frameId).toBeTruthy();
    expect(screen.getByText("分组 1")).toBeInTheDocument();

    const head = frame.querySelector<HTMLElement>(".bp-frame-head")!;
    fireEvent.pointerDown(head, { button: 0, pointerId: 12, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(window, { pointerId: 12, clientX: 140, clientY: 120 });
    fireEvent.pointerUp(window, { pointerId: 12, clientX: 140, clientY: 120 });

    expect(useBlueprintStore.getState().nodes.find((node) => node.id === "work-a")).toMatchObject({ x: 40, y: 20 });
    expect(useBlueprintStore.getState().nodes.find((node) => node.id === "work-b")).toMatchObject({ x: 400, y: 20 });

    fireEvent.click(screen.getByRole("button", { name: "解散分组框 分组 1" }));
    await waitFor(() => expect(document.querySelector(".bp-frame")).toBeNull());
    expect(useBlueprintStore.getState().nodes).toHaveLength(2);
  });
});
describe("画桌 · 键盘与撤线", () => {
  it("拖线中按 Esc 撤掉草线；拖线中右键也撤线而不是建卡", async () => {
    seedDesk(twoWorkNodes());
    render(<BlueprintDesk />);
    const from = pinPoint("work-a", "flow_out");
    fireEvent.pointerDown(pinElement("work-a", "flow_out"), {
      button: 0,
      pointerId: 4,
      clientX: from.x,
      clientY: from.y,
    });
    expect(useBlueprintStore.getState().pending).not.toBeNull();

    fireEvent.keyDown(screen.getByTestId("blueprint-desk"), { key: "Escape" });
    expect(useBlueprintStore.getState().pending).toBeNull();

    fireEvent.pointerDown(pinElement("work-a", "flow_out"), {
      button: 0,
      pointerId: 5,
      clientX: from.x,
      clientY: from.y,
    });
    fireEvent.contextMenu(screen.getByTestId("blueprint-desk"), { clientX: 980, clientY: 720 });
    expect(useBlueprintStore.getState().pending).toBeNull();
    expect(screen.queryByTestId("node-palette")).toBeNull();
  });
});

describe("画桌 · 仓库撞车", () => {
  it("两条代码路径线压在同一仓库卡上：卡描边报红并提示撞车", async () => {
    const a = makeNode({ id: "work-a", kind: "work", x: 0, y: 0 });
    const b = makeNode({ id: "work-b", kind: "work", x: 360, y: 0 });
    const repo = makeNode({
      id: "repo-a",
      kind: "repo",
      title: "会话模块",
      meta: { path: "src/lib/session/" },
      x: 0,
      y: 420,
    });
    const wires = [
      makeWire("w1", "work-a", "repo_out", "repo-a", "repo_in", "repo"),
      makeWire("w2", "work-b", "repo_out", "repo-a", "repo_in", "repo"),
    ];
    seedDesk([a, b, repo], wires);

    render(<BlueprintDesk />);
    const card = screen.getByTestId("blueprint-node-repo-a");
    expect(card.className).toContain("bp-card--conflict");
  });
});
