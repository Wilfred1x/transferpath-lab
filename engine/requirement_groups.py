"""Structured pathway requirement groups (ALL_OF, ONE_OF, MANDATORY, RECOMMENDED)."""

from __future__ import annotations

from typing import Any

AUDIT_SCOPE_PARTIAL = "partial_transfer_pathway"
AUDIT_SCOPE_COMPLETE = "complete_associate_degree"


def _pick_one_of(group: dict[str, Any], completed: set[str], courses_by_id: dict[str, dict]) -> str | None:
    """Return one satisfied course id, or the first remaining option for scheduling."""
    options = group.get("one_of") or group.get("course_ids") or []
    for cid in options:
        if cid in completed:
            return cid
    for cid in options:
        if cid in courses_by_id:
            return cid
    return options[0] if options else None


def active_courses_for_pathway(
    spec: dict[str, Any],
    completed: set[str],
    *,
    courses_by_id: dict[str, dict] | None = None,
) -> list[str]:
    """Expand groups to the minimal course set to schedule (ONE_OF picks one open option)."""
    courses_by_id = courses_by_id or {}
    out: list[str] = []
    for group in spec.get("requirement_groups", []):
        kind = group.get("kind", "MANDATORY")
        if kind == "RECOMMENDED":
            continue
        if group.get("one_of"):
            pick = _pick_one_of(group, completed, courses_by_id)
            if pick and pick not in completed:
                out.append(pick)
            continue
        for cid in group.get("all_of") or []:
            if cid not in completed:
                out.append(cid)
    return out


def group_satisfaction(
    spec: dict[str, Any],
    completed: set[str],
) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    for group in spec.get("requirement_groups", []):
        gid = group.get("id", "group")
        kind = group.get("kind", "MANDATORY")
        if group.get("one_of"):
            options = group["one_of"]
            satisfied = any(cid in completed for cid in options)
            rows.append(
                {
                    "group_id": gid,
                    "kind": kind,
                    "logic": "ONE_OF",
                    "options": options,
                    "satisfied": satisfied,
                    "mandatory": kind == "MANDATORY",
                }
            )
        else:
            needed = group.get("all_of") or []
            satisfied = all(cid in completed for cid in needed)
            rows.append(
                {
                    "group_id": gid,
                    "kind": kind,
                    "logic": "ALL_OF",
                    "options": needed,
                    "satisfied": satisfied,
                    "mandatory": kind == "MANDATORY",
                }
            )
    return rows


def pathway_progress(
    spec: dict[str, Any],
    completed: set[str],
) -> dict[str, Any]:
    groups = group_satisfaction(spec, completed)
    mandatory = [g for g in groups if g["mandatory"]]
    mandatory_done = sum(1 for g in mandatory if g["satisfied"])
    return {
        "mandatory_groups_total": len(mandatory),
        "mandatory_groups_satisfied": mandatory_done,
        "pathway_mapped_complete": mandatory_done == len(mandatory) and len(mandatory) > 0,
        "groups": groups,
    }
