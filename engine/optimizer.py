"""Advanced course-term assignment optimizer (MILP when scipy available)."""

from __future__ import annotations

from typing import Any

from engine.prerequisite_ast import StudentContext, course_satisfied
from engine.scheduler import _seed_completed, schedule_courses


def optimize_schedule(
    catalog: dict[str, Any],
    course_ids: list[str],
    *,
    max_terms: int,
    max_credits_per_term: int = 15,
    objective: str = "minimize_terms",
    completed_course_ids: list[str] | None = None,
    completed_grades: dict[str, str] | None = None,
) -> dict[str, Any]:
    """Binary x[c,t] assignment with prerequisite ordering constraints."""

    courses = {c["id"]: c for c in catalog.get("courses", [])}
    completed, grades = _seed_completed(completed_course_ids, completed_grades)
    seen: set[str] = set()
    ids: list[str] = []
    for cid in course_ids:
        if cid in courses and cid not in completed and cid not in seen:
            seen.add(cid)
            ids.append(cid)

    if not ids:
        return {
            "feasible": True,
            "status": "trivial",
            "optimal": True,
            "terms": [],
            "unscheduled": [],
            "method": "none",
            "optimality_label": "trivial_empty",
        }

    if any(courses[cid].get("credits") is None for cid in ids):
        fallback = schedule_courses(
            catalog, course_ids=ids, max_credits_per_term=max_credits_per_term,
            completed_course_ids=list(completed), completed_grades=grades,
        )
        return {
            **fallback,
            "optimal": False,
            "method": "heuristic_fallback_unknown_credits",
            "optimality_label": "Unverified course credits; cannot establish a feasible schedule",
        }

    try:
        import numpy as np
        from scipy.optimize import LinearConstraint, milp
    except ImportError:
        fallback = schedule_courses(
            catalog,
            course_ids=ids,
            max_credits_per_term=max_credits_per_term,
            completed_course_ids=list(completed),
            completed_grades=grades,
        )
        return {
            **fallback,
            "optimal": False,
            "method": "heuristic_fallback_schedule_courses",
            "optimality_label": "Heuristic baseline (SciPy MILP unavailable)",
        }

    if max_terms <= 0:
        fallback = schedule_courses(
            catalog,
            course_ids=ids,
            max_credits_per_term=max_credits_per_term,
            completed_course_ids=list(completed),
            completed_grades=grades,
        )
        return {
            **fallback,
            "optimal": False,
            "method": "heuristic_fallback_infeasible_milp",
            "optimality_label": "MILP horizon <= 0; heuristic schedule returned",
        }

    # Verify AST satisfiability assuming all remaining ids are eventually completed with grade A.
    eventual_grades = {cid: grades[cid] for cid in completed if cid in grades}
    for cid in ids:
        eventual_grades.setdefault(cid, "A")
    eventual_ctx = StudentContext(completed=eventual_grades, placements=set())
    for cid in ids:
        prereq = courses[cid].get("prerequisites_ast") or {"kind": "TRUE"}
        if not course_satisfied(prereq, eventual_ctx, courses):
            fallback = schedule_courses(
                catalog,
                course_ids=ids,
                max_credits_per_term=max_credits_per_term,
                completed_course_ids=list(completed),
                completed_grades=grades,
            )
            return {
                **fallback,
                "optimal": False,
                "method": "heuristic_fallback_unsatisfied_prereq",
                "optimality_label": "Unsatisfied external prerequisite; heuristic result returned",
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

    # Each course exactly once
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

    # Prerequisite ordering: build_adjacency(catalog)[cid] returns the prerequisites of cid.
    # If course cid is taken in term t, each scheduled prerequisite prereq must be in term t2 < t,
    # i.e. x[cid, t] + sum_{t2 >= t} x[prereq, t2] <= 1.
    # Completed courses are already excluded from `ids`/`index`, so they do not block scheduling.
    from engine.prerequisite_graph import build_adjacency

    adj = build_adjacency(catalog)
    order_constraints = []
    for cid in ids:
        for prereq in adj.get(cid, set()):
            if prereq not in index:
                continue
            i = index[cid]
            j = index[prereq]
            for t in range(max_terms):
                row = np.zeros(n_vars)
                row[i * max_terms + t] = 1
                for t2 in range(t, max_terms):
                    row[j * max_terms + t2] = 1
                order_constraints.append((row, 0, 1))

    constraints = [eq_constraint, ineq_constraint]
    if order_constraints:
        a_ord = np.vstack([r for r, _, _ in order_constraints])
        lb_ord = np.array([lb for _, lb, _ in order_constraints])
        ub_ord = np.array([ub for _, _, ub in order_constraints])
        constraints.append(LinearConstraint(a_ord, lb_ord, ub_ord))

    res = milp(c=c, integrality=integrality, bounds=bounds, constraints=constraints)
    if not res.success:
        fallback = schedule_courses(
            catalog,
            course_ids=ids,
            max_credits_per_term=max_credits_per_term,
            completed_course_ids=list(completed),
            completed_grades=grades,
        )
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
