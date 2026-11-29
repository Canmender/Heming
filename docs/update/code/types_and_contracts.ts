/**
 * 和鸣 2.0 演进基本代码：三灵动岛状态、日程候选、大学课表模型与 BlueprintNodeDTO.meta 双向映射。
 *
 * 设计原则：
 * - 完全兼容 packages/shared/src/v2.ts 中 BlueprintNodeSchema 的 strict() 约束；
 * - 所有新增排程/课表/来源字段均以标量（string | number | boolean）挂载在 node.meta 下。
 */

export type IslandSlot = "personal" | "team" | "settings";

export type SystemPersonalBoardKind = "daily_plan" | "weekly_plan";

export interface PersonalBoardRecord {
  id: string;
  name: string;
  isSystemBuiltIn: boolean;
  systemKind?: SystemPersonalBoardKind;
  deletable: boolean;
  renamable: boolean;
  metaLocked: boolean;
  cardCount: number;
}

/** 个人隐私面板内置双计划板：系统固定存在，不可删除、不可重命名、不可修改元信息。 */
export const SYSTEM_PERSONAL_BOARDS: readonly PersonalBoardRecord[] = [
  {
    id: "personal-daily-plan",
    name: "日计划",
    isSystemBuiltIn: true,
    systemKind: "daily_plan",
    deletable: false,
    renamable: false,
    metaLocked: true,
    cardCount: 0,
  },
  {
    id: "personal-weekly-plan",
    name: "周计划",
    isSystemBuiltIn: true,
    systemKind: "weekly_plan",
    deletable: false,
    renamable: false,
    metaLocked: true,
    cardCount: 0,
  },
] as const;

const SYSTEM_BOARD_IDS = new Set(SYSTEM_PERSONAL_BOARDS.map((b) => b.id));

export function isSystemPersonalBoard(boardId: string): boolean {
  return SYSTEM_BOARD_IDS.has(boardId);
}

export function canDeletePersonalBoard(board: Pick<PersonalBoardRecord, "id" | "isSystemBuiltIn" | "deletable">): boolean {
  return !board.isSystemBuiltIn && board.deletable && !isSystemPersonalBoard(board.id);
}

export function canRenamePersonalBoard(board: Pick<PersonalBoardRecord, "id" | "isSystemBuiltIn" | "renamable">): boolean {
  return !board.isSystemBuiltIn && board.renamable && !isSystemPersonalBoard(board.id);
}

/** 确保系统内置「日计划」「周计划」始终置顶存在且属性不可被覆盖。 */
export function ensureSystemPersonalBoards(existing: PersonalBoardRecord[]): PersonalBoardRecord[] {
  const byId = new Map(existing.map((b) => [b.id, b]));
  const builtIns = SYSTEM_PERSONAL_BOARDS.map((tpl) => {
    const prev = byId.get(tpl.id);
    return { ...tpl, cardCount: prev?.cardCount ?? 0 };
  });
  const customs = existing.filter((b) => !isSystemPersonalBoard(b.id));
  return [...builtIns, ...customs];
}

export type ScheduleSource = "manual" | "wechat" | "qq" | "timetable";

export type ScheduleKind =
  | "fixed_event"
  | "flexible_task"
  | "deadline"
  | "course_anchor";

export type BlueprintMetaScalar = string | number | boolean;
export type BlueprintMetaMap = Record<string, BlueprintMetaScalar>;

/** 增量更新水位线：仅保存上次同步时间戳与不可逆消息指纹，不留存任何聊天原文。 */
export interface SyncCursor {
  lastSyncTsSec: number;
  seenHashes: string[];
}

/** 单次阅后即焚日志更新的清理与编排回执。 */
export interface EphemeralSyncReport {
  syncedAtMs: number;
  scannedCount: number;
  arrangedLogCount: number;
  purgedRawMessages: boolean;
  tempWorkspaceDeleted: boolean;
  nextCursor: SyncCursor;
}

/** 从 QQ/微信聊天记录分析并编排好的日志条目（不含原始聊天正文）。 */
export interface ScheduleCandidate {
  id: string;
  source: "wechat" | "qq";
  originLabel: string;
  title: string;
  logSummary: string;
  scheduleKind: Exclude<ScheduleKind, "course_anchor">;
  startAtMs?: number;
  endAtMs?: number;
  deadlineAtMs?: number;
  durationMin: number;
  priority: 1 | 2 | 3 | 4 | 5;
  splittable: boolean;
  confidence: number;
  dependenciesHint?: string[];
}

