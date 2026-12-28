"""v1.0.1 institutional accuracy and ONE_OF requirement regressions."""

from __future__ import annotations

import json
from pathlib import Path

from engine.degree_audit import load_pathway_requirements, run_degree_audit
from engine.economic_model import project_pathway_remaining_cc_cost
from engine.optimizer import optimize_schedule
from engine.requirement_groups import active_courses_for_pathway
from engine.scheduler import schedule_courses

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"


def _load(name: str) -> dict:
    return json.loads((DATA / name).read_text())


def test_economics_umass_ba_and_one_of_math_in_pathways_json():
    pathways = _load("degree_requirements/pathways.json")
    pw = next(p for p in pathways["pathways"] if p["id"] == "map-bhcc-economics-liberal-arts-umass-amherst")
    assert pw["degree_type"] == "BA"
    assert "Economics (BA)" in pw["destination_program"]
    assert "BS" not in pw["destination_program"]


def test_economics_one_of_math_single_scheduler_course():
    catalog = _load("course_catalogs/bhcc.json")
    eq = _load("equivalencies/mass_transfer.json")
    reqs = load_pathway_requirements(DATA)
    spec = reqs["pathways"]["pathway-econ-umass"]
    courses_by_id = {c["id"]: c for c in catalog["courses"]}
    completed: set[str] = set()
    active = active_courses_for_pathway(spec, completed, courses_by_id=courses_by_id)
    math_opts = {"bhcc:MAT231", "bhcc:MAT281", "bhcc:MAT181"}
    math_scheduled = [c for c in active if c in math_opts]
    assert len(math_scheduled) == 1
    sched = schedule_courses(
        catalog, course_ids=active, max_credits_per_term=15,
        completed_course_ids=["bhcc:MAT194"], completed_grades={"bhcc:MAT194": "C"},
    )
    assert sched["feasible"]
    scheduled_math = [c for term in sched["terms"] for c in term["course_ids"] if c in math_opts]
    assert len(scheduled_math) == 1
    adv = optimize_schedule(catalog, active, max_terms=8, max_credits_per_term=15, completed_course_ids=["bhcc:MAT194"])
    adv_math = [c for term in adv.get("terms", []) for c in term.get("course_ids", []) if c in math_opts]
    assert len(adv_math) == 1

    institutions = _load("institutions/institutions.json")
    cost = project_pathway_remaining_cc_cost(
        catalog,
        institutions,
        community_college_id="bhcc",
        course_ids=active,
        completed_course_ids=["bhcc:MAT194"],
    )
    priced_math = [c for c in cost["scheduled_course_ids"] if c in math_opts]
    assert len(priced_math) == 1

    audit = run_degree_audit(
        completed_course_ids=completed,
        grades={},
        pathway_document_id="map-bhcc-economics-liberal-arts-umass-amherst",
        equivalencies=eq,
        catalog=catalog,
        pathway_requirements=reqs,
    )
    assert audit["audit_scope"] == "partial_transfer_pathway"
    assert len(audit["remaining_course_ids"]) == 3


def test_partial_pathway_never_implies_associate_complete():
    catalog = _load("course_catalogs/bhcc.json")
    eq = _load("equivalencies/mass_transfer.json")
    reqs = load_pathway_requirements(DATA)
    all_ids = {c["id"] for c in catalog["courses"]}
    audit = run_degree_audit(
        completed_course_ids=all_ids,
        grades={},
        pathway_document_id="map-bhcc-economics-liberal-arts-umass-amherst",
        equivalencies=eq,
        catalog=catalog,
        pathway_requirements=reqs,
    )
    assert audit["associate_degree_complete"] is False
    assert audit["audit_scope"] == "partial_transfer_pathway"


def test_math_already_satisfied_removes_one_of_option():
    catalog = _load("course_catalogs/bhcc.json")
    reqs = load_pathway_requirements(DATA)
    spec = reqs["pathways"]["pathway-econ-umass"]
    courses_by_id = {c["id"]: c for c in catalog["courses"]}
    completed = {"bhcc:ECO201", "bhcc:ECO202", "bhcc:MAT181"}
    active = active_courses_for_pathway(spec, completed, courses_by_id=courses_by_id)
    assert active == []
