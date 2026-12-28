"""Computational engine tests."""

from __future__ import annotations

import json
from pathlib import Path

from engine.degree_audit import run_degree_audit
from engine.economic_model import project_transfer_costs
from engine.prerequisite_graph import detect_prerequisite_cycles, topological_order
from engine.scheduler import schedule_courses

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"


def load_catalog() -> dict:
    return json.loads((DATA / "course_catalogs" / "bhcc.json").read_text())


def test_no_prerequisite_cycles_in_published_catalog():
    catalog = load_catalog()
    assert detect_prerequisite_cycles(catalog) == []


def test_topological_order_covers_all_courses():
    catalog = load_catalog()
    order = topological_order(catalog)
    assert order is not None
    assert len(order) == len(catalog["courses"])


def test_scheduler_feasible_for_mathematics_subset():
    catalog = load_catalog()
    mat_ids = [c["id"] for c in catalog["courses"] if c["code"].startswith("MAT")]
    result = schedule_courses(
        catalog, course_ids=mat_ids, max_credits_per_term=12, completed_course_ids=["bhcc:MAT093"],
    )
    assert result["feasible"] is True


def test_degree_audit_is_unofficial():
    catalog = load_catalog()
    eq = json.loads((DATA / "equivalencies" / "mass_transfer.json").read_text())
    audit = run_degree_audit(
        completed_course_ids={catalog["courses"][0]["id"]},
        grades={catalog["courses"][0]["id"]: "B"},
        pathway_document_id="map-bhcc-math-concentration-umb",
        equivalencies=eq,
        catalog=catalog,
    )
    assert "unofficial" in audit["unofficial_notice"].lower()


def test_economic_projection_bhcc_to_umb():
    inst = json.loads((DATA / "institutions" / "institutions.json").read_text())
    proj = project_transfer_costs(
        inst,
        community_college_id="bhcc",
        university_id="umb",
        cc_terms=4,
        cc_credits_per_term=12,
        university_years=2,
    )
    assert proj["cc_cost_usd"] is not None
