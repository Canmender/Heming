/**
 * 画桌几何：卡片尺寸、引脚行列、命中、贝塞尔与归位变换。
 *
 * 为什么单独抽出来：jsdom 没有布局，`elementFromPoint` 也不存在，命中判定只能
 * 吃「世界坐标 + 快照」这组纯数据；把尺寸常量与换算放在这里，组件与测试用的就是
 * 同一套坐标，测试里可以直接断言「这个点落在哪个引脚上」，不用量 DOM。
 *
 * 坐标口径与 `components/graphViewport.ts` 严格一致：
 *   screen = center + pan + zoom * (world - center)
 * 画桌只需要复用它的 `screenToWorld` / `viewportTransform`，不重写变换。
 */
import {
  MAX_ZOOM,
  MIN_ZOOM,
  clampZoom,
  resetViewport,
  viewportTransform,
  type GraphViewport,
  type ViewportSize,
} from "../graphViewport.js";
import {
  PIN_SLOTS,
  type BlueprintNodeDTO,
  type BlueprintNodeKind,
  type BlueprintPinDir,
  type BlueprintPinSpec,
  type BlueprintPinType,
  type BlueprintWireDTO,
} from "../../lib/v2Contract.js";
import {
  checkWire,
  contentBounds,
  nodeById,
  pinSpec,
  type BlueprintPoint,
} from "../../lib/blueprint/derive.js";

/** 卡片固定宽度。 */
export const CARD_W = 268;
/** 顶部 6px 类型色条。 */
export const CARD_STRIPE_H = 6;
/** 色条下的一行「类型标签 + 编号」。 */
export const CARD_HEAD_H = 38;
/** 标题 / 摘要 / 一行警示的固定正文高度（高度固定，几何才能不量 DOM）。 */
export const CARD_BODY_H = 90;
/** 正文结束、引脚区开始的 y（相对卡片左上角）。 */
export const CARD_PIN_TOP = CARD_STRIPE_H + CARD_HEAD_H + CARD_BODY_H;
/** 一排引脚的行高。 */
export const PIN_ROW_H = 26;
/** 引脚区上下留白。 */
export const PIN_AREA_PAD = 8;
/** 引脚命中半径（视觉小、热区大：外层透明热区 ≥ 20×20）。 */
export const PIN_HIT_R = 18;
/** 引脚形状中心距卡片左右边缘的距离。 */
export const PIN_INSET_X = 16;
/** 卡片脚部（负责人 / 截止 / 催办 / 动作）。 */
export const CARD_FOOT_H = 36;
/** 画桌四周留白（归位时使用）。 */
export const VIEWPORT_PADDING = 72;
/** 连线三次贝塞尔的最小水平伸展。 */
export const MIN_WIRE_REACH = 56;
/** 连线描边宽度（视觉基准；hover/聚焦时由 CSS 加宽）。 */
export const WIRE_STROKE_W = 1.8;
/**
 * 连线中点命中区的边长。
 *
 * 1.8px 的线在指针下只有一条缝，审计要求可点元素的有效热区 ≥32×32，所以在线段
 * 中点放一块透明的 SVG rect 承接点击/键盘。它是命中区而不是图标，尺寸不进图标栅格
 * （12/14/16/18/20/24），因此以常量表达，也让 SVG 的 width/height 与 x/y 偏移同源。
 */
export const WIRE_HIT_SIZE = 32;
/** 悬空建卡时落点相对拖线端点的偏移，避免新卡压住指针。 */
export const DROP_OFFSET = 12;
/** 网格：次级 / 主级格距（世界单位）。 */
export const GRID_MINOR = 40;
export const GRID_MAJOR = 200;

/** 引脚相对卡片左上角的位置。 */
export interface PinLocalLayout {
  spec: BlueprintPinSpec;
  /** 在该方向列里的行号（in 列与 out 列各自从 0 开始）。 */
  row: number;
  x: number;
  y: number;
}

/** 某一方向列有几排引脚。 */
export function pinRowCount(kind: BlueprintNodeKind, dir: BlueprintPinDir): number {
  return PIN_SLOTS[kind].filter((spec) => spec.dir === dir).length;
}

/** 引脚区高度（取 in/out 两列中较高的一列）。 */
export function pinAreaHeight(kind: BlueprintNodeKind): number {
  return PIN_AREA_PAD * 2 + Math.max(pinRowCount(kind, "in"), pinRowCount(kind, "out")) * PIN_ROW_H;
}

/** 卡片总高度：行数不同，卡高不同，但同一类卡永远一样高。 */
export function cardHeight(kind: BlueprintNodeKind): number {
  return CARD_PIN_TOP + pinAreaHeight(kind) + CARD_FOOT_H;
}

