"""Feasibility qualification when catalog prerequisite coverage is incomplete."""

from __future__ import annotations

from typing import Any, Literal

FeasibilityQualification = Literal["verified_feasible", "conditional_on_available_data", "infeasible"]


def _courses_by_id(catalog: dict[str, Any]) -> dict[str, dict[str, Any]]:
    return {c["id"]: c for c in catalog.get("courses", [])}


def scheduled_course_ids(schedule: dict[str, Any]) -> list[str]:
    ids: list[str] = []
    for term in schedule.get("terms") or []:
        ids.extend(term.get("course_ids") or [])
    return ids


def unverified_prereq_course_ids(catalog: dict[str, Any], course_ids: list[str]) -> list[str]:
    by_id = _courses_by_id(catalog)
    out: list[str] = []
    for cid in course_ids:
        course = by_id.get(cid)
        if course and course.get("prerequisite_status") == "unverified_missing":
            out.append(cid)
    return out


def apply_feasibility_qualification(catalog: dict[str, Any], schedule: dict[str, Any]) -> dict[str, Any]:
    if not schedule.get("feasible"):
        schedule["feasibility_qualification"] = "infeasible"
        schedule["unverified_prereq_courses"] = []
        schedule["unverified_prereq_course_count"] = 0
        return schedule
    unverified = unverified_prereq_course_ids(catalog, scheduled_course_ids(schedule))
    schedule["unverified_prereq_courses"] = unverified
    schedule["unverified_prereq_course_count"] = len(unverified)
    schedule["feasibility_qualification"] = (
        "conditional_on_available_data" if unverified else "verified_feasible"
    )
    return schedule
