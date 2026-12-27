"""Resolve benchmark / audit course pools from pathway requirement specs."""

from __future__ import annotations

from typing import Any


def pathway_spec_by_document_id(
    pathway_requirements: dict[str, Any],
    pathway_document_id: str,
) -> dict[str, Any] | None:
    for spec in pathway_requirements.get("pathways", {}).values():
        if spec.get("pathway_document_id") == pathway_document_id:
            return spec
    return None


def pathway_course_ids(pathway_requirements: dict[str, Any], pathway_document_id: str) -> list[str]:
    spec = pathway_spec_by_document_id(pathway_requirements, pathway_document_id)
    if not spec:
        return []
    ids: set[str] = set()
    for group in spec.get("requirement_groups", []):
        ids.update(group.get("all_of", []))
        ids.update(group.get("one_of", []))
    return sorted(ids)
