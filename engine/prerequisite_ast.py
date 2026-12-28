"""Prerequisite AST types and evaluation."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any

from engine.academic_progress import grade_passes


@dataclass
class StudentContext:
    completed: dict[str, str]  # course_id -> grade letter
    placements: set[str]


def _norm_code(code: str) -> str:
    return re.sub(r"\s+", " ", code.replace("-", " ")).strip().upper()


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
            code = _norm_code(node["course_code"])
            for c in course_index.values():
                if _norm_code(c.get("code", "")) == code:
                    cid = c["id"]
                    break
        if not cid or cid not in ctx.completed:
            return False
        earned = ctx.completed[cid]
        min_grade = node.get("min_grade")
        return grade_passes(earned, min_grade=min_grade)
    if kind == "PLACEMENT":
        return node.get("test", "") in ctx.placements
    if kind == "PERMISSION":
        return False
    if kind == "MIN_GRADE":
        req = node.get("requirement", {"kind": "TRUE"})
        mg = node.get("min_grade")
        if req.get("kind") == "COURSE":
            cid = req.get("course_id")
            if not cid and req.get("course_code"):
                code = _norm_code(req["course_code"])
                for c in course_index.values():
                    if _norm_code(c.get("code", "")) == code:
                        cid = c["id"]
                        break
            if not cid or cid not in ctx.completed:
                return False
            return grade_passes(ctx.completed[cid], min_grade=mg)
        if mg and req.get("kind") in ("AND", "OR"):
            children = []
            for ch in req.get("children", []):
                children.append({"kind": "MIN_GRADE", "requirement": ch, "min_grade": mg})
            return course_satisfied({"kind": req["kind"], "children": children}, ctx, course_index)
        inner = dict(req)
        if mg and inner.get("kind") == "COURSE":
            inner["min_grade"] = mg
        return course_satisfied(inner, ctx, course_index)
    if kind == "COREQUISITE":
        return True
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
