"""Tuition / cost projection using verified institutional tuition rows."""

from __future__ import annotations

from typing import Any

FULL_TIME_CREDITS_PER_TERM = 12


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


def full_time_semester_usd(inst: dict[str, Any]) -> float | None:
    tf = inst.get("tuition_fees") or {}
    annual = tf.get("annual") or {}
    if annual.get("full_time_semester_usd") is not None:
        return float(annual["full_time_semester_usd"])
    if annual.get("tuition_plus_mandatory_fees_usd") is not None:
        return float(annual["tuition_plus_mandatory_fees_usd"]) / 2.0
    if annual.get("tuition_usd") is not None:
        return float(annual["tuition_usd"]) / 2.0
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
    university_credits_per_semester: float | None = None,
) -> dict[str, Any]:
    if (
        cc_terms < 0
        or cc_credits_per_term < 0
        or university_years < 0
        or university_credits_per_year < 0
        or (university_credits_per_semester is not None and university_credits_per_semester < 0)
    ):
        return {
            "error": "Inputs cannot be negative. Enter zero or positive values.",
            "community_college_id": community_college_id,
            "university_id": university_id,
            "cc_credits": 0,
            "uni_credits": 0,
            "cc_cost_usd": None,
            "uni_cost_usd": None,
            "total_cost_usd": None,
            "cost_estimate_complete": False,
        }

    by_id = {i["id"]: i for i in institutions.get("institutions", [])}
    cc = by_id.get(community_college_id)
    uni = by_id.get(university_id)
    if not cc or not uni:
        return {"error": "Unknown institution id", "cc_cost_usd": None, "uni_cost_usd": None}

    cc_rate = per_credit_total(cc)
    uni_rate = per_credit_total(uni)
    semester_ft = full_time_semester_usd(uni)
    uni_tuition = uni.get("tuition_fees") or {}
    per_term_fixed_part_time = uni_tuition.get("part_time_fixed_mandatory_fees_per_semester_usd")
    credits_per_semester = (
        university_credits_per_semester
        if university_credits_per_semester is not None
        else university_credits_per_year / 2.0
    )
    university_semesters = university_years * 2.0
    cc_credits = cc_terms * cc_credits_per_term
    uni_credits = (
        university_credits_per_semester * university_semesters
        if university_credits_per_semester is not None
        else university_years * university_credits_per_year
    )

    cc_cost = cc_credits * cc_rate if cc_rate is not None else None

    uni_cost: float | None = None
    uni_pricing_method = "none"
    uni_billing_method_label: str | None = None
    uni_tuition_label: str | None = None

    is_full_time = credits_per_semester >= FULL_TIME_CREDITS_PER_TERM

    if is_full_time and semester_ft is not None:
        uni_pricing_method = "full_time_flat_band"
        uni_cost = university_semesters * semester_ft
        uni_billing_method_label = "Full-time flat band"
        uni_tuition_label = (
            "Regular full-time MIT tuition + Student Life Fee; credits are a scenario input, not MIT units"
            if uni_tuition.get("light_load_unit_billing")
            else "Full-time flat-band tuition + mandatory fees (≥ 12 cr/term)"
        )
    elif not is_full_time and uni_rate is not None:
        uni_pricing_method = "part_time_per_credit"
        uni_cost = uni_credits * uni_rate + (
            university_semesters * float(per_term_fixed_part_time or 0)
            if credits_per_semester > 0
            else 0
        )
        uni_billing_method_label = "Part-time per-credit"
        uni_tuition_label = f"Part-time per-credit rate (< {FULL_TIME_CREDITS_PER_TERM} cr/term)"
        if per_term_fixed_part_time:
            uni_tuition_label += " plus published fixed fees per enrolled term"
    elif is_full_time:
        annual = (uni.get("tuition_fees") or {}).get("annual") or {}
        annual_total = annual.get("tuition_plus_mandatory_fees_usd") or annual.get("tuition_usd")
        if annual_total is not None:
            uni_pricing_method = "annual"
            uni_cost = university_years * float(annual_total)
            uni_billing_method_label = "Full-time annual"
            uni_tuition_label = "Published academic-year total (tuition + fees where stated)"

    if not is_full_time and uni_tuition.get("light_load_unit_billing"):
        uni_tuition_label = "Reduced-load tuition billed in MIT units, not semester credit hours; cost not modeled"

    total: float | None = None
    if cc_cost is not None and uni_cost is not None:
        total = cc_cost + uni_cost
    cost_estimate_complete = cc_cost is not None and uni_cost is not None

    return {
        "community_college_id": community_college_id,
        "university_id": university_id,
        "cc_per_credit_usd": cc_rate,
        "uni_per_credit_usd": uni_rate,
        "uni_full_time_semester_usd": semester_ft,
        "uni_part_time_fixed_mandatory_fees_per_semester_usd": per_term_fixed_part_time,
        "cc_credits": cc_credits,
        "uni_credits": uni_credits,
        "university_semesters": university_semesters,
        "university_credits_per_semester": credits_per_semester,
        "cc_cost_usd": cc_cost,
        "uni_cost_usd": uni_cost,
        "uni_pricing_method": uni_pricing_method,
        "uni_billing_method_label": uni_billing_method_label,
        "uni_tuition_label": uni_tuition_label,
        "total_cost_usd": total,
        "cost_estimate_complete": cost_estimate_complete,
        "disclaimer": (
            "Illustrative model: full-time (≥12 cr/term) uses flat semester rates when published; "
            "part-time uses per-credit rows plus separately published fixed fees per enrolled term."
        ),
    }


def project_pathway_remaining_cc_cost(
    catalog: dict[str, Any],
    institutions: dict[str, Any],
    *,
    community_college_id: str,
    course_ids: list[str],
    max_credits_per_term: int = 15,
    completed_course_ids: list[str] | None = None,
) -> dict[str, Any]:
    """Price only the listed remaining courses (ONE_OF groups should pass a single alternative)."""
    from engine.scheduler import schedule_courses

    sched = schedule_courses(
        catalog, course_ids=course_ids, max_credits_per_term=max_credits_per_term,
        completed_course_ids=completed_course_ids,
    )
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
        "feasibility_qualification": sched.get("feasibility_qualification"),
        "unverified_prereq_course_count": sched.get("unverified_prereq_course_count", 0),
    }
