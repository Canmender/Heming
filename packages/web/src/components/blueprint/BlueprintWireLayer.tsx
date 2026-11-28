/**
 * 连线层：世界坐标里的一层 SVG。
 *
 * 每条线三层 stroke：
 * - glow：hover / 聚焦时浮出来的朱砂衬边（不加光晕，只描一道边）；
 * - line：1.8px 类型色实体（handoff 走虚线）；
 * - hit：14px 透明描边，只负责接指针和键盘焦点，所以细线也好点中。
 * 线本身就是「断开」按钮：可聚焦、Enter/Space 即可咔嚓断开。
 */
import { useMemo, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent } from "react";
import { PIN_TYPE_LABEL } from "../../lib/v2Contract.js";
import type { BlueprintNodeDTO, BlueprintWireDTO } from "../../lib/v2Contract.js";
import type { PendingWire } from "../../store/blueprint.js";
import { useBlueprintStore } from "../../store/blueprint.js";
import { CARD_W, WIRE_HIT_SIZE, boundEdgePair, cardRect, draftEdgeBezierPath, edgePointOfRect, type EdgeSide } from "./geometry.js";

export interface BlueprintWireLayerProps {
  nodes: readonly BlueprintNodeDTO[];
  wires: readonly BlueprintWireDTO[];
  pending: PendingWire | null;
  nodeHeights?: ReadonlyMap<string, number>;
  onWireContextMenu?: (event: ReactMouseEvent, wireId: string) => void;
}

function wireAriaLabel(from: BlueprintNodeDTO | undefined, to: BlueprintNodeDTO | undefined, type: BlueprintWireDTO["type"]): string {
  const fromName = from?.title ?? "未知卡片";
  const toName = to?.title ?? "未知卡片";
  return `选中 ${fromName} 到 ${toName} 的${PIN_TYPE_LABEL[type]}，按 Delete 断开`;
}

