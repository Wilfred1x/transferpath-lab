from __future__ import annotations

import json
from pathlib import Path

from engine.benchmarking import load_and_run
from engine.optimizer import optimize_schedule

ROOT = Path(__file__).resolve().parents[1]


def test_optimizer_returns_schedule():
    catalog = json.loads((ROOT / "data/course_catalogs/bhcc.json").read_text())
    mat_ids = [c["id"] for c in catalog["courses"] if c["code"].startswith("MAT")]
    out = optimize_schedule(
        catalog, [c for c in mat_ids if c not in ("bhcc:MAT097", "bhcc:MAT099")],
        max_terms=8, max_credits_per_term=12, completed_course_ids=["bhcc:MAT099"],
    )
    assert "terms" in out
    assert out.get("feasible") is True


def test_benchmark_runs_all_synthetic_archetypes():
    results = load_and_run(ROOT)
    assert results["summary"]["scenario_count"] == 13
    infeasible = next(r for r in results["rows"] if r["scenario_id"] == "syn-infeasible-plan")
    assert infeasible["expected_feasible"] is False
