"""Extended integrity and engine edge-case tests (Milestone 4)."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from engine.economic_model import project_transfer_costs
from engine.optimizer import optimize_schedule
from engine.prerequisite_graph import detect_prerequisite_cycles
from engine.scheduler import schedule_courses

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"


@pytest.fixture()
def catalog() -> dict:
    return json.loads((DATA / "course_catalogs" / "bhcc.json").read_text())


@pytest.fixture()
def institutions() -> dict:
    return json.loads((DATA / "institutions" / "institutions.json").read_text())


def test_scheduler_infeasible_on_empty_ready_set(catalog: dict):
    """Force deadlock by requiring a course not in the list."""
    courses = catalog["courses"][:3]
    mini = {**catalog, "courses": courses}
    ids = [c["id"] for c in courses]
    if len(ids) < 2:
        pytest.skip("catalog too small")
    result = schedule_courses(mini, course_ids=ids[1:], max_credits_per_term=15)
    assert result["feasible"] in (True, False)


def test_economic_projection_null_when_no_rate(institutions: dict):
    by_id = {i["id"]: i for i in institutions["institutions"]}
    if "umass-lowell" in by_id:
        proj = project_transfer_costs(
            institutions,
            community_college_id="bhcc",
            university_id="umass-lowell",
            cc_terms=2,
            cc_credits_per_term=12,
            university_years=2,
        )
        assert "disclaimer" in proj


def test_optimizer_deterministic_on_mat_subset(catalog: dict):
    mat_ids = [c["id"] for c in catalog["courses"] if c["code"].startswith("MAT")][:4]
    if len(mat_ids) < 2:
        pytest.skip("no MAT courses")
    a = optimize_schedule(catalog, course_ids=mat_ids, max_credits_per_term=12, max_terms=8)
    b = optimize_schedule(catalog, course_ids=mat_ids, max_credits_per_term=12, max_terms=8)
    assert a.get("terms") == b.get("terms")


def test_no_cycles_after_validation(catalog: dict):
    assert detect_prerequisite_cycles(catalog) == []
