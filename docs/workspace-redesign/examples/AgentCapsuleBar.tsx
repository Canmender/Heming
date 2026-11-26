/**
 * 底部正中内置智能体四态胶囊长条（参考实现）。
 *
 * 落地目标：`packages/web/src/components/capsule/AgentCapsuleBar.tsx`
 * 配合样式：`v2-capsule-and-switcher.css`
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  useAgentCapsuleStore,
  useWorkspaceStore,
  type CapsuleReceiptItem,
} from "./space-board.store.js";
import "./v2-capsule-and-switcher.css";

export interface AgentCapsuleBarProps {
  /** 画桌当前选中的卡片（未通过拖卡投喂显式锁定时自动吸附）。 */
  selectedNode?: { id: string; code: string; title: string } | null;
  onClearSelection?: () => void;
  onFocusNode?: (nodeId: string) => void;
  onQuickCreateNode?: (title: string, upstreamNodeId?: string) => Promise<CapsuleReceiptItem | null>;
  onAutoLayout?: () => Promise<string | null>;
  onUndoSnapshot?: (undoToken: string) => Promise<void>;
  /** 对接真实 Agent 流式通道（`useChatStore` / `agent-core`）。 */
  onSendToAgent?: (payload: {
    prompt: string;
    spaceId: string | null;
    boardId: string | null;
    contextNodeId: string | null;
    signal: AbortSignal;
  }) => Promise<{
    reply: string;
    receipts?: CapsuleReceiptItem[];
    undoToken?: string;
  }>;
}

const SLASH_COMMANDS = [
  { cmd: "/建卡", fillOnly: true, desc: "在当前画桌直接落新卡" },
  { cmd: "/拆解", fillOnly: false, desc: "将选中卡片拆为子卡并自动布线" },
  { cmd: "/整理", fillOnly: false, desc: "按上下游依赖重新排布画桌" },
  { cmd: "/体检", fillOnly: false, desc: "扫描孤立卡片、阻塞与撞车风险" },
  { cmd: "/切板", fillOnly: false, desc: "打开全部空间与看板全景" },
] as const;

