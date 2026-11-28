/**
 * Heming V2 极简重构参考实现（前端核心算法与状态迁移）
 * 覆盖：
 *  1. 个人多看板清单 + 旧 `local-desk` 零丢失自动迁移
 *  2. 跨看板卡片复制 / 移动协议（个人 <-> 个人 / 团队）
 *  3. 速度守恒 JS 弹簧物理引擎（替代拉伸文字的 CSS/FLIP scale）
 *  4. 卡片四边最近双边自动连线路由（bestEdgePair）
 */

export interface MinimalStamp {
  id: string;
  name: string;
  kind: "human" | "ai";
  color: string;
  avatarText: string;
}

export interface MinimalCard {
  id: string;
  title: string;
  body?: string;
  done?: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  meta?: {
    stamps?: MinimalStamp[];
    legacyType?: string;
    [key: string]: unknown;
  };
}

export interface MinimalEdge {
  id: string;
  from: string;
  to: string;
  meta?: {
    wireLabel?: string;
  };
}

export interface MinimalFrame {
  id: string;
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BoardSnapshot {
  cards: MinimalCard[];
  edges: MinimalEdge[];
  frames: MinimalFrame[];
  updatedAt: number;
}

export interface PersonalBoardMeta {
  id: string;
  name: string;
  isDefault?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const DEFAULT_PERSONAL_BOARD_ID = "personal-default";
export const DEFAULT_PERSONAL_BOARD_NAME = "个人看板（默认）";
const LEGACY_LOCAL_DESK_KEY = "local-desk";

function boardsListKey(userId: string): string {
  return `heming.personal.boards.v1:${userId}`;
}

function boardSnapshotKey(userId: string, boardId: string): string {
  return `heming.personal.board.snapshot.v1:${userId}:${boardId}`;
}

/**
 * 1. 加载并自动迁移个人多看板（保留旧 `local-desk` 作为只读备份）
 */
export function loadOrMigratePersonalBoards(
  storage: StorageLike,
  userId: string,
  now = Date.now()
): PersonalBoardMeta[] {
  const raw = storage.getItem(boardsListKey(userId));
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as PersonalBoardMeta[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    } catch {
      // 损坏时回退至默认重建流程
    }
  }

