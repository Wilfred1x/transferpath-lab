"""Regression tests for TransferPath Lab v1.4.0 data, policies, pathways, and optimizer fixes."""

from __future__ import annotations

import json
from pathlib import Path

from engine.optimizer import optimize_schedule
from engine.scheduler import schedule_courses

ROOT = Path(__file__).resolve().parents[1]


def _load(rel: str) -> dict:
    return json.loads((ROOT / rel).read_text(encoding="utf-8"))


def test_institution_tuition_and_policy_coverage():
    data = _load("data/institutions/institutions.json")
    insts = data["institutions"]
    assert len(insts) == 12

    verified_tuition = 0
    with_policy = 0
    for inst in insts:
        tf = inst.get("tuition_fees") or {}
        if tf and (tf.get("provenance") or {}).get("verification_status") == "verified":
            verified_tuition += 1
            assert (tf.get("provenance") or {}).get("source_url", "").startswith("https://")
        tp = inst.get("transfer_policy")
        if tp:
            with_policy += 1
            assert (tp.get("provenance") or {}).get("source_url", "").startswith("https://")
            assert tp.get("provenance", {}).get("catalog_year") == "2026-2027"

    assert verified_tuition == 12
    assert with_policy == 12


def test_bc_verified_tuition_distinguishes_recurring_and_entering_fees():
    insts = {i["id"]: i for i in _load("data/institutions/institutions.json")["institutions"]}
    bc_tf = insts["bc"]["tuition_fees"]
    assert bc_tf["annual"]["tuition_usd"] == 75070.0
    assert bc_tf["annual"]["tuition_plus_mandatory_fees_usd"] == 76424.0
    assert bc_tf["annual_scenarios"]["off_campus_or_commuter"] == 75778.0
    assert bc_tf["annual_scenarios"]["incoming_on_campus_including_entering_fees"] == 77144.0
    assert bc_tf["provenance"]["verification_status"] == "verified"


def test_all_12_pathways_have_structured_specs():
    pr = _load("data/degree_requirements/pathway_requirements.json")["pathways"]
    assert len(pr) == 12
    for key in (
        "pathway-cs-transfer-umass",
        "pathway-cs-concentration-umass",
        "pathway-cit-cs-transfer-umb",
    ):
        spec = pr[key]
        assert spec["audit_scope"] == "partial_transfer_pathway"
        assert spec["institutional_review_required"] is True
        assert spec["provenance"]["source_url"].startswith("https://catalog.bhcc.edu/")
        assert any(g.get("one_of") for g in spec["requirement_groups"])
        assert len(spec["catalog_candidate_course_ids"]) == 11
        assert len(spec["pending_catalog_courses"]) == 2


def test_optimizer_honors_completed_course_ids():
    cat = _load("data/course_catalogs/bhcc.json")
    completed = ["bhcc:MAT197", "bhcc:MAT281"]
    target = ["bhcc:MAT282", "bhcc:MAT283"]
    base = schedule_courses(
        cat,
        course_ids=target,
        max_credits_per_term=4,
        completed_course_ids=completed,
        completed_grades={c: "A" for c in completed},
    )
    opt = optimize_schedule(
        cat,
        target,
        max_terms=4,
        max_credits_per_term=4,
        completed_course_ids=completed,
        completed_grades={c: "A" for c in completed},
    )
    assert base["feasible"] is True
    assert opt["feasible"] is True
    assert len(opt["terms"]) == len(base["terms"]) == 2
    assert opt["terms"][0]["course_ids"] == ["bhcc:MAT282"]
    assert opt["terms"][1]["course_ids"] == ["bhcc:MAT283"]


def test_benchmark_results_synced_with_fixed_optimizer():
    b = _load("research/results/benchmark_results.json")
    summary = b["summary"]
    assert summary["scenario_count"] == 13
    assert summary["baseline_feasible_rate"] == summary["advanced_feasible_rate"]
    assert round(summary["advanced_feasible_rate"] * 13) == 2  # honest rate after v1.5.1 true catalog prereqs
    assert summary["unintended_term_horizon_sentinel_count"] == 0