/** 一类卡的全部引脚布局（按 PIN_SLOTS 顺序，行号按方向列独立）。 */
export function pinLayouts(kind: BlueprintNodeKind): PinLocalLayout[] {
  const rows: Record<BlueprintPinDir, number> = { in: 0, out: 0 };
  return PIN_SLOTS[kind].map((spec) => {
    const row = rows[spec.dir];
    rows[spec.dir] += 1;
    return {
      spec,
      row,
      x: spec.dir === "in" ? PIN_INSET_X : CARD_W - PIN_INSET_X,
      y: CARD_PIN_TOP + PIN_AREA_PAD + row * PIN_ROW_H + PIN_ROW_H / 2,
    };
  });
}

/** 单个引脚相对卡片的位置；槽位不存在时返回 null。 */
export function pinLocalLayout(kind: BlueprintNodeKind, pinId: string): PinLocalLayout | null {
  return pinLayouts(kind).find((layout) => layout.spec.id === pinId) ?? null;
}

/** 卡片在世界里的矩形。 */
export function cardRect(node: Pick<BlueprintNodeDTO, "kind" | "x" | "y">): {
  x: number;
  y: number;
  w: number;
  h: number;
} {
  return { x: node.x, y: node.y, w: CARD_W, h: cardHeight(node.kind) };
}

/** 引脚中心的世界坐标；槽位不存在时返回 null。 */
export function pinWorldPoint(
  node: Pick<BlueprintNodeDTO, "kind" | "x" | "y">,
  pinId: string,
): BlueprintPoint | null {
  const layout = pinLocalLayout(node.kind, pinId);
  if (!layout) return null;
  return { x: node.x + layout.x, y: node.y + layout.y };
}

/** 命中结果：按距离从近到远排序。 */
export interface PinHit {
  nodeId: string;
  pinId: string;
  dir: BlueprintPinDir;
  type: BlueprintPinType;
  point: BlueprintPoint;
  distance: number;
}

/**
 * 命中半径内的所有引脚。
 * 不调 `elementFromPoint`：画桌的指针只要落在引脚热区里就算命中，热区比视觉形状大，
 * 而且「拖线时指针在两张卡之间」也能靠距离选最近的槽位。
 */
export function pinHits(
  nodes: readonly BlueprintNodeDTO[],
  point: BlueprintPoint,
  options: { dir?: BlueprintPinDir; tolerance?: number } = {},
): PinHit[] {
  const tolerance = options.tolerance ?? PIN_HIT_R;
  const hits: PinHit[] = [];
  for (const node of nodes) {
    for (const layout of pinLayouts(node.kind)) {
      if (options.dir && layout.spec.dir !== options.dir) continue;
      const hitPoint = { x: node.x + layout.x, y: node.y + layout.y };
      const distance = Math.hypot(hitPoint.x - point.x, hitPoint.y - point.y);
      if (distance > tolerance) continue;
      hits.push({
        nodeId: node.id,
        pinId: layout.spec.id,
        dir: layout.spec.dir,
        type: layout.spec.type,
        point: hitPoint,
        distance,
      });
    }
  }
  return hits.sort((a, b) => a.distance - b.distance);
}

/** 最近的一个引脚（不论方向）。 */
export function nearestPin(
  nodes: readonly BlueprintNodeDTO[],
  point: BlueprintPoint,
  options: { dir?: BlueprintPinDir; tolerance?: number } = {},
): PinHit | null {
  return pinHits(nodes, point, options)[0] ?? null;
}

/** 落点命中的卡片：后渲染的在上层，所以从后往前找。 */
export function hitTestCard(nodes: readonly BlueprintNodeDTO[], point: BlueprintPoint): string | null {
  for (let index = nodes.length - 1; index >= 0; index -= 1) {
    const node = nodes[index];
    const rect = cardRect(node);
    if (
      point.x >= rect.x &&
      point.x <= rect.x + rect.w &&
      point.y >= rect.y &&
      point.y <= rect.y + rect.h
    ) {
      return node.id;
    }
  }
  return null;
}

/**
 * 拖线松手时「最近的一个**能接上**的输入引脚」。
 *
 * 兼容性判定复用 `checkWire`（成环、重复、类型不匹配都在里面），这里只负责
 * 按指针距离排序、挑第一个合法的：指针同时压着两个槽位时，近的那个说了算。
 */
export function nearestCompatibleInPin(
  nodes: readonly BlueprintNodeDTO[],
  wires: readonly BlueprintWireDTO[],
  fromNode: string,
  fromPin: string,
  point: BlueprintPoint,
  tolerance = PIN_HIT_R,
): { nodeId: string; pinId: string; type: BlueprintPinType } | null {
  const source = nodeById(nodes, fromNode);
  if (!source) return null;
  const sourcePin = pinSpec(source.kind, fromPin);
  if (!sourcePin || sourcePin.dir !== "out") return null;
  for (const hit of pinHits(nodes, point, { dir: "in", tolerance })) {
    const verdict = checkWire(nodes, wires, {
      fromNode,
      fromPin,
      toNode: hit.nodeId,
      toPin: hit.pinId,
      type: sourcePin.type,
    });
    if (verdict.ok) return { nodeId: hit.nodeId, pinId: hit.pinId, type: sourcePin.type };
  }
  return null;
}

