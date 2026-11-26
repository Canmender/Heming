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
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { PIN_TYPE_LABEL } from "../../lib/v2Contract.js";
import type { BlueprintNodeDTO, BlueprintWireDTO } from "../../lib/v2Contract.js";
import type { PendingWire } from "../../store/blueprint.js";
import { useBlueprintStore } from "../../store/blueprint.js";
import { WIRE_HIT_SIZE, bezierPath, pinWorldPoint } from "./geometry.js";

export interface BlueprintWireLayerProps {
  nodes: readonly BlueprintNodeDTO[];
  wires: readonly BlueprintWireDTO[];
  pending: PendingWire | null;
}

function wireAriaLabel(from: BlueprintNodeDTO | undefined, to: BlueprintNodeDTO | undefined, type: BlueprintWireDTO["type"]): string {
  const fromName = from?.title ?? "未知卡片";
  const toName = to?.title ?? "未知卡片";
  return `选中 ${fromName} 到 ${toName} 的${PIN_TYPE_LABEL[type]}，按 Delete 断开`;
}

export function BlueprintWireLayer({ nodes, wires, pending }: BlueprintWireLayerProps) {
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const nodeMap = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes]);

  const commitDraft = useMemo(() => {
    if (!pending) return null;
    const source = nodeMap.get(pending.fromNode);
    if (!source) return null;
    const from = pinWorldPoint(source, pending.fromPin);
    if (!from) return null;
    return { from, to: pending.to, type: pending.type };
  }, [nodeMap, pending]);

  const disconnect = (wireId: string) => {
    void useBlueprintStore.getState().disconnect(wireId);
  };

  return (
    <svg className="bp-wire-layer" aria-label="连线层" data-testid="blueprint-wire-layer">
      {wires.map((wire) => {
        const from = nodeMap.get(wire.fromNode);
        const to = nodeMap.get(wire.toNode);
        if (!from || !to) return null;
        const start = pinWorldPoint(from, wire.fromPin);
        const end = pinWorldPoint(to, wire.toPin);
        if (!start || !end) return null;
        const path = bezierPath(start, end);
        const label = wireAriaLabel(from, to, wire.type);
        // c1/c2 对起点/终点对称，贝塞尔 t=0.5 正好落在两端点连线的中点。
        const mid = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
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
        return (
          <g
            key={wire.id}
            className={`bp-wire bp-wire--${wire.type}${selectedWireId === wire.id ? " bp-wire--selected" : ""}`}
            data-testid={`blueprint-wire-${wire.id}`}
            data-wire-id={wire.id}
            data-wire-type={wire.type}
          >
            <path className="bp-wire-glow" d={path} aria-hidden="true" />
            <path className="bp-wire-line" d={path} aria-hidden="true" />
            <path className="bp-wire-hit" d={path} aria-hidden="true" onClick={selectOrCut} />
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
              onKeyDown={onKeyDown}
            />
          </g>
        );
      })}
      {commitDraft ? (
        <g className={`bp-wire bp-wire--draft bp-wire--${commitDraft.type}`} data-testid="blueprint-wire-draft" aria-hidden="true">
          <path className="bp-wire-line" d={bezierPath(commitDraft.from, commitDraft.to)} />
        </g>
      ) : null}
    </svg>
  );
}
