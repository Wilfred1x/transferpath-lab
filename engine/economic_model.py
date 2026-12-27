"""Tuition / cost projection using verified institutional tuition rows."""

from __future__ import annotations

from typing import Any


def per_credit_total(inst: dict[str, Any]) -> float | None:
    tf = inst.get("tuition_fees") or {}
    per = tf.get("per_credit") or {}
    if per.get("total_usd") is not None:
        return float(per["total_usd"])
    tuition = per.get("tuition_usd")
    fees = per.get("mandatory_fees_usd") or per.get("fees_usd")
    if tuition is not None and fees is not None:
        return float(tuition) + float(fees)
    return None


def project_transfer_costs(
    institutions: dict[str, Any],
    *,
    community_college_id: str,
    university_id: str,
    cc_terms: int,
    cc_credits_per_term: float,
    university_years: float,
    university_credits_per_year: float = 30.0,
) -> dict[str, Any]:
    by_id = {i["id"]: i for i in institutions.get("institutions", [])}
    cc = by_id.get(community_college_id)
    uni = by_id.get(university_id)
    if not cc or not uni:
        return {"error": "Unknown institution id", "cc_cost_usd": None, "uni_cost_usd": None}

    cc_rate = per_credit_total(cc)
    uni_rate = per_credit_total(uni)
    cc_credits = cc_terms * cc_credits_per_term
    uni_credits = university_years * university_credits_per_year

    cc_cost = cc_credits * cc_rate if cc_rate is not None else None
    uni_cost = uni_credits * uni_rate if uni_rate is not None else None
    total = (cc_cost or 0) + (uni_cost or 0) if cc_cost is not None or uni_cost is not None else None

    return {
        "community_college_id": community_college_id,
        "university_id": university_id,
        "cc_per_credit_usd": cc_rate,
        "uni_per_credit_usd": uni_rate,
        "cc_credits": cc_credits,
        "uni_credits": uni_credits,
        "cc_cost_usd": cc_cost,
        "uni_cost_usd": uni_cost,
        "total_cost_usd": total,
        "disclaimer": "Illustrative model using published per-credit tuition where available; fees vary.",
    }


def project_pathway_remaining_cc_cost(
    catalog: dict[str, Any],
    institutions: dict[str, Any],
    *,
    community_college_id: str,
    course_ids: list[str],
    max_credits_per_term: int = 15,
) -> dict[str, Any]:
    """Price only the listed remaining courses (ONE_OF groups should pass a single alternative)."""
    from engine.scheduler import schedule_courses

    sched = schedule_courses(catalog, course_ids=course_ids, max_credits_per_term=max_credits_per_term)
    by_id = {i["id"]: i for i in institutions.get("institutions", [])}
    cc = by_id.get(community_college_id)
    rate = per_credit_total(cc) if cc else None
    credits = 0
    courses_by_id = {c["id"]: c for c in catalog.get("courses", [])}
    priced_ids: list[str] = []
    if sched.get("feasible"):
        for term in sched.get("terms", []):
            for cid in term.get("course_ids", []):
                priced_ids.append(cid)
                if cid in courses_by_id:
                    credits += courses_by_id[cid]["credits"]
    cost = credits * rate if rate is not None else None
    return {
        "scheduled_course_ids": priced_ids,
        "term_count": len(sched.get("terms", [])),
        "credits_priced": credits,
        "cc_cost_usd": cost,
        "feasible": sched.get("feasible"),
    }
