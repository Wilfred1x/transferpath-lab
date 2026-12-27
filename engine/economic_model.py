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
