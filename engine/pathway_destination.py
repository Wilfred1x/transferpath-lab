"""Destination institution vs pathway map compatibility."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any


def _load_pathways(data_root: Path | None = None) -> list[dict[str, Any]]:
    root = data_root or Path(__file__).resolve().parents[1]
    path = root / "data" / "degree_requirements" / "pathways.json"
    if not path.exists():
        return []
    return json.loads(path.read_text(encoding="utf-8")).get("pathways", [])


def pathway_destination_id(
    pathway_document_id: str | None,
    *,
    pathways: list[dict[str, Any]] | None = None,
) -> str | None:
    if not pathway_document_id:
        return None
    catalog = pathways if pathways is not None else _load_pathways()
    for row in catalog:
        if row.get("id") == pathway_document_id:
            return row.get("destination_institution_id")
    return None


def destination_pathway_compatible(
    *,
    destination_institution_id: str | None,
    pathway_document_id: str | None,
    pathways: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    pmap_dest = pathway_destination_id(pathway_document_id, pathways=pathways)
    if not pathway_document_id or not pmap_dest:
        return {
            "compatible": True,
            "reason": None,
            "pathway_destination_institution_id": pmap_dest,
        }
    if not destination_institution_id:
        return {
            "compatible": True,
            "reason": "destination_not_selected",
            "pathway_destination_institution_id": pmap_dest,
        }
    if destination_institution_id == pmap_dest:
        return {
            "compatible": True,
            "reason": None,
            "pathway_destination_institution_id": pmap_dest,
        }
    return {
        "compatible": False,
        "reason": "destination_pathway_mismatch",
        "pathway_destination_institution_id": pmap_dest,
    }


def suppress_mass_transfer_equivalencies(
    *,
    destination_institution_id: str | None,
    institution: dict[str, Any] | None,
    compatibility: dict[str, Any],
) -> bool:
    if not compatibility.get("compatible", True):
        return True
    if institution and not institution.get("masstransfer_participant", institution.get("masstransfer")):
        return True
    if destination_institution_id == "mit":
        return True
    return False
