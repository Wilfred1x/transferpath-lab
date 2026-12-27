"""Term-based course scheduler respecting prerequisites."""

from __future__ import annotations

from typing import Any

from engine.prerequisite_graph import build_adjacency
from engine.schedule_qualification import apply_feasibility_qualification


def _finalize(catalog: dict[str, Any], result: dict[str, Any]) -> dict[str, Any]:
    return apply_feasibility_qualification(catalog, result)


def schedule_courses(
    catalog: dict[str, Any],
  *,
    course_ids: list[str],
    max_credits_per_term: int = 15,
    start_term_index: int = 0,
) -> dict[str, Any]:
    courses = {c["id"]: c for c in catalog.get("courses", [])}
    remaining = [cid for cid in course_ids if cid in courses]
    adj = build_adjacency(catalog)
    terms: list[dict[str, Any]] = []
    term_index = start_term_index
    completed: set[str] = set()

    while remaining:
        ready = [
            cid
            for cid in remaining
            if all(dep in completed for dep in adj.get(cid, set()))
        ]
        if not ready:
            return _finalize(
                catalog,
                {
                    "feasible": False,
                    "terms": terms,
                    "unscheduled": remaining,
                    "message": "No courses ready; prerequisite deadlock or cycle.",
                },
            )
        ready.sort(key=lambda c: (-courses[c]["credits"], c))
        term_courses: list[str] = []
        credits = 0
        for cid in ready:
            cr = courses[cid]["credits"]
            if term_courses and credits + cr > max_credits_per_term:
                continue
            if not term_courses and cr > max_credits_per_term:
                term_courses.append(cid)
                credits += cr
                break
            if credits + cr <= max_credits_per_term:
                term_courses.append(cid)
                credits += cr
        if not term_courses:
            cid = ready[0]
            term_courses = [cid]
            credits = courses[cid]["credits"]
        for cid in term_courses:
            remaining.remove(cid)
            completed.add(cid)
        terms.append({"term_index": term_index, "course_ids": term_courses, "credits": credits})
        term_index += 1
        if term_index - start_term_index > 40:
            return _finalize(
                catalog,
                {
                    "feasible": False,
                    "terms": terms,
                    "unscheduled": remaining,
                    "message": "Exceeded term horizon.",
                },
            )

    return _finalize(
        catalog,
        {"feasible": True, "terms": terms, "unscheduled": [], "message": None},
    )
