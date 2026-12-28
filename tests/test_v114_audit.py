"""Regression tests for the TransferPath Lab audit remediation."""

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

ROOT = Path(__file__).resolve().parents[1]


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


def test_benchmark_costs_use_actual_scheduled_credits() -> None:
    data = json.loads((ROOT / "research/results/benchmark_results.json").read_text())
    rows = {r["scenario_id"]: r for r in data["rows"]}

    assert data["summary"]["scenario_count"] == 13
    assert data["summary"]["term_horizon_sentinel_count"] == 0

    ft = rows["syn-full-time"]
    pt = rows["syn-part-time"]
    # Both schedules cover the same 19 remaining credits at BHCC's $289/cr rate.
    assert ft["baseline_scheduled_credits"] == 19
    assert pt["baseline_scheduled_credits"] == 19
    assert ft["baseline_cost_usd"] == 5491.0
    assert pt["baseline_cost_usd"] == 5491.0
    assert ft["advanced_cost_usd"] == 5491.0
    assert pt["advanced_cost_usd"] == 5491.0

    # Pool sizes and remaining credit totals are explicitly recorded.
    for row in rows.values():
        assert "remaining_pool_size" in row
        assert "remaining_pool_credits" in row
        assert "baseline_scheduled_credits" in row
        assert "advanced_scheduled_credits" in row
        if not row["baseline_feasible"]:
            assert row["baseline_cost_usd"] is None


def test_bhcc_catalog_coverage_counts() -> None:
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
    assert by_status.get("unverified_missing") == 324
    assert by_status.get("verified") == 6
    assert by_status.get("verified_none") == 3
    assert dev == 2
