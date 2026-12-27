"""Advanced course-term assignment optimizer (MILP when scipy available)."""

from __future__ import annotations

from typing import Any

from engine.scheduler import schedule_courses


def optimize_schedule(
    catalog: dict[str, Any],
    course_ids: list[str],
    *,
    max_terms: int,
    max_credits_per_term: int = 15,
    objective: str = "minimize_terms",
) -> dict[str, Any]:
    """Binary x[c,t] assignment with prerequisite ordering constraints."""

    courses = {c["id"]: c for c in catalog.get("courses", [])}
    ids = [cid for cid in course_ids if cid in courses]
    if not ids:
        return {"status": "trivial", "optimal": True, "terms": [], "method": "none"}

    try:
        import numpy as np
        from scipy.optimize import LinearConstraint, milp
    except ImportError:
        fallback = schedule_courses(
            catalog,
            course_ids=ids,
            max_credits_per_term=max_credits_per_term,
        )
        return {
            **fallback,
            "optimal": False,
            "method": "heuristic_fallback_schedule_courses",
            "optimality_label": "Heuristic baseline (SciPy MILP unavailable)",
        }

    n = len(ids)
    index = {cid: i for i, cid in enumerate(ids)}
    n_vars = n * max_terms
    c = np.zeros(n_vars)
    if objective == "minimize_terms":
        for t in range(max_terms):
            for i in range(n):
                c[i * max_terms + t] = t + 1
    elif objective == "minimize_credits_imbalance":
        for i in range(n):
            for t in range(max_terms):
                c[i * max_terms + t] = abs(t - max_terms / 2)
    else:
        for t in range(max_terms):
            for i in range(n):
                c[i * max_terms + t] = t + 1

    integrality = np.ones(n_vars)
    bounds = (0, 1)

    # Each course at most once
    a_eq_rows = []
    b_eq = []
    for i in range(n):
        row = np.zeros(n_vars)
        for t in range(max_terms):
            row[i * max_terms + t] = 1
        a_eq_rows.append(row)
        b_eq.append(1)
    a_eq = np.vstack(a_eq_rows)
    eq_constraint = LinearConstraint(a_eq, b_eq, b_eq)

    # Credit capacity per term
    ineq_rows = []
    b_ub = []
    for t in range(max_terms):
        row = np.zeros(n_vars)
        for i, cid in enumerate(ids):
            row[i * max_terms + t] = courses[cid]["credits"]
        ineq_rows.append(row)
        b_ub.append(max_credits_per_term)
    a_ub = np.vstack(ineq_rows)
    ineq_constraint = LinearConstraint(a_ub, -np.inf * np.ones(max_terms), np.array(b_ub))

    # Prerequisite ordering: if dep in term t, course in term t2 >= t
    from engine.prerequisite_graph import build_adjacency

    adj = build_adjacency(catalog)
    order_constraints = []
    for cid in ids:
        for dep in adj.get(cid, set()):
            if dep not in index:
                continue
            i = index[cid]
            j = index[dep]
            for t in range(max_terms):
                for t2 in range(t):
                    row = np.zeros(n_vars)
                    row[i * max_terms + t2] = 1
                    row[j * max_terms + t] = 1
                    order_constraints.append((row, 0, 1))

    constraints = [eq_constraint, ineq_constraint]
    for row, lb, ub in order_constraints:
        constraints.append(LinearConstraint(row, lb, ub))

    res = milp(c=c, integrality=integrality, bounds=bounds, constraints=constraints)
    if not res.success:
        fallback = schedule_courses(catalog, course_ids=ids, max_credits_per_term=max_credits_per_term)
        return {
            **fallback,
            "optimal": False,
            "method": "heuristic_fallback_infeasible_milp",
            "optimality_label": "MILP infeasible or solver failed; heuristic schedule returned",
            "milp_message": res.message,
        }

    x = res.x.reshape(n, max_terms)
    terms: list[dict[str, Any]] = []
    for t in range(max_terms):
        placed = [ids[i] for i in range(n) if x[i, t] > 0.5]
        if placed:
            credits = sum(courses[cid]["credits"] for cid in placed)
            terms.append({"term_index": t, "course_ids": placed, "credits": credits})

    return {
        "feasible": True,
        "terms": terms,
        "unscheduled": [],
        "optimal": True,
        "method": "scipy_milp",
        "optimality_label": (
            "Optimal under documented MILP assumptions "
            "(no corequisite timing, availability simplified)"
        ),
        "objective": objective,
    }
