"""Refreshing sources must not discard separately verified data."""
import json
from pathlib import Path

from scripts.acquire_data import (
    preserve_curated_institution_data,
    preserve_curated_pathway_data,
)

ROOT = Path(__file__).resolve().parents[1]


def load(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def test_preserve_curated_institution_data():
    previous = load("data/institutions/institutions.json")
    generated = {"institutions": [{"id": row["id"], "tuition_fees": None} for row in previous["institutions"]]}
    preserve_curated_institution_data(generated, previous)
    for row, original in zip(generated["institutions"], previous["institutions"], strict=True):
        assert row["transfer_policy"] == original["transfer_policy"]
        if original["tuition_fees"]["provenance"]["collection_method"] == "official_primary_source_search":
            assert row["tuition_fees"] == original["tuition_fees"]
        else:
            assert row["tuition_fees"] is None


def test_preserve_curated_pathway_data():
    previous = load("data/degree_requirements/pathway_requirements.json")
    generated = load("data/degree_requirements/pathways.json")
    for row in generated["pathways"]:
        row.pop("structured_requirement_id", None)
    requirements = {"record_version": "1.1.3", "pathways": {
        key: spec for key, spec in previous["pathways"].items()
        if spec["provenance"]["collection_method"] != "official_primary_source_search"
    }}
    preserve_curated_pathway_data(generated, requirements, previous)
    assert requirements["pathways"] == previous["pathways"]
    assert requirements["record_version"] == previous["record_version"]
    for key, spec in previous["pathways"].items():
        if spec["provenance"]["collection_method"] == "official_primary_source_search":
            row = next(row for row in generated["pathways"] if row["id"] == spec["pathway_document_id"])
            assert row["structured_requirement_id"] == key
