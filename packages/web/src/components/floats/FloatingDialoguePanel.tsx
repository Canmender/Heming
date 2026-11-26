/**
 * 左侧「和鸣」对话悬浮板：绑住画桌上选中的那张卡，用本地句式解析把话落成 store 动作。
 *
 * 这里没有后端、没有模型调用：输入 → `parseIntent`（纯函数）→ `runDialogueIntent`（只调
 * store 的已有动作）→ 把真实结果作为一条 heming 消息说回来。认不出的句子如实说认不出。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactElement } from "react";
import { FLOAT_INTENT_UNKNOWN, parseIntent } from "../../lib/floats/intents.js";
import { useBlueprintStore } from "../../store/blueprint.js";
import { runDialogueIntent } from "./runDialogueIntent.js";
import { useFloatDrag } from "./useFloatDrag.js";
import "../../styles/v2-floats.css";

const PANEL_LEFT = 18;
const PANEL_TOP = "50%";

const UNKNOWN_REPLY = `${FLOAT_INTENT_UNKNOWN}、把 #W-01 连到 #R-01，或者说「全队诊断」。`;

interface DialogueMessage {
  id: string;
  role: "me" | "heming";
  text: string;
}

let messageSeq = 0;
function nextMessageId(): string {
  messageSeq += 1;
  return `fl-msg-${messageSeq}`;
}

const INITIAL_MESSAGES: readonly DialogueMessage[] = [
  {
    id: "fl-msg-0",
    role: "heming",
    text: "我能替你改这张桌：建卡、连线、分列、催办、落印，一句话的事。先点一张卡，我就跟着它说。",
  },
];

export function DialogueOrb(): ReactElement {
  const nodes = useBlueprintStore((state) => state.nodes);
  const setDialogueExpanded = useBlueprintStore((state) => state.setDialogueExpanded);
  const reviewCount = useMemo(
    () => nodes.filter((node) => node.status === "in_review").length,
    [nodes],
  );
  const label =
    reviewCount > 0 ? `展开和鸣对话，有 ${reviewCount} 张等验收` : "展开和鸣对话";

  return (
    <button
      type="button"
      className="fl-orb fl-orb-dialogue"
      data-testid="dialogue-orb"
      aria-label={label}
      aria-expanded={false}
      onClick={() => setDialogueExpanded(true)}
    >
      <span className="fl-orb-seal">和鸣</span>
      {reviewCount > 0 ? (
        <span className="fl-orb-count" aria-hidden="true">
          {reviewCount > 99 ? "99+" : reviewCount}
        </span>
      ) : null}
    </button>
  );
}

export function FloatingDialoguePanel(): ReactElement {
  const nodes = useBlueprintStore((state) => state.nodes);
  const teamName = useBlueprintStore((state) => state.teamName);
  const selectedNodeId = useBlueprintStore((state) => state.selectedNodeId);
  const dialogueExpanded = useBlueprintStore((state) => state.dialogueExpanded);
  const dialogueOffset = useBlueprintStore((state) => state.dialogueOffset);
  const select = useBlueprintStore((state) => state.select);
  const setDialogueExpanded = useBlueprintStore((state) => state.setDialogueExpanded);
  const openOverlay = useBlueprintStore((state) => state.openOverlay);

  const { panelRef, handleProps, dragging } = useFloatDrag("dialogue");
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const [messages, setMessages] = useState<DialogueMessage[]>(() => [...INITIAL_MESSAGES]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const selectedNode = useMemo(
    () => (selectedNodeId ? (nodes.find((node) => node.id === selectedNodeId) ?? null) : null),
    [nodes, selectedNodeId],
  );

  useEffect(() => {
    const body = bodyRef.current;
    if (body) body.scrollTop = body.scrollHeight;
  }, [messages.length]);

  const send = useCallback(async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setDraft("");
    setMessages((prev) => [...prev, { id: nextMessageId(), role: "me", text }]);
    setSending(true);
    try {
      const intent = parseIntent(text);
      const reply = intent ? await runDialogueIntent(intent) : UNKNOWN_REPLY;
      setMessages((prev) => [...prev, { id: nextMessageId(), role: "heming", text: reply }]);
    } catch (error) {
      const detail = error instanceof Error && error.message ? error.message : "桌上没接住";
      setMessages((prev) => [
        ...prev,
        { id: nextMessageId(), role: "heming", text: `这一步没做成：${detail}。` },
      ]);
    } finally {
      setSending(false);
    }
  }, [draft, sending]);

  if (!dialogueExpanded) return <DialogueOrb />;

  return (
    <div
      ref={panelRef}
      className="fl-panel fl-dialogue"
      data-testid="floating-dialogue"
      data-dragging={dragging ? "true" : undefined}
      data-offset={`${dialogueOffset.x},${dialogueOffset.y}`}
      style={{
        left: PANEL_LEFT,
        top: PANEL_TOP,
        transform: `translateY(-50%) translate(${dialogueOffset.x}px, ${dialogueOffset.y}px)`,
      }}
      role="region"
      aria-label="和鸣对话"
    >
      <div className="fl-head" data-testid="dialogue-drag" {...handleProps} title="按住拖动对话板">
        <h2 className="fl-head-title">和鸣</h2>
        <span className="fl-head-sub">{teamName || "本机草图"} · 桌边对话</span>
        <button
          type="button"
          className="fl-head-open"
          data-testid="dialogue-open-conversation"
          aria-label="展开完整会话"
          onClick={() => openOverlay("conversation")}
        >
          展开会话
        </button>
        <button
          type="button"
          className="fl-head-collapse"
          aria-label="收起和鸣对话"
          aria-expanded={true}
          onClick={() => setDialogueExpanded(false)}
        >
          收起
        </button>
      </div>

      <div className="fl-bound" data-testid="dialogue-bound">
        {selectedNode ? (
          <>
            <span className="fl-bound-card" data-testid="dialogue-bound-card">
              <code className="fl-code">{selectedNode.code}</code>
              <span className="fl-bound-sep"> · </span>
              {selectedNode.title}
            </span>
            <button
              type="button"
              className="fl-chip"
              aria-label="解除绑定"
              onClick={() => select(null)}
            >
              解除绑定
            </button>
          </>
        ) : (
          <span className="fl-bound-empty">先点一张卡，我就跟着它说</span>
        )}
      </div>

      <div
        ref={bodyRef}
        className="fl-dialogue-body"
        role="log"
        aria-label="和鸣对话记录"
        aria-live="polite"
      >
        {messages.map((message) => (
          <p key={message.id} className="fl-msg" data-role={message.role}>
            {message.text}
          </p>
        ))}
      </div>

      <form
        className="fl-dialogue-input"
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        <input
          className="fl-input"
          type="text"
          value={draft}
          aria-label="给和鸣说一句话"
          placeholder="建一张工作卡 会话续期"
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit" className="fl-button fl-send" disabled={sending} aria-label="发送">
          发送
        </button>
      </form>
    </div>
  );
}
