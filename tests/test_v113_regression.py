"""v1.1.3 corrective regression suite (14 owner-specified cases)."""

from __future__ import annotations

import json
from pathlib import Path

from engine.academic_progress import (
    grade_passes,
    passing_completed_set,
    summarize_credits,
)
from engine.degree_audit import load_pathway_requirements, run_degree_audit
from engine.economic_model import project_transfer_costs
from engine.scheduler import schedule_courses

ROOT = Path(__file__).resolve().parents[1]


def _load(name: str) -> dict:
    return json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))


def _courses_by_id(catalog: dict) -> dict:
    return {c["id"]: c for c in catalog["courses"]}


def test_f_grade_cannot_satisfy_or_earn_credits():
    catalog = _load("course_catalogs/bhcc.json")
    eq = _load("equivalencies/mass_transfer.json")
    reqs = load_pathway_requirements()
    audit = run_degree_audit(
        completed_course_ids={"bhcc:ECO201", "bhcc:ECO202", "bhcc:MAT197"},
        grades={"bhcc:ECO201": "F", "bhcc:ECO202": "B", "bhcc:MAT197": "A"},
        pathway_document_id="map-bhcc-economics-liberal-arts-umass-amherst",
        destination_institution_id="umass-amherst",
        equivalencies=eq,
        catalog=catalog,
        pathway_requirements=reqs,
    )
    assert "bhcc:ECO201" not in set(audit["passing_completed_course_ids"])
    assert "bhcc:ECO201" not in audit["completed_in_pathway"]
    summary = summarize_credits(
        {"bhcc:ECO201"},
        _courses_by_id(catalog),
        {"bhcc:ECO201": "F"},
    )
    assert summary["credits_earned"] == 0.0
    assert not grade_passes("F")


def test_w_grade_cannot_earn_or_satisfy():
    catalog = _load("course_catalogs/bhcc.json")
    summary = summarize_credits(
        {"bhcc:ECO201"},
        _courses_by_id(catalog),
        {"bhcc:ECO201": "W"},
    )
    assert summary["credits_earned"] == 0.0
    assert summary["credits_attempted"] > 0
    assert not grade_passes("W")
    passing = passing_completed_set({"bhcc:ECO201"}, {"bhcc:ECO201": "W"})
    assert "bhcc:ECO201" not in passing


def test_repeated_courses_no_duplicate_earned_credits():
    catalog = _load("course_catalogs/bhcc.json")
    cby = _courses_by_id(catalog)
    attempts = {"bhcc:MAT197": ["F", "B"]}
    passing = passing_completed_set(
        {"bhcc:MAT197"}, {}, attempts_by_course=attempts
    )
    assert "bhcc:MAT197" in passing
    summary = summarize_credits(
        {"bhcc:MAT197"},
        cby,
        {},
        attempts_by_course=attempts,
    )
    assert summary["credits_earned"] == cby["bhcc:MAT197"]["credits"]


def test_mit_umass_pathway_mismatch_suppresses_direct_equivalencies():
    catalog = _load("course_catalogs/bhcc.json")
    eq = _load("equivalencies/mass_transfer.json")
    instit = _load("institutions/institutions.json")["institutions"]
    mit = next(i for i in instit if i["id"] == "mit")
    audit = run_degree_audit(
        completed_course_ids={"bhcc:ECO201"},
        grades={"bhcc:ECO201": "A"},
        pathway_document_id="map-bhcc-economics-liberal-arts-umass-amherst",
        destination_institution_id="mit",
        destination_institution=mit,
        equivalencies=eq,
        catalog=catalog,
    )
    assert audit["equivalency_suppressed"] is True
    assert audit["destination_pathway_compatibility"]["compatible"] is False
    direct = [
        r
        for r in audit["transfer_credit_rows"]
        if r.get("classification") == "verified_direct" and r["source_course_id"] != "__policy__"
    ]
    assert direct == []


def test_unknown_university_tuition_not_zero_in_economic_model():
    institutions = _load("institutions/institutions.json")
    null_inst = {
        **institutions,
        "institutions": [
            {**i, "tuition_fees": None} if i["id"] == "umass-lowell" else i
            for i in institutions["institutions"]
        ],
    }
    econ = project_transfer_costs(
        null_inst,
        community_college_id="bhcc",
        university_id="umass-lowell",
        cc_terms=4,
        cc_credits_per_term=12,
        university_years=2,
    )
    assert econ["uni_cost_usd"] is None
    assert econ["total_cost_usd"] is None


def test_umass_amherst_four_full_time_semesters_38424():
    institutions = _load("institutions/institutions.json")
    econ = project_transfer_costs(
        institutions,
        community_college_id="bhcc",
        university_id="umass-amherst",
        cc_terms=4,
        cc_credits_per_term=12,
        university_years=2,
        university_credits_per_semester=15,
    )
    assert econ["uni_cost_usd"] == 38424.0


