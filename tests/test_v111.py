"""v1.1.1 regression: prerequisite_status, benchmarks, tuition, data quality."""

from __future__ import annotations

import json
from pathlib import Path

from engine.benchmarking import load_and_run
from engine.economic_model import per_credit_total, project_transfer_costs
from engine.prerequisite_status import VALID_STATUSES, annotate_catalog
from engine.validation import validate_all

ROOT = Path(__file__).resolve().parents[1]


def test_bhcc_catalog_prerequisite_status_values():
    catalog = json.loads((ROOT / "data/course_catalogs/bhcc.json").read_text())
    counts = annotate_catalog(catalog)
    total = len(catalog["courses"])
    assert counts["verified"] + counts["verified_none"] + counts["unverified_missing"] == total
    # v1.5.0 extends the previously verified catalog with nine verified and two unresolved courses.
    assert counts["verified"] == 307
    assert counts["verified_none"] == 35
    assert counts["unverified_missing"] == 2
    for course in catalog["courses"]:
        assert course["prerequisite_status"] in VALID_STATUSES


def test_benchmark_no_unintended_41_term_sentinels():
    data = load_and_run(ROOT)
    assert data["summary"]["unintended_term_horizon_sentinel_count"] == 0
    assert data["summary"]["term_horizon_sentinel_count"] == 0
    infeasible = [r for r in data["rows"] if r["scenario_status"] == "infeasible"]
    assert any(r["scenario_id"] == "syn-infeasible-plan" for r in infeasible)


def test_umass_amherst_verified_tuition_combined_cost():
    institutions = json.loads((ROOT / "data/institutions/institutions.json").read_text())
    umass = next(i for i in institutions["institutions"] if i["id"] == "umass-amherst")
    per = umass["tuition_fees"]["per_credit"]
    assert per["total_usd"] == 1256.5
    prov = umass["tuition_fees"]["provenance"]
    assert prov["verification_status"] == "verified"
    assert prov["retrieval_date"] == "2026-12-27"
    assert "bursar/tuition" in prov["source_url"]
    bhcc = next(i for i in institutions["institutions"] if i["id"] == "bhcc")
    assert per_credit_total(bhcc) is not None
    assert per_credit_total(umass) == 1256.5
    econ = project_transfer_costs(
        institutions,
        community_college_id="bhcc",
        university_id="umass-amherst",
        cc_terms=4,
        cc_credits_per_term=12,
        university_years=2,
        university_credits_per_year=30,
    )
    assert econ["uni_pricing_method"] == "full_time_flat_band"
    assert econ["uni_cost_usd"] == 38424.0
    assert econ["total_cost_usd"] is not None


def test_data_quality_completeness_warnings_separate_from_schema():
    report = validate_all(ROOT / "data")
    d = report.to_dict()
    assert d["schema"]["valid"] is True
    assert d["schema"]["error_count"] == 0
    assert d["completeness"]["warning_count"] >= 1
    assert any("2/344 courses are unverified_missing" in w for w in d["completeness"]["warnings"])
    assert d["completeness"]["metrics"]["prerequisite_verified_coverage_percent"] == 99.42


def test_index_html_title():
    html = (ROOT / "web/index.html").read_text(encoding="utf-8")
    assert "TransferPath Lab — Community College Transfer Planning" in html
    assert "<title>" in html


def test_web_public_bhcc_has_prerequisite_status():
    catalog = json.loads((ROOT / "web/public/data/course_catalogs/bhcc.json").read_text())
    assert all("prerequisite_status" in c for c in catalog["courses"])