export function BlueprintWireLayer({ nodes, wires, pending, nodeHeights, onWireContextMenu }: BlueprintWireLayerProps) {
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [editingWireId, setEditingWireId] = useState<string | null>(null);
  const [labelDraft, setLabelDraft] = useState("");
  const nodeMap = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);

  const rectFor = (node: BlueprintNodeDTO) => {
    const measured = nodeHeights?.get(node.id);
    if (measured && measured > 0) return { x: node.x, y: node.y, w: CARD_W, h: measured };
    return cardRect(node);
  };

  const commitDraft = useMemo(() => {
    if (!pending) return null;
    const source = nodeMap.get(pending.fromNode);
    if (!source) return null;
    const measured = nodeHeights?.get(source.id);
    const sourceRect = measured && measured > 0 ? { x: source.x, y: source.y, w: CARD_W, h: measured } : cardRect(source);
    const fromSide = pending.fromSide ?? "right";
    const from = edgePointOfRect(sourceRect, fromSide);
    const to = pending.snappedTo ?? pending.to;
    return {
      from,
      fromSide,
      to,
      toSide: pending.hoverSide,
      snapped: Boolean(pending.snappedTo),
      type: pending.type,
    };
  }, [nodeHeights, nodeMap, pending]);

  const disconnect = (wireId: string) => {
    void useBlueprintStore.getState().disconnect(wireId);
  };

  const startEdit = (wireId: string, current: string) => {
    setSelectedWireId(wireId);
    setEditingWireId(wireId);
    setLabelDraft(current);
  };

  const commitEdit = async () => {
    if (!editingWireId) return;
    const wireId = editingWireId;
    setEditingWireId(null);
    await useBlueprintStore.getState().setWireLabel(wireId, labelDraft);
  };

  return (
    <svg className="bp-wire-layer" aria-label="连线层" data-testid="blueprint-wire-layer">
      <defs>
        <marker
          id="bp-wire-arrow"
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="6.5"
          markerHeight="6.5"
          orient="auto-start-reverse"
        >
          <path className="bp-wire-arrow-path" d="M 1 1.5 L 9 5 L 1 8.5 z" />
        </marker>
      </defs>
      {wires.map((wire) => {
        const from = nodeMap.get(wire.fromNode);
        const to = nodeMap.get(wire.toNode);
        if (!from || !to) return null;
        const fromSide = (wire.meta?.fromSide as EdgeSide | undefined) ?? "right";
        const toSide = (wire.meta?.toSide as EdgeSide | undefined) ?? "left";
        const routed = boundEdgePair(rectFor(from), rectFor(to), fromSide, toSide);
        const path = routed.pathD;
        const label = wireAriaLabel(from, to, wire.type);
        const active = from.status === "active" || to.status === "active";
        const mid = routed.mid;
        const wireLabel = typeof wire.meta?.wireLabel === "string" ? wire.meta.wireLabel : "";
        const editing = editingWireId === wire.id;
        const labelWidth = Math.max(56, Math.min(180, wireLabel.length * 13 + 24));
        const onKeyDown = (event: ReactKeyboardEvent<SVGRectElement>) => {
          if (event.key === "Delete" || event.key === "Backspace") {
            event.preventDefault();
            disconnect(wire.id);
            return;
          }
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setSelectedWireId(wire.id);
          }
        };
        const selectOrCut = (event: { altKey: boolean }) => {
          if (event.altKey) disconnect(wire.id);
          else setSelectedWireId(wire.id);
        };
        const bold = Boolean(wire.meta?.bold);
        const handleContextMenu = (event: ReactMouseEvent<SVGElement>) => {
          event.preventDefault();
          event.stopPropagation();
          setSelectedWireId(wire.id);
          onWireContextMenu?.(event, wire.id);
        };
        return (
          <g
            key={wire.id}
            className={`bp-wire bp-wire--${wire.type}${active ? " bp-wire--active" : ""}${selectedWireId === wire.id ? " bp-wire--selected" : ""}${bold ? " bp-wire--bold" : ""}`}
            data-testid={`blueprint-wire-${wire.id}`}
            data-wire-id={wire.id}
            data-wire-type={wire.type}
            data-wire-bold={bold ? "true" : undefined}
          >
            <path className="bp-wire-glow" d={path} aria-hidden="true" />
            <path className="bp-wire-line" d={path} markerEnd="url(#bp-wire-arrow)" aria-hidden="true" />
            <path className="bp-wire-pulse" d={path} aria-hidden="true" />
            <circle className="bp-wire-origin" cx={routed.start.x} cy={routed.start.y} r={3} aria-hidden="true" />
            <path className="bp-wire-hit" d={path} aria-hidden="true" onClick={selectOrCut} onContextMenu={handleContextMenu} />
            {wireLabel && !editing ? (
              <g
                className="bp-wire-label"
                onDoubleClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  startEdit(wire.id, wireLabel);
                }}
              >
                <rect
                  x={mid.x - labelWidth / 2}
                  y={mid.y - 13}
                  width={labelWidth}
                  height={26}
                  rx={13}
                />
                <text x={mid.x} y={mid.y + 4} textAnchor="middle">{wireLabel}</text>
              </g>
            ) : null}
            {editing ? (
              <foreignObject
                className="bp-wire-label-editor-fo"
                x={mid.x - 90}
                y={mid.y - 18}
                width={180}
                height={36}
              >
                <div className="bp-wire-label-editor">
                  <input
                    value={labelDraft}
                    autoFocus
                    maxLength={40}
                    placeholder="写关系备注"
                    aria-label="连线关系备注"
                    onChange={(event) => setLabelDraft(event.target.value)}
                    onBlur={() => void commitEdit()}
                    onKeyDown={(event) => {
                      event.stopPropagation();
                      if (event.key === "Enter") void commitEdit();
                      if (event.key === "Escape") setEditingWireId(null);
                    }}
                  />
                </div>
              </foreignObject>
            ) : null}
            <rect
              className="bp-wire-pad"
              x={mid.x - WIRE_HIT_SIZE / 2}
              y={mid.y - WIRE_HIT_SIZE / 2}
              width={WIRE_HIT_SIZE}
              height={WIRE_HIT_SIZE}
              role="button"
              tabIndex={0}
              aria-label={label}
              onClick={selectOrCut}
              onContextMenu={handleContextMenu}
              onDoubleClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                startEdit(wire.id, wireLabel);
              }}
              onKeyDown={onKeyDown}
            />
          </g>
        );
      })}
      {commitDraft ? (
        <g className={`bp-wire bp-wire--draft bp-wire--${commitDraft.type}${commitDraft.snapped ? " bp-wire--snapped" : ""}`} data-testid="blueprint-wire-draft" aria-hidden="true">
          <path className="bp-wire-line" d={draftEdgeBezierPath(commitDraft.from, commitDraft.fromSide, commitDraft.to, commitDraft.toSide)} />
          {commitDraft.snapped ? (
            <circle className="bp-wire-snap-ring" cx={commitDraft.to.x} cy={commitDraft.to.y} r={9} />
          ) : null}
        </g>
      ) : null}
    </svg>
  );
}
