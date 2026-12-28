"""Benchmark baseline vs advanced optimizer on synthetic scenarios."""

from __future__ import annotations

import json
import time
from pathlib import Path
from typing import Any

from engine.economic_model import per_credit_total
from engine.optimizer import optimize_schedule
from engine.pathway_pool import pathway_course_ids
from engine.scheduler import schedule_courses

SCHEDULER_HORIZON_TERMS = 40
TERM_SENTINEL_THRESHOLD = SCHEDULER_HORIZON_TERMS + 1


def _term_sentinel(sched: dict[str, Any]) -> bool:
    terms = len(sched.get("terms", []))
    if terms >= TERM_SENTINEL_THRESHOLD:
        return True
    if sched.get("message") == "Exceeded term horizon.":
        return True
    unscheduled = sched.get("unscheduled") or []
    return bool(unscheduled) and terms >= TERM_SENTINEL_THRESHOLD - 1


def _scheduled_credits(sched: dict[str, Any]) -> float:
    return float(sum(t.get("credits", 0) for t in sched.get("terms", [])))


def _schedule_cost(rate: float | None, sched: dict[str, Any]) -> float | None:
    if rate is None:
        return None
    if _term_sentinel(sched):
        return None
    if not sched.get("feasible"):
        return None
    # Use actual scheduled credits rather than assuming 12 cr/term for part-time plans.
    return round(_scheduled_credits(sched) * rate, 2)


def _pool(catalog: dict[str, Any], filt: str | None) -> list[str]:
    courses = catalog.get("courses", [])
    if not filt or filt == "ALL":
        return [c["id"] for c in courses]
    return [c["id"] for c in courses if c["code"].startswith(filt)]


def _resolve_pool(
    catalog: dict[str, Any],
    pathway_requirements: dict[str, Any],
    sc: dict[str, Any],
) -> tuple[list[str], str]:
    explicit = sc.get("course_pool_ids")
    if explicit:
        return list(explicit), "explicit"
    pathway_id = sc.get("pathway_id")
    if pathway_id:
        ids = pathway_course_ids(pathway_requirements, pathway_id)
        if ids:
            return ids, f"pathway:{pathway_id}"
    filt = sc.get("course_pool_filter")
    return _pool(catalog, filt), filt or "ALL"


def _classify_run_status(
    sc: dict[str, Any],
    baseline: dict[str, Any],
    advanced: dict[str, Any],
    baseline_sentinel: bool,
    advanced_sentinel: bool,
) -> str:
    declared = sc.get("status")
    if baseline_sentinel or advanced_sentinel:
        if declared == "infeasible":
            return "incomplete_cutoff"
        return "incomplete_cutoff"
    if declared == "infeasible" or sc.get("expected_feasible") is False:
        return "infeasible"
    if not baseline.get("feasible") and not advanced.get("feasible"):
        if sc.get("expected_feasible") is False:
            return "infeasible"
    opt = advanced.get("optimality_label") or advanced.get("method") or ""
    if advanced.get("optimal") is True or opt == "optimal":
        return "valid_optimal"
    return "valid_heuristic"


