"""Milestone 1 data integrity tests."""

from __future__ import annotations

import json
from pathlib import Path

from engine.validation import validate_all

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"


def test_datasets_exist():
    assert (DATA / "institutions" / "institutions.json").is_file()
    assert (DATA / "course_catalogs" / "bhcc.json").is_file()
    assert (DATA / "equivalencies" / "mass_transfer.json").is_file()
    assert (DATA / "degree_requirements" / "pathways.json").is_file()


def test_validation_passes():
    report = validate_all(DATA)
    assert report.ok(), report.errors


def test_bhcc_tuition_verified():
    inst = json.loads((DATA / "institutions" / "institutions.json").read_text())
    bhcc = next(i for i in inst["institutions"] if i["id"] == "bhcc")
    assert bhcc["tuition_fees"]["per_credit"]["total_usd"] == 289.0


def test_pathways_include_two_documented_a2b_tracks():
    pathways = json.loads((DATA / "degree_requirements" / "pathways.json").read_text())["pathways"]
    ids = {p["id"] for p in pathways}
    assert "a2b-bhcc-cs-transfer-umass-amherst" in ids
    assert "map-bhcc-economics-liberal-arts-umass-amherst" in ids


def test_no_private_verified_direct_equivalencies():
    eq = json.loads((DATA / "equivalencies" / "mass_transfer.json").read_text())["records"]
    private_ids = {"mit", "harvard", "bu", "bc", "northeastern", "tufts", "brandeis"}
    for rec in eq:
        assert rec["destination_institution_id"] not in private_ids
        assert rec["classification"] in {
            "verified_direct",
            "documented_non_transferable",
            "verified_gen_ed",
            "documented_elective",
        }
