"""v1.2.2: benchmark bundle sync and chart eligibility expectations."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_research_and_web_public_benchmark_json_identical() -> None:
    research = ROOT / "research/results/benchmark_results.json"
    public = ROOT / "web/public/data/research/benchmark_results.json"
    assert research.read_text(encoding="utf-8") == public.read_text(encoding="utf-8"), (
        "research/results and web/public benchmark bundles must match (run acquire_data sync_web_public_data)"
    )


def test_chart_excludes_partial_feasibility_scenarios() -> None:
    data = json.loads((ROOT / "research/results/benchmark_results.json").read_text())
    rows = {r["scenario_id"]: r for r in data["rows"]}
    u = rows["syn-university-comparison"]
    assert u["baseline_feasible"] is True
    assert u["advanced_feasible"] is False
    assert u["baseline_terms"] >= 1
