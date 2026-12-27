"""Equivalency lookup helpers."""

from __future__ import annotations

from typing import Any


def filter_records(
    data: dict[str, Any],
    *,
    source_institution_id: str | None = None,
    destination_institution_id: str | None = None,
    pathway_id: str | None = None,
    classification: str | None = None,
) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for rec in data.get("records", []):
        if source_institution_id and rec.get("source_institution_id") != source_institution_id:
            continue
        if destination_institution_id and rec.get("destination_institution_id") != destination_institution_id:
            continue
        if pathway_id and rec.get("pathway_id") != pathway_id:
            continue
        if classification and rec.get("classification") != classification:
            continue
        out.append(rec)
    return out


def source_courses_for_pathway(data: dict[str, Any], pathway_id: str) -> list[str]:
    ids: list[str] = []
    seen: set[str] = set()
    for rec in filter_records(data, pathway_id=pathway_id):
        sid = rec.get("source_course_id")
        if sid and sid not in seen:
            seen.add(sid)
            ids.append(sid)
    return ids
