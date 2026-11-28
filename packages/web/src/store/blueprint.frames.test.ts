import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { framesFromNodes } from "../lib/blueprint/frames.js";
import {
  makeWire,
  resetBlueprintStore,
  seedDesk,
  twoWorkNodes,
} from "../components/blueprint/fixtures.test-fixtures.js";
import { useBlueprintStore } from "./blueprint.js";

beforeEach(() => {
  resetBlueprintStore();
});

afterEach(() => {
  resetBlueprintStore();
});

describe("blueprint frame actions", () => {
  it("Ctrl+G 对应的 groupSelectedNodes 会写 meta，但保留卡片和连线", async () => {
    const nodes = twoWorkNodes();
    seedDesk(nodes, [makeWire("w1", "work-a", "flow_out", "work-b", "flow_in", "flow")]);
    useBlueprintStore.getState().selectMany(["work-a", "work-b"]);

    await expect(useBlueprintStore.getState().groupSelectedNodes("本周核心")).resolves.toBe(true);

    const state = useBlueprintStore.getState();
    expect(state.nodes).toHaveLength(2);
    expect(state.wires).toHaveLength(1);
    const frames = framesFromNodes(state.nodes);
    expect(frames).toHaveLength(1);
    expect(frames[0]).toMatchObject({ title: "本周核心", nodeIds: ["work-a", "work-b"] });
  });

  it("拖动分组框会同步移动成员，解散后只删框不删卡", async () => {
    const nodes = twoWorkNodes();
    seedDesk(nodes, [makeWire("w1", "work-a", "flow_out", "work-b", "flow_in", "flow")]);
    useBlueprintStore.getState().selectMany(["work-a", "work-b"]);
    await useBlueprintStore.getState().groupSelectedNodes("整体移动");
    const frame = framesFromNodes(useBlueprintStore.getState().nodes)[0]!;

    useBlueprintStore.getState().moveFrameTo(frame.id, frame.x + 40, frame.y + 20);
    expect(useBlueprintStore.getState().nodes.find((node) => node.id === "work-a")).toMatchObject({ x: 40, y: 20 });
    await useBlueprintStore.getState().commitFramePosition(frame.id);

    await expect(useBlueprintStore.getState().dissolveFrame(frame.id)).resolves.toBe(true);
    const state = useBlueprintStore.getState();
    expect(framesFromNodes(state.nodes)).toHaveLength(0);
    expect(state.nodes).toHaveLength(2);
    expect(state.wires).toHaveLength(1);
  });

  it("分组框可重命名", async () => {
    seedDesk(twoWorkNodes());
    useBlueprintStore.getState().selectMany(["work-a", "work-b"]);
    await useBlueprintStore.getState().groupSelectedNodes("旧名字");
    const frame = framesFromNodes(useBlueprintStore.getState().nodes)[0]!;

    await expect(useBlueprintStore.getState().renameFrame(frame.id, "新名字")).resolves.toBe(true);
    expect(framesFromNodes(useBlueprintStore.getState().nodes)[0]?.title).toBe("新名字");
  });
});