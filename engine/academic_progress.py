"""Earned vs attempted credits and grade-aware requirement satisfaction."""

from __future__ import annotations

import re
from typing import Any

GRADE_ORDER = ("W", "F", "D-", "D", "D+", "C-", "C", "C+", "B-", "B", "B+", "A-", "A", "A+")


def normalize_grade(grade: str | None) -> str:
    if not grade:
        return ""
    g = grade.strip().upper().replace(" ", "")
    if g in {"", "IP", "IN_PROGRESS", "INPROGRESS"}:
        return "IP"
    if g in {"W", "WD", "WITHDRAW", "WITHDRAWN"}:
        return "W"
    if g in {"I", "INC", "INCOMPLETE"}:
        return "I"
    m = re.match(r"^([A-F])([+-])?$", g)
    if m:
        letter, suffix = m.group(1), m.group(2) or ""
        return f"{letter}{suffix}"
    return g


def grade_index(grade: str) -> int:
    g = normalize_grade(grade)
    try:
        return GRADE_ORDER.index(g)
    except ValueError:
        return -1


def is_withdrawn(grade: str | None) -> bool:
    return normalize_grade(grade) == "W"


def is_failing(grade: str | None) -> bool:
    g = normalize_grade(grade)
    return g == "F"


def is_in_progress(grade: str | None) -> bool:
    return normalize_grade(grade) == "IP"


def is_incomplete(grade: str | None) -> bool:
    return normalize_grade(grade) == "I"


def grade_passes(grade: str | None, *, min_grade: str | None = None) -> bool:
    """Passing attempt: not F/W/IP/empty; meets optional minimum letter grade."""
    g = normalize_grade(grade)
    if not g or g in {"W", "F", "IP", "I"}:
        return False
    if min_grade:
        mg = normalize_grade(min_grade)
        gi, mi = grade_index(g), grade_index(mg)
        if mi < 0:
            return False
        if gi < 0:
            return False
        return gi >= mi
    gi = grade_index(g)
    return gi >= grade_index("D")


def course_counts_toward_degree(course: dict[str, Any]) -> bool:
    if course.get("developmental") or course.get("is_developmental"):
        return False
    if course.get("counts_toward_degree_credits") is False:
        return False
    return True


def attempt_status(grade: str | None, *, planned: bool = False) -> str:
    if planned:
        return "planned"
    if is_in_progress(grade):
        return "in_progress"
    if is_incomplete(grade):
        return "incomplete"
    if is_withdrawn(grade):
        return "withdrawn"
    if is_failing(grade):
        return "failed"
    g = normalize_grade(grade)
    if g and grade_passes(grade):
        return "completed"
    return "in_progress"


def resolve_grade_attempts(
    completed_course_ids: set[str],
    grades: dict[str, str],
    attempts_by_course: dict[str, list[str]] | None = None,
) -> dict[str, str]:
    """One effective grade per course (best passing attempt; else latest attempt)."""
    out: dict[str, str] = {}
    for cid in completed_course_ids:
        tries = list(attempts_by_course.get(cid, [])) if attempts_by_course else []
        if not tries and cid in grades:
            tries = [grades[cid]]
        if not tries:
            continue
        passing = [t for t in tries if grade_passes(t)]
        if passing:
            out[cid] = max(passing, key=grade_index)
        else:
            out[cid] = tries[-1]
    return out


def passing_completed_set(
    completed_course_ids: set[str],
    grades: dict[str, str],
    *,
    min_grade_by_course: dict[str, str] | None = None,
    attempts_by_course: dict[str, list[str]] | None = None,
) -> set[str]:
    effective = resolve_grade_attempts(completed_course_ids, grades, attempts_by_course)
    out: set[str] = set()
    for cid, g in effective.items():
        mg = (min_grade_by_course or {}).get(cid)
        if grade_passes(g, min_grade=mg):
            out.add(cid)
    return out


def summarize_credits(
    completed_course_ids: set[str],
    courses_by_id: dict[str, dict],
    grades: dict[str, str],
    *,
    attempts_by_course: dict[str, list[str]] | None = None,
) -> dict[str, float | int]:
    effective = resolve_grade_attempts(completed_course_ids, grades, attempts_by_course)
    attempted = 0.0
    earned = 0.0
    satisfied_degree_slots = 0
    for cid in completed_course_ids:
        course = courses_by_id.get(cid)
        if not course:
            continue
        if course.get("credits") is None:
            continue  # Unknown credit value is excluded, not interpreted as a verified zero.
        cr = float(course["credits"])
        attempted += cr
        g = effective.get(cid, grades.get(cid, ""))
        if grade_passes(g) and course_counts_toward_degree(course):
            earned += cr
            satisfied_degree_slots += 1
    return {
        "credits_attempted": attempted,
        "credits_earned": earned,
        "passing_course_count": len(
            passing_completed_set(
                completed_course_ids, grades, attempts_by_course=attempts_by_course
            )
        ),
        "satisfied_degree_slots": satisfied_degree_slots,
    }
