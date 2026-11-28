import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AgentCapsuleBar } from "./AgentCapsuleBar.js";
import { useAgentCapsuleStore } from "../../store/agentCapsule.js";
import { useBlueprintStore, __setBlueprintBackendForTests } from "../../store/blueprint.js";
import { useWorkspaceUiStore } from "../../store/workspace.js";
import { createLocalBlueprintBackend } from "../../lib/v2Api.js";
import { boardState, seedBlueprint } from "../blueprint/test-support.js";

beforeEach(() => {
  seedBlueprint();
  const state = boardState();
  __setBlueprintBackendForTests(
    createLocalBlueprintBackend({
      seed: { nodes: state.nodes, wires: state.wires, conflicts: [], memberLoads: [] },
    }),
    state.nodes,
  );
  useAgentCapsuleStore.getState().resetForTests();
  useWorkspaceUiStore.getState().resetForTests();
});

afterEach(() => {
  cleanup();
});

describe("底部智能体胶囊", () => {
  it("选中卡片后自动挂上上下文签", () => {
    useBlueprintStore.getState().select("w1");
    render(<AgentCapsuleBar />);
    expect(screen.getByText("#W-01")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "解除卡片上下文" })).toBeInTheDocument();
  });

  it("Ctrl+J 聚焦输入，输入 / 打开斜杠指令", async () => {
    render(<AgentCapsuleBar />);
    fireEvent.keyDown(window, { key: "j", ctrlKey: true });
    const input = screen.getByRole("textbox", { name: "向和鸣发令" });
    await waitFor(() => expect(input).toHaveFocus());
    fireEvent.change(input, { target: { value: "/" } });
    expect(screen.getByRole("listbox", { name: "画桌指令" })).toBeInTheDocument();
  });

  it("/建卡 走真实 store 落卡并生成可撤销回执", async () => {
    render(<AgentCapsuleBar />);
    const input = screen.getByRole("textbox", { name: "向和鸣发令" });
    fireEvent.change(input, { target: { value: "/建卡 新的交付卡" } });
    fireEvent.keyDown(input, { key: "Enter" });

    await waitFor(() => {
      expect(useBlueprintStore.getState().nodes.some((node) => node.title === "新的交付卡")).toBe(true);
    });
    expect(await screen.findByText(/已落卡/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "撤销" })).toBeInTheDocument();
  });

  it("/切板 直接打开顶部看板切换面板", async () => {
    render(<AgentCapsuleBar />);
    const input = screen.getByRole("textbox", { name: "向和鸣发令" });
    fireEvent.change(input, { target: { value: "/切板" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await act(async () => undefined);
    expect(useBlueprintStore.getState().topMenuRequest?.mode).toBe("boards");
  });

  it("/体检 在胶囊内直接产出画桌诊断回执，不跳出到和鸣会话", async () => {
    render(<AgentCapsuleBar />);
    const input = screen.getByRole("textbox", { name: "向和鸣发令" });
    fireEvent.change(input, { target: { value: "/体检" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(await screen.findByText(/体检完成|画桌健康/)).toBeInTheDocument();
    expect(useBlueprintStore.getState().overlay).toBeNull();
  });

  it("/便签 给选中卡片快速贴一张想法便签", async () => {
    useBlueprintStore.getState().select("w1");
    render(<AgentCapsuleBar />);
    const input = screen.getByRole("textbox", { name: "向和鸣发令" });
    fireEvent.change(input, { target: { value: "/便签 记得加缓存" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => {
      const node = useBlueprintStore.getState().nodes.find((n) => n.id === "w1");
      expect(String(node?.meta?.stickyNotesJson ?? "")).toContain("记得加缓存");
    });
  });

  it("/拆解 在画桌直接拆出子卡并连线", async () => {
    useBlueprintStore.getState().select("w1");
    render(<AgentCapsuleBar />);
    const input = screen.getByRole("textbox", { name: "向和鸣发令" });
    fireEvent.change(input, { target: { value: "/拆解" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => {
      expect(useBlueprintStore.getState().nodes.length).toBeGreaterThanOrEqual(5);
    });
  });

  it("多选聚合为「已选 N 卡」，并可批量改为待验收", async () => {
    useBlueprintStore.getState().selectMany(["w1", "w2"]);
    render(<AgentCapsuleBar />);
    expect(screen.getByText("已选 2 卡")).toBeInTheDocument();
    const input = screen.getByRole("textbox", { name: "向和鸣发令" });
    fireEvent.change(input, { target: { value: "/待验收" } });
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => {
      const nodes = useBlueprintStore.getState().nodes;
      expect(nodes.find((node) => node.id === "w1")?.status).toBe("in_review");
      expect(nodes.find((node) => node.id === "w2")?.status).toBe("in_review");
    });
  });});
