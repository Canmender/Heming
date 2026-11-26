/**
 * 重构后的 V2Shell 集成示例（对照 `packages/web/src/components/v2/V2Shell.tsx`）。
 *
 * 关键变化：
 * 1. 移除 `<FloatingDialoguePanel />` 与 `<FloatingTeamBoard />` —— 左右边缘 100% 留白；
 * 2. 左上挂载 `<SpaceBoardSwitcher />`（含 + 建卡 与 ⊞ 全景入口）；
 * 3. 正上保留 `<DynamicIslandHost />`（团队态展示席位/印鉴，个人态收敛为私密同步态）；
 * 4. 正下挂载 `<AgentCapsuleBar />`（四态胶囊 + 拖卡投喂 + 向上生长执行舱）。
 */
import { Suspense, lazy, useEffect, type ReactNode } from "react";
import { DynamicIslandHost } from "../island/DynamicIslandHost.js";
import { useBlueprintStore } from "../../store/blueprint.js";
import { OverlayHost } from "./OverlayHost.js";
import { AgentCapsuleBar } from "./AgentCapsuleBar.js";
import { BoardExposeOverlay, SpaceBoardSwitcher } from "./SpaceBoardSwitcher.js";
import { useWorkspaceStore } from "./space-board.store.js";

const V2Modals = lazy(() =>
  import("./modals/V2Modals.js").then((m) => ({ default: m.V2Modals })),
);

export function V2Shell({ desk }: { desk: ReactNode }) {
  const fetchSpaces = useWorkspaceStore((s) => s.fetchSpaces);
  const selectedNodeId = useBlueprintStore((s) => s.selectedNodeId);
  const nodes = useBlueprintStore((s) => s.nodes);
  const select = useBlueprintStore((s) => s.select);

  useEffect(() => {
    void fetchSpaces();
  }, [fetchSpaces]);

  const selectedNode = selectedNodeId
    ? nodes.find((n) => n.id === selectedNodeId) ?? null
    : null;

  return (
    <div className="v2-shell" data-testid="v2-shell">
      {/* 顶部 40px 窗口拖拽带（左上控件与正中灵动岛自带 app-region: no-drag） */}
      <div className="v2-titlebar-drag" data-testid="v2-titlebar-drag" aria-hidden="true" />

      {/* 100% 全幅蓝图共创画桌（左右均无常驻面板或悬浮球） */}
      <div className="v2-stage">{desk}</div>

      {/* 左上：个人/多团队 × 多看板切换器 + 全景概览入口 + 显式建卡 */}
      <SpaceBoardSwitcher
        onCreateCard={() => {
          // 落地时调用 useBlueprintStore.getState().createNodeAtViewportCenter()
        }}
      />

      {/* 顶部正中：流体灵动岛 */}
      <div className="v2-island-anchor">
        <DynamicIslandHost />
      </div>

      {/* 底部正中：内置智能体胶囊长条 */}
      <AgentCapsuleBar
        selectedNode={
          selectedNode
            ? { id: selectedNode.id, code: selectedNode.code ?? selectedNode.id, title: selectedNode.title }
            : null
        }
        onClearSelection={() => select(null)}
        onFocusNode={(nodeId) => select(nodeId)}
      />

      {/* 看板全景概览浮层 & 大浮层 */}
      <BoardExposeOverlay />
      <OverlayHost />

      <Suspense fallback={null}>
        <V2Modals
          onSelectTeam={(team) => {
            const sp = useWorkspaceStore.getState().spaces.find((s) => s.id === team.id);
            if (sp?.boards[0]) {
              void useWorkspaceStore.getState().switchBoard(sp.id, sp.boards[0].id);
            }
          }}
        />
      </Suspense>
    </div>
  );
}