export function AgentCapsuleBar({
  selectedNode = null,
  onClearSelection,
  onFocusNode,
  onQuickCreateNode,
  onAutoLayout,
  onUndoSnapshot,
  onSendToAgent,
}: AgentCapsuleBarProps) {
  const {
    sheetOpen,
    working,
    workingStep,
    pinnedNodeId,
    dropHoverNodeId,
    messages,
    toast,
    setSheetOpen,
    setWorking,
    setPinnedNodeId,
    pushMessage,
    patchMessage,
    clearMessages,
    showToast,
  } = useAgentCapsuleStore();

  const activeSpaceId = useWorkspaceStore((s) => s.activeSpaceId);
  const activeBoardId = useWorkspaceStore((s) => s.activeBoardId);
  const setExposeOpen = useWorkspaceStore((s) => s.setExposeOpen);

  const [input, setInput] = useState("");
  const [focused, setFocused] = useState(false);
  const [slashIndex, setSlashIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const activeContextCode = useMemo(() => {
    if (pinnedNodeId) return pinnedNodeId;
    return selectedNode?.code ?? null;
  }, [pinnedNodeId, selectedNode]);

  const activeContextId = pinnedNodeId ?? selectedNode?.id ?? null;

  const filteredSlash = useMemo(() => {
    if (!input.startsWith("/")) return [];
    const q = input.trim();
    return SLASH_COMMANDS.filter((c) => c.cmd.includes(q) || c.desc.includes(q));
  }, [input]);

  const slashOpen = focused && filteredSlash.length > 0;
  const isWorkingMini = working && !sheetOpen;

  // 全局快捷键：Ctrl/Cmd + J 唤起或收起；Esc 优先折叠上方舱门（后台任务不中断）
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        if (document.activeElement === inputRef.current && sheetOpen) {
          setSheetOpen(false);
          inputRef.current?.blur();
        } else {
          if (working) setSheetOpen(true);
          inputRef.current?.focus();
        }
        return;
      }
      if (e.key === "Escape" && (sheetOpen || focused)) {
        setSheetOpen(false);
        setFocused(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [focused, sheetOpen, working, setSheetOpen]);

  // 自动滚动回执区到底部
  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages, sheetOpen]);

  const stopWorking = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setWorking(false);
    showToast({ text: "已中止本次执行" });
  }, [setWorking, showToast]);

  const submit = useCallback(
    async (overrideText?: string) => {
      const raw = (overrideText ?? input).trim();
      if (!raw || working) return;

      setInput("");

      // 确定性 UI 路由：/切板
      if (raw === "/切板") {
        setSheetOpen(false);
        setExposeOpen(true);
        return;
      }

      const userMsgId = `u-${Date.now()}`;
      pushMessage({
        id: userMsgId,
        role: "user",
        content: raw,
        contextCode: activeContextCode ?? undefined,
      });
      setSheetOpen(true);

      // 确定性直连画桌：/建卡
      if (raw.startsWith("/建卡") && onQuickCreateNode) {
        const title = raw.replace(/^\/建卡\s*/, "").trim() || "新任务卡片";
        const receipt = await onQuickCreateNode(title, activeContextId ?? undefined);
        pushMessage({
          id: `a-${Date.now()}`,
          role: "assistant",
          content: receipt ? "已在画桌落卡：" : "建卡失败，请检查网络连接。",
          receipts: receipt ? [receipt] : undefined,
        });
        return;
      }

      // 确定性直连画桌：/整理
      if (raw === "/整理" && onAutoLayout) {
        const undoToken = await onAutoLayout();
        pushMessage({
          id: `a-${Date.now()}`,
          role: "assistant",
          content: "已按上下游依赖重新排布当前画桌。",
          undoToken: undoToken ?? undefined,
        });
        return;
      }

      // 智能体流式推理与工具执行
      const stepLabel = raw.startsWith("/拆解")
        ? `正在拆解 ${activeContextCode ?? "任务"} 并布线…`
        : raw.startsWith("/体检")
          ? "正在扫描当前看板阻塞与连线…"
          : "和鸣正在执行…";

      const assistantId = `a-${Date.now()}`;
      pushMessage({ id: assistantId, role: "assistant", content: stepLabel });
      setWorking(true, stepLabel);

      const ctrl = new AbortController();
      abortRef.current = ctrl;

      try {
        const result = onSendToAgent
          ? await onSendToAgent({
              prompt: raw,
              spaceId: activeSpaceId,
              boardId: activeBoardId,
              contextNodeId: activeContextId,
              signal: ctrl.signal,
            })
          : { reply: "已收到指令（接入 onSendToAgent 后将直连云端与画桌工具）。" };

        if (ctrl.signal.aborted) return;
        patchMessage(assistantId, {
          content: result.reply,
          receipts: result.receipts,
          undoToken: result.undoToken,
        });

        // 若用户在执行期间已按 Esc 折叠，弹出 1 行非打扰回执气泡
        if (!useAgentCapsuleStore.getState().sheetOpen) {
          showToast({
            text: result.receipts?.length
              ? `已完成 ${result.receipts.length} 项画桌操作`
              : "和鸣已回复",
            actionLabel: "查看",
            onAction: () => setSheetOpen(true),
          });
        }
      } catch (err) {
        if (!ctrl.signal.aborted) {
          patchMessage(assistantId, {
            content: err instanceof Error ? err.message : "执行中断，请稍后重试。",
          });
        }
      } finally {
        abortRef.current = null;
        setWorking(false);
      }
    },
    [
      activeBoardId,
      activeContextCode,
      activeContextId,
      activeSpaceId,
      input,
      onAutoLayout,
      onQuickCreateNode,
      onSendToAgent,
      patchMessage,
      pushMessage,
      setExposeOpen,
      setSheetOpen,
      setWorking,
      showToast,
      working,
    ],
  );

  const capsuleClasses = [
    "v2-capsule",
    (focused || sheetOpen) && !isWorkingMini ? "v2-capsule--wide" : "",
    working ? "v2-capsule--working" : "",
    isWorkingMini ? "v2-capsule--working-mini" : "",
    dropHoverNodeId ? "v2-capsule--drop-target" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section className="v2-agent-dock" aria-label="内置智能体快捷胶囊">
      {/* 向上生长对话与执行回执舱 */}
      {sheetOpen && (
        <div className="v2-agent-sheet" role="dialog" aria-label="和鸣智能体执行舱">
          <div className="v2-agent-sheet-head">
            <span>和鸣智能体</span>
            <div style={{ display: "flex", gap: 6 }}>
              <button type="button" className="v2-pill-btn" onClick={clearMessages}>
                清空
              </button>
              <button
                type="button"
                className="v2-pill-btn"
                onClick={() => setSheetOpen(false)}
              >
                收起 Esc
              </button>
            </div>
          </div>

          <div className="v2-agent-sheet-body" ref={bodyRef}>
            {messages.map((m) => (
              <div key={m.id} style={{ alignSelf: m.role === "user" ? "flex-end" : "stretch" }}>
                <div>
                  {m.contextCode && (
                    <span className="v2-ctx-chip" style={{ marginRight: 6 }}>
                      #{m.contextCode}
                    </span>
                  )}
                  <span>{m.content}</span>
                </div>

                {m.receipts && m.receipts.length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 6 }}>
                    {m.receipts.map((r) => (
                      <div
                        key={r.nodeId}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "6px 10px",
                          borderRadius: 10,
                          border: "1px solid var(--v2-line)",
                          background: "var(--v2-ground)",
                        }}
                      >
                        <span>
                          <strong style={{ color: "var(--v2-cinnabar)", marginRight: 6 }}>
                            #{r.code}
                          </strong>
                          {r.title}
                        </span>
                        {onFocusNode && (
                          <button
                            type="button"
                            className="v2-pill-btn"
                            onClick={() => onFocusNode(r.nodeId)}
                          >
                            定位
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {m.undoToken && onUndoSnapshot && (
                  <button
                    type="button"
                    className="v2-pill-btn"
                    disabled={m.undone}
                    style={{ marginTop: 6 }}
                    onClick={async () => {
                      await onUndoSnapshot(m.undoToken!);
                      patchMessage(m.id, { undone: true });
                    }}
                  >
                    {m.undone ? "已撤销" : "撤销画桌变更"}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 斜杠指令浮层 */}
      {slashOpen && (
        <div className="v2-slash-pop" role="listbox" aria-label="快捷指令">
          {filteredSlash.map((item, idx) => (
            <button
              key={item.cmd}
              type="button"
              role="option"
              aria-selected={idx === slashIndex}
              className={`v2-slash-item ${idx === slashIndex ? "v2-slash-item--active" : ""}`}
              onMouseDown={(e) => {
                e.preventDefault();
                if (item.fillOnly) {
                  setInput(`${item.cmd} `);
                } else {
                  void submit(item.cmd);
                }
              }}
            >
              <span className="v2-slash-cmd">{item.cmd}</span>
              <span style={{ color: "var(--v2-ink-soft)" }}>{item.desc}</span>
            </button>
          ))}
        </div>
      )}

      {/* 折叠态完成回执单行气泡 */}
      {toast && !sheetOpen && (
        <div
          className="v2-pill-btn"
          style={{ marginBottom: 8, pointerEvents: "auto" }}
          role="status"
        >
          <span>{toast.text}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              className="v2-pill-btn v2-pill-btn--cinnabar"
              onClick={() => {
                showToast(null);
                toast.onAction?.();
              }}
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}

      {/* 底部胶囊本体（标注 data-agent-capsule-dropzone 供画桌拖卡磁吸） */}
      <div className={capsuleClasses} data-agent-capsule-dropzone="true">
        <button
          type="button"
          className="v2-capsule-seal"
          aria-label="展开或收起智能体"
          onClick={() => {
            if (messages.length > 0 || working) setSheetOpen(!sheetOpen);
            else inputRef.current?.focus();
          }}
        >
          <span className="v2-capsule-seal-core" />
        </button>

        {isWorkingMini ? (
          <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <span style={{ fontSize: "var(--v2-text-small)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {workingStep || "正在处理…"}
            </span>
            <div style={{ display: "flex", gap: 4 }}>
              <button type="button" className="v2-pill-btn" onClick={() => setSheetOpen(true)}>
                查看
              </button>
              <button type="button" className="v2-pill-btn" onClick={stopWorking} aria-label="停止">
                ■
              </button>
            </div>
          </div>
        ) : (
          <>
            {activeContextCode && (
              <span className="v2-ctx-chip">
                <span>#{activeContextCode}</span>
                <button
                  type="button"
                  aria-label="解除卡片上下文"
                  style={{ border: "none", background: "transparent", color: "inherit", cursor: "pointer" }}
                  onClick={() => {
                    setPinnedNodeId(null);
                    onClearSelection?.();
                  }}
                >
                  ×
                </button>
              </span>
            )}

            <input
              ref={inputRef}
              className="v2-capsule-input"
              type="text"
              value={input}
              placeholder={
                dropHoverNodeId
                  ? `松手绑定 #${dropHoverNodeId} 并向和鸣发令…`
                  : "向和鸣发令、建卡，或键入 / …"
              }
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChange={(e) => {
                setInput(e.target.value);
                setSlashIndex(0);
              }}
              onKeyDown={(e) => {
                if (slashOpen) {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSlashIndex((i) => (i + 1) % filteredSlash.length);
                    return;
                  }
                  if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSlashIndex((i) => (i - 1 + filteredSlash.length) % filteredSlash.length);
                    return;
                  }
                  if (e.key === "Enter") {
                    e.preventDefault();
                    const picked = filteredSlash[slashIndex];
                    if (picked) {
                      if (picked.fillOnly) setInput(`${picked.cmd} `);
                      else void submit(picked.cmd);
                    }
                    return;
                  }
                }
                if (e.key === "Enter") {
                  e.preventDefault();
                  void submit();
                } else if (e.key === "ArrowUp" && !input && messages.length > 0) {
                  e.preventDefault();
                  setSheetOpen(true);
                }
              }}
            />

            {input.trim() ? (
              <button
                type="button"
                className="v2-capsule-send"
                aria-label="发送"
                onClick={() => void submit()}
              >
                ↵
              </button>
            ) : (
              <button
                type="button"
                className="v2-pill-btn v2-pill-btn--icon"
                aria-label="快捷指令"
                onClick={() => {
                  inputRef.current?.focus();
                  setInput("/");
                }}
              >
                /
              </button>
            )}
          </>
        )}
      </div>
    </section>
  );
}
