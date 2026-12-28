"""Verified AY 2026-27 tuition invariants and matching billing models."""

import json
from pathlib import Path

import pytest

from engine.economic_model import per_credit_total, project_transfer_costs

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / "data/institutions/institutions.json").read_text())
INSTITUTIONS = {i["id"]: i for i in DATA["institutions"]}


def project(iid, credits_per_semester=15, university_years=2):
    return project_transfer_costs(
        DATA,
        community_college_id="bhcc",
        university_id=iid,
        cc_terms=0,
        cc_credits_per_term=0,
        university_years=university_years,
        university_credits_per_semester=credits_per_semester,
    )


def test_boston_college_scenarios_and_extra_credit_rate_not_part_time():
    bc = INSTITUTIONS["bc"]
    tf = bc["tuition_fees"]
    assert tf["recurring_mandatory_annual_fees"] == {
        "student_activity_fee_usd": 708,
        "on_campus_only_wellness_fee_usd": 646,
    }
    assert sum(tf["one_time_entering_fees"].values()) == 720
    assert tf["annual_scenarios"]["continuing_on_campus"] == 76424
    assert tf["annual_scenarios"]["off_campus_or_commuter"] == 75778
    assert tf["annual_scenarios"]["incoming_on_campus_including_entering_fees"] == 77144
    assert tf["extra_course_per_credit_usd"] == 2502
    assert per_credit_total(bc) is None
    assert project("bc")["uni_cost_usd"] == 2 * 76424
    assert project("bc", credits_per_semester=6)["uni_cost_usd"] is None


def test_brandeis_annual_year_separation_and_entering_fee():
    tf = INSTITUTIONS["brandeis"]["tuition_fees"]
    assert tf["annual"]["tuition_usd"] == 73080
    assert tf["annual"]["mandatory_fees_usd"] == 598
    assert tf["one_time_entering_fees"]["domestic_new_student_fee_usd"] == 450
    assert tf["tentative_next_academic_year"]["tuition_usd"] == 76760
    assert tf["tentative_next_academic_year"]["one_time_entering_fees"]["domestic_new_student_fee_usd"] == 475
    assert tf["tentative_next_academic_year"]["combined_domestic_entering_student_fees_usd"] == 1073
    assert project("brandeis")["uni_cost_usd"] == 2 * 73678


@pytest.mark.parametrize(
    ("credits", "expected"),
    [(6, 17200), (11, 31450), (12, 34292), (15, 34292)],
)
def test_umb_rate_and_fixed_fees(credits, expected):
    res = project("umb", credits_per_semester=credits)
    assert res["uni_per_credit_usd"] == 712.5
    assert res["uni_cost_usd"] == expected
    assert res["uni_part_time_fixed_mandatory_fees_per_semester_usd"] == 25


def test_mit_billing_units_are_not_semester_credits():
    mit = INSTITUTIONS["mit"]
    tf = mit["tuition_fees"]
    assert tf["light_load_unit_billing"]["tuition_per_unit_usd"] == 1030
    assert tf["light_load_unit_billing"]["minimum_tuition_usd"] == 6180
    assert tf["light_load_unit_billing"]["minimum_tuition_covers_units"] == 6
    assert per_credit_total(mit) is None
    assert project("mit")["uni_cost_usd"] == 2 * 67140
    reduced = project("mit", credits_per_semester=6)
    assert reduced["uni_cost_usd"] is None
    assert not reduced["cost_estimate_complete"]
    assert "MIT units" in reduced["uni_tuition_label"]
