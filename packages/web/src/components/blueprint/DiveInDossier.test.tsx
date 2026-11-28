/**
 * 精装双页卷宗：左页工程记录（时间选择器 + 多负责人 + 无路径代码）、右页便签墙。
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useBlueprintStore } from "../../store/blueprint.js";
import { DiveInDossier } from "./DiveInDossier.js";
import { makeNode, makeWire, resetBlueprintStore, seedDesk } from "./fixtures.test-fixtures.js";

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
    dueLabel: "2026-11-28 18:00",
    nudgeCount: 2,
    x: 0,
    y: 0,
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
  it("编号、标题、状态、多负责人、时间选择器与上下游连线都齐全，且无路径字段", () => {
    const node = reviewNode();
    const wires = [makeWire("w1", "work-a", "flow_out", "review-1", "flow_in", "flow")];
    seedDesk([node, upstream()], wires, {
      dossierNodeId: node.id,
      members: [
        { userId: "member-you", displayName: "我", role: "owner", online: true },
        { userId: "member-lin", displayName: "林晚", role: "member", online: true },
      ],
    });
    render(<DiveInDossier node={node} />);

    const dossier = screen.getByTestId("dossier");
    expect(dossier.getAttribute("role")).toBe("dialog");
    expect(dossier.getAttribute("aria-modal")).toBe("true");
    expect(within(dossier).getByDisplayValue("验收续期链路")).toBeTruthy();
    expect(within(dossier).getByText("#R-01 · 编审")).toBeTruthy();
    expect((within(dossier).getByRole("combobox", { name: "状态" }) as HTMLSelectElement).value).toBe("in_review");
    expect((within(dossier).getByLabelText("截止时间") as HTMLInputElement).value).toBe("2026-11-28T18:00");
    expect(within(dossier).queryByText("路径 / 代码位置")).toBeNull();
    expect(within(dossier).getByText(/已催 2 次/)).toBeTruthy();
    expect(within(dossier).getByText("来自 会话续期弱网 · 执行流")).toBeTruthy();

    // 多选负责人并保存
    fireEvent.click(within(dossier).getByRole("button", { name: "林晚" }));
    fireEvent.click(within(dossier).getByRole("button", { name: "保存" }));
    return waitFor(() => {
      const updated = useBlueprintStore.getState().nodes.find((n) => n.id === "review-1");
      expect(updated?.ownerName).toBe("我、林晚");
    });
  });

  it("没有连线时给中文空态", () => {
    const node = makeNode({ id: "work-a", kind: "work", title: "会话续期弱网", x: 0, y: 0 });
    seedDesk([node], [], { dossierNodeId: node.id });
    render(<DiveInDossier node={node} />);
    expect(screen.getByText("暂无")).toBeTruthy();
  });
});

describe("卷宗 · 右页便签墙", () => {
  it("空便签墙显示引导，贴上便签后持久化到 node.meta.stickyNotesJson 并支持撕掉", async () => {
    const node = reviewNode();
    seedDesk([node], [], { dossierNodeId: node.id });
    render(<DiveInDossier node={node} />);

    expect(screen.getByText("还没有便签")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "薄荷绿" }));
    fireEvent.change(screen.getByLabelText("写一张便签"), { target: { value: "先补一个弱网重试单测" } });
    fireEvent.click(screen.getByRole("button", { name: "贴上便签" }));

    expect(await screen.findByDisplayValue("先补一个弱网重试单测")).toBeInTheDocument();
    await waitFor(() => {
      const updated = useBlueprintStore.getState().nodes.find((n) => n.id === node.id);
      const parsed = JSON.parse(String(updated?.meta?.stickyNotesJson ?? "[]"));
      expect(parsed).toHaveLength(1);
      expect(parsed[0]).toMatchObject({ text: "先补一个弱网重试单测", color: "mint" });
    });

    fireEvent.click(screen.getByRole("button", { name: "撕掉这张便签" }));
    await waitFor(() => {
      const updated = useBlueprintStore.getState().nodes.find((n) => n.id === node.id);
      const parsed = JSON.parse(String(updated?.meta?.stickyNotesJson ?? "[]"));
      expect(parsed).toHaveLength(0);
    });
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
