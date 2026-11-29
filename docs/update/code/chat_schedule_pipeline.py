"""和鸣 InfoHub 阅后即焚聊天日志分析与智能排程流水线（基本代码骨架）。

工作流程（严格零留存聊天原文）：
1. 用户手动触发更新日志；
2. 仅按水位线（SyncCursor）增量读取 QQ/微信消息到临时沙盒目录；
3. 规则预筛 + 会话聚类 + 本地 PII 脱敏后再送入 LLM 分析生成结构化日志；
4. 调用 OR-Tools CP-SAT（或标准库贪心兜底）结合课表与流程图依赖完成编排；
5. 在 finally 中立即删除 QQ/微信原始消息与临时解密目录，仅保留水位线与编排好的日志；
6. 下一次更新由用户主动点击再次触发。
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import tempfile
from dataclasses import dataclass, field, replace
from pathlib import Path
from typing import Any, Callable

_PHONE_RE = re.compile(r"(?<!\d)(1[3-9]\d{9})(?!\d)")
_IDCARD_RE = re.compile(r"(?<!\d)(\d{17}[\dXx])(?!\d)")
_EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")

_MARKETING_WORDS = ("秒杀", "神券", "外卖", "福利群", "砍一刀", "特价")
_SCHEDULE_HINT_RE = re.compile(
    r"周[一二三四五六日天]|明天|后天|今天|下周|\d{1,2}[:：点]\d{0,2}|"
    r"截止|提交|开会|答辩|面试|考试|报名|集合|大概|小时|分钟"
)


@dataclass
class ChatMessage:
    source: str  # "wechat" | "qq"
    msg_id: str
    conv_id: str
    conv_name: str
    sender: str
    ts_sec: int
    text: str


@dataclass
class ScheduleTask:
    task_id: str
    title: str
    duration_slots: int  # 每槽 15 分钟
    priority: int = 3  # 1..5
    deadline_slot: int | None = None
    locked_start_slot: int | None = None
    predecessor_ids: tuple[str, ...] = ()


@dataclass
class SyncCursor:
    """增量同步水位线：仅存时间戳与不可逆指纹，绝不存聊天原文。"""

    last_sync_ts_sec: int = 0
    seen_hashes: set[str] = field(default_factory=set)


@dataclass
class ArrangedLogEntry:
    """编排完成后的结构化日志条目（已脱离原始聊天内容）。"""

    log_id: str
    origin_label: str
    title: str
    log_summary: str
    start_slot: int
    end_slot: int
    priority: int
    user_edited: bool = False


SYSTEM_BOARD_DAILY = "personal-daily-plan"
SYSTEM_BOARD_WEEKLY = "personal-weekly-plan"
SYSTEM_BOARD_IDS = frozenset({SYSTEM_BOARD_DAILY, SYSTEM_BOARD_WEEKLY})


@dataclass
class PlanBoardState:
    """个人隐私面板中的系统内置计划板状态。"""

    board_id: str
    title: str
    is_system_builtin: bool = True
    entries: list[ArrangedLogEntry] = field(default_factory=list)


def guard_board_mutation(board_id: str, action: str) -> None:
    """拦截对系统内置「日计划」「周计划」的删除/重命名/元数据修改。"""
    if board_id in SYSTEM_BOARD_IDS and action in {"delete", "rename", "modify_meta"}:
        raise PermissionError(f"系统内置面板 {board_id} 不可执行 {action} 操作")


def update_system_plan_boards(
    daily_board: PlanBoardState,
    weekly_board: PlanBoardState,
    new_logs: list[ArrangedLogEntry],
) -> tuple[PlanBoardState, PlanBoardState]:
    """流水线完成后自动更新日计划与周计划，同时保留用户手工修改（user_edited=True）的条目。"""
    for board in (daily_board, weekly_board):
        preserved = {e.log_id: e for e in board.entries if e.user_edited}
        merged: list[ArrangedLogEntry] = list(preserved.values())
        for item in new_logs:
            if item.log_id not in preserved:
                merged.append(replace(item))
        merged.sort(key=lambda x: x.start_slot)
        board.entries = merged
    return daily_board, weekly_board


@dataclass
class EphemeralSyncResult:
    arranged_logs: list[ArrangedLogEntry]
    next_cursor: SyncCursor
    scanned_count: int
    purged_raw_messages: bool
    temp_workspace_deleted: bool
    temp_dir_path: str


def message_fingerprint(msg: ChatMessage) -> str:
    """生成不可逆 SHA-256 指纹，用于增量去重而不保留原文。"""
    raw = f"{msg.source}|{msg.conv_id}|{msg.msg_id}|{msg.ts_sec}".encode("utf-8")
    return hashlib.sha256(raw).hexdigest()


def redact_pii(text: str) -> tuple[str, dict[str, str]]:
    """本地脱敏敏感信息，返回 (脱敏文本, 还原映射表)。"""
    mapping: dict[str, str] = {}
    counter = 0

    def _sub(pattern: re.Pattern[str], label: str, src: str) -> str:
        nonlocal counter

        def _repl(match: re.Match[str]) -> str:
            nonlocal counter
            counter += 1
            token = f"<{label}_{counter}>"
            mapping[token] = match.group(0)
            return token

        return pattern.sub(_repl, src)

    out = _sub(_IDCARD_RE, "ID", text)
    out = _sub(_PHONE_RE, "PHONE", out)
    out = _sub(_EMAIL_RE, "EMAIL", out)
    return out, mapping


def cluster_conversations(
    messages: list[ChatMessage],
    gap_seconds: int = 600,
) -> list[list[ChatMessage]]:
    """按会话分组并切分为连续对话片段，过滤明显营销噪声。"""
    by_conv: dict[str, list[ChatMessage]] = {}
    for m in sorted(messages, key=lambda x: x.ts_sec):
        if any(w in m.text for w in _MARKETING_WORDS):
            continue
        by_conv.setdefault(m.conv_id, []).append(m)

    chunks: list[list[ChatMessage]] = []
    for conv_msgs in by_conv.values():
        cur: list[ChatMessage] = []
        for msg in conv_msgs:
            if cur and msg.ts_sec - cur[-1].ts_sec > gap_seconds:
                if any(_SCHEDULE_HINT_RE.search(x.text) for x in cur):
                    chunks.append(cur)
                cur = []
            cur.append(msg)
        if cur and any(_SCHEDULE_HINT_RE.search(x.text) for x in cur):
            chunks.append(cur)
    return chunks


def build_extraction_prompt(chunk: list[ChatMessage], anchor_date: str) -> str:
    """构造脱敏后的 LLM Structured Output 日志分析 Prompt。"""
    lines = []
    for m in chunk:
        safe_text, _ = redact_pii(m.text)
        lines.append(f"[{m.msg_id}] {m.sender}: {safe_text}")
    joined = "\n".join(lines)
    return (
        f"当前基准日期：{anchor_date}。请从以下脱敏后的群聊/私聊片段中提炼可执行的日志与日程，"
        "严格输出 JSON 数组，每项包含：title, log_summary(简洁日志摘要), "
        "schedule_kind(fixed_event|flexible_task|deadline), duration_min(整数), "
        "priority(1-5), splittable(布尔), confidence(0-1)。\n"
        f"对话内容：\n{joined}"
    )


def solve_schedule_slots(
    tasks: list[ScheduleTask],
    horizon_slots: int = 32,
) -> dict[str, tuple[int, int]]:
    """使用 OR-Tools CP-SAT 求解无重叠且满足流程图前置依赖的时间槽；缺省降级贪心。"""
    try:
        from ortools.sat.python import cp_model  # type: ignore

        model = cp_model.CpModel()
        starts: dict[str, Any] = {}
        ends: dict[str, Any] = {}
        intervals = []

        for t in tasks:
            if t.locked_start_slot is not None:
                s = model.new_constant(t.locked_start_slot)
                e = model.new_constant(t.locked_start_slot + t.duration_slots)
            else:
                max_start = max(0, horizon_slots - t.duration_slots)
                s = model.new_int_var(0, max_start, f"s_{t.task_id}")
                e = model.new_int_var(t.duration_slots, horizon_slots, f"e_{t.task_id}")
            iv = model.new_interval_var(s, t.duration_slots, e, f"iv_{t.task_id}")
            starts[t.task_id] = s
            ends[t.task_id] = e
            intervals.append(iv)

        model.add_no_overlap(intervals)
        for t in tasks:
            for pid in t.predecessor_ids:
                if pid in ends:
                    model.add(ends[pid] <= starts[t.task_id])

        model.minimize(sum(t.priority * ends[t.task_id] for t in tasks))
        solver = cp_model.CpSolver()
        status = solver.solve(model)
        if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
            return {
                t.task_id: (int(solver.value(starts[t.task_id])), int(solver.value(ends[t.task_id])))
                for t in tasks
            }
    except ImportError:
        pass

    occupied = [False] * horizon_slots
    result: dict[str, tuple[int, int]] = {}
    for t in tasks:
        if t.locked_start_slot is not None:
            s = t.locked_start_slot
            e = min(horizon_slots, s + t.duration_slots)
            for idx in range(s, e):
                occupied[idx] = True
            result[t.task_id] = (s, e)

    remaining = [t for t in tasks if t.locked_start_slot is None]
    while remaining:
        progressed = False
        for t in list(remaining):
            if any(pid not in result for pid in t.predecessor_ids):
                continue
            min_s = max((result[pid][1] for pid in t.predecessor_ids), default=0)
            placed = False
            for s in range(min_s, horizon_slots - t.duration_slots + 1):
                if not any(occupied[s : s + t.duration_slots]):
                    for idx in range(s, s + t.duration_slots):
                        occupied[idx] = True
                    result[t.task_id] = (s, s + t.duration_slots)
                    remaining.remove(t)
                    progressed = True
                    placed = True
                    break
            if not placed:
                remaining.remove(t)
        if not progressed:
            break
    return result


def run_ephemeral_log_sync(
    fetch_messages_fn: Callable[[Path, int], list[ChatMessage]],
    llm_analyze_fn: Callable[[str], list[dict[str, Any]]],
    cursor: SyncCursor,
    anchor_date: str,
    existing_anchors: list[ScheduleTask] | None = None,
    horizon_slots: int = 32,
) -> EphemeralSyncResult:
    """执行一次完整的阅后即焚日志更新闭环，确保结束后彻底销毁原始消息与临时目录。"""
    temp_dir = Path(tempfile.mkdtemp(prefix="heming-ephemeral-"))
    raw_messages: list[ChatMessage] = []
    purged_raw = False
    scanned_count = 0

    try:
        # 1. 仅按水位线增量读取消息到临时沙盒
        fetched = fetch_messages_fn(temp_dir, cursor.last_sync_ts_sec)
        next_hashes = set(cursor.seen_hashes)
        max_ts = cursor.last_sync_ts_sec

        for msg in fetched:
            fp = message_fingerprint(msg)
            max_ts = max(max_ts, msg.ts_sec)
            if fp in next_hashes:
                continue
            next_hashes.add(fp)
            raw_messages.append(msg)

        scanned_count = len(raw_messages)

        # 2. 会话聚类 + 本地脱敏 + LLM 分析为结构化日志
        chunks = cluster_conversations(raw_messages)
        extracted_tasks: list[ScheduleTask] = []
        draft_meta: dict[str, tuple[str, str, int]] = {}

        for idx, chunk in enumerate(chunks):
            prompt = build_extraction_prompt(chunk, anchor_date)
            items = llm_analyze_fn(prompt)
            origin_label = f"{chunk[0].source.upper()} · {chunk[0].conv_name}"
            for sub_idx, item in enumerate(items):
                task_id = f"log_{max_ts}_{idx}_{sub_idx}"
                slots_needed = max(1, (int(item.get("duration_min", 60)) + 14) // 15)
                prio = max(1, min(5, int(item.get("priority", 3))))
                title = str(item.get("title", "未命名日志")).strip()
                summary = str(item.get("log_summary", title)).strip()
                extracted_tasks.append(
                    ScheduleTask(task_id=task_id, title=title, duration_slots=slots_needed, priority=prio)
                )
                draft_meta[task_id] = (origin_label, summary, prio)

        # 3. 结合课表/固定锚点完成编排
        all_tasks = list(existing_anchors or []) + extracted_tasks
        solved = solve_schedule_slots(all_tasks, horizon_slots=horizon_slots)

        arranged_logs: list[ArrangedLogEntry] = []
        for task in extracted_tasks:
            if task.task_id not in solved:
                continue
            start_slot, end_slot = solved[task.task_id]
            origin_label, summary, prio = draft_meta[task.task_id]
            arranged_logs.append(
                ArrangedLogEntry(
                    log_id=task.task_id,
                    origin_label=origin_label,
                    title=task.title,
                    log_summary=summary,
                    start_slot=start_slot,
                    end_slot=end_slot,
                    priority=prio,
                )
            )

        next_cursor = SyncCursor(last_sync_ts_sec=max_ts, seen_hashes=next_hashes)
        return EphemeralSyncResult(
            arranged_logs=arranged_logs,
            next_cursor=next_cursor,
            scanned_count=scanned_count,
            purged_raw_messages=True,
            temp_workspace_deleted=not temp_dir.exists(),  # finally 后由外层或下面验证
            temp_dir_path=str(temp_dir),
        )
    finally:
        # 4. 编排完成后强制清空内存原始消息并销毁临时解密目录
        raw_messages.clear()
        purged_raw = True
        if temp_dir.exists():
            shutil.rmtree(temp_dir, ignore_errors=True)


if __name__ == "__main__":
    mock_db = [
        ChatMessage("wechat", "m1", "c1", "科研小分队", "师兄", 1000, "周四下午2点组会，大概1小时"),
        ChatMessage("qq", "m2", "c1", "科研小分队", "我", 1120, "收到，联系13812345678"),
        ChatMessage("wechat", "m3", "c2", "外卖福利群", "机器人", 1200, "美团神券秒杀"),
    ]

    def _mock_fetch(sandbox: Path, since_ts: int) -> list[ChatMessage]:
        # 模拟把临时解密库写入沙盒目录
        (sandbox / "decrypted_tmp.db").write_text("temp-plain-sqlite", encoding="utf-8")
        return [m for m in mock_db if m.ts_sec >= since_ts]

    def _mock_llm(prompt: str) -> list[dict[str, Any]]:
        assert "13812345678" not in prompt
        if "联系" in prompt:
            assert "<PHONE_1>" in prompt
        return [{"title": "科研组会", "log_summary": "周四14:00参加科研组会", "duration_min": 60, "priority": 5}]

    anchors = [ScheduleTask("course_math", "高等数学", duration_slots=4, locked_start_slot=0)]
    daily_board = PlanBoardState(board_id=SYSTEM_BOARD_DAILY, title="日计划")
    weekly_board = PlanBoardState(board_id=SYSTEM_BOARD_WEEKLY, title="周计划")

    # 验证系统内置面板不可删除/重命名/改元信息
    for act in ("delete", "rename", "modify_meta"):
        try:
            guard_board_mutation(SYSTEM_BOARD_DAILY, act)
            raise AssertionError(f"应当拦截 {act}")
        except PermissionError:
            pass

    # 第一次手动更新日志并自动写回日计划/周计划
    res1 = run_ephemeral_log_sync(_mock_fetch, _mock_llm, SyncCursor(), "2026-11-30", anchors)
    assert not os.path.exists(res1.temp_dir_path), "临时解密目录未被销毁"
    assert len(res1.arranged_logs) == 1 and res1.arranged_logs[0].start_slot == 4
    update_system_plan_boards(daily_board, weekly_board, res1.arranged_logs)
    assert len(daily_board.entries) == 1 and len(weekly_board.entries) == 1

    # 模拟用户在日计划中手工修改该条目
    daily_board.entries[0].title = "科研组会（已手工调至晚间）"
    daily_board.entries[0].user_edited = True

    # 模拟新增一条 QQ 消息，第二次手动更新（保留用户修改 + 增量写入新日志）
    mock_db.append(ChatMessage("qq", "m4", "c3", "课程群", "班长", 2000, "明天提交实验报告，大概30分钟"))
    res2 = run_ephemeral_log_sync(_mock_fetch, _mock_llm, res1.next_cursor, "2026-11-30", anchors)
    assert not os.path.exists(res2.temp_dir_path), "第二次临时目录未被销毁"
    assert res2.scanned_count == 1 and len(res2.arranged_logs) == 1
    update_system_plan_boards(daily_board, weekly_board, res2.arranged_logs)
    assert any(e.title == "科研组会（已手工调至晚间）" and e.user_edited for e in daily_board.entries)
    assert len(daily_board.entries) == 2 and len(weekly_board.entries) == 1
    print(
        f"[chat_schedule_pipeline] 阅后即焚与内置双计划板自测通过: "
        f"日计划 {len(daily_board.entries)} 条(含用户保留修改), 周计划 {len(weekly_board.entries)} 条"
    )
