/**
 * 画桌行为：右键建卡、拖线连线、悬空松手建卡并自动连线、断线、
 * 选卡、双击潜入卷宗、撞车与聚光。
 *
 * 坐标口径：jsdom 里画桌量不到尺寸，组件回落到 1280×800、缩放 1、pan 0，
 * 因此指针的 clientX/Y 就等于世界坐标，用例直接用 `pinWorldPoint()` 算引脚位置。
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useBlueprintStore } from "../../store/blueprint.js";
import { BlueprintDesk } from "./BlueprintDesk.js";
import { pinWorldPoint } from "./geometry.js";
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
  const slot = card.querySelector<HTMLElement>(`[data-pin-slot="${pinId}"]`);
  if (!slot) throw new Error(`卡片 ${nodeId} 上没有 ${pinId}`);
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

describe("画桌 · 标题条与选中", () => {
  it("画桌是 application 角色，标题条给出团队名、卡数与缩放控件", () => {
    seedDesk(twoWorkNodes());
    render(<BlueprintDesk />);
    const desk = screen.getByTestId("blueprint-desk");
    expect(desk.getAttribute("role")).toBe("application");
    expect(desk.getAttribute("aria-label")).toBe("蓝图共创桌");
    expect(within(desk).getByText("本机草图")).toBeTruthy();
    expect(within(desk).getByText("2 张卡 · 0 条线")).toBeTruthy();
    expect(within(desk).getByRole("button", { name: "放大画桌" })).toBeTruthy();
    expect(within(desk).getByRole("button", { name: "缩小画桌" })).toBeTruthy();
    expect(within(desk).getByRole("button", { name: "把卡片归位到视野中央" })).toBeTruthy();
    expect(screen.getByTestId("blueprint-canvas")).toBeTruthy();
  });

  it("点卡片选中、点空白取消选中；放大按钮改缩放读数", () => {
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

    fireEvent.click(screen.getByRole("button", { name: "放大画桌" }));
    expect(screen.getByText("120%")).toBeTruthy();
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

describe("画桌 · 右键建卡", () => {
  it("空白右键列出五类卡，点「工作项」就落一张新卡", async () => {
    seedDesk([]);
    render(<BlueprintDesk />);
    fireEvent.contextMenu(screen.getByTestId("blueprint-desk"), { clientX: 400, clientY: 300 });

    const palette = await screen.findByTestId("node-palette");
    expect(within(palette).getAllByRole("button")).toHaveLength(5);
    fireEvent.click(within(palette).getByRole("button", { name: "新建工作项：待办" }));

    await waitFor(() => expect(useBlueprintStore.getState().nodes).toHaveLength(1));
    const created = useBlueprintStore.getState().nodes[0];
    expect(created.kind).toBe("work");
    expect(await screen.findByTestId("dossier-editor")).toBeTruthy();
    expect(screen.getByDisplayValue("工作项")).toBeTruthy();
    expect(created.x).toBe(412);
    expect(created.y).toBe(312);
    expect(useBlueprintStore.getState().wires).toHaveLength(0);
  });

  it("搜索无结果给一句中文空态，Esc 收起", async () => {
    seedDesk([]);
    render(<BlueprintDesk />);
    fireEvent.contextMenu(screen.getByTestId("blueprint-desk"), { clientX: 300, clientY: 300 });
    const palette = await screen.findByTestId("node-palette");
    const search = within(palette).getByLabelText("搜索卡片类型");
    fireEvent.change(search, { target: { value: "量子纠缠" } });
    expect(within(palette).getByText("没有这种卡片——换个词试试")).toBeTruthy();
    fireEvent.keyDown(search, { key: "Escape" });
    await waitFor(() => expect(screen.queryByTestId("node-palette")).toBeNull());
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
    expect(pinElement("work-a", "flow_out").className).toContain("bp-pin--connected");
    expect(screen.getByTestId(`blueprint-wire-${wire.id}`)).toBeTruthy();
  });

  it("拖到空白松手：只列吃得下执行流的类型，选中后自动连线并偏移 12px", async () => {
    seedDesk([makeNode({ id: "work-a", kind: "work", x: 0, y: 0 })]);
    render(<BlueprintDesk />);
    const from = pinPoint("work-a", "flow_out");
    dragWire(from, { x: 700, y: 600 });

    const palette = await screen.findByTestId("node-palette");
    expect(within(palette).getByText("悬空建卡 · 接执行流")).toBeTruthy();
    const options = within(palette).getAllByRole("button");
    expect(options.map((option) => option.getAttribute("aria-label"))).toEqual([
      "新建工作项：待办",
      "新建编审：验收",
    ]);

    fireEvent.click(within(palette).getByRole("button", { name: "新建工作项：待办" }));

    await waitFor(() => expect(useBlueprintStore.getState().wires).toHaveLength(1));
    const created = useBlueprintStore.getState().nodes.find((node) => node.id !== "work-a");
    expect(created).toBeTruthy();
    if (!created) return;
    expect(created.x).toBe(712);
    expect(created.y).toBe(612);
    const wire = useBlueprintStore.getState().wires[0];
    expect(wire.fromNode).toBe("work-a");
    expect(wire.toNode).toBe(created.id);
    expect(wire.toPin).toBe("flow_in");
    // 建完不留下半截线。
    expect(useBlueprintStore.getState().pending).toBeNull();
  });

  it("拖线中松手在空白处后按 Esc：浮层收起、草线撤掉", async () => {
    seedDesk([makeNode({ id: "work-a", kind: "work", x: 0, y: 0 })]);
    render(<BlueprintDesk />);
    dragWire(pinPoint("work-a", "flow_out"), { x: 800, y: 640 });
    const palette = await screen.findByTestId("node-palette");
    const search = within(palette).getByLabelText("搜索卡片类型");
    fireEvent.keyDown(search, { key: "Escape" });
    await waitFor(() => expect(screen.queryByTestId("node-palette")).toBeNull());
    expect(useBlueprintStore.getState().pending).toBeNull();
    expect(useBlueprintStore.getState().wires).toHaveLength(0);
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

  it("Alt+点引脚：这个槽位上的线全断，不必二次确认", async () => {
    const nodes = twoWorkNodes();
    const wires = [makeWire("wire-1", "work-a", "flow_out", "work-b", "flow_in", "flow")];
    seedDesk(nodes, wires);
    render(<BlueprintDesk />);
    fireEvent.pointerDown(pinElement("work-a", "flow_out"), {
      button: 0,
      altKey: true,
      pointerId: 1,
      clientX: pinPoint("work-a", "flow_out").x,
      clientY: pinPoint("work-a", "flow_out").y,
    });
    await waitFor(() => expect(useBlueprintStore.getState().wires).toHaveLength(0));
  });
});

describe("画桌 · 卡片右键菜单", () => {
  it("右键卡片出菜单，Esc 收起并把焦点还给卡片", async () => {
    seedDesk(twoWorkNodes());
    render(<BlueprintDesk />);
    const card = screen.getByTestId("blueprint-node-work-a");
    fireEvent.contextMenu(card, { clientX: 80, clientY: 80 });
    const menu = await screen.findByTestId("node-context-menu");
    expect(within(menu).getByRole("menuitem", { name: /编辑卡片/ })).toBeTruthy();
    expect(within(menu).getByRole("menuitem", { name: /删除/ })).toBeTruthy();
    fireEvent.keyDown(menu, { key: "Escape" });
    await waitFor(() => expect(screen.queryByTestId("node-context-menu")).toBeNull());
    expect(document.activeElement).toBe(card);
  });

  it("删除要两步确认，第二步才真的从桌上消失", async () => {
    seedDesk(twoWorkNodes());
    render(<BlueprintDesk />);
    fireEvent.contextMenu(screen.getByTestId("blueprint-node-work-b"), { clientX: 400, clientY: 80 });
    const menu = await screen.findByTestId("node-context-menu");
    fireEvent.click(within(menu).getByRole("menuitem", { name: /删除/ }));
    const confirm = await within(menu).findByRole("menuitem", { name: /确认删除/ });
    fireEvent.click(confirm);
    await waitFor(() =>
      expect(useBlueprintStore.getState().nodes.map((node) => node.id)).toEqual(["work-a"]),
    );
  });

  it("催办处于 30 分钟冷却时禁用并写明原因", async () => {
    seedDesk(twoWorkNodes(), [], { nudgedAt: { "work-a": Date.now() - 60_000 } });
    render(<BlueprintDesk />);
    fireEvent.contextMenu(screen.getByTestId("blueprint-node-work-a"), { clientX: 80, clientY: 80 });
    const menu = await screen.findByTestId("node-context-menu");
    const nudge = within(menu).getByRole("menuitem", { name: /催办/ });
    expect((nudge as HTMLButtonElement).disabled).toBe(true);
    expect(nudge.getAttribute("title")).toBe("30 分钟内已催过");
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
    expect(within(dossier).getByText("工坊")).toBeTruthy();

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
  it("滚轮以指针为锚缩放，读数跟着变", () => {
    seedDesk(twoWorkNodes());
    render(<BlueprintDesk />);
    expect(screen.getByText("100%")).toBeTruthy();
    fireEvent.wheel(screen.getByTestId("blueprint-desk"), {
      deltaY: -200,
      deltaMode: 0,
      clientX: 640,
      clientY: 400,
    });
    expect(screen.queryByText("100%")).toBeNull();
  });

  it("空白处按住拖动平移画桌；小于阈值的抖动仍算点击", () => {
    seedDesk(twoWorkNodes());
    render(<BlueprintDesk />);
    const desk = screen.getByTestId("blueprint-desk");
    fireEvent.pointerDown(desk, { button: 0, pointerId: 2, clientX: 900, clientY: 700 });
    fireEvent.pointerMove(window, { pointerId: 2, clientX: 1000, clientY: 760 });
    fireEvent.pointerUp(window, { pointerId: 2, clientX: 1000, clientY: 760 });
    expect(screen.getByTestId("blueprint-canvas").style.transform).toContain("translate(740px, 460px)");

    fireEvent.pointerDown(desk, { button: 0, pointerId: 3, clientX: 900, clientY: 700 });
    fireEvent.pointerMove(window, { pointerId: 3, clientX: 902, clientY: 701 });
    fireEvent.pointerUp(window, { pointerId: 3, clientX: 902, clientY: 701 });
    // 抖动没有超过 4px，画桌不该跟着挪。
    expect(screen.getByTestId("blueprint-canvas").style.transform).toContain("translate(740px, 460px)");
  });
});

describe("画桌 · 键盘与撤线", () => {
  it("新建浮层支持 ↑↓ 选类型、Enter 落子", async () => {
    seedDesk([]);
    render(<BlueprintDesk />);
    fireEvent.contextMenu(screen.getByTestId("blueprint-desk"), { clientX: 300, clientY: 300 });
    const palette = await screen.findByTestId("node-palette");
    const search = within(palette).getByLabelText("搜索卡片类型");
    fireEvent.keyDown(search, { key: "ArrowDown" });
    fireEvent.keyDown(search, { key: "Enter" });
    await waitFor(() => expect(useBlueprintStore.getState().nodes).toHaveLength(1));
    expect(useBlueprintStore.getState().nodes[0].kind).toBe("review");
  });

  it("拖线中按 Esc 撤掉草线；拖线中右键也撤线而不是开建卡浮层", async () => {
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
  it("两条代码路径线压在同一仓库卡上：卡描边报红并出现分列按钮", async () => {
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
    const splitWorktree = vi.fn(async () => ({ ok: true as const, branch: "v2/W-02", path: ".worktrees/w-02" }));
    useBlueprintStore.setState({ splitWorktree });

    render(<BlueprintDesk />);
    const card = screen.getByTestId("blueprint-node-repo-a");
    expect(card.className).toContain("bp-card--conflict");
    expect(within(card).getByText("两条手同时改 src/lib/session/")).toBeTruthy();
    fireEvent.click(within(card).getByRole("button", { name: "把 会话模块 分列到独立工作树" }));
    expect(splitWorktree).toHaveBeenCalledWith("repo-a");
    expect(await within(card).findByText("已切出 v2/W-02 → .worktrees/w-02")).toBeTruthy();
  });
});
