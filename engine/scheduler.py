"""Term-based course scheduler respecting prerequisites."""

from __future__ import annotations

from typing import Any

from engine.academic_progress import grade_passes
from engine.prerequisite_ast import StudentContext, course_satisfied
from engine.schedule_qualification import apply_feasibility_qualification


def _courses_by_id(catalog: dict[str, Any]) -> dict[str, dict[str, Any]]:
    return {c["id"]: c for c in catalog.get("courses", [])}


def _seed_completed(
    completed_course_ids: list[str] | None,
    completed_grades: dict[str, str] | None,
) -> tuple[set[str], dict[str, str]]:
    grades = dict(completed_grades or {})
    completed: set[str] = set()
    for cid in completed_course_ids or []:
        g = grades.setdefault(cid, "A")
        if grade_passes(g):
            completed.add(cid)
    return completed, grades


def _course_ready(
    course: dict[str, Any],
    *,
    completed: set[str],
    grades: dict[str, str],
    courses_map: dict[str, dict[str, Any]],
    placements: set[str] | None = None,
) -> bool:
    ctx = StudentContext(
        completed={cid: grades[cid] for cid in completed if cid in grades},
        placements=set(placements or ()),
    )
    prereq = course.get("prerequisites_ast") or {"kind": "TRUE"}
    return course_satisfied(prereq, ctx, courses_map)


def _enforce_credit_cap(result: dict[str, Any], max_credits_per_term: int) -> dict[str, Any]:
    for term in result.get("terms") or []:
        credits = term.get("credits", 0)
        if credits > max_credits_per_term:
            return {
                **result,
                "feasible": False,
                "message": f"Term {term.get('term_index')} has {credits} credits (limit {max_credits_per_term}).",
            }
    return result


def _finalize(catalog: dict[str, Any], result: dict[str, Any], max_credits_per_term: int) -> dict[str, Any]:
    result = _enforce_credit_cap(result, max_credits_per_term)
    return apply_feasibility_qualification(catalog, result)


def schedule_courses(
    catalog: dict[str, Any],
    *,
    course_ids: list[str],
    max_credits_per_term: int = 15,
    start_term_index: int = 0,
    completed_course_ids: list[str] | None = None,
    completed_grades: dict[str, str] | None = None,
    placements: set[str] | list[str] | None = None,
) -> dict[str, Any]:
    courses_map = _courses_by_id(catalog)
    completed, grades = _seed_completed(completed_course_ids, completed_grades)
    deduped_ids = list(dict.fromkeys(course_ids))
    remaining = [cid for cid in deduped_ids if cid in courses_map and cid not in completed]
    active_placements = set(placements or ())
    terms: list[dict[str, Any]] = []
    term_index = start_term_index

    unknown_credits = [cid for cid in remaining if courses_map[cid].get("credits") is None]
    if unknown_credits:
        return _finalize(
            catalog, {
                "feasible": False,
                "terms": terms,
                "unscheduled": remaining,
                "message": "Unverified course credits: " + ", ".join(courses_map[c]["code"] for c in unknown_credits),
            }, max_credits_per_term,
        )

    while remaining:
        ready = [
            cid
            for cid in remaining
            if _course_ready(
                courses_map[cid], completed=completed, grades=grades,
                courses_map=courses_map, placements=active_placements,
            )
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
                max_credits_per_term,
            )
        ready.sort(key=lambda c: (-courses_map[c]["credits"], c))
        term_courses: list[str] = []
        credits = 0
        for cid in ready:
            cr = courses_map[cid]["credits"]
            if term_courses and credits + cr > max_credits_per_term:
                continue
            if not term_courses and cr > max_credits_per_term:
                return _finalize(
                    catalog,
                    {
                        "feasible": False,
                        "terms": terms,
                        "unscheduled": remaining,
                        "message": (
                            f"Course {courses_map[cid].get('code', cid)} requires {cr} credits "
                            f"but max per term is {max_credits_per_term}."
                        ),
                    },
                    max_credits_per_term,
                )
            if credits + cr <= max_credits_per_term:
                term_courses.append(cid)
                credits += cr
        if not term_courses:
            cid = ready[0]
            cr = courses_map[cid]["credits"]
            if cr > max_credits_per_term:
                return _finalize(
                    catalog,
                    {
                        "feasible": False,
                        "terms": terms,
                        "unscheduled": remaining,
                        "message": (
                            f"Course {courses_map[cid].get('code', cid)} requires {cr} credits "
                            f"but max per term is {max_credits_per_term}."
                        ),
                    },
                    max_credits_per_term,
                )
            term_courses = [cid]
            credits = cr
        for cid in term_courses:
            remaining.remove(cid)
            completed.add(cid)
            if not grade_passes(grades.get(cid)):
                grades[cid] = "A"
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
                max_credits_per_term,
            )

    return _finalize(
        catalog,
        {"feasible": True, "terms": terms, "unscheduled": [], "message": None},
        max_credits_per_term,
    )
