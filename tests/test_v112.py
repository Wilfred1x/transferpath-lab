"""v1.1.2: conditional schedule qualification and full-time tuition flat band."""

from __future__ import annotations

import json
from pathlib import Path

from engine.economic_model import project_transfer_costs
from engine.scheduler import schedule_courses

ROOT = Path(__file__).resolve().parents[1]


def test_scheduler_conditional_when_unverified_prereqs_scheduled():
    catalog = json.loads((ROOT / "data/course_catalogs/bhcc.json").read_text())
    synth = json.loads(
        json.dumps(catalog)
    )  # deep copy via json for a minimal unverified row without touching bundled coverage
    synth["courses"].append(
        {
            "id": "bhcc:TEST999",
            "institution_id": "bhcc",
            "code": "TEST 999",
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
    sched = schedule_courses(synth, course_ids=["bhcc:TEST999"], max_credits_per_term=15)
    assert sched["feasible"] is True
    assert sched["feasibility_qualification"] == "conditional_on_available_data"
    assert sched["unverified_prereq_course_count"] > 0
    assert sched["feasibility_qualification"] != "verified_feasible"


def test_umass_amherst_full_time_flat_band_60_credits():
    institutions = json.loads((ROOT / "data/institutions/institutions.json").read_text())
    econ = project_transfer_costs(
        institutions,
        community_college_id="bhcc",
        university_id="umass-amherst",
        cc_terms=4,
        cc_credits_per_term=12,
        university_years=2,
        university_credits_per_year=30,
        university_credits_per_semester=15,
    )
    assert econ["uni_pricing_method"] == "full_time_flat_band"
    assert econ["uni_cost_usd"] == 38424.0
    assert econ["uni_cost_usd"] != 75390.0


def test_umass_amherst_part_time_uses_per_credit():
    institutions = json.loads((ROOT / "data/institutions/institutions.json").read_text())
    econ = project_transfer_costs(
        institutions,
        community_college_id="bhcc",
        university_id="umass-amherst",
        cc_terms=4,
        cc_credits_per_term=12,
        university_years=2,
        university_credits_per_year=18,
        university_credits_per_semester=9,
    )
    assert econ["uni_pricing_method"] == "part_time_per_credit"
    assert econ["uni_cost_usd"] == 18 * 2 * 1256.5
