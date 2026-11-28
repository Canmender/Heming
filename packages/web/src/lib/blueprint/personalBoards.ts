/**
 * 个人私密看板的本地清单与快照键。
 *
 * 这一层只处理「有哪些个人看板、当前数据在哪」，不渲染 UI，也不直接依赖 React。
 * 看板快照继续沿用 `BlueprintNodeDTO / BlueprintWireDTO`，因此历史 local-desk
 * 数据可以原样迁入默认看板，不需要改 SQLite 或远端 DTO。
 */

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
  removeItem?(key: string): void;
}

export const DEFAULT_PERSONAL_BOARD_ID = "personal-default";
export const DEFAULT_PERSONAL_BOARD_NAME = "个人看板（默认）";

const LEGACY_LOCAL_DESK_ID = "local-desk";
const BOARD_PREFIX = "personal-";

export function personalBoardsStorageKey(userId: string | null | undefined): string {
  return `heming.personal.boards.v1:${userId ?? "anonymous"}`;
}

export function personalBoardSnapshotStorageKey(
  userId: string | null | undefined,
  boardId: string,
): string {
  return `heming.personal.board.snapshot.v1:${userId ?? "anonymous"}:${boardId}`;
}

export function legacyPersonalBoardSnapshotKey(userId: string | null | undefined): string {
  return `heming.blueprint.v2:${LEGACY_LOCAL_DESK_ID}:${userId ?? "anonymous"}`;
}

function defaultBoard(now: number): PersonalBoardMeta {
  return {
    id: DEFAULT_PERSONAL_BOARD_ID,
    name: DEFAULT_PERSONAL_BOARD_NAME,
    isDefault: true,
    createdAt: now,
    updatedAt: now,
  };
}

function normalizeBoards(value: unknown, now: number): PersonalBoardMeta[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const boards: PersonalBoardMeta[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Partial<PersonalBoardMeta>;
    if (typeof item.id !== "string" || !item.id.trim() || seen.has(item.id)) continue;
    seen.add(item.id);
    boards.push({
      id: item.id,
      name: typeof item.name === "string" && item.name.trim() ? item.name.trim().slice(0, 40) : "未命名看板",
      ...(item.id === DEFAULT_PERSONAL_BOARD_ID || item.isDefault ? { isDefault: true } : {}),
      createdAt: Number.isFinite(item.createdAt) ? Number(item.createdAt) : now,
      updatedAt: Number.isFinite(item.updatedAt) ? Number(item.updatedAt) : now,
    });
  }
  if (!seen.has(DEFAULT_PERSONAL_BOARD_ID)) boards.unshift(defaultBoard(now));
  return boards;
}

function writeBoards(storage: StorageLike, userId: string | null | undefined, boards: PersonalBoardMeta[]): void {
  storage.setItem(personalBoardsStorageKey(userId), JSON.stringify(boards));
}

/** 读取清单；损坏/为空时重建默认看板，但不删除任何旧快照。 */
export function loadOrMigratePersonalBoards(
  storage: StorageLike,
  userId: string | null | undefined,
  now = Date.now(),
): PersonalBoardMeta[] {
  const raw = storage.getItem(personalBoardsStorageKey(userId));
  if (raw) {
    try {
      const boards = normalizeBoards(JSON.parse(raw), now);
      if (boards.length > 0) {
        writeBoards(storage, userId, boards);
        return boards;
      }
    } catch {
      /* 损坏清单按首次启动重建，旧快照仍保留。 */
    }
  }

  const boards = [defaultBoard(now)];
  writeBoards(storage, userId, boards);

  const targetKey = personalBoardSnapshotStorageKey(userId, DEFAULT_PERSONAL_BOARD_ID);
  const legacyKey = legacyPersonalBoardSnapshotKey(userId);
  const legacy = storage.getItem(legacyKey);
  if (legacy && !storage.getItem(targetKey)) storage.setItem(targetKey, legacy);
  return boards;
}

export function createPersonalBoard(
  storage: StorageLike,
  userId: string | null | undefined,
  name: string,
  now = Date.now(),
): PersonalBoardMeta {
  const boards = loadOrMigratePersonalBoards(storage, userId, now);
  const board: PersonalBoardMeta = {
    id: `${BOARD_PREFIX}${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim().slice(0, 40) || "未命名看板",
    createdAt: now,
    updatedAt: now,
  };
  writeBoards(storage, userId, [...boards, board]);
  const key = personalBoardSnapshotStorageKey(userId, board.id);
  if (!storage.getItem(key)) storage.setItem(key, JSON.stringify({ nodes: [], wires: [] }));
  return board;
}

export function renamePersonalBoard(
  storage: StorageLike,
  userId: string | null | undefined,
  boardId: string,
  name: string,
  now = Date.now(),
): PersonalBoardMeta | null {
  const boards = loadOrMigratePersonalBoards(storage, userId, now);
  const nextName = name.trim().slice(0, 40);
  if (!nextName) return null;
  let updated: PersonalBoardMeta | null = null;
  const next = boards.map((board) => {
    if (board.id !== boardId) return board;
    updated = { ...board, name: nextName, updatedAt: now };
    return updated;
  });
  if (!updated) return null;
  writeBoards(storage, userId, next);
  return updated;
}

/** 默认看板不可删除；删除其它看板只移除清单和快照键，不影响当前正在看的其它看板。 */
export function deletePersonalBoard(
  storage: StorageLike,
  userId: string | null | undefined,
  boardId: string,
  now = Date.now(),
): boolean {
  if (boardId === DEFAULT_PERSONAL_BOARD_ID) return false;
  const boards = loadOrMigratePersonalBoards(storage, userId, now);
  if (!boards.some((board) => board.id === boardId)) return false;
  writeBoards(storage, userId, boards.filter((board) => board.id !== boardId));
  storage.removeItem?.(personalBoardSnapshotStorageKey(userId, boardId));
  return true;
}

export function activePersonalBoard(boards: readonly PersonalBoardMeta[]): PersonalBoardMeta {
  return boards.find((board) => board.isDefault) ?? boards[0] ?? defaultBoard(Date.now());
}