import { Suspense, lazy, useEffect, type ReactNode } from "react";
import { DynamicIslandHost } from "../island/DynamicIslandHost.js";
import { useBlueprintStore } from "../../store/blueprint.js";
import { OverlayHost } from "./OverlayHost.js";
import { FloatingDialoguePanel } from "../floats/FloatingDialoguePanel.js";
import { FloatingTeamBoard } from "../floats/FloatingTeamBoard.js";
import "../../styles/v2-shell.css";

/**
 * 模态浮窗按需加载：四个浮窗各自牵着不小的依赖（模型网关牵着供应商/分组/用量，
 * 设置浮窗牵着设置区成套卡片），只有从指挥舱点开时才值得付这笔下载。
 */
const V2Modals = lazy(() =>
  import("./modals/V2Modals.js").then((m) => ({ default: m.V2Modals })),
);

/**
 * v2 的根壳：一张铺满视口的共创桌，其余全是浮在桌面上的东西。
 *
 * 没有顶栏、没有侧栏、没有底部工具坞——所有全局入口都在顶中灵动岛与两侧悬浮件里。
 * 壳本身只做四件事：挂桌面、挂岛、挂左右悬浮件、挂浮层与浮窗；具体内容由各自组件负责。
 */
export function V2Shell({ desk }: { desk: ReactNode }) {
  const init = useBlueprintStore((state) => state.init);

  useEffect(() => {
    void init();
  }, [init]);

  return (
    <div className="v2-shell" data-testid="v2-shell">
      <div className="v2-titlebar-drag" data-testid="v2-titlebar-drag" aria-hidden="true" />
      <div className="v2-stage">{desk}</div>

      {/* 左侧：和鸣对话浮层 ⇄ 左缘朱砂印球（收起态由浮件自己渲染） */}
      <FloatingDialoguePanel />

      {/* 右侧：团队看板 ⇄ 右缘计数球 */}
      <FloatingTeamBoard />

      <div className="v2-island-anchor">
        <DynamicIslandHost />
      </div>

      <OverlayHost />

      {/* 四个浮窗由 store.modal 驱动；没打开时不挂载（lazy 也不会先下 chunk） */}
      <Suspense fallback={null}>
        <V2Modals
          onSelectTeam={(team) => {
            void useBlueprintStore.getState().switchTeam(team.id);
          }}
        />
      </Suspense>
    </div>
  );
}
