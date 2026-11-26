/**
 * 精装双页卷宗：左页工程记录，右页工坊。
 * 不是居中弹窗——两页之间有一道毛边纸缝（书脊），背景柔焦退到后面。
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { PIN_TYPE_LABEL } from "../../lib/v2Contract.js";
import type { BlueprintNodeDTO, WorkItemStatus } from "../../lib/v2Contract.js";
import type { MarginaliaNote } from "../../store/blueprint.js";
import { KIND_LABEL, statusLabel, wiresTouchingNode } from "../../lib/blueprint/derive.js";
import { useBlueprintStore } from "../../store/blueprint.js";
import { useModalA11y } from "../useModalA11y.js";

export interface DiveInDossierProps {
  node: BlueprintNodeDTO;
}

interface VerdictView {
  tone: "ok" | "error";
  text: string;
  unlockedCodes: string[];
}

const EDITABLE_STATUSES: WorkItemStatus[] = [
  "unclaimed",
  "active",
  "handoff_ready",
  "in_review",
  "changes_needed",
  "accepted",
  "blocked",
];

function valueOr(value: string | undefined | null, fallback: string): string {
  return value && value.length > 0 ? value : fallback;
}

function noteState(note: MarginaliaNote): string {
  if (note.resolved) return "已处理";
  if (note.kind === "change_request") return "待改";
  if (note.kind === "approval") return "已认";
  return "悬而未决";
}

export function DiveInDossier({ node }: DiveInDossierProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const [anchor, setAnchor] = useState("意图 Diff");
  const [draft, setDraft] = useState("");
  const [verdict, setVerdict] = useState<VerdictView | null>(null);
  const [title, setTitle] = useState(node.title);
  const [summary, setSummary] = useState(node.summary);
  const [status, setStatus] = useState<string>(node.status ?? "");
  const [ownerId, setOwnerId] = useState(node.ownerId ?? "");
  const [dueLabel, setDueLabel] = useState(node.dueLabel ?? "");
  const [path, setPath] = useState(typeof node.meta?.path === "string" ? node.meta.path : "");
  const [saveState, setSaveState] = useState<"idle" | "saved" | "error">("idle");

  const nodes = useBlueprintStore((state) => state.nodes);
  const wires = useBlueprintStore((state) => state.wires);
  const members = useBlueprintStore((state) => state.members);
  const marginalia = useBlueprintStore((state) => state.marginalia[node.id]);

  const nodeMap = useMemo(() => new Map(nodes.map((entry) => [entry.id, entry])), [nodes]);
  const edges = useMemo(() => wiresTouchingNode(wires, node.id), [wires, node.id]);
  const canSeal = node.kind === "review" || node.status === "in_review" || node.status === "handoff_ready" || node.status === "changes_needed";
  const sealDisabledReason = !canSeal
    ? node.status === "accepted"
      ? "这张卡已经落过印"
      : "这张卡还没到验收"
    : null;

  useModalA11y(panelRef, () => useBlueprintStore.getState().closeDossier(), {
    closeOnEscape: true,
    autoFocus: true,
    blockBackground: true,
  });

  // 新建卡片后立即聚焦标题；从画桌再次打开已有卡片时也同样方便直接改名。
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      titleRef.current?.focus();
      titleRef.current?.select();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [node.id]);

  const saveCard = async () => {
    const nextTitle = title.trim();
    if (!nextTitle) {
      setSaveState("error");
      return;
    }
    const owner = members.find((member) => member.userId === ownerId);
    const saved = await useBlueprintStore.getState().updateNode(node.id, {
      title: nextTitle,
      summary: summary.trim(),
      ownerId: ownerId || null,
      ownerName: owner?.displayName ?? "待认领",
      ...(status ? { status: status as WorkItemStatus } : {}),
      dueLabel: dueLabel.trim(),
      meta: { ...(node.meta ?? {}), path: path.trim() },
    });
    setSaveState(saved ? "saved" : "error");
  };

  const edgeText = (wireId: string): string => {
    const wire = edges.find((entry) => entry.id === wireId);
    if (!wire) return "";
    const outgoing = wire.fromNode === node.id;
    const other = nodeMap.get(outgoing ? wire.toNode : wire.fromNode);
    const label = PIN_TYPE_LABEL[wire.type];
    return `${outgoing ? "去向" : "来自"} ${other?.title ?? "已删掉的卡"} · ${label}`;
  };

  const submitNote = () => {
    const body = draft.trim();
    if (!body) return;
    useBlueprintStore.getState().addMarginalia(node.id, body, "note", anchor);
    setDraft("");
  };

  const seal = async () => {
    const result = await useBlueprintStore.getState().reviewNode(node.id, "accept");
    if (result.ok) {
      const codes = result.unlockedNodeIds
        .map((id) => nodeMap.get(id)?.code)
        .filter((code): code is string => Boolean(code));
      setVerdict({ tone: "ok", text: "已落印，下游解锁", unlockedCodes: codes });
    } else {
      setVerdict({ tone: "error", text: result.message, unlockedCodes: [] });
    }
  };

  const reject = async () => {
    const result = await useBlueprintStore.getState().reviewNode(node.id, "reject");
    if (result.ok) {
      setVerdict({ tone: "error", text: "已打回修订，等它改完再来", unlockedCodes: [] });
    } else {
      setVerdict({ tone: "error", text: result.message, unlockedCodes: [] });
    }
  };

  const noteList = marginalia ?? [];
  const lastNote = typeof node.meta?.lastNote === "string" ? node.meta.lastNote : "";
  const diffSummary = typeof node.meta?.diffSummary === "string" ? node.meta.diffSummary : "";
  const proofSummary = typeof node.meta?.proofSummary === "string" ? node.meta.proofSummary : "";

  return (
    <div className="bp-dossier-backdrop">
      <div
        ref={panelRef}
        className="bp-dossier"
        data-testid="dossier"
        role="dialog"
        aria-modal="true"
        aria-label={`${node.code} ${node.title} 的工坊卷宗`}
      >
        <button
          type="button"
          className="bp-dossier-close"
          aria-label="收起卷宗回到画桌"
          onClick={() => useBlueprintStore.getState().closeDossier()}
        >
          收起
        </button>

        {/* 左页：工程记录 */}
        <section className="bp-dossier-page bp-dossier-page--left" aria-label="工程记录">
          <p className="bp-dossier-eyebrow">工程记录</p>
          <p className="bp-dossier-code">
            {node.code} · {KIND_LABEL[node.kind]}
          </p>

          <form
            className="bp-dossier-editor"
            data-testid="dossier-editor"
            onSubmit={(event) => {
              event.preventDefault();
              void saveCard();
            }}
          >
            <label className="bp-field bp-field--wide">
              <span>标题</span>
              <input
                ref={titleRef}
                value={title}
                maxLength={120}
                onChange={(event) => {
                  setTitle(event.target.value);
                  setSaveState("idle");
                }}
              />
            </label>
            <label className="bp-field bp-field--wide">
              <span>摘要</span>
              <textarea
                value={summary}
                maxLength={120}
                rows={3}
                onChange={(event) => {
                  setSummary(event.target.value);
                  setSaveState("idle");
                }}
              />
            </label>
            <label className="bp-field">
              <span>状态</span>
              <select value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="">无状态</option>
                {EDITABLE_STATUSES.map((item) => (
                  <option key={item} value={item}>
                    {statusLabel(item)}
                  </option>
                ))}
              </select>
            </label>
            <label className="bp-field">
              <span>负责人</span>
              <select value={ownerId} onChange={(event) => setOwnerId(event.target.value)}>
                <option value="">待认领</option>
                {members.map((member) => (
                  <option key={member.userId} value={member.userId}>
                    {member.displayName}
                  </option>
                ))}
              </select>
            </label>
            <label className="bp-field">
              <span>截止</span>
              <input value={dueLabel} maxLength={40} onChange={(event) => setDueLabel(event.target.value)} />
            </label>
            <label className="bp-field">
              <span>路径 / 代码位置</span>
              <input value={path} onChange={(event) => setPath(event.target.value)} />
            </label>
            <div className="bp-dossier-save-row">
              <button type="submit" className="bp-dossier-save" disabled={title.trim().length === 0}>
                保存
              </button>
              <span className="bp-dossier-save-state" role="status">
                {saveState === "saved" ? "已保存" : saveState === "error" ? "保存失败" : ""}
              </span>
            </div>
          </form>

          <p className="bp-dossier-record-foot">
            {valueOr(node.ownerName, "待认领")}
            {node.nudgeCount && node.nudgeCount > 0 ? ` · 已催 ${node.nudgeCount} 次` : ""}
          </p>

          <div className="bp-dossier-section">
            <h3 className="bp-dossier-section-title">上下游连线</h3>
            {edges.length === 0 ? (
              <p className="bp-empty-line">暂无</p>
            ) : (
              <ul className="bp-wire-list">
                {edges.map((wire) => (
                  <li key={wire.id} className={`bp-wire-entry bp-wire-entry--${wire.type}`}>
                    {edgeText(wire.id)}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bp-dossier-section">
            <h3 className="bp-dossier-section-title">最近动态</h3>
            <p className={lastNote ? "bp-dossier-note" : "bp-empty-line"}>
              {valueOr(lastNote, "暂无")}
            </p>
          </div>
        </section>

        {/* 右页：工坊 */}
        <section className="bp-dossier-page bp-dossier-page--right" aria-label="工坊">
          <p className="bp-dossier-eyebrow">工坊</p>

          <div
            className={`bp-block${anchor === "意图 Diff" ? " is-anchored" : ""}`}
            data-block="意图 Diff"
            onPointerDown={() => setAnchor("意图 Diff")}
          >
            <div className="bp-block-head">
              <h3 className="bp-block-title">意图 Diff</h3>

            </div>
            {diffSummary ? (
              <pre className="bp-block-mono">{diffSummary}</pre>
            ) : (
              <p className="bp-empty-line">暂无</p>
            )}
          </div>

          <div
            className={`bp-block${anchor === "实测凭证" ? " is-anchored" : ""}`}
            data-block="实测凭证"
            onPointerDown={() => setAnchor("实测凭证")}
          >
            <div className="bp-block-head">
              <h3 className="bp-block-title">实测凭证</h3>

            </div>
            {proofSummary ? (
              <pre className="bp-block-mono">{proofSummary}</pre>
            ) : (
              <p className="bp-empty-line">暂无</p>
            )}
          </div>

          <div className="bp-dossier-section" data-block="页边批注">
            <div className="bp-block-head">
              <h3 className="bp-dossier-section-title">页边批注</h3>

            </div>
            {noteList.length === 0 ? (
              <p className="bp-empty-line">暂无</p>
            ) : (
              <ul className="bp-note-list">
                {noteList.map((note) => (
                  <li key={note.id} className={`bp-note${note.resolved ? " bp-note--resolved" : ""}`}>
                    <div className="bp-note-head">
                      <span className="bp-note-author">{note.author}</span>
                      <span className="bp-note-state">{noteState(note)}</span>
                      <span className="bp-note-anchor">{note.anchor}</span>
                    </div>
                    <p className="bp-note-body">{note.body}</p>
                    {note.resolved ? null : (
                      <button
                        type="button"
                        className="bp-note-resolve"
                        aria-label={`把 ${note.author} 的批注标为已处理`}
                        onClick={() => useBlueprintStore.getState().resolveMarginalia(node.id, note.id)}
                      >
                        标为已处理
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="bp-note-form">
              <input
                className="bp-note-input"
                type="text"
                value={draft}
                placeholder="在页边留一句话…"
                aria-label="在页边留一句话"
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    submitNote();
                  }
                }}
              />
              <button type="button" className="bp-note-submit" onClick={submitNote} disabled={draft.trim().length === 0}>
                落笔
              </button>
            </div>
          </div>

          <div className="bp-dossier-foot">
            <button
              type="button"
              className="bp-seal"
              data-testid="dossier-seal"
              disabled={!canSeal}
              aria-label={`落印验收：${node.title}`}
              title={sealDisabledReason ?? "落印验收"}
              onClick={() => void seal()}
            >
              落印验收
            </button>
            <button
              type="button"
              className="bp-reject"
              data-testid="dossier-reject"
              disabled={!canSeal}
              aria-label={`打回修订：${node.title}`}
              onClick={() => void reject()}
            >
              打回修订
            </button>
            {sealDisabledReason ? (
              <p className="bp-dossier-hint">{sealDisabledReason}</p>
            ) : null}
            {verdict ? (
              <div className={`bp-dossier-verdict${verdict.tone === "error" ? " bp-dossier-verdict--cinnabar" : ""}`} role="status">
                <p className="bp-dossier-verdict-line">{verdict.text}</p>
                {verdict.unlockedCodes.length > 0 ? (
                  <p className="bp-dossier-unlocked">下游解锁：{verdict.unlockedCodes.join("、")}</p>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
