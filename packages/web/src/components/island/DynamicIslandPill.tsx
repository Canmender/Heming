/**
 * 岛的常驻形态（Dormant / Minimal / Compact）与 P0 抢占时的副槽胶囊。
 *
 * 交互克制（§8.1）：
 * - Dormant 不发光、不呼吸、不可点，只表明「岛在这儿」；
 * - Compact 点击才展开，hover 只由 Host 在 280ms 后点亮 1px 描边，绝不撑开；
 * - Minimal 是窄屏静息态或 P0 抢占后的次级活动，点击展开主活动。
 */
import { describeIslandActivity } from "../../lib/island/labels.js";
import type { IslandActivity, IslandSnapshot } from "../../lib/island/types.js";
import { IslandCompactView, islandActivityTone } from "./IslandCompactView.js";

/** 无活动：84×26 的静息胶囊，仍是可点击的指挥舱入口。 */
export function IslandDormantPill({
  onOpen,
  expanded = false,
}: {
  onOpen: () => void;
  expanded?: boolean;
}) {
  return (
    <button
      type="button"
      className="island island-dormant"
      aria-label="和鸣 · 打开团队指挥舱"
      aria-expanded={expanded}
      data-testid="island-dormant"
      onClick={onOpen}
    >
      <span className="island-dot island-dot--muted" aria-hidden="true" />
      <span className="island-wordmark">和鸣</span>
    </button>
  );
}

/** Minimal：28×28 圆点，点击展开。 */
export function IslandMinimalPill({
  activity,
  onOpen,
  expanded = false,
}: {
  activity: IslandActivity;
  onOpen: () => void;
  expanded?: boolean;
}) {
  const text = describeIslandActivity(activity, Date.now());
  return (
    <button
      type="button"
      className="island island-minimal"
      aria-label={`${text.label}。点击打开团队指挥舱`}
      aria-expanded={expanded}
      data-testid="island-minimal"
      onClick={onOpen}
    >
      <span
        className={`island-dot island-dot--${islandActivityTone(activity)}`}
        aria-hidden="true"
      />
    </button>
  );
}

/** Compact：主槽胶囊。`queuedCount` 是排在后面积压的活动数。 */
export function DynamicIslandPill({
  snapshot,
  now,
  hoverHint,
  onOpen,
  expanded = false,
}: {
  snapshot: IslandSnapshot;
  now: number;
  hoverHint: boolean;
  onOpen: () => void;
  expanded?: boolean;
}) {
  const activity = snapshot.primary;
  if (activity === null) return null;

  if (snapshot.presentation === "minimal") {
    return <IslandMinimalPill activity={activity} onOpen={onOpen} expanded={expanded} />;
  }

  const text = describeIslandActivity(activity, now);
  const queued = snapshot.queuedCount;
  const ariaLabel = `${text.label}${text.trailing !== null ? `，${text.trailing}` : ""}。点击打开团队指挥舱`;

  return (
    <button
      type="button"
      className={`island island-compact${hoverHint ? " is-hover-hint" : ""}`}
      aria-label={ariaLabel}
      aria-expanded={expanded}
      data-testid="island-compact"
      onClick={onOpen}
    >
      <IslandCompactView activity={activity} now={now} />
      {queued > 0 ? (
        <span className="island-queued tabular-nums" aria-label={`还有 ${queued} 条动态`}>
          +{queued}
        </span>
      ) : null}
    </button>
  );
}

/** P0 抢占主槽时，原主活动降级为右侧的副槽短胶囊（点它打开所属会话）。 */
export function IslandSecondaryPill({
  activity,
  onOpen,
}: {
  activity: IslandActivity;
  onOpen: () => void;
}) {
  const text = describeIslandActivity(activity, Date.now());
  return (
    <button
      type="button"
      className="island island-secondary"
      aria-label={`副岛：${text.label}。点击查看`}
      data-testid="island-secondary"
      onClick={onOpen}
    >
      <span
        className={`island-dot island-dot--${islandActivityTone(activity)}`}
        aria-hidden="true"
      />
    </button>
  );
}
