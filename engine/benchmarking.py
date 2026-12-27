"""Benchmark baseline vs advanced optimizer on synthetic scenarios."""

from __future__ import annotations

import json
import time
from pathlib import Path
from typing import Any

from engine.economic_model import per_credit_total
from engine.optimizer import optimize_schedule
from engine.scheduler import schedule_courses


def _pool(catalog: dict[str, Any], filt: str | None) -> list[str]:
    courses = catalog.get("courses", [])
    if not filt or filt == "ALL":
        return [c["id"] for c in courses]
    return [c["id"] for c in courses if c["code"].startswith(filt)]


def run_benchmarks(
    catalog: dict[str, Any],
    institutions: dict[str, Any],
    scenarios: dict[str, Any],
) -> dict[str, Any]:
    rows = []
    for sc in scenarios.get("archetypes", []):
        pool = _pool(catalog, sc.get("course_pool_filter"))
        completed = set(sc.get("completed_course_ids", []))
        remaining = [cid for cid in pool if cid not in completed]

        t0 = time.perf_counter()
        baseline = schedule_courses(
            catalog,
            course_ids=remaining,
            max_credits_per_term=sc.get("max_credits_per_term", 15),
        )
        baseline_ms = (time.perf_counter() - t0) * 1000

        t1 = time.perf_counter()
        advanced = optimize_schedule(
            catalog,
            remaining,
            max_terms=sc.get("max_terms", 10),
            max_credits_per_term=sc.get("max_credits_per_term", 15),
        )
        advanced_ms = (time.perf_counter() - t1) * 1000

        bhcc = next(i for i in institutions.get("institutions", []) if i["id"] == "bhcc")
        rate = per_credit_total(bhcc) or 0.0
        baseline_terms = len(baseline.get("terms", []))
        adv_terms = len(advanced.get("terms", []))
        baseline_cost = baseline_terms * 12 * rate
        adv_cost = adv_terms * 12 * rate

        rows.append(
            {
                "scenario_id": sc["id"],
                "archetype": sc["archetype"],
                "expected_feasible": sc.get("expected_feasible"),
                "baseline_feasible": baseline.get("feasible"),
                "advanced_feasible": advanced.get("feasible"),
                "baseline_terms": baseline_terms,
                "advanced_terms": adv_terms,
                "baseline_cost_usd": baseline_cost,
                "advanced_cost_usd": adv_cost,
                "baseline_runtime_ms": round(baseline_ms, 2),
                "advanced_runtime_ms": round(advanced_ms, 2),
                "advanced_optimality": advanced.get("optimality_label") or advanced.get("method"),
                "constraint_violations": 0
                if (not baseline.get("feasible") or baseline.get("unscheduled") == [])
                else len(baseline.get("unscheduled", [])),
            }
        )

    summary = {
        "scenario_count": len(rows),
        "baseline_feasible_rate": sum(1 for r in rows if r["baseline_feasible"]) / max(len(rows), 1),
        "advanced_feasible_rate": sum(1 for r in rows if r["advanced_feasible"]) / max(len(rows), 1),
    }
    return {"rows": rows, "summary": summary, "synthetic_label": scenarios.get("label")}


def load_and_run(root: Path) -> dict[str, Any]:
    catalog = json.loads((root / "data/course_catalogs/bhcc.json").read_text())
    institutions = json.loads((root / "data/institutions/institutions.json").read_text())
    scenarios = json.loads((root / "data/synthetic/scenarios.json").read_text())
    return run_benchmarks(catalog, institutions, scenarios)
