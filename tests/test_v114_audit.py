"""Regression tests for TransferPath Lab v1.1.4 corrective release."""

from __future__ import annotations

import json
from pathlib import Path

from engine.academic_progress import (
    attempt_status,
    grade_passes,
    is_incomplete,
    normalize_grade,
    passing_completed_set,
)
from engine.degree_audit import run_degree_audit
from engine.economic_model import project_transfer_costs

ROOT = Path(__file__).resolve().parents[1]


def test_umass_amherst_part_time_tuition_24_credits() -> None:
    insts = json.loads((ROOT / "data/institutions/institutions.json").read_text())
    res = project_transfer_costs(
        insts,
        community_college_id="bhcc",
        university_id="umass-amherst",
        cc_terms=0,
        cc_credits_per_term=0,
        university_years=2,
        university_credits_per_semester=6,
    )
    assert res["uni_pricing_method"] == "part_time_per_credit"
    assert res["uni_credits"] == 24
    assert res["uni_per_credit_usd"] == 1256.5
    assert res["uni_cost_usd"] == 30156.0


def test_umass_amherst_full_time_flat_rate_preserved() -> None:
    insts = json.loads((ROOT / "data/institutions/institutions.json").read_text())
    res = project_transfer_costs(
        insts,
        community_college_id="bhcc",
        university_id="umass-amherst",
        cc_terms=4,
        cc_credits_per_term=12,
        university_years=2,
        university_credits_per_semester=15,
    )
    assert res["uni_pricing_method"] == "full_time_flat_band"
    assert res["uni_cost_usd"] == 4 * 9606.0
    assert res["cost_estimate_complete"] is True


def test_negative_inputs_rejected_in_python_economic_model() -> None:
    insts = json.loads((ROOT / "data/institutions/institutions.json").read_text())
    res = project_transfer_costs(
        insts,
        community_college_id="bhcc",
        university_id="umass-amherst",
        cc_terms=-1,
        cc_credits_per_term=12,
        university_years=2,
    )
    assert "negative" in res["error"].lower()
    assert res["uni_cost_usd"] is None
    assert res["total_cost_usd"] is None
    assert res["cost_estimate_complete"] is False


def test_incomplete_grade_normalization_and_status() -> None:
    for raw in ("I", "i", "INC", "inc", "Incomplete", "INCOMPLETE"):
        assert normalize_grade(raw) == "I"
        assert is_incomplete(raw) is True
        assert attempt_status(raw) == "incomplete"
        assert grade_passes(raw) is False
        assert grade_passes(raw, min_grade="C") is False
        assert grade_passes(raw, min_grade="D") is False


def test_failing_and_non_passing_grades_excluded_from_completed_set() -> None:
    completed = {"MAT 181", "MAT 281", "ENG 111", "CSC 120", "PHY 251", "CHM 201"}
    grades = {
        "MAT 181": "F",
        "MAT 281": "W",
        "ENG 111": "I",
        "CSC 120": "IP",
        "PHY 251": "D-",
        "CHM 201": "C",
    }
    passed = passing_completed_set(
        completed,
        grades,
        min_grade_by_course={c: "D" for c in completed},
    )
    assert "CHM 201" in passed
    for non_pass in ("MAT 181", "MAT 281", "ENG 111", "CSC 120", "PHY 251"):
        assert non_pass not in passed


def test_destination_mismatch_emits_no_policy_placeholder() -> None:
    catalog = json.loads((ROOT / "data/course_catalogs/bhcc.json").read_text())
    equiv = json.loads((ROOT / "data/equivalencies/mass_transfer.json").read_text())
    insts = json.loads((ROOT / "data/institutions/institutions.json").read_text())
    mit = next(i for i in insts["institutions"] if i["id"] == "mit")
    res = run_degree_audit(
        completed_course_ids=set(),
        grades={},
        pathway_document_id="map-bhcc-economics-liberal-arts-umass-amherst",
        equivalencies=equiv,
        catalog=catalog,
        destination_institution_id="mit",
        destination_institution=mit,
    )
    assert res["equivalency_suppressed"] is True
    assert all(r.get("source_course_id") != "__policy__" for r in res["transfer_credit_rows"])


def test_benchmark_costs_use_actual_scheduled_credits() -> None:
    data = json.loads((ROOT / "research/results/benchmark_results.json").read_text())
    rows = {r["scenario_id"]: r for r in data["rows"]}

    assert data["summary"]["scenario_count"] == 13
    assert data["summary"]["term_horizon_sentinel_count"] == 0

    ft = rows["syn-full-time"]
    pt = rows["syn-part-time"]
    # After fixing MAT 281 to require MAT 197 (min grade C), baseline stops at 15 cr (infeasible -> None cost)
    # while advanced schedules all 19 cr for both full-time and part-time at $289/cr = $5,491.
    assert ft["baseline_feasible"] is False
    assert pt["baseline_feasible"] is False
    assert ft["baseline_cost_usd"] is None
    assert pt["baseline_cost_usd"] is None
    assert ft["advanced_scheduled_credits"] == 19
    assert pt["advanced_scheduled_credits"] == 19
    assert ft["advanced_cost_usd"] == 5491.0
    assert pt["advanced_cost_usd"] == 5491.0


def test_bhcc_catalog_coverage_and_mat281_verified() -> None:
    catalog = json.loads((ROOT / "data/course_catalogs/bhcc.json").read_text())
    courses = catalog["courses"] if isinstance(catalog, dict) else catalog
    assert len(courses) == 333
    by_status: dict[str, int] = {}
    dev = 0
    for c in courses:
        st = c.get("prerequisite_status", "unverified_missing")
        by_status[st] = by_status.get(st, 0) + 1
        if c.get("developmental"):
            dev += 1
    assert by_status.get("unverified_missing", 0) == 0
    assert by_status.get("verified") >= 248
    assert by_status.get("verified_none") <= 85
    assert by_status.get("unverified_missing", 0) == 0
    assert dev == 2

    mat281 = next(c for c in courses if c.get("code") == "MAT 281")
    assert mat281["prerequisite_status"] == "verified"
    assert mat281["prerequisites_ast"] == {
        "kind": "COURSE",
        "course_code": "MAT 197",
        "min_grade": "C",
    }