/** 大学课表结构化课程条目（支持单双周）。 */
export interface CourseItem {
  courseCode: string;
  courseName: string;
  dayOfWeek: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  startSection: number;
  endSection: number;
  weeks: number[];
  oddEven: "all" | "odd" | "even";
  classroom?: string;
  teacher?: string;
}

/** 挂载在流程图卡片 node.meta 中的排程元数据。 */
export interface NodeScheduleMeta {
  source: ScheduleSource;
  kind: ScheduleKind;
  startAtMs?: number;
  endAtMs?: number;
  deadlineAtMs?: number;
  durationMin: number;
  priority: 1 | 2 | 3 | 4 | 5;
  splittable: boolean;
  locked: boolean;
  courseCode?: string;
  originLabel?: string;
  logSummary?: string;
  userEdited?: boolean;
}

/** 将结构化排程字段编码进 BlueprintNodeDTO.meta（保留其它已有 meta 键）。 */
export function encodeScheduleMeta(
  existing: BlueprintMetaMap | undefined,
  sched: NodeScheduleMeta,
): BlueprintMetaMap {
  const next: BlueprintMetaMap = { ...(existing ?? {}) };
  next.schedSource = sched.source;
  next.schedKind = sched.kind;
  next.schedDurationMin = sched.durationMin;
  next.schedPriority = sched.priority;
  next.schedSplittable = sched.splittable;
  next.schedLocked = sched.locked;

  if (sched.startAtMs !== undefined) next.schedStartAt = sched.startAtMs;
  else delete next.schedStartAt;

  if (sched.endAtMs !== undefined) next.schedEndAt = sched.endAtMs;
  else delete next.schedEndAt;

  if (sched.deadlineAtMs !== undefined) next.schedDeadlineAt = sched.deadlineAtMs;
  else delete next.schedDeadlineAt;

  if (sched.courseCode) next.schedCourseCode = sched.courseCode;
  else delete next.schedCourseCode;

  if (sched.originLabel) next.schedOriginLabel = sched.originLabel;
  else delete next.schedOriginLabel;

  if (sched.logSummary) next.schedLogSummary = sched.logSummary;
  else delete next.schedLogSummary;

  if (sched.userEdited !== undefined) next.schedUserEdited = sched.userEdited;
  else delete next.schedUserEdited;

  return next;
}

/** 从 BlueprintNodeDTO.meta 读取排程元数据；若未配置排程字段则返回 null。 */
export function decodeScheduleMeta(
  meta: BlueprintMetaMap | undefined,
): NodeScheduleMeta | null {
  if (!meta || typeof meta.schedKind !== "string") return null;

  const priorityRaw = Number(meta.schedPriority ?? 3);
  const priority = (
    priorityRaw >= 1 && priorityRaw <= 5 ? Math.round(priorityRaw) : 3
  ) as 1 | 2 | 3 | 4 | 5;

  const source = (
    meta.schedSource === "wechat" ||
    meta.schedSource === "qq" ||
    meta.schedSource === "timetable"
      ? meta.schedSource
      : "manual"
  ) as ScheduleSource;

  const kind = (
    meta.schedKind === "fixed_event" ||
    meta.schedKind === "deadline" ||
    meta.schedKind === "course_anchor"
      ? meta.schedKind
      : "flexible_task"
  ) as ScheduleKind;

  return {
    source,
    kind,
    startAtMs: typeof meta.schedStartAt === "number" ? meta.schedStartAt : undefined,
    endAtMs: typeof meta.schedEndAt === "number" ? meta.schedEndAt : undefined,
    deadlineAtMs: typeof meta.schedDeadlineAt === "number" ? meta.schedDeadlineAt : undefined,
    durationMin: typeof meta.schedDurationMin === "number" ? Math.max(15, meta.schedDurationMin) : 60,
    priority,
    splittable: Boolean(meta.schedSplittable),
    locked: Boolean(meta.schedLocked ?? (kind === "course_anchor" || kind === "fixed_event")),
    courseCode: typeof meta.schedCourseCode === "string" ? meta.schedCourseCode : undefined,
    originLabel: typeof meta.schedOriginLabel === "string" ? meta.schedOriginLabel : undefined,
    logSummary: typeof meta.schedLogSummary === "string" ? meta.schedLogSummary : undefined,
    userEdited: typeof meta.schedUserEdited === "boolean" ? meta.schedUserEdited : undefined,
  };
}
