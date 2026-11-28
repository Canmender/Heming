/**
 * 极简万能卡片：
 * - 1 种通用形态：左上完成勾选圆圈 + 行内可编辑标题 + 悬停才出现的传递 / 删除按钮；
 * - 零占位：未贴成员/AI 印章时完全不渲染底部占位栏；
 * - 悬停四边居中出 4 个极简圆点（top/right/bottom/left），从任意圆点拖出即可连线。
 */
import { memo, useEffect, useMemo, useRef, useState } from "react";
import type {
  DragEvent as ReactDragEvent,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from "react";
import { PIN_SLOTS, type BlueprintNodeDTO, type BlueprintWireDTO } from "../../lib/v2Contract.js";
import { KIND_LABEL } from "../../lib/blueprint/derive.js";
import {
  getStickyCardColor,
  isStickyCard,
  parseStickyNotes,
  serializeStickyNotes,
  STICKY_COLORS,
  type StickyColor,
  type StickyNote,
} from "../../lib/blueprint/stickyNotes.js";
import { useBlueprintStore } from "../../store/blueprint.js";
import { cardHeight, CARD_W, type EdgeSide } from "./geometry.js";

export interface BlueprintStamp {
  id: string;
  name: string;
  kind: "human" | "ai";
  avatarText: string;
}

export const STAMP_DRAG_MIME = "application/x-heming-stamp";

function ArrowUpRightIcon() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 11 11 5M6 5h5v5" />
    </svg>
  );
}

export interface BlueprintNodeCardProps {
  node: BlueprintNodeDTO;
  selected: boolean;
  dragging?: boolean;
  autoEditTitle?: boolean;
  onFinishAutoEdit?: () => void;
  lit: boolean;
  dimmed: boolean;
  conflicted: boolean;
  connectedPins: ReadonlySet<string>;
  collisionWires: readonly BlueprintWireDTO[];
  collaborator?: { displayName: string; mode: "browse" | "drag" | "wire" } | null;
  isWireSource?: boolean;
  wireTargetSide?: EdgeSide | null;
  stickyDockHover?: boolean;
  onPeelSticky?: (node: BlueprintNodeDTO, note: StickyNote) => void;
  onCardPointerDown: (event: ReactPointerEvent<HTMLElement>, nodeId: string) => void;
  onCardContextMenu: (event: ReactMouseEvent<HTMLElement>, nodeId: string) => void;
}

