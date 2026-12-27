"""Scenario Lab sensitivity sweeps (parity with web/src/engine/scenarioSensitivity.ts)."""

from __future__ import annotations

from typing import Any

from engine.economic_model import project_transfer_costs


def _base_costs(
    institutions: dict[str, Any],
    knobs: dict[str, Any],
) -> dict[str, Any]:
    base = project_transfer_costs(
        institutions,
        community_college_id="bhcc",
        university_id=knobs["university_id"],
        cc_terms=knobs["cc_terms"],
        cc_credits_per_term=knobs["cc_credits_per_term"],
        university_years=knobs["university_years"],
    )
    cc = base.get("cc_cost_usd")
    uni = base.get("uni_cost_usd")
    if cc is not None:
        cc = cc * knobs["tuition_multiplier_cc"]
    if uni is not None:
        uni = uni * knobs["tuition_multiplier_uni"]
    summer = 0.0
    if knobs.get("include_summer"):
        if cc is None:
            summer = None
        else:
            summer = cc * 0.25 * knobs.get("summer_extra_terms", 0)
    return {
        "cc": cc,
        "uni": uni,
        "summer_tuition": summer,
        "base_complete": base.get("cc_cost_usd") is not None and base.get("uni_cost_usd") is not None,
    }


def _make_point(**kwargs: Any) -> dict[str, Any]:
    cc = kwargs["cc"]
    summer = kwargs.get("summer")
    if cc is not None and summer is not None:
        cc_total = cc + summer
    else:
        cc_total = cc
    parts = [cc_total, kwargs["uni"], kwargs["opp"]]
    total = 0.0
    complete = True
    for p in parts:
        if p is None:
            complete = False
            total = None
            break
        total += p
    if total is not None and not kwargs.get("base_complete", True):
        complete = False
    return {
        "label": kwargs["label"],
        "cc_cost_usd": cc_total,
        "uni_cost_usd": kwargs["uni"],
        "opportunity_cost_usd": kwargs["opp"],
        "total_usd": total,
        "cost_complete": complete,
        "equivalent_educational_outcome": kwargs["equivalent_educational_outcome"],
        "outcome_note": kwargs.get("outcome_note"),
    }


def run_scenario_sensitivity(
    institutions: dict[str, Any],
    *,
    cc_terms: int,
    cc_credits_per_term: int,
    university_years: float,
    university_id: str,
    tuition_multiplier_cc: float,
    tuition_multiplier_uni: float,
    include_summer: bool,
    summer_extra_terms: int,
    opportunity_cost_per_term_usd: float,
) -> list[dict[str, Any]]:
    knobs = {
        "cc_terms": cc_terms,
        "cc_credits_per_term": cc_credits_per_term,
        "university_years": university_years,
        "university_id": university_id,
        "tuition_multiplier_cc": tuition_multiplier_cc,
        "tuition_multiplier_uni": tuition_multiplier_uni,
        "include_summer": include_summer,
        "summer_extra_terms": summer_extra_terms,
    }
    terms = cc_terms + (summer_extra_terms if include_summer else 0)
    opp = opportunity_cost_per_term_usd * terms
    points: list[dict[str, Any]] = []
    baseline = _base_costs(institutions, knobs)
    points.append(
        _make_point(
            label="Baseline",
            cc=baseline["cc"],
            uni=baseline["uni"],
            summer=baseline["summer_tuition"],
            opp=opp,
            base_complete=baseline["base_complete"],
            equivalent_educational_outcome=True,
            outcome_note=None,
        )
    )
    fewer = _base_costs(
        institutions,
        {
            **knobs,
            "cc_credits_per_term": max(6, cc_credits_per_term - 3),
            "cc_terms": cc_terms + 1,
        },
    )
    points.append(
        _make_point(
            label="Fewer credits/term (+1 CC term)",
            cc=fewer["cc"],
            uni=fewer["uni"],
            summer=0,
            opp=opportunity_cost_per_term_usd * (cc_terms + 1),
            base_complete=fewer["base_complete"],
            equivalent_educational_outcome=False,
            outcome_note="Credit load differs from baseline.",
        )
    )
    return points