def test_economic_scenario_flags_unequal_outcomes():
    from engine.scenario_sensitivity import run_scenario_sensitivity  # noqa: PLC0415

    institutions = _load("institutions/institutions.json")
    points = run_scenario_sensitivity(
        institutions,
        cc_terms=4,
        cc_credits_per_term=12,
        university_years=2,
        university_id="umass-amherst",
        tuition_multiplier_cc=1.0,
        tuition_multiplier_uni=1.0,
        include_summer=False,
        summer_extra_terms=0,
        opportunity_cost_per_term_usd=0,
    )
    baseline = next(p for p in points if p["label"] == "Baseline")
    unequal = [p for p in points if not p["equivalent_educational_outcome"]]
    assert baseline["equivalent_educational_outcome"] is True
    assert len(unequal) >= 1


def test_unknown_prereqs_conditional_feasibility():
    catalog = json.loads(json.dumps(_load("course_catalogs/bhcc.json")))
    catalog["courses"].append(
        {
            "id": "bhcc:TEST998",
            "institution_id": "bhcc",
            "code": "TEST 998",
            "title": "Synthetic unverified prereq fixture",
            "credits": 3,
            "college_level": True,
            "developmental": False,
            "counts_toward_degree_credits": True,
            "prerequisites_ast": {"kind": "TRUE"},
            "corequisites_ast": None,
            "availability": {"verification_status": "unverified", "terms": []},
            "provenance": {"source_institution": "Test fixture"},
            "prerequisite_status": "unverified_missing",
        }
    )
    sched = schedule_courses(catalog, course_ids=["bhcc:TEST998"], max_credits_per_term=15)
    assert sched["feasibility_qualification"] == "conditional_on_available_data"


def test_infeasible_benchmark_excluded_from_chart_rows():
    bench = json.loads((ROOT / "research/results/benchmark_results.json").read_text())
    rows = bench["rows"]
    chart = [
        r
        for r in rows
        if r.get("scenario_status") not in ("infeasible", "incomplete_cutoff")
        and r.get("baseline_feasible")
        and r.get("baseline_terms", 0) > 0
    ]
    assert not any(r["scenario_id"] == "syn-infeasible-plan" for r in chart)


def test_pathway_audit_uses_passing_completed_only():
    catalog = _load("course_catalogs/bhcc.json")
    eq = _load("equivalencies/mass_transfer.json")
    audit = run_degree_audit(
        completed_course_ids={"bhcc:ECO201"},
        grades={"bhcc:ECO201": "F"},
        pathway_document_id="map-bhcc-economics-liberal-arts-umass-amherst",
        destination_institution_id="umass-amherst",
        equivalencies=eq,
        catalog=catalog,
    )
    assert "bhcc:ECO201" in audit["remaining_course_ids"]


def test_developmental_courses_do_not_advance_degree_credits():
    catalog = _load("course_catalogs/bhcc.json")
    cby = _courses_by_id(catalog)
    assert "bhcc:MAT097" in cby
    summary = summarize_credits(
        {"bhcc:MAT097"},
        cby,
        {"bhcc:MAT097": "A"},
    )
    assert summary["credits_attempted"] == 3.0
    assert summary["credits_earned"] == 0.0


def test_python_audit_parity_fields_present():
    catalog = _load("course_catalogs/bhcc.json")
    eq = _load("equivalencies/mass_transfer.json")
    audit = run_degree_audit(
        completed_course_ids=set(),
        grades={},
        pathway_document_id="map-bhcc-economics-liberal-arts-umass-amherst",
        destination_institution_id="umass-amherst",
        equivalencies=eq,
        catalog=catalog,
    )
    assert "total_credits_attempted" in audit
    assert "passing_completed_course_ids" in audit


def test_empty_profile_fails_safe():
    catalog = _load("course_catalogs/bhcc.json")
    eq = _load("equivalencies/mass_transfer.json")
    audit = run_degree_audit(
        completed_course_ids=set(),
        grades={},
        pathway_document_id=None,
        destination_institution_id="mit",
        equivalencies=eq,
        catalog=catalog,
    )
    assert audit["total_credits_completed"] == 0.0
    assert audit["required_course_ids"] == []


def test_existing_v112_tuition_flat_band_still_holds():
    institutions = _load("institutions/institutions.json")
    econ = project_transfer_costs(
        institutions,
        community_college_id="bhcc",
        university_id="umass-amherst",
        cc_terms=4,
        cc_credits_per_term=12,
        university_years=2,
        university_credits_per_semester=15,
    )
    assert econ["uni_pricing_method"] == "full_time_flat_band"