function classNames(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

export const BlueprintNodeCard = memo(function BlueprintNodeCard({
  node,
  selected,
  dragging = false,
  autoEditTitle = false,
  onFinishAutoEdit,
  lit,
  dimmed,
  conflicted,
  collaborator = null,
  isWireSource = false,
  wireTargetSide = null,
  stickyDockHover = false,
  onPeelSticky,
  onCardPointerDown,
  onCardContextMenu,
}: BlueprintNodeCardProps) {
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(node.title);
  const [stickyDraft, setStickyDraft] = useState(() => node.summary || (node.title === "便签" ? "" : node.title));
  const [stampHover, setStampHover] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const stickyInputRef = useRef<HTMLTextAreaElement | null>(null);
  const stickyCard = isStickyCard(node);
  const stickyColor = getStickyCardColor(node);

  useEffect(() => {
    if (!stickyCard) return;
    setStickyDraft(node.summary || (node.title === "便签" ? "" : node.title));
  }, [node.summary, node.title, stickyCard]);

  useEffect(() => {
    if (!autoEditTitle) return;
    if (stickyCard) {
      const frame = window.requestAnimationFrame(() => {
        stickyInputRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(frame);
    }
    setTitleDraft(node.title);
    setEditingTitle(true);
  }, [autoEditTitle, node.title, stickyCard]);

  useEffect(() => {
    if (!editingTitle) return;
    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [editingTitle]);

  const stamps: BlueprintStamp[] = useMemo(() => {
    const raw = node.meta?.stampsJson;
    if (typeof raw !== "string" || !raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((item): item is BlueprintStamp => Boolean(item && typeof item.id === "string"))
        : [];
    } catch {
      return [];
    }
  }, [node.meta?.stampsJson]);

  const isDone = node.status === "accepted";

  const commitTitleEdit = async () => {
    setEditingTitle(false);
    onFinishAutoEdit?.();
    const trimmed = titleDraft.trim();
    if (!trimmed || trimmed === node.title) {
      setTitleDraft(node.title);
      return;
    }
    await useBlueprintStore.getState().updateNode(node.id, { title: trimmed });
  };

  const handleToggleDone = async (event: ReactMouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    await useBlueprintStore.getState().updateNode(node.id, { status: isDone ? "active" : "accepted" });
  };

  const handleStampDrop = async (event: ReactDragEvent<HTMLElement>) => {
    const raw = event.dataTransfer?.getData(STAMP_DRAG_MIME);
    if (!raw) return;
    event.preventDefault();
    event.stopPropagation();
    setStampHover(false);
    try {
      const stamp = JSON.parse(raw) as BlueprintStamp;
      if (!stamp?.id || !stamp?.name) return;
      if (stamps.some((item) => item.id === stamp.id)) return;
      const nextMeta = { ...(node.meta ?? {}), stampsJson: JSON.stringify([...stamps, stamp]) };
      await useBlueprintStore.getState().updateNode(node.id, { meta: nextMeta });
    } catch {
      /* 忽略非法拖放数据 */
    }
  };

  const handleRemoveStamp = async (event: ReactMouseEvent<HTMLButtonElement>, stampId: string) => {
    event.stopPropagation();
    const nextMeta = { ...(node.meta ?? {}), stampsJson: JSON.stringify(stamps.filter((item) => item.id !== stampId)) };
    await useBlueprintStore.getState().updateNode(node.id, { meta: nextMeta });
  };

  const handleEdgePortDown = (
    event: ReactPointerEvent<HTMLButtonElement>,
    side: EdgeSide,
  ) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    const slots = PIN_SLOTS[node.kind];
    const slot =
      slots.find((item) => item.dir === "out") ??
      slots[0];
    if (!slot) return;
    const cardEl = event.currentTarget.closest("[data-node-id]") as HTMLElement | null;
    const h = (cardEl && cardEl.offsetHeight > 0 ? cardEl.offsetHeight : 0) || cardHeight(node.kind);
    const point =
      side === "top"
        ? { x: node.x + CARD_W / 2, y: node.y }
        : side === "right"
          ? { x: node.x + CARD_W, y: node.y + h / 2 }
          : side === "bottom"
            ? { x: node.x + CARD_W / 2, y: node.y + h }
            : { x: node.x, y: node.y + h / 2 };
    useBlueprintStore.getState().startWire(node.id, slot.id, point, side);
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    useBlueprintStore.getState().select(node.id);
  };

  const owners = useMemo(() => {
    const raw = node.meta?.ownerIdsJson;
    if (typeof raw === "string" && raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((item): item is { userId: string; displayName: string } =>
            Boolean(item && typeof item.userId === "string" && typeof item.displayName === "string"),
          );
          if (valid.length > 0) return valid;
        }
      } catch {
        /* 忽略异常 JSON */
      }
    }
    const validOwner = node.ownerName && node.ownerName !== "待认领" ? node.ownerName : "";
    return validOwner ? [{ userId: node.ownerId ?? validOwner, displayName: validOwner }] : [];
  }, [node.meta?.ownerIdsJson, node.ownerId, node.ownerName]);
  const ownerSummary = owners.map((item) => item.displayName).join("、");
  const attachedStickies = useMemo(() => parseStickyNotes(node.meta), [node.meta]);
  const hasStamps = stamps.length > 0 || owners.length > 0 || Boolean(node.dueLabel);

  const commitStickyDraft = async () => {
    onFinishAutoEdit?.();
    const trimmed = stickyDraft.trim();
    const nextTitle = trimmed ? trimmed.split(/\r?\n/)[0]!.slice(0, 48) : "便签";
    if (trimmed === node.summary && nextTitle === node.title) return;
    await useBlueprintStore.getState().updateNode(node.id, {
      title: nextTitle,
      summary: trimmed,
    });
  };

  const handleStickyColorChange = async (color: StickyColor) => {
    await useBlueprintStore.getState().updateNode(node.id, {
      meta: { ...(node.meta ?? {}), cardType: "sticky", stickyColor: color },
    });
  };

  const handleRemoveAttachedSticky = async (event: ReactMouseEvent<HTMLButtonElement>, noteId: string) => {
    event.stopPropagation();
    const next = attachedStickies.filter((item) => item.id !== noteId);
    await useBlueprintStore.getState().updateNode(node.id, {
      meta: { ...(node.meta ?? {}), stickyNotesJson: serializeStickyNotes(next) },
    });
  };

  if (stickyCard) {
    return (
      <article
        data-testid={`blueprint-node-${node.id}`}
        data-node-id={node.id}
        data-kind={node.kind}
        data-card-type="sticky"
        data-selected={selected ? "true" : undefined}
        data-dimmed={dimmed ? "true" : undefined}
        className={classNames(
          "bp-card",
          "bp-card--sticky",
          `bp-card--sticky-${stickyColor}`,
          selected && "bp-card--selected",
          dragging && "bp-card--dragging",
          lit && "bp-card--lit",
          dimmed && "bp-card--dimmed",
        )}
        style={{ left: node.x, top: node.y }}
        tabIndex={0}
        role="group"
        aria-label={`便签 ${node.code} ${stickyDraft || "空白便签"}`}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          if ((event.target as HTMLElement).closest("button, textarea")) return;
          onCardPointerDown(event, node.id);
        }}
        onContextMenu={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onCardContextMenu(event, node.id);
        }}
        onKeyDown={handleKeyDown}
      >
        <div className="bp-sticky-card-head">
          <span className="bp-sticky-card-tape" aria-hidden="true" />
          <div className="bp-sticky-card-colors" role="group" aria-label="便签颜色">
            {STICKY_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className={`bp-sticky-card-dot bp-sticky-swatch--${c}${stickyColor === c ? " is-active" : ""}`}
                aria-label={`切换为${c}色便签`}
                onClick={(event) => {
                  event.stopPropagation();
                  void handleStickyColorChange(c);
                }}
              />
            ))}
          </div>
          <button
            type="button"
            className="bp-card-transfer bp-sticky-card-del"
            aria-label={`删除便签 ${node.code}`}
            title="删除便签"
            onClick={(event) => {
              event.stopPropagation();
              void useBlueprintStore.getState().deleteNode(node.id);
            }}
          >
            ×
          </button>
        </div>
        <textarea
          ref={stickyInputRef}
          className="bp-sticky-card-body"
          style={{ outline: "2px solid transparent" }}
          rows={3}
          value={stickyDraft}
          placeholder="写点便签，拖到万能卡上可贴入…"
          aria-label="便签内容"
          onChange={(event) => setStickyDraft(event.target.value)}
          onBlur={() => void commitStickyDraft()}
          onKeyDown={(event) => {
            event.stopPropagation();
            if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
              event.currentTarget.blur();
            }
          }}
        />
      </article>
    );
  }

  return (
    <article
      data-testid={`blueprint-node-${node.id}`}
      data-node-id={node.id}
      data-kind={node.kind}
      data-card-type="universal"
      data-selected={selected ? "true" : undefined}
      data-dimmed={dimmed ? "true" : undefined}
      data-wire-source={isWireSource ? "true" : undefined}
      className={classNames(
        "bp-card",
        "bp-card--minimal",
        selected && "bp-card--selected",
        dragging && "bp-card--dragging",
        isDone && "bp-card--done",
        stampHover && "bp-card--stamp-hover",
        stickyDockHover && "bp-card--sticky-dock-hover",
        attachedStickies.length > 0 && "bp-card--has-stickies",
        wireTargetSide && "bp-card--wire-target",
        lit && "bp-card--lit",
        dimmed && "bp-card--dimmed",
        conflicted && "bp-card--conflict",
      )}
      style={{
        left: node.x,
        top: node.y,
      }}
      tabIndex={0}
      role="group"
      aria-label={`${KIND_LABEL[node.kind]} ${node.code} ${node.title}${ownerSummary ? `，负责人 ${ownerSummary}` : ""}`}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        if ((event.target as HTMLElement).closest("button, input")) return;
        onCardPointerDown(event, node.id);
      }}
      onDragOver={(event) => {
        if (event.dataTransfer?.types?.includes(STAMP_DRAG_MIME)) {
          event.preventDefault();
          setStampHover(true);
        }
      }}
      onDragLeave={() => setStampHover(false)}
      onDrop={(event) => void handleStampDrop(event)}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onCardContextMenu(event, node.id);
      }}
      onDoubleClick={(event) => {
        if ((event.target as HTMLElement).closest("button, input")) return;
        useBlueprintStore.getState().openDossier(node.id);
      }}
      onKeyDown={handleKeyDown}
    >
      {/* 四边居中连接圆点：悬停显示，任意圆点拖出即可连线 */}
      {(["top", "right", "bottom", "left"] as const).map((side) => (
        <button
          key={side}
          type="button"
          className={`bp-edge-dot bp-edge-dot--${side}`}
          data-port-side={side}
          data-port-snap={wireTargetSide === side ? "true" : undefined}
          aria-label={`从 ${node.title} 连线`}
          onPointerDown={(event) => handleEdgePortDown(event, side)}
        />
      ))}

      <div className="bp-minimal-head">
        <button
          type="button"
          className="bp-card-check"
          data-done={isDone ? "true" : "false"}
          aria-label={isDone ? `取消完成 ${node.title}` : `标记完成 ${node.title}`}
          onClick={(event) => void handleToggleDone(event)}
        >
          {isDone ? "✓" : ""}
        </button>

        {editingTitle ? (
          <input
            ref={inputRef}
            className="bp-card-title-input"
            value={titleDraft}
            onChange={(event) => setTitleDraft(event.target.value)}
            onBlur={() => void commitTitleEdit()}
            onKeyDown={(event) => {
              event.stopPropagation();
              if (event.key === "Enter") void commitTitleEdit();
              if (event.key === "Escape") {
                setTitleDraft(node.title);
                setEditingTitle(false);
                onFinishAutoEdit?.();
              }
            }}
          />
        ) : (
          <h2
            className="bp-card-title bp-minimal-title"
            title={`${node.title}（双击编辑）`}
          >
            {node.title}
          </h2>
        )}

        <div className="bp-minimal-actions">
          {collaborator ? (
            <span className="bp-card-collab" title={collaborator.displayName}>
              {collaborator.displayName.slice(0, 1)}
            </span>
          ) : null}
          <button
            type="button"
            className="bp-card-transfer"
            aria-label={`传递 ${node.title} 到其它看板`}
            title="复制或移动到其它看板"
            onClick={(event) => {
              event.stopPropagation();
              window.dispatchEvent(
                new CustomEvent("heming:card-drag-near-island", {
                  detail: { nodeId: node.id, shiftKey: event.shiftKey },
                }),
              );
            }}
          >
            <ArrowUpRightIcon />
          </button>
          <button
            type="button"
            className="bp-card-transfer"
            aria-label={`删除 ${node.title}`}
            title="删除卡片"
            onClick={(event) => {
              event.stopPropagation();
              void useBlueprintStore.getState().deleteNode(node.id);
            }}
          >
            ×
          </button>
        </div>
      </div>

      {node.summary ? <p className="bp-minimal-summary">{node.summary}</p> : null}

      {hasStamps ? (
        <div className="bp-card-stamps" aria-label="已贴印章">
          {owners.map((owner) => (
            <span key={owner.userId} className="bp-stamp" data-kind="human">
              <span>{owner.displayName.slice(0, 1)}</span>
              <span>{owner.displayName}</span>
            </span>
          ))}
          {node.dueLabel ? (
            <span className="bp-stamp bp-stamp--due">
              <span>止</span>
              <span>{node.dueLabel}</span>
            </span>
          ) : null}
          {stamps.map((stamp) => (
            <span key={stamp.id} className="bp-stamp" data-kind={stamp.kind}>
              <span>{stamp.avatarText}</span>
              <span>{stamp.name}</span>
              <button
                type="button"
                className="bp-stamp-remove"
                aria-label={`移除 ${stamp.name}`}
                onClick={(event) => void handleRemoveStamp(event, stamp.id)}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      ) : null}

      {attachedStickies.length > 0 ? (
        <div className="bp-card-stickies" aria-label="附着便签">
          {attachedStickies.map((note) => (
            <div key={note.id} className={`bp-card-sticky-item bp-card-sticky-item--${note.color}`}>
              <p>{note.text}</p>
              <div className="bp-card-sticky-actions">
                {onPeelSticky ? (
                  <button
                    type="button"
                    aria-label="撕下便签放到画桌"
                    title="撕下放到画桌"
                    onClick={(event) => {
                      event.stopPropagation();
                      onPeelSticky(node, note);
                    }}
                  >
                    <ArrowUpRightIcon />
                  </button>
                ) : null}
                <button
                  type="button"
                  aria-label="移除便签"
                  title="移除便签"
                  onClick={(event) => void handleRemoveAttachedSticky(event, note.id)}
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </article>
  );
});
