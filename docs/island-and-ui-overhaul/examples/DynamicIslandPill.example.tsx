/**
 * 新版流体灵动岛胶囊（参考实现）。
 *
 * 落地目标：`packages/web/src/components/island/DynamicIslandPill.tsx`
 * 设计要点：
 * - 废弃 1.x `index.css` 里的冷黑 84×26 小黑豆，采用 36px 暖宣纸/端砚磨砂胶囊；
 * - 团队看板态：状态灯 + 在线人数 + 待印鉴/撞车摘要 + 最多 3 枚头像叠层；
 * - 个人看板态：自动收敛为「个人私密 · 云端已同步」，不展示任何团队噪音。
 */
import "./v2-island-overhaul.css";

export interface IslandMemberChip {
  userId: string;
  displayName: string;
  online: boolean;
}

export interface FluidIslandPillProps {
  spaceKind: "personal" | "team";
  boardNodeCount: number;
  members: readonly IslandMemberChip[];
  pendingSeals: number;
  conflictCount: number;
  /** 后台实时活动摘要（如审批/执行中），有值时优先覆盖次级短句。 */
  activeSummary?: string | null;
  cabinOpen: boolean;
  onToggleCabin: () => void;
}

function shortMark(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.slice(-1) : "席";
}

export function FluidIslandPill({
  spaceKind,
  boardNodeCount,
  members,
  pendingSeals,
  conflictCount,
  activeSummary = null,
  cabinOpen,
  onToggleCabin,
}: FluidIslandPillProps) {
  const onlineMembers = members.filter((m) => m.online);
  const hasAlert = spaceKind === "team" && (conflictCount > 0 || pendingSeals > 0);

  const primaryText =
    spaceKind === "personal"
      ? "个人私密"
      : `${onlineMembers.length} 人在线`;

  const secondaryText =
    activeSummary ??
    (spaceKind === "personal"
      ? `云端已同步 · ${boardNodeCount} 卡`
      : conflictCount > 0
        ? `${conflictCount} 处撞车`
        : pendingSeals > 0
          ? `${pendingSeals} 待印鉴`
          : "协同平稳");

  const dotClass =
    spaceKind === "personal"
      ? "v2-di-dot v2-di-dot--sage"
      : hasAlert
        ? "v2-di-dot v2-di-dot--alert"
        : "v2-di-dot v2-di-dot--sage";

  return (
    <button
      type="button"
      className={`v2-di-pill ${cabinOpen ? "v2-di-pill--open" : ""}`}
      data-testid="dynamic-island-pill"
      aria-expanded={cabinOpen}
      aria-label={`${primaryText}，${secondaryText}。点击展开协同舱`}
      onClick={onToggleCabin}
    >
      <span className={dotClass} aria-hidden="true" />
      <span className="v2-di-title">{primaryText}</span>
      <span className="v2-di-sep" aria-hidden="true" />
      <span className="v2-di-meta">{secondaryText}</span>

      {spaceKind === "team" && onlineMembers.length > 0 && (
        <span className="v2-di-avatars" aria-hidden="true">
          {onlineMembers.slice(0, 3).map((member) => (
            <span key={member.userId} className="v2-di-avatar">
              {shortMark(member.displayName)}
            </span>
          ))}
        </span>
      )}
    </button>
  );
}
