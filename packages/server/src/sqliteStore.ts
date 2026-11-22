import { randomUUID } from "node:crypto";
import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import { SYSTEM_AGENT_ID } from "@heming/shared";
import type {
  User,
  Message,
  Conversation,
  Agent,
  SharedFileMeta,
  MessageEnvelope,
  E2eDeviceKeys,
  Workspace,
  TeamActivity,
  TeamActivityInput,
  TeamUsageInput,
  TeamItemStatus,
  TeamMemberRole,
  TeamPlanItem,
  TeamTask,
  TeamTaskComment,
  TeamEvent,
  TeamTaskReviewState,
  TeamWorkspaceSnapshot,
  TeamBrief,
  WorkspaceTeam,
  TeamKnowledgeDoc,
  TeamDirectoryEntry,
  TeamJoinRequest,
  JoinRequestStatus,
} from "@heming/shared";
import type {
  MessageSearchHit,
  MessageSearchOptions,
  MessageSearchResult,
  Store,
  TeamUsageRow,
} from "./store.js";
import { sortTeamBriefMembers, summarizeTeamTasks } from "./teamCounts.js";
import { clipByCodePoints } from "./textClip.js";
import { SYSTEM_AGENTS } from "./store.js";
import { openDb } from "./db.js";
import { withStatementCache } from "./statementCache.js";

export type SqliteStore = Store & { close(): void };

function rowToUser(r: { id: string; username: string; display_name: string; avatar: string | null }): User {
  return {
    id: r.id,
    username: r.username,
    displayName: r.display_name,
    // `!= null` 而非真值判断：空串 avatar 是合法用户输入（清空头像），与内存实现同语义
    ...(r.avatar != null ? { avatar: r.avatar } : {}),
  };
}

/** agents 表行（列名 snake_case，永不 SELECT system_prompt——它是部署侧内部字段）。 */
type AgentRow = {
  id: string;
  owner_id: string | null;
  name: string;
  avatar: string | null;
  description: string;
};

/** agents 行 → Agent。avatar 为 null 时不写字段（与 AgentSchema 可选语义一致）。 */
function rowToAgent(r: AgentRow): Agent {
  return {
    id: r.id,
    owner_id: r.owner_id,
    name: r.name,
    avatar: r.avatar ?? null,
    description: r.description,
  };
}

interface TeamEventRow {
  id: string;
  team_id: string;
  task_id: string | null;
  task_title: string;
  actor_id: string;
  kind: string;
  summary: string;
  created_at: string;
}

interface TeamTaskCommentRow {
  id: string;
  team_id: string;
  task_id: string;
  author_id: string;
  text: string;
  created_at: string;
}

interface TeamKnowledgeRow {
  id: string;
  team_id: string;
  author_id: string;
  title: string;
  content: string;
  source_vault: string | null;
  tags: string;
  pinned: number;
  created_at: string;
  updated_at: string;
}

interface TeamJoinRequestRow {
  id: string;
  team_id: string;
  user_id: string;
  message: string;
  status: string;
  created_at: string;
  reviewed_at: string | null;
}

function rowToJoinRequest(r: TeamJoinRequestRow): TeamJoinRequest {
  return {
    id: r.id,
    teamId: r.team_id,
    userId: r.user_id,
    message: r.message,
    status: r.status as JoinRequestStatus,
    createdAt: r.created_at,
    reviewedAt: r.reviewed_at,
  };
}

