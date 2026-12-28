"""Unofficial degree / transfer progress audit."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from engine.academic_progress import passing_completed_set, summarize_credits
from engine.equivalencies_engine import filter_records, source_courses_for_pathway
from engine.pathway_destination import destination_pathway_compatible, suppress_mass_transfer_equivalencies
from engine.requirement_groups import (
    AUDIT_SCOPE_PARTIAL,
    active_courses_for_pathway,
    pathway_progress,
)

PATHWAY_EQ_ALIAS: dict[str, str] = {
    "a2b-bhcc-cs-transfer-umass-amherst": "pathway-cs-transfer-umass",
    "a2b-bhcc-cs-concentration-umass-amherst": "pathway-cs-concentration-umass",
    "a2b-bhcc-cit-cs-transfer-umb": "pathway-cit-cs-transfer-umb",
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
    destination_institution_id: str | None = None,
    destination_institution: dict[str, Any] | None = None,
    grade_attempts_by_course: dict[str, list[str]] | None = None,
) -> dict[str, Any]:
    courses_by_id = {c["id"]: c for c in catalog.get("courses", [])}
    reqs = pathway_requirements if pathway_requirements is not None else load_pathway_requirements()
    compatibility = destination_pathway_compatible(
        destination_institution_id=destination_institution_id,
        pathway_document_id=pathway_document_id,
    )
    suppress_equiv = suppress_mass_transfer_equivalencies(
        destination_institution_id=destination_institution_id,
        institution=destination_institution,
        compatibility=compatibility,
    )
    if not compatibility.get("compatible", True):
        eq_pathway = None
    else:
        eq_pathway = resolve_equivalency_pathway_id(pathway_document_id) if pathway_document_id else None
    spec = reqs.get("pathways", {}).get(eq_pathway) if eq_pathway else None

    passing = passing_completed_set(
        completed_course_ids, grades, attempts_by_course=grade_attempts_by_course
    )
    credit_summary = summarize_credits(
        completed_course_ids,
        courses_by_id,
        grades,
        attempts_by_course=grade_attempts_by_course,
    )

    if spec:
        required = active_courses_for_pathway(spec, passing, courses_by_id=courses_by_id)
        progress = pathway_progress(spec, passing)
        audit_scope = spec.get("audit_scope", AUDIT_SCOPE_PARTIAL)
    elif eq_pathway:
        required = source_courses_for_pathway(equivalencies, eq_pathway)
        progress = {
            "mandatory_groups_total": len(required),
            "mandatory_groups_satisfied": sum(1 for cid in required if cid in passing),
            "pathway_mapped_complete": False,
            "groups": [],
        }
        audit_scope = AUDIT_SCOPE_PARTIAL
    else:
        required = []
        progress = {"pathway_mapped_complete": False, "groups": []}
        audit_scope = AUDIT_SCOPE_PARTIAL

    completed_in_pathway = [cid for cid in required if cid in passing]
    remaining = [cid for cid in required if cid not in passing]

    transfer_rows: list[dict[str, Any]] = []
    if eq_pathway and not suppress_equiv:
        for rec in filter_records(equivalencies, pathway_id=eq_pathway):
            sid = rec.get("source_course_id")
            if not sid:
                continue
            row_class = rec.get("classification")
            completed_passing = sid in passing
            transfer_rows.append(
                {
                    "source_course_id": sid,
                    "completed": completed_passing,
                    "classification": row_class,
                    "destination_course_code": rec.get("destination_course_code"),
                    "destination_credits_awarded": rec.get("destination_credits_awarded"),
                }
            )
        if spec and spec.get("institutional_review_required"):
            existing = {row["source_course_id"] for row in transfer_rows}
            for cid in spec.get("catalog_candidate_course_ids", []):
                if cid not in existing:
                    transfer_rows.append({
                        "source_course_id": cid,
                        "completed": cid in passing,
                        "classification": "institutional_review_required",
                        "destination_course_code": None,
                        "destination_credits_awarded": None,
                    })
    elif pathway_document_id and suppress_equiv:
        transfer_rows = []

    total_credits_completed = float(credit_summary["credits_earned"])
    total_credits_attempted = float(credit_summary["credits_attempted"])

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
        "total_credits_attempted": total_credits_attempted,
        "passing_completed_course_ids": sorted(passing),
        "destination_pathway_compatibility": compatibility,
        "equivalency_suppressed": suppress_equiv,
        "grades_snapshot": {k: grades[k] for k in sorted(grades) if k in completed_course_ids},
        "unofficial_notice": "Unofficial audit only; not a degree evaluation from any institution.",
    }
