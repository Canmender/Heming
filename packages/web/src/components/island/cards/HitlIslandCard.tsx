/**
 * Expanded 卡片的 HITL 待审批视图（P0 只读版）。
 *
 * 安全红线（文档 §4.4 场景二）：岛内审批的默认态永远是「不勾选、聚焦拒绝」。
 * P0 阶段先把「谁在请求什么」讲清楚，并明确引导回会话弹窗处理；
 * 真正的逐项裁决卡在 P1 接入 `useHitlStore.decide` 后再开放，
 * 避免在没有完整焦点与二次确认的情况下先做出一个「一键全部允许」。
 */
import type { ChangePreview } from "../../../lib/hitl/preview.js";
import type { IslandHitlActivity } from "../../../lib/island/types.js";

const RISK_LABEL: Record<string, string> = {
  read: "读取",
  write: "写入",
  danger: "危险",
};

function previewOf(activity: IslandHitlActivity): ChangePreview | null {
  for (const call of activity.calls) {
    const preview = activity.previews[call.id];
    if (preview && preview.lines.length > 0) return preview;
  }
  return null;
}

function lineSign(kind: "add" | "del" | "ctx"): string {
  if (kind === "add") return "+";
  if (kind === "del") return "-";
  return " ";
}

export function HitlIslandCard({ activity }: { activity: IslandHitlActivity }) {
  const preview = previewOf(activity);
  const visibleCalls = activity.calls.slice(0, 4);
  const hiddenCount = activity.calls.length - visibleCalls.length;

  return (
    <div className="island-card">
      <p className="island-meta">
        来自会话「{activity.conversationLabel}」 · 智能体「{activity.agentName}」
      </p>
      <ul className="island-call-list">
        {visibleCalls.map((call) => (
          <li key={call.id} className="island-call">
            <span className={`island-risk island-risk--${call.risk}`}>
              {RISK_LABEL[call.risk] ?? "操作"}
            </span>
            <span className="island-call-name">
              {call.displayName || call.name}
              {call.summary ? <span className="island-call-summary">{call.summary}</span> : null}
            </span>
          </li>
        ))}
      </ul>
      {hiddenCount > 0 ? <p className="island-meta">还有 {hiddenCount} 项待确认操作</p> : null}
      {preview ? (
        <div className="island-diff" aria-label={`文件改动预览 ${preview.path ?? ""}`}>
          {preview.path ? <p className="island-diff-path island-mono">{preview.path}</p> : null}
          {preview.lines.slice(0, 8).map((line, index) => (
            <span
              key={`${index}-${line.kind}`}
              className={`island-diff-line island-diff-${line.kind} island-mono`}
            >
              {lineSign(line.kind)}
              {line.text}
            </span>
          ))}
          {preview.truncated || preview.lines.length > 8 ? (
            <p className="island-meta">预览已截断，完整 diff 请到会话中查看</p>
          ) : null}
        </div>
      ) : null}
      <p className="island-note">
        为安全起见，请在会话弹窗中逐项确认。岛内快捷审批将随 P1 开放，默认仍不预选任何允许项。
      </p>
    </div>
  );
}