function rowToKnowledge(r: TeamKnowledgeRow): TeamKnowledgeDoc {
  let tags: string[] = [];
  try {
    const parsed: unknown = JSON.parse(r.tags);
    if (Array.isArray(parsed)) tags = parsed.filter((t): t is string => typeof t === "string");
  } catch {
    // 坏数据不炸列表：按无标签处理（与 tags 默认 '[]' 对齐）
  }
  return {
    id: r.id,
    teamId: r.team_id,
    authorId: r.author_id,
    title: r.title,
    content: r.content,
    sourceVault: r.source_vault,
    tags,
    pinned: r.pinned === 1,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function createSqliteStore(dbPath: string): SqliteStore {
  // d.412.4.182：node:sqlite 每次 prepare 都重新编译；高频列表/搜索路径套一层
  // 有界 LRU 语句缓存，命中即复用编译好的 StatementSync（见 statementCache.ts）。
  const db: DatabaseSync = withStatementCache(openDb(dbPath));

  /**
   * 显式事务：node:sqlite 没有 transaction 助手（同 deleteConversation 的写法）。
   *
   * 团队的多语句写（建团队+建 owner 成员、删团队级联、移除成员+解绑任务、删方案+解绑任务、
   * 判重+加成员）中途失败会留下**看不见也删不掉**的半截态：团队行在、成员行没了 →
   * visibleTeam/listWorkspaceTeams 都查不到它，但 DELETE 也 404，任何 API 都清不掉。
   * db.ts 的建表注释本来就把「四个删除口在事务里清干净」写成契约。
   */
  function runTx<T>(fn: () => T): T {
    db.exec("BEGIN");
    try {
      const out = fn();
      db.exec("COMMIT");
      return out;
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  }

  /* ───────────────── d.236 消息全文索引（FTS5 trigram） ─────────────────
   *
   * 索引表在 db.ts 建（失败只记一次日志）；这里做三件事：
   *  1) 探测 messages_fts 是否存在，运行中任何 FTS 语句失败都永久降级为线性扫描——
   *     「搜索慢一点」远好于「写消息失败 / 启动失败」；
   *  2) 消息写入/重加密/删会话时同步索引（应用层写，不用 json_extract 触发器）；
   *  3) 启动时把存量明文消息分批回填（幂等，可中断续跑）。
   */

  /** FTS 表是否存在（db.ts 建表失败或无 FTS5 时为 false）。 */
  function detectFtsReady(): boolean {
    const row = db
      .prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'messages_fts'")
      .get();
    return !!row;
  }
  let ftsReady = detectFtsReady();

  /** 降级：只记一次日志，之后所有索引操作变 no-op，搜索走 app 层线性扫描。 */
  function disableFts(reason: unknown): void {
    if (!ftsReady) return;
    ftsReady = false;
    console.warn(
      "[fts] 消息全文索引停用，搜索回退线性扫描：",
      reason instanceof Error ? reason.message : reason,
    );
  }

  /** 从 payload JSON 里取明文正文；解析失败/非字符串一律空串（不索引的内容搜不到，行为可预期）。 */
  function messageText(payload: string): string {
    try {
      const parsed = JSON.parse(payload) as { text?: unknown };
      return typeof parsed.text === "string" ? parsed.text : "";
    } catch {
      return "";
    }
  }

  /**
   * FTS5 trigram 的短语匹配对空白**敏感**：索引里的 "hello\nworld" 不会被
   * `"hello world"` 命中；而 snippet 与线性回退都会把连续空白折叠成单空格。
   * 工具输出/日志/代码块里换行和缩进极常见，两边口径不一致会让「明明有」的消息搜不到。
   * 索引与查询统一按这里归一化，空白序列在搜索语义上等价。
   */
  function normalizeFtsText(text: string): string {
    return text.replace(/\s+/g, " ").trim();
  }

  /** 索引一条消息；rowid 与 messages.rowid 相同，删除/重建都按它定位。 */
  function indexMessage(
    rowid: number | bigint,
    messageId: string,
    conversationId: string,
    text: string,
  ): void {
    if (!ftsReady) return;
    try {
      db.prepare(
        "INSERT OR REPLACE INTO messages_fts(rowid, message_id, conv_id, text) VALUES (?, ?, ?, ?)",
      ).run(rowid, messageId, conversationId, normalizeFtsText(text));
    } catch (err) {
      disableFts(err);
    }
  }

  /** 删除一条消息的索引（重加密清明文、删会话时用）。 */
  function unindexMessage(rowid: number | bigint): void {
    if (!ftsReady) return;
    try {
      db.prepare("DELETE FROM messages_fts WHERE rowid = ?").run(rowid);
    } catch (err) {
      disableFts(err);
    }
  }

  /** 删除整段会话的索引（删会话时用；conv_id 是 UNINDEXED 列，按它扫一遍即可）。 */
  function unindexConversation(conversationId: string): void {
    if (!ftsReady) return;
    try {
      db.prepare("DELETE FROM messages_fts WHERE conv_id = ?").run(conversationId);
    } catch (err) {
      disableFts(err);
    }
  }

  /* ───────────────── 团队知识库全文索引（FTS5 trigram，应用层同步） ─────────────────
   * 与 messages_fts 独立探测：一张表建失败不影响另一张。写/删文档时显式同步；
   * 搜索用 MATCH，query <3 字符或索引不可用时回退 LIKE 线性扫描。
   */
  const kbFtsReady: boolean = (() => {
    try {
      return !!db
        .prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'team_knowledge_fts'")
        .get();
    } catch {
      return false;
    }
  })();

  function indexKnowledgeDoc(doc: TeamKnowledgeDoc): void {
    if (!kbFtsReady) return;
    try {
      const rowid = (db.prepare("SELECT rowid FROM team_knowledge_docs WHERE id = ?").get(doc.id) as
        | { rowid: number | bigint }
        | undefined)?.rowid;
      if (rowid === undefined) return;
      db.prepare(
        "INSERT OR REPLACE INTO team_knowledge_fts(rowid, doc_id, team_id, title, content) VALUES (?, ?, ?, ?, ?)",
      ).run(rowid, doc.id, doc.teamId, doc.title, doc.content);
    } catch (err) {
      // 单条索引失败不阻断文档写入；下次写会 INSERT OR REPLACE 重试
      console.warn("[fts] 团队知识文档索引失败：", (err as Error).message);
    }
  }

  function unindexKnowledgeDoc(id: string): void {
    if (!kbFtsReady) return;
    try {
      // doc_id 是 UNINDEXED 列，直接按它删（无需先查 rowid）
      db.prepare("DELETE FROM team_knowledge_fts WHERE doc_id = ?").run(id);
    } catch (err) {
      console.warn("[fts] 团队知识文档移除索引失败：", (err as Error).message);
    }
  }

  /**
   * 首次启动回填存量消息。
   *
   * 快速路径：FTS 行数 >= 可索引（enc='plain'）行数就直接跳过——每次启动不必全表重扫。
   * 回填按 rowid 分批前进（LIMIT 500），中途失败下次重启能继续（INSERT OR REPLACE 幂等）。
   * 加密消息（enc != 'plain'）永不入索引；明文空占位写空串，保证行数口径可对齐。
   */
  function backfillFts(): void {
    if (!ftsReady) return;
    try {
      const count = (sql: string): number =>
        Number((db.prepare(sql).get() as { c: number }).c);
      const eligible = count("SELECT COUNT(*) AS c FROM messages WHERE enc = 'plain'");
      const indexed = count("SELECT COUNT(*) AS c FROM messages_fts");
      if (indexed >= eligible) return;

      let lastRowid = -1;
      let indexedNow = 0;
      for (;;) {
        const rows = db
          .prepare(
            `SELECT rowid AS rid, id, conv_id, payload FROM messages
             WHERE enc = 'plain' AND rowid > ? ORDER BY rowid LIMIT 500`,
          )
          .all(lastRowid) as Array<{
          rid: number;
          id: string;
          conv_id: string;
          payload: string;
        }>;
        if (rows.length === 0) break;
        for (const r of rows) {
          lastRowid = Number(r.rid);
          indexMessage(r.rid, r.id, r.conv_id, messageText(r.payload));
          indexedNow += 1;
        }
      }
      if (indexedNow > 0) {
        console.log(`[fts] 回填消息索引 ${indexedNow} 条（存量明文消息）`);
      }
    } catch (err) {
      // 回填失败不影响服务启动：索引缺失的部分由线性扫描兜底（搜索可能漏老消息）。
      disableFts(err);
    }
  }

  /**
   * 把用户输入包成 FTS5 字符串字面量。
   * 引号内的一切（AND/OR/NEAR、星号、减号、括号）都按字面量处理；内部 `"` 按 FTS5 规则双写转义。
   * 这样用户输入永远不会变成 FTS 操作符，也不会抛 MATCH 语法错。
   */
  function ftsPhrase(query: string): string {
    return `"${normalizeFtsText(query).replace(/"/g, '""')}"`;
  }

  /**
   * 一次性迁移：老库的 messages_fts 里存的是未归一化原文，光改写入口径救不了存量消息。
   * 用独立 marker 表记录「索引已按空白归一化语义重建过」；首次启动时清空 FTS，让
   * backfillFts 的全量回填重建（行数从 0 开始，快速路径不会误跳过）。
   */
  function migrateFtsWhitespace(): void {
    if (!ftsReady) return;
    try {
      db.exec("CREATE TABLE IF NOT EXISTS fts_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
      const marker = db
        .prepare("SELECT value FROM fts_meta WHERE key = 'messages_ws_normalized'")
        .get() as { value: string } | undefined;
      if (!marker) {
        db.exec("DELETE FROM messages_fts");
        db.exec("INSERT INTO fts_meta(key, value) VALUES ('messages_ws_normalized', '1')");
      }
    } catch (err) {
      disableFts(err);
    }
  }

  /**
   * 把查询词转成 LIKE 子串模式，转义 LIKE 通配符（% / _ / \），
   * 让 `LIKE ? ESCAPE '\'` 的语义对齐内存实现的字面量 includes。
   */
  function likeContains(query: string): string {
    const escaped = query.toLowerCase().replace(/[\\%_]/g, (c) => `\\${c}`);
    return `%${escaped}%`;
  }

  /** messages 行 → Message（listMessages 与 reencrypt 回读共用，防映射口径漂移）。 */
  function rowToMessage(r: {
    id: string;
    conv_id: string;
    sender_type: string;
    sender_id: string;
    payload: string;
    created_at: string;
    // E2E 信封列（Task 2）：enc 迁移列恒有（DEFAULT 'plain'）；cipher/chain_kid/n 可空
    enc?: string | null;
    cipher?: string | null;
    chain_kid?: string | null;
    n?: number | null;
  }): Message {
    return {
      id: r.id,
      conversationId: r.conv_id,
      senderType: r.sender_type as "user" | "agent",
      senderId: r.sender_id,
      payload: JSON.parse(r.payload),
      createdAt: r.created_at,
      // enc 迁移列 NOT NULL DEFAULT 'plain'：老行回读恒 plain；信封可空列 → 缺省不带键
      enc: (r.enc as "plain" | "e2e" | null | undefined) ?? "plain",
      ...(r.cipher != null ? { cipher: r.cipher } : {}),
      ...(r.chain_kid != null ? { chainKid: r.chain_kid } : {}),
      ...(r.n != null ? { n: Number(r.n) } : {}),
    };
  }

  const mustUser = (id: string): User => {
    const row = db
      .prepare("SELECT id, username, display_name, avatar FROM users WHERE id = ?")
      .get(id) as { id: string; username: string; display_name: string; avatar: string | null } | undefined;
    if (!row) throw new Error("user not found");
    return rowToUser(row);
  };

  /* ───────────────── d.92 团队工作台：行映射与可见性判定 ───────────────── */

  type TeamRow = {
    id: string;
    name: string;
    goal: string;
    owner_id: string;
    created_at: string;
    updated_at: string;
  };
  const rowToTeam = (r: TeamRow): WorkspaceTeam => ({
    id: r.id,
    name: r.name,
    goal: r.goal,
    ownerId: r.owner_id,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  });

  type PlanRow = {
    id: string;
    team_id: string;
    title: string;
    detail: string;
    status: string;
    order_index: number;
    created_by: string;
    created_at: string;
    updated_at: string;
  };
  const rowToPlan = (r: PlanRow): TeamPlanItem => ({
    id: r.id,
    teamId: r.team_id,
    title: r.title,
    detail: r.detail,
    status: r.status as TeamItemStatus,
    orderIndex: Number(r.order_index),
    createdBy: r.created_by,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  });

  type TaskRow = {
    id: string;
    team_id: string;
    plan_id: string | null;
    title: string;
    detail: string;
    assignee_id: string | null;
    status: string;
    priority?: string | null;
    created_by: string;
    created_at: string;
    updated_at: string;
    due_at: string | null;
    attachment_file_id: string | null;
    /** d.252：交付结论（旧库迁移后为 ""）。 */
    result?: string | null;
    /** d.252：完成时刻与完成者（旧库迁移后为 null）。 */
    completed_at?: string | null;
    completed_by?: string | null;
    /** d.255：前置任务 id 的 JSON 数组（旧库迁移后为 "[]"）。 */
    blocked_by?: string | null;
    /** d.261：退回原因、退回时刻、退回人（旧库迁移后为 ''/null）。 */
    return_note?: string | null;
  progress?: string | null;
  progress_at?: string | null;
  progress_by?: string | null;
    nudged_at?: string | null;
    nudged_by?: string | null;
    nudge_count?: number | null;
  review_state?: string | null;
  review_note?: string | null;
  reviewed_at?: string | null;
  reviewed_by?: string | null;
    returned_at?: string | null;
    returned_by?: string | null;
  };

  /** 解析 blocked_by 列（坏数据一律当空，不让一条脏记录毁掉整个任务列表）。 */
  const parseBlockedBy = (raw: string | null | undefined): string[] => {
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        .slice(0, 5);
    } catch {
      return [];
    }
  };
  const rowToTask = (r: TaskRow): TeamTask => ({
    id: r.id,
    teamId: r.team_id,
    planId: r.plan_id ?? null,
    title: r.title,
    detail: r.detail,
    assigneeId: r.assignee_id ?? null,
    status: r.status as TeamItemStatus,
    // d.268：老库没有 priority 列时按 normal 读（与内存库同口径）。
    priority: (r.priority as TeamTask["priority"]) ?? "normal",
    createdBy: r.created_by,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    dueAt: r.due_at ?? null,
    attachmentFileId: r.attachment_file_id ?? null,
    result: r.result ?? "",
    completedAt: r.completed_at ?? null,
    completedBy: r.completed_by ?? null,
    blockedBy: parseBlockedBy(r.blocked_by),
    returnNote: r.return_note ?? "",
  progress: r.progress ?? "",
  progressAt: r.progress_at ?? null,
  progressBy: r.progress_by ?? null,
    nudgedAt: r.nudged_at ?? null,
    nudgedBy: r.nudged_by ?? null,
    nudgeCount: r.nudge_count ?? 0,
    // 验收（d.272）：老库没有这一列时按 pending 读。
    reviewState: (r.review_state as TeamTaskReviewState) ?? "pending",
    reviewNote: r.review_note ?? "",
    reviewedAt: r.reviewed_at ?? null,
    reviewedBy: r.reviewed_by ?? null,
    returnedAt: r.returned_at ?? null,
    returnedBy: r.returned_by ?? null,
  });

  /**
   * 校验任务依赖（d.255，与内存实现同口径）：前置必须同团队；不能依赖自己、不能成环。
   * 只校验「依赖表达式」是否合法，不做「前置没完成就禁止开始」的硬阻断。
   */
  const validateBlockers = (
    teamId: string,
    taskId: string | null,
    ids: readonly string[],
  ): "blocker_not_found" | "blocker_cycle" | null => {
    const clean = [...new Set(ids.map((id) => id.trim()).filter((id) => id.length > 0))];
    for (const id of clean) {
      const dep = db.prepare("SELECT team_id FROM team_tasks WHERE id = ?").get(id) as
        | { team_id: string }
        | undefined;
      if (!dep || dep.team_id !== teamId) return "blocker_not_found";
    }
    if (taskId === null) return null;
    const stack = [...clean];
    const visited = new Set<string>();
    while (stack.length > 0) {
      const id = stack.pop() as string;
      if (visited.has(id)) continue;
      visited.add(id);
      if (id === taskId) return "blocker_cycle";
      const row = db.prepare("SELECT blocked_by FROM team_tasks WHERE id = ?").get(id) as
        | { blocked_by: string | null }
        | undefined;
      for (const b of parseBlockedBy(row?.blocked_by)) stack.push(b);
    }
    return null;
  };

  const teamMemberRole = (teamId: string, userId: string): TeamMemberRole | null => {
    const row = db
      .prepare("SELECT role FROM team_members WHERE team_id = ? AND user_id = ?")
      .get(teamId, userId) as { role: string } | undefined;
    return row ? (row.role as TeamMemberRole) : null;
  };

  /** 可见团队：存在且本人是成员；否则 null（app 层一律 404，不泄露存在性）。 */
  /** 团队创建者即组长：只有组长能把任务派给别人（成员可自派 / 认领）。 */
  const isTeamOwner = (teamId: string, userId: string): boolean => {
    const row = db.prepare("SELECT owner_id FROM teams WHERE id = ?").get(teamId) as
      | { owner_id: string }
      | undefined;
    return row?.owner_id === userId;
  };

  const visibleTeam = (teamId: string, actorId: string): WorkspaceTeam | null => {
    const row = db.prepare("SELECT * FROM teams WHERE id = ?").get(teamId) as TeamRow | undefined;
    if (!row) return null;
    if (!teamMemberRole(teamId, actorId)) return null;
    return rowToTeam(row);
  };

  /** 团队内有任何动静就刷新 updated_at：列表按它倒序排（与内存实现同语义）。 */
  const touchTeam = (teamId: string): void => {
    db.prepare("UPDATE teams SET updated_at = ? WHERE id = ?").run(new Date().toISOString(), teamId);
  };

  const snapshotOf = (teamId: string): TeamWorkspaceSnapshot => {
    const teamRow = db.prepare("SELECT * FROM teams WHERE id = ?").get(teamId) as TeamRow | undefined;
    if (!teamRow) throw new Error("team not found");
    const memberRows = db
      .prepare(
        `SELECT u.id, u.username, u.display_name, u.avatar, m.role, m.joined_at
         FROM team_members m JOIN users u ON u.id = m.user_id WHERE m.team_id = ?`,
      )
      .all(teamId) as Array<{
      id: string;
      username: string;
      display_name: string;
      avatar: string | null;
      role: string;
      joined_at: string;
    }>;
    // 成员排序在 JS 里做：SQLite 的排序规则与 JS localeCompare 不同，
    // 放在一处（与内存实现逐字一致）才能保证「两实现同一契约」的断言稳定。
    const members = memberRows
      .map((r) => ({
        user: rowToUser(r),
        role: r.role as TeamMemberRole,
        joinedAt: r.joined_at,
      }))
      .sort(
        (a, b) =>
          (a.role === b.role ? 0 : a.role === "owner" ? -1 : 1) ||
          (a.joinedAt < b.joinedAt ? -1 : a.joinedAt > b.joinedAt ? 1 : 0) ||
          a.user.displayName.localeCompare(b.user.displayName, "zh-Hans-CN") ||
          // 显示名可以重名（用户自己填的）：再用 id 兜底，保证名册顺序稳定、两实现一致。
          a.user.id.localeCompare(b.user.id),
      );
    const plans = (
      db
        .prepare(
          "SELECT * FROM team_plans WHERE team_id = ? ORDER BY order_index ASC, created_at ASC, id ASC",
        )
        .all(teamId) as PlanRow[]
    ).map(rowToPlan);
    const tasks = (
      db
        .prepare("SELECT * FROM team_tasks WHERE team_id = ? ORDER BY created_at ASC, id ASC")
        .all(teamId) as TaskRow[]
    ).map(rowToTask);
    return { team: rowToTeam(teamRow), members, plans, tasks };
  };

  /**
   * 幂等登记唯一内置智能体 + 旧数据迁移（单智能体产品；构造与 index.ts 启动各调一次）。
   *  1) upsert 内置智能体行（owner_id 归 NULL；system_prompt 是部署侧内部字段）；
   *  2) 旧版自建智能体会话改挂内置智能体：conversation_agents 主键 (conv_id, agent_id)，
   *     直接 UPDATE 可能与既有 system 行撞主键，故先 INSERT OR IGNORE 目标行再删旧行；
   *  3) 删除自建 agent 行（owner_id IS NOT NULL）——会话行、成员、消息全部保留。
   * 迁移幂等：重复调用只会重复选中零行。
   */
  const ensureSystemAgentRows = (): void => {
    const upsert = db.prepare(
      `INSERT INTO agents (id, owner_id, name, avatar, description, system_prompt)
       VALUES (?, NULL, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET owner_id = NULL, name = excluded.name,
         avatar = excluded.avatar, description = excluded.description,
         system_prompt = excluded.system_prompt`,
    );
    for (const [id, meta] of Object.entries(SYSTEM_AGENTS)) {
      upsert.run(id, meta.name, meta.avatar, meta.description, meta.systemPrompt);
    }
    // 迁移放在事务里：中途失败整体回滚，不留「旧 agent 已删、会话未改挂」的半截态。
    db.exec("BEGIN");
    try {
      db.prepare(
        `INSERT OR IGNORE INTO conversation_agents (conv_id, agent_id)
         SELECT conv_id, ? FROM conversation_agents WHERE agent_id <> ?`,
      ).run(SYSTEM_AGENT_ID, SYSTEM_AGENT_ID);
      db.prepare("DELETE FROM conversation_agents WHERE agent_id <> ?").run(SYSTEM_AGENT_ID);
      db.prepare("DELETE FROM agents WHERE owner_id IS NOT NULL").run();
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  };
  // 构造即完成单智能体化：直接 new store 的测试/调用方同样得到「名册恒一条」的不变量。
  ensureSystemAgentRows();
  // 老库索引按原文建过：先一次性清空并打标，再回填成归一化文本（幂等）。
  migrateFtsWhitespace();
  // 存量消息回填 FTS（幂等；FTS 不可用时内部直接跳过）。
  backfillFts();

  return {
    close() {
      db.close();
    },

    createUser(username, passwordHash, displayName) {
      const id = randomUUID();
      try {
        db.prepare("INSERT INTO users (id, username, password_hash, display_name) VALUES (?, ?, ?, ?)").run(
          id,
          username,
          passwordHash,
          displayName,
        );
      } catch (e) {
        if (String(e).includes("UNIQUE")) throw new Error("username taken");
        throw e;
      }
      return { id, username, displayName };
    },
    findUserByUsername(username) {
      const row = db
        .prepare("SELECT id, username, display_name, avatar, password_hash FROM users WHERE username = ?")
        .get(username) as
        | { id: string; username: string; display_name: string; avatar: string | null; password_hash: string }
        | undefined;
      return row ? { user: rowToUser(row), passwordHash: row.password_hash } : null;
    },
    findUserById(id) {
      const row = db.prepare("SELECT id, username, display_name, avatar FROM users WHERE id = ?").get(id) as
        | { id: string; username: string; display_name: string; avatar: string | null }
        | undefined;
      return row ? rowToUser(row) : null;
    },
    addSession(tokenDigest, userId, expiresAt = null) {
      db.prepare(
        "INSERT OR REPLACE INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
      ).run(tokenDigest, userId, new Date().toISOString(), expiresAt);
    },
    sessionUserId(tokenDigest) {
      const row = db
        .prepare("SELECT user_id, expires_at FROM sessions WHERE token_hash = ?")
        .get(tokenDigest) as { user_id: string; expires_at: number | bigint | null } | undefined;
      if (!row) return null;
      // NULL = 本列引入前的老会话（不过期）；过了期就顺手删掉，免得死会话越积越多。
      if (row.expires_at !== null && Number(row.expires_at) <= Date.now()) {
        db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenDigest);
        return null;
      }
      return row.user_id;
    },
    deleteSession(tokenDigest) {
      return db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenDigest).changes > 0;
    },
    deleteUserSessions(userId) {
      return Number(
        db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId).changes,
      );
    },
    updateProfile(userId, patch) {
      const existing = db.prepare("SELECT id, username, display_name, avatar FROM users WHERE id = ?").get(userId) as
        | { id: string; username: string; display_name: string; avatar: string | null }
        | undefined;
      if (!existing) throw new Error("user not found");
      const nextAvatar = patch.avatar !== undefined ? patch.avatar : existing.avatar;
      db.prepare("UPDATE users SET display_name = ?, avatar = ? WHERE id = ?").run(patch.displayName, nextAvatar, userId);
      return {
        id: existing.id,
        username: existing.username,
        displayName: patch.displayName,
        ...(nextAvatar != null ? { avatar: nextAvatar } : {}),
      };
    },
    isMember(conversationId, userId) {
      const row = db
        .prepare("SELECT 1 AS x FROM conversation_members WHERE conv_id = ? AND member_id = ?")
        .get(conversationId, userId);
      return !!row;
    },
    conversationAgentId(conversationId) {
      const row = db
        .prepare("SELECT agent_id FROM conversation_agents WHERE conv_id = ? LIMIT 1")
        .get(conversationId) as { agent_id: string } | undefined;
      return row?.agent_id ?? null;
    },
    addMessage(conversationId, senderType, senderId, payload, envelope) {
      const conv = db.prepare("SELECT id FROM conversations WHERE id = ?").get(conversationId);
      if (!conv) throw new Error("conversation not found");
      const msg: Message = {
        id: randomUUID(),
        conversationId,
        senderType,
        senderId,
        payload,
        createdAt: new Date().toISOString(),
        // 信封（E2E Task 2）：省略 envelope → plain；列值与回读映射同口径
        enc: envelope?.enc ?? "plain",
        ...(envelope?.cipher !== undefined ? { cipher: envelope.cipher } : {}),
        ...(envelope?.chainKid !== undefined ? { chainKid: envelope.chainKid } : {}),
        ...(envelope?.n !== undefined ? { n: envelope.n } : {}),
      };
      const inserted = db.prepare(
        `INSERT INTO messages (id, conv_id, sender_type, sender_id, payload, reply_to, created_at, recalled_at, enc, cipher, chain_kid, n)
         VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?)`,
      ).run(
        msg.id,
        conversationId,
        senderType,
        senderId,
        JSON.stringify(payload),
        null,
        msg.createdAt,
        msg.enc,
        envelope?.cipher ?? null,
        envelope?.chainKid ?? null,
        envelope?.n ?? null,
      );
      // 明文消息立即进全文索引（写入后就能搜到）；e2e 信封服务端只有密文，不入索引。
      if (msg.enc === "plain") {
        indexMessage(inserted.lastInsertRowid, msg.id, conversationId, payload.text);
      }
      return msg;
    },
    listMessages(conversationId, limit) {
      const conv = db.prepare("SELECT id FROM conversations WHERE id = ?").get(conversationId);
      if (!conv) throw new Error("conversation not found");
      const rows = (
        limit
          ? db
              .prepare("SELECT * FROM messages WHERE conv_id = ? ORDER BY created_at DESC, rowid DESC LIMIT ?")
              .all(conversationId, limit)
          : db.prepare("SELECT * FROM messages WHERE conv_id = ? ORDER BY created_at ASC, rowid ASC").all(conversationId)
      ) as Parameters<typeof rowToMessage>[0][];
      const ordered = limit ? [...rows].reverse() : rows;
      return ordered.map(rowToMessage);
    },
    deleteMessages(conversationId, ids) {
      const conv = db.prepare("SELECT id FROM conversations WHERE id = ?").get(conversationId);
      if (!conv) throw new Error("conversation not found");
      // 去重 + 丢空串：同一个 id 传两次不该让 changes 少算；空 id 直接忽略（不让 SQL 里出现 "" 条件）。
      const unique = [...new Set(ids.filter((id) => typeof id === "string" && id.length > 0))];
      if (unique.length === 0) return 0;
      // 分批跑 IN：SQLite 的变量上限是 999，请求体上限 500 已经挡住大部分，
      // 这里再切一次更稳（调用方也可能不是 HTTP，比如测试直接传大数组）。
      const CHUNK = 400;
      let removed = 0;
      for (let start = 0; start < unique.length; start += CHUNK) {
        const slice = unique.slice(start, start + CHUNK);
        const placeholders = slice.map(() => "?").join(",");
        const rows = db
          .prepare(`SELECT rowid AS rid FROM messages WHERE conv_id = ? AND id IN (${placeholders})`)
          .all(conversationId, ...slice) as { rid: number }[];
        if (rows.length === 0) continue;
        runTx(() => {
          db.prepare(`DELETE FROM messages WHERE conv_id = ? AND id IN (${placeholders})`).run(
            conversationId,
            ...slice,
          );
          for (const row of rows) unindexMessage(row.rid);
        });
        removed += rows.length;
      }
      return removed;
    },
    reencryptMessage(messageId, userId, envelope) {
      // 单条件 UPDATE 完成鉴权与写入（sender + enc='plain'）→ 原子替换信封四字段，
      // 并在**同一条 UPDATE** 内清明文：payload 置 {"text":""} 占位（列 NOT NULL 不能
      // 置 NULL）、reply_to 置 NULL——出站 listMessages 对 e2e 不再含原文。
      // changes=0 时回读分类三态（sender 先于 enc 判，与内存实现同优先级）。
      // FTS 索引同事务删除：重加密后服务端不再有明文，索引里也不能留（否则搜索会命中
      // 用户以为已经加密的内容）。
      const rowidRow = db.prepare("SELECT rowid AS rid FROM messages WHERE id = ?").get(messageId) as
        | { rid: number }
        | undefined;
      const res = runTx(() => {
        const updated = db
          .prepare(
            `UPDATE messages SET enc = 'e2e', cipher = ?, chain_kid = ?, n = ?,
               payload = ?, reply_to = NULL
             WHERE id = ? AND sender_id = ? AND enc = 'plain'`,
          )
          .run(
            envelope.cipher,
            envelope.chainKid ?? null,
            envelope.n ?? null,
            JSON.stringify({ text: "" }),
            messageId,
            userId,
          );
        if (updated.changes > 0 && rowidRow) unindexMessage(rowidRow.rid);
        return updated;
      });
      if (res.changes > 0) {
        const row = db.prepare("SELECT * FROM messages WHERE id = ?").get(messageId) as
          | Parameters<typeof rowToMessage>[0]
          | undefined;
        if (row) return { ok: true, message: rowToMessage(row) };
        return { ok: false, reason: "not_found" }; // 刚更新成功却回读缺失：理论不可达，兜底
      }
      const row = db.prepare("SELECT sender_id, enc FROM messages WHERE id = ?").get(messageId) as
        | { sender_id: string; enc: string }
        | undefined;
      if (!row) return { ok: false, reason: "not_found" };
      if (row.sender_id !== userId) return { ok: false, reason: "forbidden" };
      return { ok: false, reason: "conflict" };
    },
    searchMessages(query, options) {
      // 没有索引就走线性扫描（app 层看到 null 即回退）。
      if (!ftsReady) return null;
      // trigram 以 3 字符为最小索引单元：更短的词（如「ab」）在 FTS 里永远搜不到，
      // 交给线性扫描，语义与内存实现一致。
      if (Array.from(query).length < 3) return null;
      const { conversationIds, limit, maxScanned } = options;
      if (conversationIds.length === 0) return { hits: [], truncated: false, scanned: 0 };

      const placeholders = conversationIds.map(() => "?").join(", ");
      let rows: Array<{
        message_id: string;
        conv_id: string;
        text: string;
        sender_type: string;
        created_at: string;
      }>;
      try {
        // 只碰用户所在的会话（IN 收口），多取一条用于判断是否因扫描上限被截断。
        // d.412.4.193：把「每会话只取最新一条命中」下沉到 SQL 层（ROW_NUMBER 分区）。
        // 旧实现是「全局按时间倒序 LIMIT maxScanned+1 → slice → JS 再按会话去重」，
        // 若某会话的大量近期命中占满窗口，其他会话的命中会被 slice 挤掉、静默丢失。
        // 现在内层先按会话取一条，LIMIT 作用于去重后的会话列表（上限 200），不再串台。
        rows = db
          .prepare(
            `SELECT message_id, conv_id, text, sender_type, created_at FROM (
               SELECT messages_fts.message_id AS message_id, messages_fts.conv_id AS conv_id,
                      messages_fts.text AS text, m.sender_type AS sender_type,
                      m.created_at AS created_at, m.rowid AS rid,
                      ROW_NUMBER() OVER (
                        PARTITION BY messages_fts.conv_id
                        ORDER BY m.created_at DESC, m.rowid DESC
                      ) AS rn
               FROM messages_fts JOIN messages m ON m.rowid = messages_fts.rowid
               WHERE messages_fts MATCH ? AND messages_fts.conv_id IN (${placeholders})
             )
             WHERE rn = 1
             ORDER BY created_at DESC, rid DESC
             LIMIT ?`,
          )
          .all(ftsPhrase(query), ...conversationIds, maxScanned + 1) as typeof rows;
      } catch (err) {
        // 语法/索引损坏：立刻降级，本次与以后都走线性扫描（搜索不能因此 500）。
        disableFts(err);
        return null;
      }

      const truncated = rows.length > maxScanned;
      if (truncated) rows = rows.slice(0, maxScanned);
      // 同一会话只保留最新一条：结果按时间倒序，第一次遇到某会话的那条就是最新命中。
      const newest = new Map<string, MessageSearchHit>();
      for (const r of rows) {
        if (newest.has(r.conv_id)) continue;
        newest.set(r.conv_id, {
          conversationId: r.conv_id,
          messageId: r.message_id,
          senderType: r.sender_type,
          createdAt: r.created_at,
          text: r.text ?? "",
        });
      }
      // 输出顺序按会话最近活跃（调用方给的顺序），与旧扫描口径一致；
      // limit 截的是「前 N 个有命中的会话」，而不是全局前 N 条消息。
      const hits: MessageSearchHit[] = [];
      for (const id of conversationIds) {
        const hit = newest.get(id);
        if (!hit) continue;
        hits.push(hit);
        if (hits.length >= limit) break;
      }
      return { hits, truncated, scanned: rows.length };
    },
    upsertE2eDevice(userId, device) {
      // (user_id, ik_ecdh) 主键冲突 → 覆盖（SPK 轮换）；UPDATE 不动 rowid → 设备序保持
      db.prepare(
        `INSERT INTO e2e_keys (user_id, ik_ecdh, ik_sign, spk_pub, spk_sig, spk_created_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, ik_ecdh) DO UPDATE SET
           ik_sign = excluded.ik_sign, spk_pub = excluded.spk_pub,
           spk_sig = excluded.spk_sig, spk_created_at = excluded.spk_created_at`,
      ).run(userId, device.ikEcdh, device.ikSign, device.spk.pub, device.spk.sig, device.spk.createdAt);
    },
    listE2eKeys() {
      // rowid 序 = 登记序（同内存 Map 插入序口径；冲突 UPDATE 保留原 rowid）
      const rows = db
        .prepare(
          `SELECT user_id, ik_ecdh, ik_sign, spk_pub, spk_sig, spk_created_at
           FROM e2e_keys ORDER BY rowid`,
        )
        .all() as {
        user_id: string;
        ik_ecdh: string;
        ik_sign: string;
        spk_pub: string;
        spk_sig: string;
        spk_created_at: number;
      }[];
      const out: Record<string, E2eDeviceKeys[]> = {};
      for (const r of rows) {
        (out[r.user_id] ??= []).push({
          ikEcdh: r.ik_ecdh,
          ikSign: r.ik_sign,
          spk: { pub: r.spk_pub, sig: r.spk_sig, createdAt: Number(r.spk_created_at) },
        });
      }
      return out;
    },
    listConversations(userId) {
      // d.412.4.181：原来每条会话各查一次最近消息时间 + 一次 agent（N 条 = 1+2N 次 prepare/查询）。
      // 合成单条语句：LEFT JOIN 语义靠子查询收敛到每会话一个 agent，INNER JOIN agents 保留
      // 「agent 已删则不出此会话」的口径；最近消息时间用相关子查询。ORDER BY c.rowid 对齐
      // 原来无 ORDER BY 时的 conversations 扫描顺序（行 = 建表插入序）。
      const rows = db
        .prepare(
          `SELECT c.id, c.title, c.workspace,
                  (SELECT created_at FROM messages WHERE conv_id = c.id
                   ORDER BY created_at DESC LIMIT 1) AS last_message_at,
                  a.id AS a_id, a.owner_id AS a_owner_id, a.name AS a_name,
                  a.avatar AS a_avatar, a.description AS a_description
           FROM conversations c
           JOIN conversation_members m ON m.conv_id = c.id
           JOIN (SELECT conv_id, MIN(agent_id) AS agent_id FROM conversation_agents GROUP BY conv_id) ca
             ON ca.conv_id = c.id
           JOIN agents a ON a.id = ca.agent_id
           WHERE m.member_id = ? AND c.kind = 'agent'
           ORDER BY c.rowid`,
        )
        .all(userId) as {
        id: string;
        title: string | null;
        workspace: string | null;
        last_message_at: string | null;
        a_id: string;
        a_owner_id: string | null;
        a_name: string;
        a_avatar: string | null;
        a_description: string;
      }[];
      const out: Conversation[] = [];
      for (const r of rows) {
        out.push({
          id: r.id,
          type: "agent",
          agent: rowToAgent({
            id: r.a_id,
            owner_id: r.a_owner_id,
            name: r.a_name,
            avatar: r.a_avatar,
            description: r.a_description,
          }),
          ...(r.title ? { title: r.title } : {}),
          ...(r.workspace ? { workspace: r.workspace } : {}),
          // 智能体会话没有「别人发来」的概念，未读恒为 0（读状态随人类 IM 一起删除）。
          unreadCount: 0,
          lastMessageAt: r.last_message_at,
        });
      }
      return out;
    },
    deleteConversation(conversationId, userId) {
      const conv = db.prepare("SELECT id FROM conversations WHERE id = ?").get(conversationId);
      if (!conv) throw new Error("conversation not found");
      const member = db
        .prepare("SELECT 1 FROM conversation_members WHERE conv_id = ? AND member_id = ?")
        .get(conversationId, userId);
      if (!member) throw new Error("forbidden");
      // 先删消息/关联再删会话；显式事务保证中途失败不留半截会话（node:sqlite 无 transaction 助手）。
      db.exec("BEGIN");
      try {
        db.prepare("DELETE FROM messages WHERE conv_id = ?").run(conversationId);
        // 全文索引同事务清掉：否则删掉的会话仍会出现在搜索结果里。
        unindexConversation(conversationId);
        db.prepare("DELETE FROM message_reads WHERE conv_id = ?").run(conversationId);
        db.prepare("DELETE FROM conversation_members WHERE conv_id = ?").run(conversationId);
        db.prepare("DELETE FROM conversation_agents WHERE conv_id = ?").run(conversationId);
        db.prepare("DELETE FROM conversations WHERE id = ?").run(conversationId);
        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
    },
    updateConversationTitle(conversationId, userId, title) {
      const conv = db.prepare("SELECT id FROM conversations WHERE id = ?").get(conversationId);
      if (!conv) return false;
      const member = db
        .prepare("SELECT 1 FROM conversation_members WHERE conv_id = ? AND member_id = ?")
        .get(conversationId, userId);
      if (!member) return false;
      const next = clipByCodePoints(title.trim(), 80);
      db.prepare("UPDATE conversations SET title = ? WHERE id = ?").run(next || null, conversationId);
      return true;
    },
    updateConversationWorkspace(conversationId, userId, workspace) {
      const conv = db.prepare("SELECT id FROM conversations WHERE id = ?").get(conversationId);
      if (!conv) throw new Error("conversation not found");
      const member = db
        .prepare("SELECT 1 FROM conversation_members WHERE conv_id = ? AND member_id = ?")
        .get(conversationId, userId);
      if (!member) return false;
      const next = clipByCodePoints((workspace ?? "").trim(), 1024);
      db.prepare("UPDATE conversations SET workspace = ? WHERE id = ?").run(next || null, conversationId);
      return true;
    },
    listWorkspaces(userId) {
      mustUser(userId);
      const rows = db
        .prepare(
          // 同一毫秒加的多个工作区要有确定顺序（否则每次刷新列表会跳）：updated_at 并列时按 path。
          "SELECT path, updated_at FROM workspaces WHERE user_id = ? ORDER BY updated_at DESC, path ASC",
        )
        .all(userId) as { path: string; updated_at: string }[];
      return rows.map((r) => ({ path: r.path, updatedAt: r.updated_at }));
    },
    addWorkspace(userId, path) {
      mustUser(userId);
      const next = clipByCodePoints(path.trim(), 1024);
      if (!next) throw new Error("invalid path");
      const now = new Date().toISOString();
      // 同一路径幂等：已存在只刷新 updated_at，不报错、不改 created_at。
      db.prepare(
        `INSERT INTO workspaces (user_id, path, created_at, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(user_id, path) DO UPDATE SET updated_at = excluded.updated_at`,
      ).run(userId, next, now, now);
      return { path: next, updatedAt: now };
    },
    removeWorkspace(userId, path) {
      mustUser(userId);
      const next = clipByCodePoints(path.trim(), 1024);
      const inUse = db
        .prepare(
          `SELECT 1 FROM conversations c JOIN conversation_members m ON m.conv_id = c.id
           WHERE m.member_id = ? AND c.workspace = ? LIMIT 1`,
        )
        .get(userId, next);
      if (inUse) throw new Error("workspace in use");
      db.prepare("DELETE FROM workspaces WHERE user_id = ? AND path = ?").run(userId, next);
    },
    createAgentConversation(userId, _agentId, options = {}) {
      mustUser(userId);
      // 单智能体产品：忽略传入 agentId（旧客户端可能仍传自建 id），一律挂唯一内置智能体；
      // 构造时 ensureSystemAgentRows 已保证该行存在，此处不再做名册/属主校验。
      const row = db
        .prepare("SELECT id, owner_id, name, avatar, description FROM agents WHERE id = ?")
        .get(SYSTEM_AGENT_ID) as AgentRow | undefined;
      if (!row) throw new Error("agent not found");
      const agent = rowToAgent(row);
      // 幂等：同用户与同 agent 只留一个会话。conversation_agents 存「会话挂了哪些 agent」，
      // agent 一对一恰好只挂一个，据此反查即可，不必另建映射表。
      const title = clipByCodePoints((options.title ?? "").trim(), 80);
      const workspace = clipByCodePoints((options.workspace ?? "").trim(), 1024);
      if (!options.fresh) {
        const existing = db
          .prepare(
            `SELECT c.id FROM conversations c
             JOIN conversation_members m ON m.conv_id = c.id AND m.member_id = ?
             JOIN conversation_agents ca ON ca.conv_id = c.id AND ca.agent_id = ?
             WHERE c.kind = 'agent'`,
          )
          .get(userId, SYSTEM_AGENT_ID) as { id: string } | undefined;
        if (existing) return { id: existing.id, type: "agent", agent };
      }
      const id = randomUUID();
      db.prepare("INSERT INTO conversations (id, kind, title, workspace) VALUES (?, 'agent', ?, ?)").run(
        id,
        title || null,
        workspace || null,
      );
      db.prepare("INSERT INTO conversation_members (conv_id, member_id) VALUES (?, ?)").run(id, userId);
      db.prepare("INSERT OR IGNORE INTO conversation_agents (conv_id, agent_id) VALUES (?, ?)").run(
        id,
        SYSTEM_AGENT_ID,
      );
      return { id, type: "agent", agent };
    },
    listAgents() {
      // 单智能体产品：只读内置智能体那唯一一行。
      // 永不 SELECT system_prompt：系统提示词是部署侧内部字段，名册 API 契约不含它。
      const row = db
        .prepare("SELECT id, owner_id, name, avatar, description FROM agents WHERE id = ?")
        .get(SYSTEM_AGENT_ID) as AgentRow | undefined;
      return row ? [rowToAgent(row)] : [];
    },
    // —— M4 共享文件（shared_files 表；行结构 ↔ SharedFileMeta 映射同 users 行的 rowTo* 口径）——
    addFile(meta, contentBase64) {
      db.prepare(
        "INSERT INTO shared_files (id, owner, name, mime, size, updated_at, content_base64) VALUES (?, ?, ?, ?, ?, ?, ?)",
      ).run(meta.id, meta.owner, meta.name, meta.mime, meta.size, meta.updatedAt, contentBase64);
      return meta;
    },
    getFile(id) {
      const row = db
        .prepare("SELECT id, owner, name, mime, size, updated_at, content_base64 FROM shared_files WHERE id = ?")
        .get(id) as
        | { id: string; owner: string; name: string; mime: string; size: number; updated_at: string; content_base64: string }
        | undefined;
      if (!row) return null;
      return {
        meta: { id: row.id, owner: row.owner, name: row.name, mime: row.mime, size: row.size, updatedAt: row.updated_at },
        contentBase64: row.content_base64,
      };
    },
    listFiles() {
      const rows = db
        // updatedAt 相同时按 id 兜底，避免同毫秒上传的文件顺序随 rowid 漂移（与内存版同口径，d.412.4.207）。
        .prepare("SELECT id, owner, name, mime, size, updated_at FROM shared_files ORDER BY updated_at DESC, id ASC")
        .all() as Array<{ id: string; owner: string; name: string; mime: string; size: number; updated_at: string }>;
      return rows.map((row) => ({ id: row.id, owner: row.owner, name: row.name, mime: row.mime, size: row.size, updatedAt: row.updated_at }));
    },
    deleteFile(id) {
      return db.prepare("DELETE FROM shared_files WHERE id = ?").run(id).changes > 0;
    },
    detachTeamAttachment(fileId) {
      return Number(
        db
          .prepare(
            "UPDATE team_tasks SET attachment_file_id = NULL, updated_at = ? WHERE attachment_file_id = ?",
          )
          .run(new Date().toISOString(), fileId).changes,
      );
    },
    userFileBytes(ownerUsername) {
      const row = db
        .prepare("SELECT COALESCE(SUM(size), 0) AS total FROM shared_files WHERE owner = ?")
        .get(ownerUsername) as { total: number };
      return row.total;
    },
    touchUser(userId) {
      db.prepare("UPDATE users SET last_seen_at = ? WHERE id = ?").run(new Date().toISOString(), userId);
    },
    listTeamMembers() {
      const rows = db
        .prepare(
          `SELECT id, username, display_name, avatar, last_seen_at FROM users
           ORDER BY last_seen_at IS NULL, last_seen_at DESC, display_name COLLATE NOCASE`,
        )
        .all() as Array<{
        id: string;
        username: string;
        display_name: string;
        avatar: string | null;
        last_seen_at: string | null;
      }>;
      return rows.map((r) => ({ user: rowToUser(r), lastSeenAt: r.last_seen_at ?? null }));
    },
    listTeamCollaborators(viewerId) {
      // viewer 自己 + 与之共享至少一个工作台团队的人（跨队不串、去重）。
      // 排序放在 JS 里用与内存实现逐字相同的比较器：SQLite 的 COLLATE NOCASE 与
      // JS 的 localeCompare("zh-Hans-CN") 对中文显示名不等价，两 Store 必须同序。
      const rows = db
        .prepare(
          `SELECT DISTINCT u.id, u.username, u.display_name, u.avatar, u.last_seen_at
             FROM users u
            WHERE u.id = ?
               OR u.id IN (
                    SELECT m2.user_id
                      FROM team_members m1
                      JOIN team_members m2 ON m2.team_id = m1.team_id
                     WHERE m1.user_id = ?
                  )`,
        )
        .all(viewerId, viewerId) as Array<{
        id: string;
        username: string;
        display_name: string;
        avatar: string | null;
        last_seen_at: string | null;
      }>;
      return rows
        .map((r) => ({ user: rowToUser(r), lastSeenAt: r.last_seen_at ?? null }))
        .sort((a, b) => {
          if (a.lastSeenAt !== b.lastSeenAt) {
            if (a.lastSeenAt === null) return 1;
            if (b.lastSeenAt === null) return -1;
            return a.lastSeenAt < b.lastSeenAt ? 1 : -1;
          }
          return a.user.displayName.localeCompare(b.user.displayName, "zh-Hans-CN");
        });
    },
    addTeamActivity(actorId, input: TeamActivityInput) {
      mustUser(actorId);
      const now = new Date().toISOString();
      const res = db
        .prepare(
          `INSERT OR IGNORE INTO team_activities
             (id, actor_id, kind, title, detail, status, source_id, occurred_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          randomUUID(),
          actorId,
          input.kind,
          input.title,
          input.detail ?? null,
          input.status ?? null,
          input.sourceId,
          input.occurredAt,
          now,
        );
      if (res.changes === 0 && input.kind === "agenda") {
        // 日程档位随时间的推移会变（今天到期 → 已逾期），sourceId 稳定但展示字段要跟着刷新，
        // 否则 INSERT OR IGNORE 会把这一行永远冻结在首次上报时的档位（W2-01，内存 Store 同语义）。
        // detail/status 与内存版一致按「省略即保留」处理：老客户端重传省略这两字段时不能被清成 null
        // （null 会让 listTeamActivities 丢弃整键，造成档位/说明静默丢失）。列名硬编码、值走绑定。
        const sets = ["title = ?", "occurred_at = ?"];
        const vals: SQLInputValue[] = [input.title, input.occurredAt];
        if (input.detail !== undefined) {
          sets.push("detail = ?");
          vals.push(input.detail);
        }
        if (input.status !== undefined) {
          sets.push("status = ?");
          vals.push(input.status);
        }
        vals.push(actorId, input.sourceId);
        db.prepare(
          `UPDATE team_activities SET ${sets.join(", ")} WHERE actor_id = ? AND source_id = ?`,
        ).run(...vals);
      }
      return res.changes > 0;
    },
    listTeamActivities(opts = {}) {
      const limit = Math.min(100, Math.max(1, opts.limit ?? 50));
      const where: string[] = [];
      const params: string[] = [];
      if (opts.before) {
        if (opts.beforeId) {
          // 组合游标：同 occurredAt 的剩余条目按 id 继续翻（内存 Store 同语义）
          where.push("(occurred_at < ? OR (occurred_at = ? AND id < ?))");
          params.push(opts.before, opts.before, opts.beforeId);
        } else {
          where.push("occurred_at < ?");
          params.push(opts.before);
        }
      }
      if (opts.actorId) {
        where.push("actor_id = ?");
        params.push(opts.actorId);
      }
      // 可见范围进 SQL：不能先 LIMIT 再过滤，否则不可见成员的行会占掉名额。
      if (opts.actorIds) {
        if (opts.actorIds.length === 0) return [];
        where.push(`actor_id IN (${opts.actorIds.map(() => "?").join(", ")})`);
        params.push(...opts.actorIds);
      }
      const sql = `SELECT id, actor_id, kind, title, detail, status, source_id, occurred_at, created_at
                   FROM team_activities
                   ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
                   ORDER BY occurred_at DESC, id DESC
                   LIMIT ?`;
      const rows = db.prepare(sql).all(...params, limit) as Array<{
        id: string;
        actor_id: string;
        kind: TeamActivity["kind"];
        title: string;
        detail: string | null;
        status: string | null;
        source_id: string;
        occurred_at: string;
        created_at: string;
      }>;
      return rows.map((r) => ({
        id: r.id,
        actorId: r.actor_id,
        kind: r.kind,
        title: r.title,
        ...(r.detail != null ? { detail: r.detail } : {}),
        ...(r.status != null ? { status: r.status } : {}),
        sourceId: r.source_id,
        occurredAt: r.occurred_at,
        createdAt: r.created_at,
      }));
    },
    countTeamActivities(actorId) {
      const row = db
        .prepare("SELECT COUNT(*) AS n FROM team_activities WHERE actor_id = ?")
        .get(actorId) as { n: number } | undefined;
      return Number(row?.n ?? 0);
    },
    clearTeamActivities(actorId) {
      return Number(db.prepare("DELETE FROM team_activities WHERE actor_id = ?").run(actorId).changes);
    },
    purgeTeamActivities(before) {
      // occurred_at 入库前已归一成 UTC ISO 毫秒形态，字典序即时间序（与内存实现同口径）。
      return Number(
        db.prepare("DELETE FROM team_activities WHERE occurred_at < ?").run(before).changes,
      );
    },
    setTeamActivityClearedAt(actorId, at) {
      mustUser(actorId);
      db.prepare(
        `INSERT INTO team_activity_clears (actor_id, cleared_at) VALUES (?, ?)
         ON CONFLICT(actor_id) DO UPDATE SET cleared_at = excluded.cleared_at`,
      ).run(actorId, at);
    },
    getTeamActivityClearedAt(actorId) {
      const row = db
        .prepare("SELECT cleared_at FROM team_activity_clears WHERE actor_id = ?")
        .get(actorId) as { cleared_at: number } | undefined;
      return row === undefined ? null : Number(row.cleared_at);
    },
    upsertTeamUsage(actorId, input: TeamUsageInput) {
      mustUser(actorId);
      // 覆盖更新：客户端上报的是「该日该模型累计值」，不是增量（重复上报不会翻倍）。
      db.prepare(
        `INSERT INTO team_usage (actor_id, date, model, tokens, unreported, connections, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(actor_id, date, model) DO UPDATE SET
           tokens = excluded.tokens,
           unreported = excluded.unreported,
           connections = excluded.connections,
           updated_at = excluded.updated_at`,
      ).run(
        actorId,
        input.date,
        input.model,
        input.tokens,
        input.unreported ?? 0,
        JSON.stringify(input.connections ?? []),
        new Date().toISOString(),
      );
    },
    listTeamUsage({ from, to, actorIds }) {
      // 可见范围进 SQL（同 listTeamActivities）：先过滤再排序，不可见成员的数据不参与聚合。
      let sql = `SELECT actor_id, date, model, tokens, unreported, connections
           FROM team_usage WHERE date >= ? AND date <= ?`;
      const params: Array<string | number> = [from, to];
      if (actorIds) {
        if (actorIds.length === 0) return [];
        sql += ` AND actor_id IN (${actorIds.map(() => "?").join(", ")})`;
        params.push(...actorIds);
      }
      sql += " ORDER BY date ASC, actor_id ASC, model ASC";
      const rows = db.prepare(sql).all(...params) as Array<{
        actor_id: string;
        date: string;
        model: string;
        tokens: number | null;
        unreported: number;
        connections: string;
      }>;
      return rows.map((r) => {
        let connections: string[] = [];
        try {
          const parsed: unknown = JSON.parse(r.connections);
          if (Array.isArray(parsed)) connections = parsed.filter((x): x is string => typeof x === "string");
        } catch {
          connections = []; // 坏数据不整段失败：连接名只是展示用
        }
        const row: TeamUsageRow = {
          actorId: r.actor_id,
          date: r.date,
          model: r.model,
          tokens: typeof r.tokens === "number" ? r.tokens : null,
          unreported: Number(r.unreported) || 0,
          connections,
        };
        return row;
      });
    },
    clearTeamUsage(actorId) {
      return Number(db.prepare("DELETE FROM team_usage WHERE actor_id = ?").run(actorId).changes);
    },
    setTeamUsageClearedAt(actorId, at) {
      mustUser(actorId);
      db.prepare(
        `INSERT INTO team_usage_clears (actor_id, cleared_at) VALUES (?, ?)
         ON CONFLICT(actor_id) DO UPDATE SET cleared_at = excluded.cleared_at`,
      ).run(actorId, at);
    },
    getTeamUsageClearedAt(actorId) {
      const row = db
        .prepare("SELECT cleared_at FROM team_usage_clears WHERE actor_id = ?")
        .get(actorId) as { cleared_at: number } | undefined;
      return row === undefined ? null : Number(row.cleared_at);
    },
    listWorkspaceTeams(userId) {
      const rows = db
        .prepare(
          `SELECT t.* FROM teams t JOIN team_members m ON m.team_id = t.id
           WHERE m.user_id = ? ORDER BY t.updated_at DESC, t.id ASC`,
        )
        .all(userId) as TeamRow[];
      return rows.map(rowToTeam);
    },
    listTeamBriefs(userId) {
      // 成员顺序在 JS 侧用 sortTeamBriefMembers 统一（d.412.4.189）：
      // 这里只按团队排序；若把成员塞进 SQL 的 ORDER BY，BINARY 下 'member' < 'owner'
      // 会让组长垫底，与内存实现相反。两实现必须共用同一套成员口径。
      const rows = db
        .prepare(
          `SELECT t.id AS team_id, t.name AS team_name, t.goal AS team_goal, t.owner_id,
                  u.id AS user_id, u.display_name, m.role AS member_role
           FROM teams t
           JOIN team_members me ON me.team_id = t.id AND me.user_id = ?
           JOIN team_members m ON m.team_id = t.id
           JOIN users u ON u.id = m.user_id
           ORDER BY t.updated_at DESC, t.id ASC`,
        )
        .all(userId) as {
        team_id: string;
        team_name: string;
        team_goal: string;
        owner_id: string;
        user_id: string;
        display_name: string;
        member_role: TeamMemberRole;
      }[];
      const briefs = new Map<string, TeamBrief>();
      for (const row of rows) {
        let brief = briefs.get(row.team_id);
        if (brief === undefined) {
          brief = {
            id: row.team_id,
            name: row.team_name,
            goal: row.team_goal,
            ownerId: row.owner_id,
            role: row.owner_id === userId ? "owner" : "member",
            members: [],
            counts: { open: 0, done: 0, overdue: 0, unassigned: 0, blocked: 0 },
          };
          briefs.set(row.team_id, brief);
        }
        brief.members.push({
          id: row.user_id,
          displayName: row.display_name,
          role: row.member_role,
          open: 0,
        });
      }
      // d.256：概览按团队一次性算好（任务表按 team_id 查，团队数量很小）。
      for (const brief of briefs.values()) {
        const taskRows = db
          .prepare("SELECT * FROM team_tasks WHERE team_id = ?")
          .all(brief.id) as TaskRow[];
        const summary = summarizeTeamTasks(taskRows.map(rowToTask));
        brief.counts = summary.counts;
        // 与内存实现同口径：组长在前、同类按中文名排序（d.412.4.189）。
        // 不能靠 SQL 的 `ORDER BY role ASC`——BINARY 下 'member' < 'owner' 会让组长垫底，
        // 组长被 web/teamBrief.ts 的 slice(0,10) 截掉后模型就看不到「谁是组长」。
        brief.members = sortTeamBriefMembers(brief.members);
        for (const member of brief.members) {
          member.open = summary.perMember.get(member.id) ?? 0;
        }
      }
      return [...briefs.values()];
    },
    getWorkspaceTeam(teamId, userId) {
      return visibleTeam(teamId, userId) ? snapshotOf(teamId) : null;
    },
    createWorkspaceTeam(ownerId, body) {
      const id = randomUUID();
      const at = new Date().toISOString();
      return runTx(() => {
        db.prepare(
          "INSERT INTO teams (id, name, goal, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
        ).run(id, body.name, body.goal ?? "", ownerId, at, at);
        db.prepare(
          "INSERT INTO team_members (team_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)",
        ).run(id, ownerId, "owner", at);
        return snapshotOf(id);
      });
    },
    updateWorkspaceTeam(teamId, actorId, body) {
      const team = visibleTeam(teamId, actorId);
      if (!team) return null;
      if (team.ownerId !== actorId) return "forbidden";
      db.prepare("UPDATE teams SET name = ?, goal = ?, updated_at = ? WHERE id = ?").run(
        body.name ?? team.name,
        body.goal ?? team.goal,
        new Date().toISOString(),
        teamId,
      );
      return snapshotOf(teamId);
    },
    deleteWorkspaceTeam(teamId, actorId) {
      const team = visibleTeam(teamId, actorId);
      if (!team) return null;
      if (team.ownerId !== actorId) return "forbidden";
      // 显式级联：建表时没加外键（内存实现也无法表达），四个删除口要一起清干净。
      // 必须在事务里：断在删 teams 之前就会留下「有 team 行、没成员行」的孤儿团队。
      return runTx(() => {
        // 团队知识库：索引与文档一起清（doc_id 是 FTS 的 UNINDEXED 列，按 team_id 扫一遍）
        if (kbFtsReady) {
          const docs = db
            .prepare("SELECT id FROM team_knowledge_docs WHERE team_id = ?")
            .all(teamId) as Array<{ id: string }>;
          for (const d of docs) unindexKnowledgeDoc(d.id);
        }
        db.prepare("DELETE FROM team_knowledge_docs WHERE team_id = ?").run(teamId);
        // 加入申请：团队没了，待审/历史申请一并清掉（显式级联）
        db.prepare("DELETE FROM team_join_requests WHERE team_id = ?").run(teamId);
        // 任务讨论/动态：建表时没外键，按团队显式级联清掉，不留孤儿（与内存实现同口径）
        db.prepare("DELETE FROM team_task_comments WHERE team_id = ?").run(teamId);
        db.prepare("DELETE FROM team_events WHERE team_id = ?").run(teamId);
        db.prepare("DELETE FROM team_tasks WHERE team_id = ?").run(teamId);
        db.prepare("DELETE FROM team_plans WHERE team_id = ?").run(teamId);
        db.prepare("DELETE FROM team_members WHERE team_id = ?").run(teamId);
        db.prepare("DELETE FROM teams WHERE id = ?").run(teamId);
        return true;
      });
    },
    addWorkspaceMember(teamId, actorId, username) {
      const team = visibleTeam(teamId, actorId);
      if (!team) return null;
      if (team.ownerId !== actorId) return "forbidden";
      const target = db.prepare("SELECT id FROM users WHERE username = ?").get(username) as
        | { id: string }
        | undefined;
      if (!target) return "user_not_found";
      // 先查后插之间有窗口（owner 双击 / 两个请求并发）：事务里再判一次，并把唯一约束
      // 冲突翻译成 already_member —— 否则 Express 默认 500 HTML，和内存实现语义分叉。
      try {
        return runTx(() => {
          if (teamMemberRole(teamId, target.id)) return "already_member" as const;
          db.prepare(
            "INSERT INTO team_members (team_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)",
          ).run(teamId, target.id, "member", new Date().toISOString());
          touchTeam(teamId);
          return snapshotOf(teamId);
        });
      } catch (err) {
        if (err instanceof Error && /UNIQUE|PRIMARY KEY|constraint/i.test(err.message)) {
          return "already_member";
        }
        throw err;
      }
    },
    removeWorkspaceMember(teamId, actorId, targetUserId) {
      const team = visibleTeam(teamId, actorId);
      if (!team) return null;
      if (team.ownerId !== actorId) return "forbidden";
      if (targetUserId === team.ownerId) return "owner";
      if (!teamMemberRole(teamId, targetUserId)) return null;
      // 两条语句必须同生共死：只删成员不解绑会留下「指给非成员」的非法引用。
      return runTx(() => {
        db.prepare("DELETE FROM team_members WHERE team_id = ? AND user_id = ?").run(
          teamId,
          targetUserId,
        );
        // 被移出的人不该继续挂任务：指给他的任务解绑成「待认领」
        db.prepare(
          "UPDATE team_tasks SET assignee_id = NULL, updated_at = ? WHERE team_id = ? AND assignee_id = ?",
        ).run(new Date().toISOString(), teamId, targetUserId);
        touchTeam(teamId);
        return snapshotOf(teamId);
      });
    },
    leaveWorkspaceTeam(teamId, userId) {
      const team = visibleTeam(teamId, userId);
      if (!team) return null;
      // 团队不能无主：owner 先转让或解散，不能自己走掉把团队变成孤儿。
      if (team.ownerId === userId) return "owner";
      // 两条语句必须同生共死：只删成员不解绑会留下「指给非成员」的非法引用。
      return runTx(() => {
        db.prepare("DELETE FROM team_members WHERE team_id = ? AND user_id = ?").run(teamId, userId);
        db.prepare(
          "UPDATE team_tasks SET assignee_id = NULL, updated_at = ? WHERE team_id = ? AND assignee_id = ?",
        ).run(new Date().toISOString(), teamId, userId);
        touchTeam(teamId);
        return snapshotOf(teamId);
      });
    },
    transferTeamOwnership(teamId, actorId, targetUserId) {
      const team = visibleTeam(teamId, actorId);
      if (!team) return null;
      if (team.ownerId !== actorId) return "forbidden";
      if (!teamMemberRole(teamId, targetUserId)) return "not_member";
      // 三条语句必须同生共死：owner_id 改了但角色没换，会让「谁是队长」出现两个答案。
      return runTx(() => {
        const at = new Date().toISOString();
        db.prepare("UPDATE teams SET owner_id = ?, updated_at = ? WHERE id = ?").run(
          targetUserId,
          at,
          teamId,
        );
        // 先降自己再升目标：同一人时第二次写覆盖第一次，最终仍是 owner。
        db.prepare("UPDATE team_members SET role = 'member' WHERE team_id = ? AND user_id = ?").run(
          teamId,
          actorId,
        );
        db.prepare("UPDATE team_members SET role = 'owner' WHERE team_id = ? AND user_id = ?").run(
          teamId,
          targetUserId,
        );
        return snapshotOf(teamId);
      });
    },
    createTeamPlan(teamId, actorId, body) {
      if (!visibleTeam(teamId, actorId)) return null;
      const at = new Date().toISOString();
      const count = db.prepare("SELECT COUNT(*) AS n FROM team_plans WHERE team_id = ?").get(teamId) as {
        n: number;
      };
      const id = randomUUID();
      db.prepare(
        `INSERT INTO team_plans (id, team_id, title, detail, status, order_index, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        id,
        teamId,
        body.title,
        body.detail ?? "",
        "todo",
        body.orderIndex ?? Number(count.n),
        actorId,
        at,
        at,
      );
      touchTeam(teamId);
      const row = db.prepare("SELECT * FROM team_plans WHERE id = ?").get(id) as PlanRow;
      return rowToPlan(row);
    },
    updateTeamPlan(teamId, planId, actorId, body) {
      if (!visibleTeam(teamId, actorId)) return null;
      const row = db.prepare("SELECT * FROM team_plans WHERE id = ?").get(planId) as
        | PlanRow
        | undefined;
      if (!row || row.team_id !== teamId) return "not_found";
      const current = rowToPlan(row);
      const next: TeamPlanItem = {
        ...current,
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.detail !== undefined ? { detail: body.detail } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.orderIndex !== undefined ? { orderIndex: body.orderIndex } : {}),
        updatedAt: new Date().toISOString(),
      };
      db.prepare(
        "UPDATE team_plans SET title = ?, detail = ?, status = ?, order_index = ?, updated_at = ? WHERE id = ?",
      ).run(next.title, next.detail, next.status, next.orderIndex, next.updatedAt, planId);
      touchTeam(teamId);
      return next;
    },
    deleteTeamPlan(teamId, planId, actorId) {
      // 非成员与「方案不存在」同口径（都是 404），不泄露团队存在性
      if (!visibleTeam(teamId, actorId)) return "not_found";
      const row = db
        .prepare("SELECT team_id FROM team_plans WHERE id = ?")
        .get(planId) as { team_id: string } | undefined;
      if (!row || row.team_id !== teamId) return "not_found";
      // 删方案不删任务：归属它的任务解绑成独立任务；两条语句同生共死，
      // 否则只删方案会留下 plan_id 指向不存在方案的悬空引用。
      return runTx(() => {
        db.prepare("DELETE FROM team_plans WHERE id = ?").run(planId);
        db.prepare(
          "UPDATE team_tasks SET plan_id = NULL, updated_at = ? WHERE team_id = ? AND plan_id = ?",
        ).run(new Date().toISOString(), teamId, planId);
        touchTeam(teamId);
        return true;
      });
    },
    listAssignedTeamTasks(userId) {
      const rows = db
        .prepare(
          `SELECT t.*, tm.name AS team_name FROM team_tasks t JOIN teams tm ON tm.id = t.team_id
            WHERE t.assignee_id = ? AND t.status != 'done'
            ORDER BY (t.due_at IS NULL), t.due_at ASC, t.updated_at ASC`,
        )
        .all(userId) as unknown as (TaskRow & { team_name: string })[];
      const out = rows.map((row) => {
        const task = rowToTask(row);
        const openBlockers = (task.blockedBy ?? [])
          .map(
            (id) =>
              db.prepare("SELECT id, title, status FROM team_tasks WHERE id = ?").get(id) as
                | { id: string; title: string; status: string }
                | undefined,
          )
          .filter(
            (dep): dep is { id: string; title: string; status: string } =>
              dep !== undefined && dep.status !== "done",
          )
          .map((dep) => ({ id: dep.id, title: dep.title }));
        return { teamId: row.team_id, teamName: row.team_name, task, openBlockers };
      });
      // 能做的排前面（SQL 已按截止排序，这里只把「还轮不到」的往后挪）。
      out.sort((a, b) => a.openBlockers.length - b.openBlockers.length);
      return out;
    },
    listClaimableTeamTasks(userId) {
      // 「我所在团队 + 没人认领 + 没完成」；JOIN team_members 保证只看得到自己的团队。
      const rows = db
        .prepare(
          `SELECT t.*, tm.name AS team_name FROM team_tasks t
             JOIN teams tm ON tm.id = t.team_id
             JOIN team_members mem ON mem.team_id = t.team_id AND mem.user_id = ?
            WHERE t.assignee_id IS NULL AND t.status != 'done'
            ORDER BY (t.due_at IS NULL), t.due_at ASC, t.updated_at ASC`,
        )
        .all(userId) as unknown as (TaskRow & { team_name: string })[];
      const out = rows.map((row) => {
        const task = rowToTask(row);
        const openBlockers = (task.blockedBy ?? [])
          .map(
            (id) =>
              db.prepare("SELECT id, title, status FROM team_tasks WHERE id = ?").get(id) as
                | { id: string; title: string; status: string }
                | undefined,
          )
          .filter(
            (dep): dep is { id: string; title: string; status: string } =>
              dep !== undefined && dep.status !== "done",
          )
          .map((dep) => ({ id: dep.id, title: dep.title }));
        return { teamId: row.team_id, teamName: row.team_name, task, openBlockers };
      });
      out.sort((a, b) => a.openBlockers.length - b.openBlockers.length);
      return out;
    },
    createTeamTask(teamId, actorId, body) {
      if (!visibleTeam(teamId, actorId)) return null;
      if (body.planId) {
        const plan = db.prepare("SELECT team_id FROM team_plans WHERE id = ?").get(body.planId) as
          | { team_id: string }
          | undefined;
        if (!plan || plan.team_id !== teamId) return "plan_not_found";
      }
      if (body.assigneeId && !teamMemberRole(teamId, body.assigneeId)) return "assignee_not_member";
      if (body.assigneeId && body.assigneeId !== actorId && !isTeamOwner(teamId, actorId)) {
        return "not_leader";
      }
      const blockedBy = [
        ...new Set((body.blockedBy ?? []).map((item) => item.trim()).filter((item) => item.length > 0)),
      ];
      const blockerError = validateBlockers(teamId, null, blockedBy);
      if (blockerError !== null) return blockerError;
      const id = randomUUID();
      const at = new Date().toISOString();
      db.prepare(
        `INSERT INTO team_tasks
         (id, team_id, plan_id, title, detail, assignee_id, status, priority, created_by, created_at, updated_at, due_at, attachment_file_id, result, completed_at, completed_by, blocked_by, return_note, returned_at, returned_by, progress, progress_at, progress_by, nudged_at, nudged_by, nudge_count, review_state, review_note, reviewed_at, reviewed_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        id,
        teamId,
        body.planId ?? null,
        body.title,
        body.detail ?? "",
        body.assigneeId ?? null,
        "todo",
        body.priority ?? "normal",
        actorId,
        at,
        at,
        body.dueAt ?? null,
        body.attachmentFileId ?? null,
        "",
        null,
        null,
        JSON.stringify(blockedBy),
        "",
        null,
        null,
        "",
        null,
        null,
        null,
        null,
        0,
        "pending",
        "",
        null,
        null,
      );
      touchTeam(teamId);
      const row = db.prepare("SELECT * FROM team_tasks WHERE id = ?").get(id) as TaskRow;
      return rowToTask(row);
    },
    listTeamTaskComments(teamId, taskId) {
      const rows = db
        .prepare(
          "SELECT * FROM team_task_comments WHERE team_id = ? AND task_id = ? ORDER BY created_at ASC, id ASC",
        )
        .all(teamId, taskId) as unknown as TeamTaskCommentRow[];
      return rows.map((r) => ({
        id: r.id,
        teamId: r.team_id,
        taskId: r.task_id,
        authorId: r.author_id,
        text: r.text,
        createdAt: r.created_at,
      }));
    },

    addTeamTaskComment(teamId, taskId, actorId, text) {
      const snapshot = this.getWorkspaceTeam(teamId, actorId);
      if (!snapshot) return "forbidden";
      if (!snapshot.tasks.some((task) => task.id === taskId)) return "not_found";
      const comment = {
        id: randomUUID(),
        teamId,
        taskId,
        authorId: actorId,
        text,
        createdAt: new Date().toISOString(),
      } satisfies TeamTaskComment;
      db.prepare(
        "INSERT INTO team_task_comments (id, team_id, task_id, author_id, text, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      ).run(comment.id, comment.teamId, comment.taskId, comment.authorId, comment.text, comment.createdAt);
      touchTeam(teamId);
      return comment;
    },

    addTeamEvent(event) {
      db.prepare(
        "INSERT INTO team_events (id, team_id, task_id, task_title, actor_id, kind, summary, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      ).run(
        event.id,
        event.teamId,
        event.taskId,
        event.taskTitle,
        event.actorId,
        event.kind,
        event.summary,
        event.createdAt,
      );
    },

    listTeamEvents(teamId, limit = 50, taskId) {
      const size = Math.max(0, Math.min(Math.floor(limit), 200));
      // taskId（d.276）：只回某一件活的流水；空字符串/未传都按「全队」处理。
      const byTask = typeof taskId === "string" && taskId !== "";
      const rows = (
        byTask
          ? db
              .prepare(
                "SELECT * FROM team_events WHERE team_id = ? AND task_id = ? ORDER BY created_at DESC, id DESC LIMIT ?",
              )
              .all(teamId, taskId, size)
          : db
              .prepare(
                "SELECT * FROM team_events WHERE team_id = ? ORDER BY created_at DESC, id DESC LIMIT ?",
              )
              .all(teamId, size)
      ) as unknown as TeamEventRow[];
      return rows.map((r) => ({
        id: r.id,
        teamId: r.team_id,
        taskId: r.task_id,
        taskTitle: r.task_title,
        actorId: r.actor_id,
        kind: r.kind as TeamEvent["kind"],
        summary: r.summary,
        createdAt: r.created_at,
      }));
    },

    /* ───────────────── 团队知识库（SQLite 实现） ───────────────── */

    listTeamKnowledge(teamId, actorId) {
      if (!visibleTeam(teamId, actorId)) return null;
      const rows = db
        .prepare(
          "SELECT * FROM team_knowledge_docs WHERE team_id = ? ORDER BY pinned DESC, updated_at DESC, id ASC",
        )
        .all(teamId) as unknown as TeamKnowledgeRow[];
      return rows.map(rowToKnowledge);
    },

    createTeamKnowledge(teamId, actorId, body) {
      if (!visibleTeam(teamId, actorId)) return null;
      const now = new Date().toISOString();
      const doc: TeamKnowledgeDoc = {
        id: randomUUID(),
        teamId,
        authorId: actorId,
        title: body.title,
        content: body.content,
        sourceVault: body.sourceVault ?? null,
        tags: (body.tags ?? []).slice(),
        pinned: false,
        createdAt: now,
        updatedAt: now,
      };
      db.prepare(
        `INSERT INTO team_knowledge_docs
          (id, team_id, author_id, title, content, source_vault, tags, pinned, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        doc.id, doc.teamId, doc.authorId, doc.title, doc.content, doc.sourceVault,
        JSON.stringify(doc.tags), 0, doc.createdAt, doc.updatedAt,
      );
      indexKnowledgeDoc(doc);
      return { ...doc, tags: [...doc.tags] };
    },

    getTeamKnowledge(teamId, actorId, docId) {
      if (!visibleTeam(teamId, actorId)) return null;
      const row = db
        .prepare("SELECT * FROM team_knowledge_docs WHERE id = ? AND team_id = ?")
        .get(docId, teamId) as unknown as TeamKnowledgeRow | undefined;
      return row ? rowToKnowledge(row) : null;
    },

    updateTeamKnowledge(teamId, actorId, docId, body) {
      if (!visibleTeam(teamId, actorId)) return null;
      const row = db
        .prepare("SELECT * FROM team_knowledge_docs WHERE id = ? AND team_id = ?")
        .get(docId, teamId) as unknown as TeamKnowledgeRow | undefined;
      if (!row) return null;
      if (row.author_id !== actorId && !isTeamOwner(teamId, actorId)) return "forbidden";
      const prev = rowToKnowledge(row);
      const next: TeamKnowledgeDoc = {
        ...prev,
        title: body.title ?? prev.title,
        content: body.content ?? prev.content,
        tags: body.tags ? body.tags.slice() : prev.tags,
        updatedAt: new Date().toISOString(),
      };
      db.prepare(
        "UPDATE team_knowledge_docs SET title = ?, content = ?, tags = ?, updated_at = ? WHERE id = ?",
      ).run(next.title, next.content, JSON.stringify(next.tags), next.updatedAt, docId);
      indexKnowledgeDoc(next);
      return { ...next, tags: [...next.tags] };
    },

    deleteTeamKnowledge(teamId, actorId, docId) {
      if (!visibleTeam(teamId, actorId)) return null;
      const row = db
        .prepare("SELECT author_id FROM team_knowledge_docs WHERE id = ? AND team_id = ?")
        .get(docId, teamId) as unknown as { author_id: string } | undefined;
      if (!row) return null;
      if (row.author_id !== actorId && !isTeamOwner(teamId, actorId)) return "forbidden";
      db.prepare("DELETE FROM team_knowledge_docs WHERE id = ?").run(docId);
      unindexKnowledgeDoc(docId);
      return true;
    },

    searchTeamKnowledge(teamId, actorId, query) {
      if (!visibleTeam(teamId, actorId)) return null;
      const q = query.trim();
      if (q.length < 3 || !kbFtsReady) {
        // 短查询 / 索引不可用：LIKE 线性扫描（与内存实现同口径）
        const like = likeContains(q);
        const rows = db
          .prepare(
            `SELECT * FROM team_knowledge_docs
             WHERE team_id = ? AND (lower(title) LIKE ? ESCAPE '\\' OR lower(content) LIKE ? ESCAPE '\\' OR lower(tags) LIKE ? ESCAPE '\\')
             ORDER BY updated_at DESC`,
          )
          .all(teamId, like, like, like) as unknown as TeamKnowledgeRow[];
        return rows.map(rowToKnowledge);
      }
      try {
        // FTS MATCH 只覆盖 title/content（索引无 tags 列），标签命中得靠 tags 列 LIKE 补齐（d.412.4.190）。
        // 两条路用 OR 合并在一条 SQL 里：id 天然唯一，不会重复；仍严格按 team_id 过滤防跨队串数据。
        // 标签存的是 JSON 字符串，LIKE 子串匹配等价于内存版 tags.some(t => t.includes(q))。
        const hits = db
          .prepare(
            `SELECT * FROM team_knowledge_docs
             WHERE team_id = ? AND (
               id IN (SELECT doc_id FROM team_knowledge_fts WHERE team_knowledge_fts MATCH ?)
               OR lower(tags) LIKE ? ESCAPE '\\'
             )
             ORDER BY updated_at DESC`,
          )
          .all(teamId, ftsPhrase(q), likeContains(q)) as unknown as TeamKnowledgeRow[];
        return hits.map(rowToKnowledge);
      } catch (err) {
        // MATCH 语法异常等：回退线性扫描，不让搜索报错（与 messages 的降级策略一致）
        console.warn("[fts] 团队知识库 MATCH 失败，回退扫描：", (err as Error).message);
        const like = likeContains(q);
        const rows = db
          .prepare(
            `SELECT * FROM team_knowledge_docs
             WHERE team_id = ? AND (lower(title) LIKE ? ESCAPE '\\' OR lower(content) LIKE ? ESCAPE '\\' OR lower(tags) LIKE ? ESCAPE '\\')
             ORDER BY updated_at DESC`,
          )
          .all(teamId, like, like, like) as unknown as TeamKnowledgeRow[];
        return rows.map(rowToKnowledge);
      }
    },

    listTeamDirectory(query) {
      const q = query.trim().toLowerCase();
      // 与内存版字面量 includes 同口径：用 likeContains 转义 %/_/\，
      // 否则用户输入里的通配符会放大搜索结果（d.412 同类漂移修复）。
      const like = likeContains(q);
      // 只暴露元数据；成员数按 team_id 聚合，敏感数据一律不查。
      const rows = db
        .prepare(
          `SELECT t.id, t.name, t.goal, t.created_at,
                  (SELECT COUNT(*) FROM team_members m WHERE m.team_id = t.id) AS member_count
           FROM teams t
           WHERE ? = '' OR lower(t.name) LIKE ? ESCAPE '\\' OR lower(t.goal) LIKE ? ESCAPE '\\'
           ORDER BY t.created_at DESC`,
        )
        .all(q, like, like) as unknown as Array<{
        id: string;
        name: string;
        goal: string;
        created_at: string;
        member_count: number;
      }>;
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        goal: r.goal,
        memberCount: Number(r.member_count),
        createdAt: r.created_at,
      }));
    },
    createJoinRequest(teamId, userId, message) {
      if (!db.prepare("SELECT 1 FROM teams WHERE id = ?").get(teamId)) return null;
      if (db.prepare("SELECT 1 FROM team_members WHERE team_id = ? AND user_id = ?").get(teamId, userId)) {
        return "already_member";
      }
      if (
        db
          .prepare("SELECT 1 FROM team_join_requests WHERE team_id = ? AND user_id = ? AND status = 'pending'")
          .get(teamId, userId)
      ) {
        return "already_pending";
      }
      const req: TeamJoinRequest = {
        id: randomUUID(),
        teamId,
        userId,
        message,
        status: "pending",
        createdAt: new Date().toISOString(),
        reviewedAt: null,
      };
      db.prepare(
        `INSERT INTO team_join_requests (id, team_id, user_id, message, status, created_at, reviewed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).run(req.id, req.teamId, req.userId, req.message, req.status, req.createdAt, req.reviewedAt);
      return { ...req };
    },
    listMyJoinRequests(userId) {
      const rows = db
        .prepare("SELECT * FROM team_join_requests WHERE user_id = ? ORDER BY created_at DESC")
        .all(userId) as unknown as TeamJoinRequestRow[];
      return rows.map(rowToJoinRequest);
    },
    listJoinRequests(teamId, actorId) {
      if (!visibleTeam(teamId, actorId)) return null;
      if (!isTeamOwner(teamId, actorId)) return "forbidden";
      const rows = db
        .prepare("SELECT * FROM team_join_requests WHERE team_id = ? ORDER BY created_at ASC")
        .all(teamId) as unknown as TeamJoinRequestRow[];
      return rows.map(rowToJoinRequest);
    },
    reviewJoinRequest(teamId, requestId, actorId, action) {
      if (!visibleTeam(teamId, actorId)) return null;
      if (!isTeamOwner(teamId, actorId)) return "forbidden";
      const row = db.prepare("SELECT * FROM team_join_requests WHERE id = ?").get(requestId) as
        | TeamJoinRequestRow
        | undefined;
      if (!row || row.team_id !== teamId) return null;
      if (row.status !== "pending") return "already_reviewed";
      const at = new Date().toISOString();
      // approve 时原子写成员行（幂等：可能已被 owner 手动拉进来）+ 置状态，同一事务。
      return runTx(() => {
        if (action === "approve") {
          const added = db
            .prepare(
              `INSERT OR IGNORE INTO team_members (team_id, user_id, role, joined_at) VALUES (?, ?, 'member', ?)`,
            )
            .run(teamId, row.user_id, at);
          // 审批通过=成员变更，真插了新成员行时刷新团队 updatedAt（与内存版 !has(key) 同口径；
          // 申请人已被 owner 手动拉进来时 INSERT OR IGNORE 不改行、也不该刷新）。
          if (added.changes > 0) touchTeam(teamId);
        }
        db.prepare("UPDATE team_join_requests SET status = ?, reviewed_at = ? WHERE id = ?").run(
          action === "approve" ? "approved" : "rejected",
          at,
          requestId,
        );
        const next = db.prepare("SELECT * FROM team_join_requests WHERE id = ?").get(requestId) as unknown as
          TeamJoinRequestRow;
        return rowToJoinRequest(next);
      });
    },

    updateTeamTask(teamId, taskId, actorId, body) {
      if (!visibleTeam(teamId, actorId)) return null;
      const row = db.prepare("SELECT * FROM team_tasks WHERE id = ?").get(taskId) as
        | TaskRow
        | undefined;
      if (!row || row.team_id !== teamId) return "not_found";
      if (body.planId) {
        const plan = db.prepare("SELECT team_id FROM team_plans WHERE id = ?").get(body.planId) as
          | { team_id: string }
          | undefined;
        if (!plan || plan.team_id !== teamId) return "plan_not_found";
      }
      if (body.assigneeId && !teamMemberRole(teamId, body.assigneeId)) return "assignee_not_member";
      // 改派给别人 = 派活，同样只有组长可以做（保持原负责人或改回未认领不算）。
      if (
        body.assigneeId !== undefined &&
        body.assigneeId !== null &&
        body.assigneeId !== actorId &&
        body.assigneeId !== row.assignee_id &&
        !isTeamOwner(teamId, actorId)
      ) {
        return "not_leader";
      }
      // 任务级权限（d.254）：成员只能动「自己名下」和「还没人认领」的任务；组长不受限。
      if (
        !isTeamOwner(teamId, actorId) &&
        row.assignee_id !== null &&
        row.assignee_id !== actorId
      ) {
        return "forbidden";
      }
      const blockedBy =
        body.blockedBy === undefined
          ? undefined
          : [
              ...new Set(
                body.blockedBy.map((item) => item.trim()).filter((item) => item.length > 0),
              ),
            ];
      if (blockedBy !== undefined) {
        const blockerError = validateBlockers(teamId, taskId, blockedBy);
        if (blockerError !== null) return blockerError;
      }
      const at = new Date().toISOString();
      // 退回（d.261，与内存实现同口径）：清空负责人 = 装回待认领，并记下谁退的、为什么。
      // 催办（d.265，与内存实现同口径）。
      const nudged = body.nudge === true;
      if (nudged) {
        if (!isTeamOwner(teamId, actorId)) return "forbidden";
        if (row.assignee_id === null || row.assignee_id === actorId || row.status === "done") {
          return "not_nudgeable";
        }
      }
      // 验收（d.272，与内存实现同口径）：只有组长能验收已完成的活。
      const reviewed = body.review !== undefined;
      if (reviewed) {
        if (!isTeamOwner(teamId, actorId)) return "forbidden";
        if (row.status !== "done") return "not_reviewable";
      }
      // 状态机收紧（1.3）：已完成任务的胶囊循环是 done→todo（直接回到待认领），
      // 一键就把完成/验收痕迹抹成新任务，绕过验收且不理由。这里堵住这条裸改路径。
      // 注意：done→doing（本人重开继续做、保留结论，见 d.252 测试）是正当代开，仍允许；
      // 组长打回 review:"changes"（带原因、回到 doing）也不受此限。
      if (!reviewed && row.status === "done" && body.status === "todo") {
        return "done_locked";
      }
      const returned = body.assigneeId === null && row.assignee_id !== null;
      const reclaimed = body.assigneeId !== undefined && body.assigneeId !== null;
      const next: TeamTask = {
        ...rowToTask(row),
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.detail !== undefined ? { detail: body.detail } : {}),
        ...(body.planId !== undefined ? { planId: body.planId } : {}),
        ...(body.assigneeId !== undefined ? { assigneeId: body.assigneeId } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.priority !== undefined ? { priority: body.priority } : {}),
        ...(body.dueAt !== undefined ? { dueAt: body.dueAt } : {}),
        ...(body.attachmentFileId !== undefined
          ? { attachmentFileId: body.attachmentFileId }
          : {}),
        ...(body.result !== undefined ? { result: body.result } : {}),
        ...(body.progress !== undefined
          ? body.progress === ""
            ? { progress: "", progressAt: null, progressBy: null }
            : { progress: body.progress, progressAt: at, progressBy: actorId }
          : {}),
        // 催办（d.265）：累计次数不清零。
        ...(nudged
          ? { nudgedAt: at, nudgedBy: actorId, nudgeCount: (row.nudge_count ?? 0) + 1 }
          : {}),
        // 验收（d.272）：通过只打标；打回把任务装回进行中，保留 result 作为上一版结论。
        ...(reviewed
          ? body.review === "approve"
            ? {
                reviewState: "approved" as const,
                reviewNote: body.reviewNote ?? row.review_note ?? "",
                reviewedAt: at,
                reviewedBy: actorId,
              }
            : {
                reviewState: "changes" as const,
                reviewNote: body.reviewNote ?? "",
                reviewedAt: at,
                reviewedBy: actorId,
                status: "doing" as const,
                completedAt: null,
                completedBy: null,
              }
          : {}),
        ...(returned
          ? { returnedAt: at, returnedBy: actorId, returnNote: body.returnNote ?? "" }
          : reclaimed
            ? { returnedAt: null, returnedBy: null, returnNote: "" }
            : {}),
        ...(blockedBy !== undefined ? { blockedBy } : {}),
        ...(body.status === "done" && row.status !== "done"
          ? // 打回后重新标完成（d.275）：要重新进待验收，否则组长再也看不到这条。
            { completedAt: at, completedBy: actorId, reviewState: "pending" as const }
          : {}),
        ...(body.status !== undefined && body.status !== "done" && row.status === "done"
          ? { completedAt: null, completedBy: null }
          : {}),
        updatedAt: at,
      };
      db.prepare(
        `UPDATE team_tasks SET plan_id = ?, title = ?, detail = ?, assignee_id = ?, status = ?, priority = ?,
           due_at = ?, attachment_file_id = ?, result = ?, completed_at = ?, completed_by = ?,
           blocked_by = ?, return_note = ?, returned_at = ?, returned_by = ?,
           progress = ?, progress_at = ?, progress_by = ?,
           nudged_at = ?, nudged_by = ?, nudge_count = ?,
           review_state = ?, review_note = ?, reviewed_at = ?, reviewed_by = ?,
           updated_at = ? WHERE id = ?`,
      ).run(
        next.planId,
        next.title,
        next.detail,
        next.assigneeId,
        next.status,
        next.priority ?? "normal",
        next.dueAt,
        next.attachmentFileId,
        next.result ?? "",
        next.completedAt ?? null,
        next.completedBy ?? null,
        JSON.stringify(next.blockedBy ?? []),
        next.returnNote ?? "",
        next.returnedAt ?? null,
        next.returnedBy ?? null,
        next.progress ?? "",
        next.progressAt ?? null,
        next.progressBy ?? null,
        next.nudgedAt ?? null,
        next.nudgedBy ?? null,
        next.nudgeCount ?? 0,
        next.reviewState ?? "pending",
        next.reviewNote ?? "",
        next.reviewedAt ?? null,
        next.reviewedBy ?? null,
        next.updatedAt,
        taskId,
      );
      touchTeam(teamId);
      return next;
    },
    deleteTeamTask(teamId, taskId, actorId) {
      if (!visibleTeam(teamId, actorId)) return "not_found";
      const row = db
        .prepare("SELECT team_id, assignee_id, created_by FROM team_tasks WHERE id = ?")
        .get(taskId) as { team_id: string; assignee_id: string | null; created_by: string } | undefined;
      if (!row || row.team_id !== teamId) return "not_found";
      // 任务级权限（d.254）：组长可删任何任务；成员只能删自己名下的，或自己创建、还没人认领的。
      const ownsTask =
        row.assignee_id === actorId ||
        (row.assignee_id === null && row.created_by === actorId);
      if (!isTeamOwner(teamId, actorId) && !ownsTask) return "forbidden";
      db.prepare("DELETE FROM team_tasks WHERE id = ?").run(taskId);
      // 任务讨论（d.271）：删任务时清掉留言，不留孤儿（与内存实现同口径）。
      db.prepare("DELETE FROM team_task_comments WHERE task_id = ?").run(taskId);
      // d.255：删掉的任务不能再当别人的前置。只改 blocked_by，不碰 updated_at
      //（清依赖不是那条任务自己的进度，不该把「多久没动」重置）。
      const dependents = db
        .prepare("SELECT id, blocked_by FROM team_tasks WHERE team_id = ? AND blocked_by LIKE ?")
        .all(teamId, `%${taskId}%`) as Array<{ id: string; blocked_by: string | null }>;
      for (const dep of dependents) {
        const kept = parseBlockedBy(dep.blocked_by).filter((id) => id !== taskId);
        db.prepare("UPDATE team_tasks SET blocked_by = ? WHERE id = ?").run(
          JSON.stringify(kept),
          dep.id,
        );
      }
      touchTeam(teamId);
      return true;
    },
    ensureSystemAgents() {
      // 幂等：登记唯一内置智能体 + 迁移旧自建智能体数据（构造时已跑过一次）。
      ensureSystemAgentRows();
    },
  };
}
