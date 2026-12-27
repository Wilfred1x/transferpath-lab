"""Unofficial degree / transfer progress audit."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from engine.equivalencies_engine import filter_records, source_courses_for_pathway
from engine.requirement_groups import (
    AUDIT_SCOPE_PARTIAL,
    active_courses_for_pathway,
    pathway_progress,
)

PATHWAY_EQ_ALIAS: dict[str, str] = {
    "map-bhcc-economics-liberal-arts-umass-amherst": "pathway-econ-umass",
    "map-bhcc-economics-liberal-arts-umb": "pathway-econ-umb",
    "map-bhcc-economics-liberal-arts-umass-lowell": "pathway-econ-uml",
    "map-bhcc-economics-liberal-arts-umass-dartmouth": "pathway-econ-umassd",
    "map-bhcc-math-concentration-umb": "pathway-math-umb",
    "map-bhcc-business-transfer-umb": "pathway-business-umb",
    "map-bhcc-biology-liberal-arts-umb": "pathway-biology-umb",
    "map-bhcc-chemistry-liberal-arts-umb": "pathway-chemistry-umb",
    "map-bhcc-communications-liberal-arts-umb": "pathway-communications-umb",
}


def resolve_equivalency_pathway_id(pathway_document_id: str | None) -> str | None:
    return PATHWAY_EQ_ALIAS.get(pathway_document_id) if pathway_document_id else None


def load_pathway_requirements(data_root: Path | None = None) -> dict[str, Any]:
    root = data_root or Path(__file__).resolve().parents[1]
    candidates = [
        root / "degree_requirements" / "pathway_requirements.json",
        root / "data" / "degree_requirements" / "pathway_requirements.json",
    ]
    path = next((p for p in candidates if p.exists()), candidates[1])
    if not path.exists():
        return {"pathways": {}}
    return json.loads(path.read_text(encoding="utf-8"))


def run_degree_audit(
    *,
    completed_course_ids: set[str],
    grades: dict[str, str],
    pathway_document_id: str | None,
    equivalencies: dict[str, Any],
    catalog: dict[str, Any],
    pathway_requirements: dict[str, Any] | None = None,
) -> dict[str, Any]:
    courses_by_id = {c["id"]: c for c in catalog.get("courses", [])}
    eq_pathway = resolve_equivalency_pathway_id(pathway_document_id) if pathway_document_id else None
    reqs = pathway_requirements if pathway_requirements is not None else load_pathway_requirements()
    spec = reqs.get("pathways", {}).get(eq_pathway) if eq_pathway else None

    if spec:
        required = active_courses_for_pathway(spec, completed_course_ids, courses_by_id=courses_by_id)
        progress = pathway_progress(spec, completed_course_ids)
        audit_scope = spec.get("audit_scope", AUDIT_SCOPE_PARTIAL)
    elif eq_pathway:
        required = source_courses_for_pathway(equivalencies, eq_pathway)
        progress = {
            "mandatory_groups_total": len(required),
            "mandatory_groups_satisfied": sum(1 for cid in required if cid in completed_course_ids),
            "pathway_mapped_complete": False,
            "groups": [],
        }
        audit_scope = AUDIT_SCOPE_PARTIAL
    else:
        required = []
        progress = {"pathway_mapped_complete": False, "groups": []}
        audit_scope = AUDIT_SCOPE_PARTIAL

    completed_in_pathway = [cid for cid in required if cid in completed_course_ids]
    remaining = [cid for cid in required if cid not in completed_course_ids]

    transfer_rows: list[dict[str, Any]] = []
    if eq_pathway:
        for rec in filter_records(equivalencies, pathway_id=eq_pathway):
            sid = rec.get("source_course_id")
            if not sid:
                continue
            transfer_rows.append(
                {
                    "source_course_id": sid,
                    "completed": sid in completed_course_ids,
                    "classification": rec.get("classification"),
                    "destination_course_code": rec.get("destination_course_code"),
                    "destination_credits_awarded": rec.get("destination_credits_awarded"),
                }
            )

    total_credits_completed = sum(
        courses_by_id[cid]["credits"] for cid in completed_course_ids if cid in courses_by_id
    )

    associate_notice = (
        "Partial Transfer-Pathway Audit (mapped foundational courses only). "
        "This does not verify full 60-credit BHCC associate-degree general education, "
        "electives, or residency rules—confirm with the official BHCC catalog and advisors."
    )
    if audit_scope != AUDIT_SCOPE_PARTIAL:
        associate_notice = (
            "Complete associate-degree audit scope is not yet loaded for this pathway; "
            "treat results as unofficial planning support only."
        )

    return {
        "pathway_document_id": pathway_document_id,
        "equivalency_pathway_id": eq_pathway,
        "audit_scope": audit_scope,
        "pathway_mapped_complete": progress.get("pathway_mapped_complete", False),
        "associate_degree_complete": False,
        "audit_scope_notice": associate_notice,
        "requirement_group_status": progress.get("groups", []),
        "required_course_ids": required,
        "completed_in_pathway": completed_in_pathway,
        "remaining_course_ids": remaining,
        "transfer_credit_rows": transfer_rows,
        "total_credits_completed": total_credits_completed,
        "grades_snapshot": {k: grades[k] for k in sorted(grades) if k in completed_course_ids},
        "unofficial_notice": "Unofficial audit only; not a degree evaluation from any institution.",
    }
