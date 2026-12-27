"""Prerequisite AST types and evaluation."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any


@dataclass
class StudentContext:
    completed: dict[str, str]  # course_id -> grade letter
    placements: set[str]


def course_satisfied(node: dict[str, Any], ctx: StudentContext, course_index: dict[str, dict]) -> bool:
    kind = node.get("kind")
    if kind == "TRUE":
        return True
    if kind == "AND":
        return all(course_satisfied(c, ctx, course_index) for c in node.get("children", []))
    if kind == "OR":
        children = node.get("children", [])
        return any(course_satisfied(c, ctx, course_index) for c in children) if children else True
    if kind == "COURSE":
        cid = node.get("course_id")
        if not cid and node.get("course_code"):
            code = node["course_code"]
            for c in course_index.values():
                if c.get("code") == code:
                    cid = c["id"]
                    break
        if not cid or cid not in ctx.completed:
            return False
        min_grade = node.get("min_grade")
        if min_grade:
            return _grade_at_least(ctx.completed[cid], min_grade)
        return True
    if kind == "PLACEMENT":
        return node.get("test", "") in ctx.placements
    if kind == "PERMISSION":
        return False
    if kind == "MIN_GRADE":
        return course_satisfied(node.get("requirement", {"kind": "TRUE"}), ctx, course_index)
    if kind == "COREQUISITE":
        return True
    return False


def _grade_at_least(earned: str, minimum: str) -> bool:
    order = ["F", "D", "C-", "C", "C+", "B-", "B", "B+", "A-", "A", "A+"]
    try:
        return order.index(earned.upper()) >= order.index(minimum.upper())
    except ValueError:
        return False


def collect_course_deps(node: dict[str, Any] | None, course_index: dict[str, dict]) -> set[str]:
    if not node:
        return set()
    kind = node.get("kind")
    if kind == "COURSE":
        cid = node.get("course_id")
        if not cid and node.get("course_code"):
            for c in course_index.values():
                if c.get("code") == node["course_code"]:
                    return {c["id"]}
        return {cid} if cid else set()
    if kind in ("AND", "OR"):
        out: set[str] = set()
        for child in node.get("children", []):
            out |= collect_course_deps(child, course_index)
        return out
    return set()
