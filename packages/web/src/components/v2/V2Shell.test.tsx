import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { V2Shell } from "./V2Shell.js";
import { useBlueprintStore, __setBlueprintBackendForTests } from "../../store/blueprint.js";
import { createLocalBlueprintBackend } from "../../lib/v2Api.js";
import { sampleBlueprint } from "../../lib/blueprint/seed.js";

// 两个大浮层（脉络/插件）复用 1.x 的整页组件：这里换成轻桩，
// 只验「壳按 overlay 状态挂不挂那块面板」，页面内容由各自的测试负责。
vi.mock("../knowledge/KnowledgePage.js", () => ({
  KnowledgePage: () => <div data-testid="knowledge-page-stub">脉络页</div>,
}));
vi.mock("../PluginsPage.js", () => ({
  PluginsPage: () => <div data-testid="plugins-page-stub">插件页</div>,
}));
vi.mock("../chat/ConversationSurface.js", () => ({
  ConversationSurface: () => <div data-testid="conversation-surface-stub">会话</div>,
}));

/** 每个用例都从一块确定的本机草图开始：不碰网络、不吃上一个用例的残留。 */
function resetDesk() {
  const seed = sampleBlueprint();
  __setBlueprintBackendForTests(
    createLocalBlueprintBackend({
      seed: { nodes: seed.nodes, wires: seed.wires, conflicts: [], memberLoads: [] },
    }),
    seed.nodes,
  );
  useBlueprintStore.setState({
    phase: "ready",
    localOnly: true,
    teamId: seed.nodes[0]?.teamId ?? "local-desk",
    teamName: "本机草图",
    nodes: seed.nodes,
    wires: seed.wires,
    conflicts: [],
    memberLoads: [],
    members: [],
    selectedNodeId: null,
    spotlightUserId: null,
    dossierNodeId: null,
    pending: null,
    notices: [],
    marginalia: {},
    nudgedAt: {},
    dialogueExpanded: true,
    boardExpanded: true,
    dialogueOffset: { x: 0, y: 0 },
    boardOffset: { x: 0, y: 0 },
    cabinOpen: false,
    modal: null,
    overlay: null,
  });
}

describe("V2Shell（v2 根壳）", () => {
  beforeEach(() => {
    resetDesk();
  });

  it("铺满视口的根壳只有四层：共创桌、灵动岛、左右悬浮件、浮层宿主", () => {
    render(<V2Shell desk={<div data-testid="desk-stub">共创桌</div>} />);
    const shell = screen.getByTestId("v2-shell");
    expect(shell).toBeTruthy();
    expect(screen.getByTestId("desk-stub").textContent).toBe("共创桌");
    // 顶中灵动岛与两侧悬浮件
    expect(screen.getByTestId("dynamic-island")).toBeTruthy();
    expect(screen.getByTestId("floating-team-board")).toBeTruthy();
    expect(screen.getByTestId("floating-dialogue")).toBeTruthy();
  });

  it("壳里没有顶栏、侧栏或底部工具坞（2.0 的全部入口都在岛与浮件里）", () => {
    const { container } = render(<V2Shell desk={<div>共创桌</div>} />);
    expect(container.querySelector('[data-testid="topbar"]')).toBeNull();
    expect(container.querySelector('nav[aria-label="主导航"]')).toBeNull();
    expect(container.querySelector('[data-testid="bottom-dock"]')).toBeNull();
    expect(container.querySelector('[data-testid="toolbar-dock"]')).toBeNull();
  });

  it("指挥舱把手常驻在岛上：点开后出现舱体，再点收起", async () => {
    render(<V2Shell desk={<div>共创桌</div>} />);
    const trigger = screen.getByTestId("island-cabin-trigger");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(trigger);
    await waitFor(() => {
      expect(screen.getByTestId("island-cabin")).toBeTruthy();
    });
    expect(screen.getByTestId("island-cabin-trigger").getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(screen.getByTestId("island-cabin-trigger"));
    await waitFor(() => {
      expect(screen.queryByTestId("island-cabin")).toBeNull();
    });
  });

  it("overlay=knowledge 时挂出脉络浮层，关掉后不残留", async () => {
    render(<V2Shell desk={<div>共创桌</div>} />);
    expect(screen.queryByTestId("knowledge-overlay")).toBeNull();

    useBlueprintStore.getState().openOverlay("knowledge");
    await waitFor(() => {
      expect(screen.getByTestId("knowledge-overlay")).toBeTruthy();
    });
    expect(await screen.findByTestId("knowledge-page-stub")).toBeTruthy();

    useBlueprintStore.getState().closeOverlay();
    await waitFor(() => {
      expect(screen.queryByTestId("knowledge-overlay")).toBeNull();
    });
  });

  it("overlay=plugins 与脉络互斥：同时只挂一块面板", async () => {
    render(<V2Shell desk={<div>共创桌</div>} />);
    useBlueprintStore.getState().openOverlay("knowledge");
    await waitFor(() => expect(screen.getByTestId("knowledge-overlay")).toBeTruthy());

    useBlueprintStore.getState().openOverlay("plugins");
    await waitFor(() => expect(screen.getByTestId("plugins-overlay")).toBeTruthy());
    expect(screen.queryByTestId("knowledge-overlay")).toBeNull();
  });

  it("Escape 收起当前浮层（不把遮罩留在桌面上）", async () => {
    render(<V2Shell desk={<div>共创桌</div>} />);
    useBlueprintStore.getState().openOverlay("knowledge");
    await waitFor(() => expect(screen.getByTestId("knowledge-overlay")).toBeTruthy());

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByTestId("knowledge-overlay")).toBeNull());
  });

  it("桌边对话板能把整段会话摊开：点「展开会话」挂出会话浮层", async () => {
    render(<V2Shell desk={<div>共创桌</div>} />);
    fireEvent.click(screen.getByTestId("dialogue-open-conversation"));

    await waitFor(() => expect(screen.getByTestId("conversation-overlay")).toBeTruthy());
    expect(await screen.findByTestId("conversation-surface-stub")).toBeTruthy();
  });
});