/**
 * 拖线过程中每个可落点卡片上「能接上的输入槽位」。
 * 逐个槽位比对（不是一张卡只留一个槽），界面上因此能把不可连的引脚准确退暗。
 */
export function compatibleInPins(
  nodes: readonly BlueprintNodeDTO[],
  wires: readonly BlueprintWireDTO[],
  fromNode: string,
  fromPin: string,
): Map<string, Set<string>> {
  const result = new Map<string, Set<string>>();
  const source = nodeById(nodes, fromNode);
  if (!source) return result;
  const sourcePin = pinSpec(source.kind, fromPin);
  if (!sourcePin || sourcePin.dir !== "out") return result;
  for (const node of nodes) {
    for (const layout of pinLayouts(node.kind)) {
      if (layout.spec.dir !== "in") continue;
      const verdict = checkWire(nodes, wires, {
        fromNode,
        fromPin,
        toNode: node.id,
        toPin: layout.spec.id,
        type: sourcePin.type,
      });
      if (!verdict.ok) continue;
      const slots = result.get(node.id) ?? new Set<string>();
      slots.add(layout.spec.id);
      result.set(node.id, slots);
    }
  }
  return result;
}

/** 三次贝塞尔：出引脚向右伸、入引脚向左伸。 */
export function bezierPath(from: BlueprintPoint, to: BlueprintPoint, reach = MIN_WIRE_REACH): string {
  const span = Math.max(reach, Math.abs(to.x - from.x) * 0.5);
  const c1 = { x: from.x + span, y: from.y };
  const c2 = { x: to.x - span, y: to.y };
  return `M ${fmt(from.x)} ${fmt(from.y)} C ${fmt(c1.x)} ${fmt(c1.y)}, ${fmt(c2.x)} ${fmt(c2.y)}, ${fmt(to.x)} ${fmt(to.y)}`;
}

function fmt(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/**
 * 「归位」：把全部卡片收进视口。
 * 用 `contentBounds` 拿内容原点范围，再按卡片实际宽高补到右上角；空桌回到默认视口。
 */
export function resetViewportToContent(
  nodes: readonly BlueprintNodeDTO[],
  size: ViewportSize,
  padding = VIEWPORT_PADDING,
): GraphViewport {
  if (nodes.length === 0) return resetViewport();
  const origins = contentBounds(nodes);
  if (!origins) return resetViewport();

  let tallest = 0;
  for (const node of nodes) tallest = Math.max(tallest, cardHeight(node.kind));
  const minX = origins.minX;
  const minY = origins.minY;
  const maxX = origins.maxX + CARD_W;
  const maxY = origins.maxY + tallest;

  const availableW = Math.max(1, size.w - padding * 2);
  const availableH = Math.max(1, size.h - padding * 2);
  const fit = Math.min(
    1,
    availableW / Math.max(1, maxX - minX),
    availableH / Math.max(1, maxY - minY),
  );
  const zoom = clampZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, fit)));
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  return {
    zoom,
    pan: {
      x: (size.w / 2 - centerX) * zoom,
      y: (size.h / 2 - centerY) * zoom,
    },
  };
}

/** 网格背景的尺寸与位置（世界原点对齐，随缩放/平移一起动）。 */
/**
 * `viewportTransform` 给的是 SVG 口径的无单位数值（`translate(640 400)`），
 * 直接塞进 CSS 的 `transform` 会因为缺少单位被浏览器丢掉。这里只补单位，
 * 坐标换算仍由 `viewportTransform` 一处产出，不另起一套公式。
 */
export function viewportCssTransform(viewport: GraphViewport, size: ViewportSize): string {
  return viewportTransform(viewport, size).replace(/translate\(([^)]+)\)/g, (_match, args: string) => {
    const parts = args.trim().split(/[\s,]+/);
    return `translate(${parts.map((part) => `${part}px`).join(", ")})`;
  });
}

export function gridBackground(
  viewport: GraphViewport,
  size: ViewportSize,
): { backgroundSize: string; backgroundPosition: string } {
  const originX = size.w / 2 + viewport.pan.x - viewport.zoom * (size.w / 2);
  const originY = size.h / 2 + viewport.pan.y - viewport.zoom * (size.h / 2);
  const minor = GRID_MINOR * viewport.zoom;
  const major = GRID_MAJOR * viewport.zoom;
  const minorSize = `${minor}px ${minor}px`;
  const majorSize = `${major}px ${major}px`;
  const pos = `${originX}px ${originY}px`;
  // `.bp-grid` 有 4 层 background-image（次竖 / 次横 / 主竖 / 主横）：
  // 必须显式给出 4 组 size 与 position，否则 CSS 会把 2 组值按 A,B,A,B 循环，
  // 导致竖线 40px、横线 200px，整张画桌拉成 1:5 的细长矩形。
  return {
    backgroundSize: `${minorSize}, ${minorSize}, ${majorSize}, ${majorSize}`,
    backgroundPosition: `${pos}, ${pos}, ${pos}, ${pos}`,
  };
}
