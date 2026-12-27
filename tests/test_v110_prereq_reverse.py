"""Reverse prerequisite edges for focus-mode downstream unlocks."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def _course_id(courses: list[dict], code: str) -> str:
    for c in courses:
        if c["code"] == code:
            return c["id"]
    raise KeyError(code)


def _dependents(courses: list[dict]) -> dict[str, set[str]]:
    by_code = {c["code"]: c for c in courses}
    deps: dict[str, set[str]] = {c["id"]: set() for c in courses}

    def walk(ast, acc: set[str]) -> None:
        if not ast:
            return
        kind = ast.get("kind")
        if kind == "COURSE":
            if ast.get("course_id"):
                acc.add(ast["course_id"])
            elif ast.get("course_code") and ast["course_code"] in by_code:
                acc.add(by_code[ast["course_code"]]["id"])
        elif kind in ("AND", "OR"):
            for child in ast.get("children") or []:
                walk(child, acc)

    forward: dict[str, set[str]] = {}
    for c in courses:
        req: set[str] = set()
        walk(c.get("prerequisites_ast"), req)
        forward[c["id"]] = req
    for cid, reqs in forward.items():
        for r in reqs:
            deps.setdefault(r, set()).add(cid)
    return deps


def test_mat281_bio195_chm201_downstream():
    catalog = json.loads((ROOT / "data/course_catalogs/bhcc.json").read_text())
    courses = catalog["courses"]
    rev = _dependents(courses)
    assert _course_id(courses, "MAT 282") in rev[_course_id(courses, "MAT 281")]
    assert _course_id(courses, "BIO 196") in rev[_course_id(courses, "BIO 195")]
    assert _course_id(courses, "CHM 202") in rev[_course_id(courses, "CHM 201")]
