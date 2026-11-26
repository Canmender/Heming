/**
 * 精装双页卷宗：左页工程记录、右页工坊（意图 Diff / 实测凭证 / 页边批注），
 * 底部朱砂方印落印验收、打回修订，Esc 收起。
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useBlueprintStore } from "../../store/blueprint.js";
import { DiveInDossier } from "./DiveInDossier.js";
import { makeNode, makeNote, makeWire, resetBlueprintStore, seedDesk } from "./fixtures.test-fixtures.js";

function reviewNode(): ReturnType<typeof makeNode> {
  return makeNode({
    id: "review-1",
    kind: "review",
    code: "#R-01",
    title: "验收续期链路",
    summary: "端到端跑一遍弱网续期。",
    ownerId: "member-you",
    ownerName: "我",
    status: "in_review",
    dueLabel: "周五",
    nudgeCount: 2,
    x: 0,
    y: 0,
    meta: { diffSummary: "+ retryQueue.attach(session)\n- 直接丢弃", proofSummary: "npm test: 41 passed" },
  });
}

function upstream(): ReturnType<typeof makeNode> {
  return makeNode({ id: "work-a", kind: "work", title: "会话续期弱网", x: 360, y: 0 });
}

afterEach(() => {
  cleanup();
  resetBlueprintStore();
});

describe("卷宗 · 左页工程记录", () => {
  it("编号、标题、状态、负责人、截止、催办与上下游连线都写清楚", () => {
    const node = reviewNode();
    const wires = [makeWire("w1", "work-a", "flow_out", "review-1", "flow_in", "flow")];
    seedDesk([node, upstream()], wires, { dossierNodeId: node.id });
    render(<DiveInDossier node={node} />);

    const dossier = screen.getByTestId("dossier");
    expect(dossier.getAttribute("role")).toBe("dialog");
    expect(dossier.getAttribute("aria-modal")).toBe("true");
    expect(within(dossier).getByDisplayValue("验收续期链路")).toBeTruthy();
    expect(within(dossier).getByText("#R-01 · 编审")).toBeTruthy();
    expect((within(dossier).getByRole("combobox", { name: "状态" }) as HTMLSelectElement).value).toBe("in_review");
    expect(within(dossier).getByDisplayValue("周五")).toBeTruthy();
    expect(within(dossier).getByText(/已催 2 次/)).toBeTruthy();
    expect(within(dossier).getByText("来自 会话续期弱网 · 执行流")).toBeTruthy();
  });

  it("没有记录与连线时给中文空态，不装客服腔", () => {
    const node = makeNode({ id: "work-a", kind: "work", title: "会话续期弱网", x: 0, y: 0 });
    seedDesk([node], [], { dossierNodeId: node.id });
    render(<DiveInDossier node={node} />);
    expect(screen.getAllByText("暂无").length).toBeGreaterThanOrEqual(2);
  });
});

describe("卷宗 · 右页工坊", () => {
  it("有意图 Diff 与实测凭证就显示等宽正文，没有就给占位", () => {
    const node = reviewNode();
    seedDesk([node], [], { dossierNodeId: node.id });
    const { unmount } = render(<DiveInDossier node={node} />);
    expect(screen.getByText(/retryQueue\.attach/)).toBeTruthy();
    expect(screen.getByText("npm test: 41 passed")).toBeTruthy();
    unmount();

    const bare = makeNode({ id: "review-2", kind: "review", status: "in_review", x: 0, y: 0 });
    seedDesk([bare], [], { dossierNodeId: bare.id });
    render(<DiveInDossier node={bare} />);
    expect(screen.getAllByText("暂无").length).toBeGreaterThanOrEqual(2);
  });

  it("页边批注显示作者、正文与未决状态，可标为已处理", () => {
    const node = reviewNode();
    seedDesk([node], [], {
      dossierNodeId: node.id,
      marginalia: { [node.id]: [makeNote({ id: "note-1", nodeId: node.id, body: "弱网重试要退避" })] },
    });
    render(<DiveInDossier node={node} />);
    expect(screen.getByText("周叙", { selector: ".bp-note-author" })).toBeTruthy();
    expect(screen.getByText("弱网重试要退避")).toBeTruthy();
    expect(screen.getByText("悬而未决")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "把 周叙 的批注标为已处理" }));
    expect(useBlueprintStore.getState().marginalia[node.id][0].resolved).toBe(true);
  });

  it("写一条页边批注：落笔后进列表，批注锚在右页当前区块", () => {
    const node = reviewNode();
    seedDesk([node], [], { dossierNodeId: node.id });
    render(<DiveInDossier node={node} />);

    fireEvent.pointerDown(screen.getByText("实测凭证"));
    fireEvent.change(screen.getByLabelText("在页边留一句话"), { target: { value: "退避上限要写进约定" } });
    fireEvent.click(screen.getByRole("button", { name: "落笔" }));

    const notes = useBlueprintStore.getState().marginalia[node.id];
    expect(notes).toHaveLength(1);
    expect(notes[0].body).toBe("退避上限要写进约定");
    expect(notes[0].anchor).toBe("实测凭证");
    expect(notes[0].author).toBe("我");
  });
});

describe("卷宗 · 落印与打回", () => {
  it("落印调用 reviewNode(id, accept)，成功后写出下游解锁的编号", async () => {
    const node = reviewNode();
    const downstream = makeNode({ id: "work-b", kind: "work", code: "#W-03", x: 360, y: 420 });
    seedDesk([node, downstream], [], { dossierNodeId: node.id });
    const reviewSpy = vi.fn(async () => ({
      ok: true as const,
      status: "accepted",
      unlockedNodeIds: ["work-b"],
    }));
    useBlueprintStore.setState({ reviewNode: reviewSpy });

    render(<DiveInDossier node={node} />);
    fireEvent.click(screen.getByTestId("dossier-seal"));
    expect(reviewSpy).toHaveBeenCalledWith("review-1", "accept");
    expect(await screen.findByText("已落印，下游解锁")).toBeTruthy();
    expect(screen.getByText("下游解锁：#W-03")).toBeTruthy();
  });

  it("打回修订把结果写在卷宗底部，失败时原样显示中文原因", async () => {
    const node = reviewNode();
    seedDesk([node], [], { dossierNodeId: node.id });
    useBlueprintStore.setState({
      reviewNode: vi.fn(async () => ({ ok: true as const, status: "changes_needed", unlockedNodeIds: [] })),
    });
    render(<DiveInDossier node={node} />);
    fireEvent.click(screen.getByTestId("dossier-reject"));
    expect(await screen.findByText("已打回修订，等它改完再来")).toBeTruthy();

    useBlueprintStore.setState({
      reviewNode: vi.fn(async () => ({ ok: false as const, message: "这张卡已经不在桌上了，刷新一下。" })),
    });
    fireEvent.click(screen.getByTestId("dossier-seal"));
    expect(await screen.findByText("这张卡已经不在桌上了，刷新一下。")).toBeTruthy();
  });

  it("还没到验收的卡：方印禁用并写明原因", () => {
    const node = makeNode({ id: "work-a", kind: "work", status: "active", x: 0, y: 0 });
    seedDesk([node], [], { dossierNodeId: node.id });
    render(<DiveInDossier node={node} />);
    const seal = screen.getByTestId("dossier-seal");
    expect((seal as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("这张卡还没到验收")).toBeTruthy();
  });
});

describe("卷宗 · 关闭", () => {
  it("Esc 收起卷宗，焦点留在桌上", async () => {
    const node = reviewNode();
    seedDesk([node], [], { dossierNodeId: node.id });
    render(<DiveInDossier node={node} />);
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(useBlueprintStore.getState().dossierNodeId).toBeNull());
  });

  it("点「收起」也回桌", () => {
    const node = reviewNode();
    seedDesk([node], [], { dossierNodeId: node.id });
    render(<DiveInDossier node={node} />);
    fireEvent.click(screen.getByRole("button", { name: "收起卷宗回到画桌" }));
    expect(useBlueprintStore.getState().dossierNodeId).toBeNull();
  });
});
