/**
 * 蓝图卡：五类卡共用一张纸面，靠顶部 6px 类型色条 + 中文类型小字区分。
 *
 * 交互边界：
 * - 拖动 / 选中由画桌统一处理（要算世界坐标位移），卡片只把 pointerdown 向上抛；
 * - 引脚起线、Alt 断线、分列工作树是卡片自己的事，直接调 store（动作身份稳定）；
 * - 拖线时「哪些输入槽能接」用 `compatibleInPins` 逐槽位判定，卡片只订阅一个
 *   稳定的拖线键，指针每帧移动不会让整桌卡片重渲染。
 */
import { memo, useMemo, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from "react";
import { PIN_TYPE_LABEL } from "../../lib/v2Contract.js";
import type { BlueprintNodeDTO, BlueprintPinSpec, BlueprintWireDTO } from "../../lib/v2Contract.js";
import { KIND_LABEL, statusLabel, statusTone } from "../../lib/blueprint/derive.js";
import { useBlueprintStore } from "../../store/blueprint.js";
import { compatibleInPins, pinLayouts, pinWorldPoint } from "./geometry.js";

const NO_COMPATIBLE_SLOTS: ReadonlySet<string> = new Set();

export interface BlueprintNodeCardProps {
  node: BlueprintNodeDTO;
  selected: boolean;
  lit: boolean;
  dimmed: boolean;
  conflicted: boolean;
  /** 连在这个节点上的引脚槽位 id（已连线的引脚形状填充实心）。 */
  connectedPins: ReadonlySet<string>;
  /** repo 撞车时连进来的代码路径线（用于正文那句「两条手同时改 …」）。 */
  collisionWires: readonly BlueprintWireDTO[];
  onCardPointerDown: (event: ReactPointerEvent<HTMLElement>, nodeId: string) => void;
  onCardContextMenu: (event: ReactMouseEvent<HTMLElement>, nodeId: string) => void;
}

function classNames(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

function countWord(count: number): string {
  if (count === 2) return "两";
  if (count === 3) return "三";
  return String(count);
}

function cardPath(node: BlueprintNodeDTO): string {
  const path = node.meta?.path;
  return typeof path === "string" && path.length > 0 ? path : node.title;
}

/** 四类引脚的形状：五边形箭头 / 实心圆孔 / 菱形 / 双环。 */
function PinGlyph({ type }: { type: BlueprintPinSpec["type"] }) {
  return (
    <svg className="bp-pin-shape" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      {type === "flow" ? <polygon points="1,1 7.4,1 11.4,6 7.4,11 1,11" /> : null}
      {type === "handoff" ? <circle cx="6" cy="6" r="4.6" /> : null}
      {type === "rule" ? <rect x="2.1" y="2.1" width="7.8" height="7.8" transform="rotate(45 6 6)" /> : null}
      {type === "repo" ? (
        <>
          <circle cx="6" cy="6" r="4.7" />
          <circle cx="6" cy="6" r="2" />
        </>
      ) : null}
    </svg>
  );
}

/** 剪刀图标：内联 SVG 描边，不用 emoji（emoji 会把版面字体拽走，也不会跟着 currentColor）。 */
function ScissorsGlyph() {
  return (
    <svg className="bp-split-icon" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <circle cx="3" cy="3.3" r="1.6" />
      <circle cx="3" cy="8.7" r="1.6" />
      <path d="M4.4 4.5 10.4 9.1M4.4 7.5 10.4 2.9" />
    </svg>
  );
}

function pinAriaLabel(node: BlueprintNodeDTO, spec: BlueprintPinSpec): string {
  if (spec.dir === "out") {
    return `从 ${node.title} 接出${PIN_TYPE_LABEL[spec.type]}，${spec.label}`;
  }
  return `让 ${node.title} ${spec.label}（${PIN_TYPE_LABEL[spec.type]}入口）`;
}

/** Alt+点击引脚：把这个槽位上的线全部断开（咔嚓即断，不二次确认）。 */
async function cutPinWires(nodeId: string, pinId: string): Promise<void> {
  const state = useBlueprintStore.getState();
  const targets = state.wires.filter(
    (wire) =>
      (wire.fromNode === nodeId && wire.fromPin === pinId) ||
      (wire.toNode === nodeId && wire.toPin === pinId),
  );
  for (const wire of targets) {
    await state.disconnect(wire.id);
  }
}

export const BlueprintNodeCard = memo(function BlueprintNodeCard({
  node,
  selected,
  lit,
  dimmed,
  conflicted,
  connectedPins,
  collisionWires,
  onCardPointerDown,
  onCardContextMenu,
}: BlueprintNodeCardProps) {
  const [splitNote, setSplitNote] = useState<string | null>(null);

  // 只订阅一个「拖线键」：指针移动改的是 pending.to，不在这条选择器里；
  // 拖线开始/结束时才重渲染一次，避免每帧刷新整桌卡片。
  const dragKey = useBlueprintStore((state) =>
    state.pending ? `${state.pending.fromNode}\u0000${state.pending.fromPin}` : "",
  );

  const compatiblePins = useMemo<ReadonlySet<string> | null>(() => {
    if (!dragKey) return null;
    const [fromNode, fromPin] = dragKey.split("\u0000");
    if (!fromNode || !fromPin) return null;
    const state = useBlueprintStore.getState();
    return compatibleInPins(state.nodes, state.wires, fromNode, fromPin).get(node.id) ?? NO_COMPATIBLE_SLOTS;
  }, [dragKey, node.id]);

  const sourcePin = dragKey ? dragKey.split("\u0000") : null;
  const isWireSource = Boolean(sourcePin && sourcePin[0] === node.id);
  const status = statusLabel(node.status);
  const tone = statusTone(node.status);
  const layouts = pinLayouts(node.kind);
  const inLayouts = layouts.filter((layout) => layout.spec.dir === "in");
  const outLayouts = layouts.filter((layout) => layout.spec.dir === "out");

  const handlePinPointerDown = (event: ReactPointerEvent<HTMLButtonElement>, spec: BlueprintPinSpec) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    if (event.altKey) {
      void cutPinWires(node.id, spec.id);
      return;
    }
    if (spec.dir !== "out") return;
    const point = pinWorldPoint(node, spec.id);
    if (!point) return;
    useBlueprintStore.getState().startWire(node.id, spec.id, point);
  };

  const handleSplit = async (event: ReactMouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    const result = await useBlueprintStore.getState().splitWorktree(node.id);
    if (result.ok) {
      setSplitNote(`已切出 ${result.branch} → ${result.path}`);
    } else {
      setSplitNote(result.message);
    }
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    useBlueprintStore.getState().select(node.id);
  };

  const renderPin = (spec: BlueprintPinSpec) => {
    const compatible = compatiblePins === null ? null : compatiblePins.has(spec.id);
    const pinClass = classNames(
      "bp-pin",
      `bp-pin--${spec.type}`,
      `bp-pin--${spec.dir}`,
      connectedPins.has(spec.id) && "bp-pin--connected",
      compatible === true && "bp-pin--compatible",
      compatible === false && "bp-pin--dim",
      isWireSource && sourcePin?.[1] === spec.id && "bp-pin--source",
    );
    return (
      <button
        key={spec.id}
        type="button"
        className={pinClass}
        data-pin-slot={spec.id}
        data-pin-dir={spec.dir}
        data-pin-type={spec.type}
        data-compat={compatible === null ? undefined : compatible ? "true" : "false"}
        aria-label={pinAriaLabel(node, spec)}
        title={spec.label}
        onPointerDown={(event) => handlePinPointerDown(event, spec)}
      >
        <PinGlyph type={spec.type} />
        <span className="bp-pin-label">{spec.label}</span>
      </button>
    );
  };

  const warning =
    conflicted && collisionWires.length >= 2
      ? `${countWord(collisionWires.length)}条手同时改 ${cardPath(node)}`
      : null;

  return (
    <article
      data-testid={`blueprint-node-${node.id}`}
      data-node-id={node.id}
      data-kind={node.kind}
      data-selected={selected ? "true" : undefined}
      data-dimmed={dimmed ? "true" : undefined}
      className={classNames(
        "bp-card",
        `bp-card--kind-${node.kind}`,
        selected && "bp-card--selected",
        lit && "bp-card--lit",
        dimmed && "bp-card--dimmed",
        conflicted && "bp-card--conflict",
      )}
      style={{ left: node.x, top: node.y }}
      tabIndex={0}
      role="group"
      aria-label={`${KIND_LABEL[node.kind]} ${node.code} ${node.title}，负责人 ${node.ownerName || "待认领"}`}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        if ((event.target as HTMLElement).closest("button")) return;
        onCardPointerDown(event, node.id);
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onCardContextMenu(event, node.id);
      }}
      onDoubleClick={(event) => {
        // 双击卡里的小按钮是点按钮，不该顺手把卷宗翻开。
        if ((event.target as HTMLElement).closest("button")) return;
        if (node.kind === "work" || node.kind === "review") {
          useBlueprintStore.getState().openDossier(node.id);
        }
      }}
      onKeyDown={handleKeyDown}
    >
      <div className="bp-card-stripe" aria-hidden="true" />
      {node.meta?.sample ? <span className="bp-card-sketch">草图</span> : null}

      <header className="bp-card-head">
        <div>
          <span className="bp-card-kind">{KIND_LABEL[node.kind]}</span>
          <span className="bp-card-code">{node.code}</span>
        </div>
        {conflicted ? (
          <button
            type="button"
            className="bp-split-btn"
            aria-label={`把 ${node.title} 分列到独立工作树`}
            onClick={(event) => void handleSplit(event)}
          >
            <ScissorsGlyph />
            <span>分列 Worktree</span>
          </button>
        ) : status ? (
          <span className={`bp-card-chip bp-card-chip--${tone}`}>{status}</span>
        ) : null}
      </header>

      <div className="bp-card-body">
        <h2 className="bp-card-title" title={node.title}>
          {node.title}
        </h2>
        <p className="bp-card-summary">{node.summary}</p>
        {splitNote ? (
          <p className="bp-card-meta bp-card-split" title={splitNote}>
            {splitNote}
          </p>
        ) : warning ? (
          <p className="bp-card-meta bp-card-warning" title={warning}>
            {warning}
          </p>
        ) : (
          <p className="bp-card-meta bp-card-paths" title={cardPath(node)}>
            {node.kind === "repo" ? cardPath(node) : ""}
          </p>
        )}
      </div>

      <div className="bp-pins">
        <div className="bp-pin-col bp-pin-col--in" data-pin-column="in">
          {inLayouts.map((layout) => renderPin(layout.spec))}
        </div>
        <div className="bp-pin-col bp-pin-col--out" data-pin-column="out">
          {outLayouts.map((layout) => renderPin(layout.spec))}
        </div>
      </div>

      <footer className="bp-card-foot">
        <span className="bp-avatar" aria-hidden="true">
          {(node.ownerName || "待").slice(0, 1)}
        </span>
        <span className="bp-owner-name">{node.ownerName || "待认领"}</span>
        {node.dueLabel ? <span className="bp-card-due">{node.dueLabel}</span> : null}
        {node.nudgeCount && node.nudgeCount > 0 ? (
          <span className="bp-card-nudge" aria-label={`已催办 ${node.nudgeCount} 次`}>
            催 {node.nudgeCount}
          </span>
        ) : null}
        <span className="bp-card-spacer" />
        {node.kind === "repo" && typeof node.meta?.worktreeBranch === "string" ? (
          <span className="bp-card-split-line" title={String(node.meta.worktreePath ?? "")}>
            {String(node.meta.worktreeBranch)}
          </span>
        ) : null}
      </footer>
    </article>
  );
});