def run_benchmarks(
    catalog: dict[str, Any],
    institutions: dict[str, Any],
    scenarios: dict[str, Any],
    pathway_requirements: dict[str, Any] | None = None,
) -> dict[str, Any]:
    pathway_requirements = pathway_requirements or {"pathways": {}}
    rows = []
    for sc in scenarios.get("archetypes", []):
        pool, pool_label = _resolve_pool(catalog, pathway_requirements, sc)
        completed_ids = list(sc.get("completed_course_ids", []))
        completed_grades = {cid: "A" for cid in completed_ids}
        remaining = [cid for cid in pool if cid not in set(completed_ids)]

        t0 = time.perf_counter()
        baseline = schedule_courses(
            catalog,
            course_ids=remaining,
            max_credits_per_term=sc.get("max_credits_per_term", 15),
            completed_course_ids=completed_ids,
            completed_grades=completed_grades,
        )
        baseline_ms = (time.perf_counter() - t0) * 1000

        t1 = time.perf_counter()
        advanced = optimize_schedule(
            catalog,
            remaining,
            max_terms=sc.get("max_terms", 10),
            max_credits_per_term=sc.get("max_credits_per_term", 15),
            completed_course_ids=completed_ids,
            completed_grades=completed_grades,
        )
        advanced_ms = (time.perf_counter() - t1) * 1000

        bhcc = next(i for i in institutions.get("institutions", []) if i["id"] == "bhcc")
        rate = per_credit_total(bhcc)
        baseline_terms = len(baseline.get("terms", []))
        adv_terms = len(advanced.get("terms", []))
        baseline_sentinel = _term_sentinel(baseline)
        advanced_sentinel = _term_sentinel(advanced)
        baseline_cost = _schedule_cost(rate, baseline)
        adv_cost = _schedule_cost(rate, advanced)
        scenario_status = _classify_run_status(
            sc, baseline, advanced, baseline_sentinel, advanced_sentinel
        )

        rows.append(
            {
                "scenario_id": sc["id"],
                "archetype": sc["archetype"],
                "scenario_status": scenario_status,
                "declared_status": sc.get("status"),
                "expected_feasible": sc.get("expected_feasible"),
                "baseline_feasible": baseline.get("feasible"),
                "advanced_feasible": advanced.get("feasible"),
                "baseline_terms": baseline_terms,
                "advanced_terms": adv_terms,
                "baseline_cost_usd": baseline_cost,
                "advanced_cost_usd": adv_cost,
                "course_pool_filter": pool_label,
                "course_pool_size": len(pool),
                "remaining_pool_size": len(remaining),
                "remaining_pool_credits": (
                    None if any(c.get("credits") is None for c in catalog.get("courses", [])
                                if c["id"] in remaining) else
                    sum(float(c["credits"]) for c in catalog.get("courses", []) if c["id"] in remaining)
                ),
                "baseline_scheduled_credits": _scheduled_credits(baseline),
                "advanced_scheduled_credits": _scheduled_credits(advanced),
                "term_horizon_sentinel": baseline_sentinel or advanced_sentinel,
                "baseline_runtime_ms": round(baseline_ms, 2),
                "advanced_runtime_ms": round(advanced_ms, 2),
                "advanced_optimality": advanced.get("optimality_label") or advanced.get("method"),
                "constraint_violations": 0
                if (not baseline.get("feasible") or baseline.get("unscheduled") == [])
                else len(baseline.get("unscheduled", [])),
            }
        )

    unintended_sentinels = [
        r["scenario_id"]
        for r in rows
        if r["term_horizon_sentinel"] and r["declared_status"] != "infeasible"
    ]
    summary = {
        "scenario_count": len(rows),
        "baseline_feasible_rate": sum(1 for r in rows if r["baseline_feasible"]) / max(len(rows), 1),
        "advanced_feasible_rate": sum(1 for r in rows if r["advanced_feasible"]) / max(len(rows), 1),
        "term_horizon_sentinel_count": sum(1 for r in rows if r["term_horizon_sentinel"]),
        "unintended_term_horizon_sentinel_count": len(unintended_sentinels),
        "unintended_term_horizon_sentinel_ids": unintended_sentinels,
    }
    return {"rows": rows, "summary": summary, "synthetic_label": scenarios.get("label")}


def load_and_run(root: Path) -> dict[str, Any]:
    catalog = json.loads((root / "data/course_catalogs/bhcc.json").read_text())
    institutions = json.loads((root / "data/institutions/institutions.json").read_text())
    scenarios = json.loads((root / "data/synthetic/scenarios.json").read_text())
    pathway_requirements = json.loads(
        (root / "data/degree_requirements/pathway_requirements.json").read_text()
    )
    return run_benchmarks(catalog, institutions, scenarios, pathway_requirements)