  const initialList: PersonalBoardMeta[] = [
    {
      id: DEFAULT_PERSONAL_BOARD_ID,
      name: DEFAULT_PERSONAL_BOARD_NAME,
      isDefault: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
  storage.setItem(boardsListKey(userId), JSON.stringify(initialList));

  // 检查旧版 local-desk 数据并无损迁入默认个人看板
  const legacyRaw = storage.getItem(LEGACY_LOCAL_DESK_KEY);
  const targetSnapKey = boardSnapshotKey(userId, DEFAULT_PERSONAL_BOARD_ID);
  if (legacyRaw && !storage.getItem(targetSnapKey)) {
    try {
      const legacy = JSON.parse(legacyRaw) as Partial<BoardSnapshot>;
      const migrated: BoardSnapshot = {
        cards: Array.isArray(legacy.cards) ? legacy.cards : [],
        edges: Array.isArray(legacy.edges) ? legacy.edges : [],
        frames: Array.isArray(legacy.frames) ? legacy.frames : [],
        updatedAt: now,
      };
      storage.setItem(targetSnapKey, JSON.stringify(migrated));
    } catch {
      // 旧数据无法解析时保留原键不覆盖
    }
  }

  return initialList;
}

export function createPersonalBoard(
  storage: StorageLike,
  userId: string,
  name: string,
  now = Date.now()
): PersonalBoardMeta {
  const trimmed = name.trim() || "未命名看板";
  const list = loadOrMigratePersonalBoards(storage, userId, now);
  const board: PersonalBoardMeta = {
    id: `personal-${now.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: trimmed,
    createdAt: now,
    updatedAt: now,
  };
  storage.setItem(boardsListKey(userId), JSON.stringify([...list, board]));
  const emptySnap: BoardSnapshot = { cards: [], edges: [], frames: [], updatedAt: now };
  storage.setItem(boardSnapshotKey(userId, board.id), JSON.stringify(emptySnap));
  return board;
}

/**
 * 2. 跨看板卡片传递（支持复制/移动；先确认目标写入成功再删除源卡片）
 */
export interface BoardRef {
  scope: "personal" | "team";
  boardId: string;
}

export interface BoardRepository {
  readSnapshot(ref: BoardRef): Promise<BoardSnapshot>;
  writeSnapshot(ref: BoardRef, snapshot: BoardSnapshot): Promise<void>;
}

export async function transferCardBetweenBoards(params: {
  repo: BoardRepository;
  source: BoardRef;
  target: BoardRef;
  cardId: string;
  mode: "copy" | "move";
  generateId?: () => string;
}): Promise<{ transferredCard: MinimalCard }> {
  const { repo, source, target, cardId, mode } = params;
  if (source.scope === target.scope && source.boardId === target.boardId) {
    throw new Error("Source and target board must differ.");
  }

  const [sourceSnap, targetSnap] = await Promise.all([
    repo.readSnapshot(source),
    repo.readSnapshot(target),
  ]);

  const origin = sourceSnap.cards.find((c) => c.id === cardId);
  if (!origin) {
    throw new Error(`Card not found in source board: ${cardId}`);
  }

  const newId =
    params.generateId?.() ??
    `card-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  // 偏移落点避免与目标看板已有卡片完全重叠
  const offset = (targetSnap.cards.length % 6) * 24;
  const cloned: MinimalCard = {
    ...origin,
    id: newId,
    x: 120 + offset,
    y: 120 + offset,
    meta: origin.meta ? { ...origin.meta, stamps: [...(origin.meta.stamps ?? [])] } : undefined,
  };

  // 先写目标看板，保证原子性：若远端团队看板写入失败，绝不删源卡片
  const nextTarget: BoardSnapshot = {
    ...targetSnap,
    cards: [...targetSnap.cards, cloned],
    updatedAt: Date.now(),
  };
  await repo.writeSnapshot(target, nextTarget);

  if (mode === "move") {
    const nextSource: BoardSnapshot = {
      ...sourceSnap,
      cards: sourceSnap.cards.filter((c) => c.id !== cardId),
      edges: sourceSnap.edges.filter((e) => e.from !== cardId && e.to !== cardId),
      updatedAt: Date.now(),
    };
    await repo.writeSnapshot(source, nextSource);
  }

  return { transferredCard: cloned };
}

/**
 * 3. 速度守恒 JS 弹簧物理引擎（用于悬浮灵动岛宽/高/圆角动画，绝不拉伸文字）
 */
export interface SpringRect {
  w: number;
  h: number;
  r: number;
}

export interface SpringOptions {
  stiffness?: number; // 默认 0.19
  damping?: number;   // 默认 0.72
  precision?: number; // 默认 0.15px
  onUpdate: (current: SpringRect) => void;
  onRest?: (final: SpringRect) => void;
}

export function createSpringAnimator(initial: SpringRect, options: SpringOptions) {
  const stiffness = options.stiffness ?? 0.19;
  const damping = options.damping ?? 0.72;
  const precision = options.precision ?? 0.15;

  let cur: SpringRect = { ...initial };
  let target: SpringRect = { ...initial };
  let vel: SpringRect = { w: 0, h: 0, r: 0 };
  let rafId: number | null = null;

  const step = () => {
    vel.w = (vel.w + (target.w - cur.w) * stiffness) * damping;
    vel.h = (vel.h + (target.h - cur.h) * stiffness) * damping;
    vel.r = (vel.r + (target.r - cur.r) * stiffness) * damping;

    cur.w += vel.w;
    cur.h += vel.h;
    cur.r += vel.r;

    const settled =
      Math.abs(target.w - cur.w) < precision &&
      Math.abs(target.h - cur.h) < precision &&
      Math.abs(target.r - cur.r) < precision &&
      Math.abs(vel.w) < precision &&
      Math.abs(vel.h) < precision &&
      Math.abs(vel.r) < precision;

    if (settled) {
      cur = { ...target };
      vel = { w: 0, h: 0, r: 0 };
      rafId = null;
      options.onUpdate({ ...cur });
      options.onRest?.({ ...cur });
      return;
    }

    options.onUpdate({ ...cur });
    rafId = requestAnimationFrame(step);
  };

  return {
    setTarget(next: SpringRect) {
      target = { ...next };
      if (rafId === null) {
        rafId = requestAnimationFrame(step);
      }
    },
    stop() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    getCurrent(): SpringRect {
      return { ...cur };
    },
  };
}

/**
 * 4. 卡片四边最近双边自动路由（bestEdgePair）
 */
export type EdgeSide = "top" | "right" | "bottom" | "left";

export interface RectBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Point2D {
  x: number;
  y: number;
}

function edgeAnchors(rect: RectBox): Record<EdgeSide, Point2D> {
  return {
    top: { x: rect.x + rect.w / 2, y: rect.y },
    right: { x: rect.x + rect.w, y: rect.y + rect.h / 2 },
    bottom: { x: rect.x + rect.w / 2, y: rect.y + rect.h },
    left: { x: rect.x, y: rect.y + rect.h / 2 },
  };
}

function normalVector(side: EdgeSide): Point2D {
  switch (side) {
    case "top":
      return { x: 0, y: -1 };
    case "right":
      return { x: 1, y: 0 };
    case "bottom":
      return { x: 0, y: 1 };
    case "left":
      return { x: -1, y: 0 };
  }
}

export function bestEdgePair(src: RectBox, dst: RectBox): {
  fromSide: EdgeSide;
  toSide: EdgeSide;
  start: Point2D;
  end: Point2D;
  c1: Point2D;
  c2: Point2D;
  pathD: string;
} {
  const sPts = edgeAnchors(src);
  const dPts = edgeAnchors(dst);
  const sides: EdgeSide[] = ["top", "right", "bottom", "left"];

  let bestFrom: EdgeSide = "right";
  let bestTo: EdgeSide = "left";
  let bestDist = Infinity;

  for (const fs of sides) {
    for (const ts of sides) {
      const dx = dPts[ts].x - sPts[fs].x;
      const dy = dPts[ts].y - sPts[fs].y;
      const dist = Math.hypot(dx, dy);
      if (dist < bestDist) {
        bestDist = dist;
        bestFrom = fs;
        bestTo = ts;
      }
    }
  }

  const start = sPts[bestFrom];
  const end = dPts[bestTo];
  const bend = Math.max(36, Math.min(120, bestDist * 0.38));
  const n1 = normalVector(bestFrom);
  const n2 = normalVector(bestTo);

  const c1 = { x: start.x + n1.x * bend, y: start.y + n1.y * bend };
  const c2 = { x: end.x + n2.x * bend, y: end.y + n2.y * bend };
  const pathD = `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} C ${c1.x.toFixed(1)} ${c1.y.toFixed(1)}, ${c2.x.toFixed(1)} ${c2.y.toFixed(1)}, ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;

  return { fromSide: bestFrom, toSide: bestTo, start, end, c1, c2, pathD };
}
