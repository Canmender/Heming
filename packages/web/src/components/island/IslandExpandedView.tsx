/**
 * Expanded 浮层：岛点开后的完整卡片（§6.3）。
 *
 * 结构固定为 header / body / footer，三处口径都来自 labels.ts；
 * body 按活动类型分派到卡片，footer 只放「离开岛」的安全动作（P0 不渲染裁决类按钮）。
 */
import type { ReactNode, RefObject } from "react";
import { describeIslandActivity, islandActivityConversationId, islandKindLabel } from "../../lib/island/labels.js";
import type { IslandActivity, IslandRemoteAction, IslandSnapshot } from "../../lib/island/types.js";
import { HitlIslandCard } from "./cards/HitlIslandCard.js";
import { ProgressIslandCard } from "./cards/ProgressIslandCard.js";

function GenericBody({ activity }: { activity: IslandActivity }) {
  switch (activity.kind) {
    case "team":
      return (
        <div className="island-card">
          <p className="island-meta">{activity.actorName ? `${activity.actorName} · ${activity.title}` : activity.title}</p>
          {activity.summary ? <p className="island-note">{activity.summary}</p> : null}
          <p className="island-note">团队高优动态只提醒一次，详情请到团队看板查看。</p>
        </div>
      );
    case "model-alert":
      return (
        <div className="island-card">
          <p className="island-note">{activity.message}</p>
          <p className="island-meta">当前模型：{activity.currentModelLabel} · 可在模型页切换后重试。</p>
        </div>
      );
    case "turn-undo":
      return (
        <div className="island-card">
          <p className="island-meta">本轮改动 · {activity.paths.length} 个文件</p>
          <ul className="island-path-list">
            {activity.paths.slice(0, 6).map((path) => (
              <li key={path} className="island-mono">
                {path}
              </li>
            ))}
          </ul>
          {activity.paths.length > 6 ? (
            <p className="island-meta">还有 {activity.paths.length - 6} 个文件</p>
          ) : null}
          <p className="island-note">撤回入口在会话输入框上方的提示条里，岛内将在下一阶段接线。</p>
        </div>
      );
    case "context-warn":
      return (
        <div className="island-card">
          <p className="island-meta tabular-nums">
            已用 {activity.used} / {activity.budget} tokens · {Math.round(activity.ratio * 100)}%
          </p>
          <p className="island-note">
            {activity.level === "full" ? "上下文已接近上限，建议立即压缩。" : "上下文超过 80%，建议压缩后再继续。"}
          </p>
        </div>
      );
    case "job-ready":
      return (
        <div className="island-card">
          <p className="island-meta">共有 {activity.readyCount} 条子代理结论待投递。</p>
          <p className="island-note">回到会话后会把结论按顺序交给你。</p>
        </div>
      );
    case "hitl":
    case "turn-progress":
      return null;
  }
}

export function IslandExpandedView({
  snapshot,
  now,
  panelRef,
  onClose,
  onAction,
}: {
  snapshot: IslandSnapshot;
  now: number;
  panelRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onAction: (action: IslandRemoteAction) => void;
}) {
  const activity = snapshot.primary;
  if (activity === null) return null;

  const text = describeIslandActivity(activity, now);
  const conversationId = islandActivityConversationId(activity);

  let body: ReactNode;
  if (activity.kind === "hitl") {
    body = <HitlIslandCard activity={activity} />;
  } else if (activity.kind === "turn-progress") {
    body = <ProgressIslandCard activity={activity} now={now} />;
  } else {
    body = <GenericBody activity={activity} />;
  }

  return (
    <div
      ref={panelRef}
      className="island island-expanded island-enter"
      role="dialog"
      aria-modal="false"
      aria-label="和鸣灵动岛"
      data-testid="island-expanded"
    >
      <header className="island-head">
        <span className="island-kind">{islandKindLabel(activity)}</span>
        <p className="island-title">{text.label}</p>
        <button type="button" className="island-close" aria-label="收起灵动岛" onClick={onClose}>
          收起
        </button>
      </header>

      <div className="island-body" key={activity.id}>
        {body}
      </div>

      <footer className="island-foot">
        {conversationId !== null ? (
          <button
            type="button"
            className="island-btn island-btn--primary"
            onClick={() => onAction({ type: "nav:open-conversation", conversationId })}
          >
            打开会话
          </button>
        ) : null}
        {activity.kind === "team" ? (
          <button
            type="button"
            className="island-btn island-btn--primary"
            onClick={() => onAction({ type: "nav:open-team", taskId: activity.taskId })}
          >
            去团队看板
          </button>
        ) : null}
        <button type="button" className="island-btn island-btn--ghost" onClick={onClose}>
          {activity.kind === "hitl" ? "稍后处理" : "知道了"}
        </button>
      </footer>
    </div>
  );
}
