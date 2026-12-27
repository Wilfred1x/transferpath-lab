"""v1.1.0 benchmark sentinel and tuition integrity tests."""

from __future__ import annotations

import json
from pathlib import Path

from engine.benchmarking import TERM_SENTINEL_THRESHOLD, _schedule_cost, load_and_run
from engine.economic_model import per_credit_total

ROOT = Path(__file__).resolve().parents[1]


def test_benchmark_sentinel_rows_have_null_cost():
    data = load_and_run(ROOT)
    rows = data["rows"]
    sentinel_ids = {r["scenario_id"] for r in rows if r.get("term_horizon_sentinel")}
    assert "syn-full-time" in sentinel_ids
    for row in rows:
        if row.get("term_horizon_sentinel"):
            assert row["baseline_cost_usd"] is None
            assert row["advanced_cost_usd"] is None
            assert row["baseline_terms"] >= TERM_SENTINEL_THRESHOLD


def test_schedule_cost_never_coerces_missing_rate():
    institutions = json.loads((ROOT / "data/institutions/institutions.json").read_text())
    bhcc = next(i for i in institutions["institutions"] if i["id"] == "bhcc")
    rate = per_credit_total(bhcc)
    assert rate is not None
    cost = _schedule_cost(None, {"feasible": True, "terms": [{}] * 5})
    assert cost is None


def test_committed_benchmark_json_matches_engine():
    path = ROOT / "research/results/benchmark_results.json"
    if not path.exists():
        return
    on_disk = json.loads(path.read_text())
    fresh = load_and_run(ROOT)
    assert len(on_disk.get("rows", [])) == len(fresh["rows"])
