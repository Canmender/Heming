"""大学课表解析器（纯 Python 标准库，可直接并入 packages/infohub）。

支持能力：
1. 中文周次与单双周表达式解析（如 "1-16周(单)"、"2-8,10-14周(双)"、"第3,5,7周"）；
2. 按学期第 1 周周一日期 + 高校节次作息时间表展开为具体起止时间块；
3. WakeUp 课表 JSON 解析与校验；
4. 极简 .ics（iCalendar）VEVENT 解析；
5. VLM（视觉大模型）截图识别标准 Prompt 模板与输出校验。
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from datetime import date, datetime, time, timedelta
from typing import Any

# 标准 12 节次默认作息（支持按高校配置覆盖）
DEFAULT_SECTION_TIMES: dict[int, tuple[str, str]] = {
    1: ("08:00", "08:45"),
    2: ("08:55", "09:40"),
    3: ("10:00", "10:45"),
    4: ("10:55", "11:40"),
    5: ("14:00", "14:45"),
    6: ("14:55", "15:40"),
    7: ("16:00", "16:45"),
    8: ("16:55", "17:40"),
    9: ("19:00", "19:45"),
    10: ("19:55", "20:40"),
    11: ("20:50", "21:35"),
    12: ("21:45", "22:30"),
}

VLM_TIMETABLE_PROMPT = """你是一个专业的大学课表结构化解析专家。请仔细识别这张大学课表截图，提取全部课程并严格返回 JSON 数组（不要输出任何额外解释）。
每门课（同一课程不同时间段拆为多条）需包含字段：
- course_name: string（课程名）
- day_of_week: integer（1=周一 ... 7=周日）
- start_section: integer（开始节次，如 1）
- end_section: integer（结束节次，如 2）
- week_text: string（原始周次文本，如 "1-16周(单)" 或 "2-8,10周"）
- classroom: string（教室，未知则 ""）
- teacher: string（教师，未知则 ""）
"""

_WEEK_PART_RE = re.compile(
    r"(?P<start>\d{1,2})\s*(?:[-~至到]\s*(?P<end>\d{1,2}))?\s*(?:周)?\s*(?:\(?\s*(?P<oe>单|双)\s*\)?)?"
)


@dataclass
class CourseItem:
    course_name: str
    day_of_week: int
    start_section: int
    end_section: int
    weeks: list[int]
    odd_even: str = "all"  # "all" | "odd" | "even"
    classroom: str = ""
    teacher: str = ""
    course_code: str = ""


@dataclass
class CourseTimeSlot:
    course_name: str
    week_num: int
    start_dt: datetime
    end_dt: datetime
    classroom: str = ""
    teacher: str = ""
    locked: bool = True


def parse_week_expression(text: str) -> tuple[list[int], str]:
    """解析中文周次/单双周表达式，返回 (升序周次列表, odd_even 标记)。"""
    cleaned = text.strip().replace("（", "(").replace("）", ")").replace("第", "")
    segments = [s for s in re.split(r"[,，、;；\s]+", cleaned) if s]

    weeks: set[int] = set()
    modes: set[str] = set()
    for segment in segments:
        m = _WEEK_PART_RE.search(segment)
        if not m:
            continue
        start = int(m.group("start"))
        end = int(m.group("end")) if m.group("end") else start
        if start > end:
            start, end = end, start
        local_oe = m.group("oe")
        mode = "odd" if local_oe == "单" else "even" if local_oe == "双" else "all"
        modes.add(mode)
        for w in range(start, end + 1):
            if mode == "odd" and w % 2 == 0:
                continue
            if mode == "even" and w % 2 == 1:
                continue
            weeks.add(w)

    overall = next(iter(modes)) if len(modes) == 1 else "all"
    return sorted(weeks), overall


def _parse_hhmm(hhmm: str) -> time:
    hh, mm = hhmm.split(":")
    return time(int(hh), int(mm))


def expand_courses_for_week(
    courses: list[CourseItem],
    semester_start_monday: date,
    target_week: int,
    section_times: dict[int, tuple[str, str]] | None = None,
) -> list[CourseTimeSlot]:
    """将课程列表展开为指定教学周的具体起止时间块（硬时间锚点）。"""
    table = section_times or DEFAULT_SECTION_TIMES
    week_monday = semester_start_monday + timedelta(days=(target_week - 1) * 7)
    slots: list[CourseTimeSlot] = []

    for c in courses:
        if target_week not in c.weeks:
            continue
        if c.start_section not in table or c.end_section not in table:
            continue
        course_date = week_monday + timedelta(days=c.day_of_week - 1)
        start_t = _parse_hhmm(table[c.start_section][0])
        end_t = _parse_hhmm(table[c.end_section][1])
        slots.append(
            CourseTimeSlot(
                course_name=c.course_name,
                week_num=target_week,
                start_dt=datetime.combine(course_date, start_t),
                end_dt=datetime.combine(course_date, end_t),
                classroom=c.classroom,
                teacher=c.teacher,
            )
        )

    slots.sort(key=lambda s: s.start_dt)
    return slots


def parse_vlm_courses_json(raw_json: str) -> list[CourseItem]:
    """校验并转换 VLM 识别出的课表 JSON。"""
    data = json.loads(raw_json)
    if not isinstance(data, list):
        raise ValueError("VLM 输出必须是 JSON 数组")
    result: list[CourseItem] = []
    for item in data:
        if not isinstance(item, dict):
            continue
        name = str(item.get("course_name", "")).strip()
        if not name:
            continue
        day = int(item.get("day_of_week", 1))
        s_sec = int(item.get("start_section", 1))
        e_sec = int(item.get("end_section", s_sec))
        weeks, oe = parse_week_expression(str(item.get("week_text", "1-16周")))
        result.append(
            CourseItem(
                course_name=name,
                day_of_week=max(1, min(7, day)),
                start_section=min(s_sec, e_sec),
                end_section=max(s_sec, e_sec),
                weeks=weeks,
                odd_even=oe,
                classroom=str(item.get("classroom", "")).strip(),
                teacher=str(item.get("teacher", "")).strip(),
            )
        )
    return result


def parse_wakeup_json(raw_json: str) -> list[CourseItem]:
    """解析 WakeUp 常见导出格式（兼容列表或 {courses: [...]} 包装）。"""
    payload: Any = json.loads(raw_json)
    rows = payload.get("courses", []) if isinstance(payload, dict) else payload
    if not isinstance(rows, list):
        return []
    items: list[CourseItem] = []
    for row in rows:
        if not isinstance(row, dict):
            continue
        name = str(row.get("courseName") or row.get("name") or "").strip()
        if not name:
            continue
        day = int(row.get("day", 1))
        start_node = int(row.get("startNode", 1))
        step = int(row.get("step", 2))
        start_week = int(row.get("startWeek", 1))
        end_week = int(row.get("endWeek", 16))
        type_flag = int(row.get("type", 0))  # 0=全周, 1=单周, 2=双周
        oe = "odd" if type_flag == 1 else "even" if type_flag == 2 else "all"
        weeks = [
            w
            for w in range(start_week, end_week + 1)
            if not (oe == "odd" and w % 2 == 0) and not (oe == "even" and w % 2 == 1)
        ]
        items.append(
            CourseItem(
                course_name=name,
                day_of_week=max(1, min(7, day)),
                start_section=start_node,
                end_section=start_node + max(1, step) - 1,
                weeks=weeks,
                odd_even=oe,
                classroom=str(row.get("room") or "").strip(),
                teacher=str(row.get("teacher") or "").strip(),
            )
        )
    return items


def parse_ics_events(ics_text: str) -> list[dict[str, str]]:
    """极简 .ics VEVENT 解析，提取 SUMMARY / DTSTART / DTEND / LOCATION。"""
    events: list[dict[str, str]] = []
    current: dict[str, str] | None = None
    for raw_line in ics_text.splitlines():
        line = raw_line.strip()
        if line == "BEGIN:VEVENT":
            current = {}
        elif line == "END:VEVENT" and current is not None:
            events.append(current)
            current = None
        elif current is not None and ":" in line:
            key_part, val = line.split(":", 1)
            key = key_part.split(";", 1)[0].upper()
            current[key] = val.strip()
    return events


if __name__ == "__main__":
    w_odd, oe_odd = parse_week_expression("1-8周(单),10-12周")
    assert w_odd == [1, 3, 5, 7, 10, 11, 12] and oe_odd == "all", (w_odd, oe_odd)

    vlm_sample = json.dumps(
        [
            {
                "course_name": "高等数学A",
                "day_of_week": 1,
                "start_section": 1,
                "end_section": 2,
                "week_text": "1-16周(单)",
                "classroom": "教一-302",
                "teacher": "张教授",
            },
            {
                "course_name": "数据结构",
                "day_of_week": 3,
                "start_section": 5,
                "end_section": 6,
                "week_text": "2-16周(双)",
                "classroom": "实验楼-204",
                "teacher": "李老师",
            },
        ],
        ensure_ascii=False,
    )
    courses = parse_vlm_courses_json(vlm_sample)
    week1 = expand_courses_for_week(courses, date(2026, 9, 7), target_week=1)
    week2 = expand_courses_for_week(courses, date(2026, 9, 7), target_week=2)
    assert len(week1) == 1 and week1[0].course_name == "高等数学A"
    assert len(week2) == 1 and week2[0].course_name == "数据结构"
    print(f"[timetable_parser] 自测通过: 第1周 {len(week1)} 节, 第2周 {len(week2)} 节")
