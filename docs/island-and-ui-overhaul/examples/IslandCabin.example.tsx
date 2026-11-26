/**
 * 瘦身版灵动岛协同舱（参考实现）。
 *
 * 落地目标：`packages/web/src/components/island/IslandCabin.tsx`
 * 瘦身原则：
 * - 宽度由 560px 纯黑大表单收至 420px 磨砂轻舱；
 * - 零冗长解释文案，零空区块占位（待落印/撞车为 0 时直接隐藏）；
 * - 团队态只留高频协同（在线席位 + 待落印 + 撞车）与底栏 4 个轻入口；
 * - 个人态收敛为同步状态 + 跨板快捷跳转。
 */
import "./v2-island-overhaul.css";

export interface CabinSeatItem {
  userId: string;
  displayName: string;
  online: boolean;
  openCount: number;
  currentTask?: string;
}

export interface CabinSealItem {
  nodeId: string;
  code: string;
  title: string;
  ownerName: string;
}

export interface CabinConflictItem {
  id: string;
  filePath: string;
  actorsLabel: string;
  repoNodeId?: string;
}

export interface IslandCabinProps {
  spaceKind: "personal" | "team";
  spaceName: string;
  boardName: string;
  nodeCount: number;
  seats: readonly CabinSeatItem[];
  spotlightUserId: string | null;
  pendingSeals: readonly CabinSealItem[];
  conflicts: readonly CabinConflictItem[];
  onToggleSpotlight: (userId: string) => void;
  onNudge: (userId: string) => void;
  onAcceptSeal: (nodeId: string) => void;
  onSplitConflict: (repoNodeId: string) => void;
  onOpenExpose: () => void;
  onOpenModal: (modal: "team" | "model" | "openPlatform" | "settings") => void;
  onClose: () => void;
}

export function IslandCabin({
  spaceKind,
  spaceName,
  boardName,
  nodeCount,
  seats,
  spotlightUserId,
  pendingSeals,
  conflicts,
  onToggleSpotlight,
  onNudge,
  onAcceptSeal,
  onSplitConflict,
  onOpenExpose,
  onOpenModal,
  onClose,
}: IslandCabinProps) {
  return (
    <div
      className="v2-di-cabin"
      role="dialog"
      aria-modal={false}
      aria-label={spaceKind === "personal" ? "个人看板状态" : `${spaceName}协同舱`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <header className="v2-di-cabin-head">
        <div className="v2-di-cabin-title-wrap">
          <strong className="v2-di-cabin-title">
            {spaceKind === "personal" ? boardName : `${spaceName} · 协同舱`}
          </strong>
          <span className="v2-di-cabin-tag">
            {spaceKind === "personal"
              ? "仅自己可见"
              : conflicts.length > 0
                ? `${conflicts.length} 冲突`
                : pendingSeals.length > 0
                  ? `${pendingSeals.length} 待印鉴`
                  : "协同平稳"}
          </span>
        </div>
        <button type="button" className="v2-di-ghost-btn" onClick={onClose}>
          收起
        </button>
      </header>

      {spaceKind === "personal" ? (
        <div className="v2-di-personal-body">
          <span>云端实时同步 · 共 {nodeCount} 张卡片</span>
          <button type="button" className="v2-di-chip-btn" onClick={onOpenExpose}>
            切换团队看板
          </button>
        </div>
      ) : (
        <div className="v2-di-cabin-body">
          {/* 在线席位 */}
          <section className="v2-di-section" aria-label="成员席位">
            {seats.length === 0 ? (
              <p className="v2-di-empty">暂无成员</p>
            ) : (
              <ul className="v2-di-list">
                {seats.map((seat) => {
                  const lit = spotlightUserId === seat.userId;
                  return (
                    <li key={seat.userId} className={`v2-di-row ${lit ? "v2-di-row--lit" : ""}`}>
                      <button
                        type="button"
                        className="v2-di-member-btn"
                        aria-pressed={lit}
                        onClick={() => onToggleSpotlight(seat.userId)}
                      >
                        <span className="v2-di-avatar v2-di-avatar--lg">
                          {seat.displayName.slice(-1)}
                        </span>
                        <span className="v2-di-member-info">
                          <span className="v2-di-member-name">{seat.displayName}</span>
                          <span className="v2-di-member-sub">
                            {seat.currentTask || `进行中 ${seat.openCount} 卡`}
                          </span>
                        </span>
                      </button>

                      <div className="v2-di-row-right">
                        <span className={seat.online ? "v2-di-online" : "v2-di-offline"}>
                          {seat.online ? "在线" : "离线"}
                        </span>
                        {seat.openCount > 0 && (
                          <button
                            type="button"
                            className="v2-di-chip-btn"
                            onClick={() => onNudge(seat.userId)}
                          >
                            催办
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* 待落印：仅 >0 时显示 */}
          {pendingSeals.length > 0 && (
            <section className="v2-di-section" aria-label="待落印">
              <div className="v2-di-section-title">待落印</div>
              <ul className="v2-di-list">
                {pendingSeals.slice(0, 4).map((item) => (
                  <li key={item.nodeId} className="v2-di-row">
                    <span className="v2-di-row-text">
                      <code className="v2-di-code">{item.code}</code>
                      {item.title}
                    </span>
                    <button
                      type="button"
                      className="v2-di-chip-btn v2-di-chip-btn--cinnabar"
                      onClick={() => onAcceptSeal(item.nodeId)}
                    >
                      落印
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 撞车预警：仅 >0 时显示 */}
          {conflicts.length > 0 && (
            <section className="v2-di-section" aria-label="撞车预警">
              <div className="v2-di-section-title">撞车预警</div>
              <ul className="v2-di-list">
                {conflicts.slice(0, 3).map((item) => (
                  <li key={item.id} className="v2-di-row">
                    <span className="v2-di-row-text">
                      <code className="v2-di-code">{item.filePath}</code>
                      {item.actorsLabel}
                    </span>
                    {item.repoNodeId && (
                      <button
                        type="button"
                        className="v2-di-chip-btn"
                        onClick={() => onSplitConflict(item.repoNodeId!)}
                      >
                        分列
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {/* 底栏轻量快捷入口（取代原 6 宫格大黑块） */}
      <footer className="v2-di-cabin-foot">
        <button type="button" className="v2-di-ghost-btn" onClick={() => onOpenModal("team")}>
          团队
        </button>
        <button type="button" className="v2-di-ghost-btn" onClick={() => onOpenModal("model")}>
          模型
        </button>
        <button type="button" className="v2-di-ghost-btn" onClick={() => onOpenModal("openPlatform")}>
          开放平台
        </button>
        <button type="button" className="v2-di-ghost-btn" onClick={() => onOpenModal("settings")}>
          设置
        </button>
      </footer>
    </div>
  );
}
