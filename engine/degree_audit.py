"""Unofficial degree / transfer progress audit."""

from __future__ import annotations

from typing import Any

from engine.equivalencies_engine import filter_records, source_courses_for_pathway

PATHWAY_EQ_ALIAS: dict[str, str] = {
    "map-bhcc-economics-liberal-arts-umass-amherst": "pathway-econ-umass",
    "map-bhcc-math-concentration-umb": "pathway-math-umb",
    "map-bhcc-business-transfer-umb": "pathway-business-umb",
    "map-bhcc-biology-liberal-arts-umb": "pathway-biology-umb",
    "map-bhcc-chemistry-liberal-arts-umb": "pathway-chemistry-umb",
    "map-bhcc-communications-liberal-arts-umb": "pathway-communications-umb",
}


def resolve_equivalency_pathway_id(pathway_document_id: str) -> str | None:
    return PATHWAY_EQ_ALIAS.get(pathway_document_id)


def run_degree_audit(
    *,
    completed_course_ids: set[str],
    grades: dict[str, str],
    pathway_document_id: str | None,
    equivalencies: dict[str, Any],
    catalog: dict[str, Any],
) -> dict[str, Any]:
    courses_by_id = {c["id"]: c for c in catalog.get("courses", [])}
    eq_pathway = resolve_equivalency_pathway_id(pathway_document_id) if pathway_document_id else None

    required: list[str] = []
    if eq_pathway:
        required = source_courses_for_pathway(equivalencies, eq_pathway)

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

    return {
        "pathway_document_id": pathway_document_id,
        "equivalency_pathway_id": eq_pathway,
        "required_course_ids": required,
        "completed_in_pathway": completed_in_pathway,
        "remaining_course_ids": remaining,
        "transfer_credit_rows": transfer_rows,
        "total_credits_completed": total_credits_completed,
        "grades_snapshot": {k: grades[k] for k in sorted(grades) if k in completed_course_ids},
        "unofficial_notice": "Unofficial audit only; not a degree evaluation from any institution.",
    }
