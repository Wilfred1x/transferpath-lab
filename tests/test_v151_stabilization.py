"""v1.5.1 Final Comprehensive Stabilization regression tests (12 cases)."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from engine.academic_progress import summarize_credits
from engine.economic_model import project_transfer_costs
from engine.prerequisite_ast import StudentContext, course_satisfied
from engine.scheduler import schedule_courses
from engine.validation import validate_all


def _catalog() -> dict:
    return json.loads((ROOT / "data" / "course_catalogs" / "bhcc.json").read_text(encoding="utf-8"))


def _by_id(catalog: dict) -> dict[str, dict]:
    return {c["id"]: c for c in catalog["courses"]}


def _institutions() -> dict[str, dict]:
    data = json.loads((ROOT / "data" / "institutions" / "institutions.json").read_text(encoding="utf-8"))
    return {i["id"]: i for i in data["institutions"]}


def test_01_four_credit_math_scheduling():
    catalog = _catalog()
    res = schedule_courses(
        catalog,
        course_ids=["bhcc:MAT281", "bhcc:MAT282", "bhcc:MAT283", "bhcc:MAT285", "bhcc:MAT291"],
        max_credits_per_term=4,
        completed_course_ids=["bhcc:MAT197"],
        completed_grades={"bhcc:MAT197": "C"},
    )
    assert res["feasible"] is True
    assert all(t["credits"] <= 4 for t in res["terms"])
    term_of = {cid: t["term_index"] for t in res["terms"] for cid in t["course_ids"]}
    assert term_of["bhcc:MAT281"] < term_of["bhcc:MAT282"]
    assert term_of["bhcc:MAT282"] < term_of["bhcc:MAT283"]
    assert term_of["bhcc:MAT282"] < term_of["bhcc:MAT285"]
    # Official BHCC 2026-2027 catalog (coid=13485): MAT-291 requires MAT-281 (not MAT-282).
    assert term_of["bhcc:MAT281"] < term_of["bhcc:MAT291"]


def test_02_fifteen_credit_biology_scheduling():
    catalog = _catalog()
    res = schedule_courses(
        catalog,
        course_ids=["bhcc:BIO195", "bhcc:BIO196", "bhcc:BIO207", "bhcc:BIO208"],
        max_credits_per_term=15,
        completed_course_ids=["bhcc:ELL103", "bhcc:MAT194", "bhcc:MAT197"],
        completed_grades={"bhcc:ELL103": "C", "bhcc:MAT194": "C", "bhcc:MAT197": "C"},
    )
    assert res["feasible"] is True
    assert all(t["credits"] <= 15 for t in res["terms"])
    term_of = {cid: t["term_index"] for t in res["terms"] for cid in t["course_ids"]}
    assert term_of["bhcc:BIO195"] < term_of["bhcc:BIO196"]
    assert term_of["bhcc:BIO196"] < term_of["bhcc:BIO207"]
    assert term_of["bhcc:BIO196"] < term_of["bhcc:BIO208"]


def test_03_calculus_ii_iii_and_linear_algebra_sequencing():
    catalog = _catalog()
    by_id = _by_id(catalog)
    assert by_id["bhcc:MAT282"]["prerequisites_ast"] == {
        "kind": "COURSE", "course_id": "bhcc:MAT281", "course_code": "MAT 281", "min_grade": "C"
    }
    assert by_id["bhcc:MAT283"]["prerequisites_ast"] == {
        "kind": "COURSE", "course_id": "bhcc:MAT282", "course_code": "MAT 282", "min_grade": "C"
    }
    assert by_id["bhcc:MAT291"]["prerequisites_ast"] == {
        "kind": "COURSE", "course_id": "bhcc:MAT281", "course_code": "MAT 281", "min_grade": "C"
    }
    # C- in MAT-281 must NOT satisfy MAT-282 or MAT-291.
    ctx_fail = StudentContext({"bhcc:MAT281": "C-"}, set())
    assert not course_satisfied(by_id["bhcc:MAT282"]["prerequisites_ast"], ctx_fail, by_id)
    assert not course_satisfied(by_id["bhcc:MAT291"]["prerequisites_ast"], ctx_fail, by_id)
    # C in MAT-281 DOES satisfy both MAT-282 and MAT-291.
    ctx_pass = StudentContext({"bhcc:MAT281": "C"}, set())
    assert course_satisfied(by_id["bhcc:MAT282"]["prerequisites_ast"], ctx_pass, by_id)
    assert course_satisfied(by_id["bhcc:MAT291"]["prerequisites_ast"], ctx_pass, by_id)


def test_04_organic_chemistry_i_and_general_chemistry_prereqs():
    catalog = _catalog()
    by_id = _by_id(catalog)
    chm201 = by_id["bhcc:CHM201"]
    chm202 = by_id["bhcc:CHM202"]
    chm251 = by_id["bhcc:CHM251"]
    chm252 = by_id["bhcc:CHM252"]
    assert chm201["prerequisite_status"] == "verified"
    assert chm201["prerequisites_ast"] == {
        "kind": "COURSE", "course_id": "bhcc:MAT197", "course_code": "MAT 197", "min_grade": "C"
    }
    assert chm201["corequisites_ast"] == {
        "kind": "COURSE", "course_id": "bhcc:ENG111", "course_code": "ENG 111"
    }
    assert chm202["prerequisites_ast"]["min_grade"] == "C"
    # CHM-251 requires BOTH CHM-202 (min C) AND ENG-112 (min C).
    assert not course_satisfied(chm251["prerequisites_ast"], StudentContext({"bhcc:CHM202": "A"}, set()), by_id)
    assert not course_satisfied(chm251["prerequisites_ast"], StudentContext({"bhcc:ENG112": "A"}, set()), by_id)
    assert not course_satisfied(
        chm251["prerequisites_ast"], StudentContext({"bhcc:CHM202": "C", "bhcc:ENG112": "D"}, set()), by_id
    )
    assert course_satisfied(
        chm251["prerequisites_ast"], StudentContext({"bhcc:CHM202": "C", "bhcc:ENG112": "C"}, set()), by_id
    )
    assert chm252["prerequisites_ast"]["course_id"] == "bhcc:CHM251"
    assert chm252["prerequisites_ast"]["min_grade"] == "C"


def test_05_impossible_credit_limit_rejection():
    catalog = _catalog()
    res = schedule_courses(catalog, course_ids=["bhcc:MAT281"], max_credits_per_term=3, completed_course_ids=["bhcc:MAT197"])
    assert res["feasible"] is False
    assert "4 credits" in (res["message"] or "")


def test_06_failed_mat197_requirement_tracking_and_rescheduling():
    catalog = _catalog()
    res = schedule_courses(
        catalog,
        course_ids=["bhcc:MAT197", "bhcc:MAT281"],
        max_credits_per_term=12,
        completed_course_ids=["bhcc:MAT194", "bhcc:MAT197"],
        completed_grades={"bhcc:MAT194": "B", "bhcc:MAT197": "F"},
    )
    assert res["feasible"] is True
    scheduled = [cid for t in res["terms"] for cid in t["course_ids"]]
    # Failed MAT-197 must be rescheduled BEFORE MAT-281.
    assert "bhcc:MAT197" in scheduled
    assert "bhcc:MAT281" in scheduled
    term_of = {cid: t["term_index"] for t in res["terms"] for cid in t["course_ids"]}
    assert term_of["bhcc:MAT197"] < term_of["bhcc:MAT281"]


def test_07_mit_institution_no_fabricated_per_credit_rate():
    insts = _institutions()
    mit = insts["mit"]
    assert mit["tuition_fees"]["annual"]["tuition_plus_mandatory_fees_usd"] == 67140.0
    assert mit["tuition_fees"]["per_credit"] is None
    assert mit["tuition_fees"]["light_load_unit_billing"]["tuition_per_unit_usd"] == 1030.0
    inst_data = json.loads((ROOT / "data" / "institutions" / "institutions.json").read_text(encoding="utf-8"))
    pt = project_transfer_costs(
        inst_data,
        community_college_id="bhcc",
        university_id="mit",
        cc_terms=4,
        cc_credits_per_term=15,
        university_years=2,
        university_credits_per_semester=6,
    )
    # Generic per-credit projection must NOT substitute MIT units or emit $0.
    assert pt.get("university_cost_usd") is None


def test_08_earned_credits_without_pathway():
    catalog = _catalog()
    by_id = _by_id(catalog)
    summary = summarize_credits(
        {"bhcc:MAT197", "bhcc:MAT099", "bhcc:ENG111"},
        by_id,
        {"bhcc:MAT197": "B", "bhcc:MAT099": "A", "bhcc:ENG111": "F"},
    )
    # Only passing college-level MAT-197 (4 cr) earns degree credits; MAT-099 is developmental; ENG-111 is F.
    assert summary["credits_earned"] == 4
    assert summary["credits_attempted"] == 10.0
    assert summary["satisfied_degree_slots"] == 1


def test_09_duplicate_course_ids_deduplicated():
    catalog = _catalog()
    res = schedule_courses(
        catalog,
        course_ids=["bhcc:MAT281", "bhcc:MAT281", "bhcc:MAT282"],
        max_credits_per_term=12,
        completed_course_ids=["bhcc:MAT197"],
    )
    assert res["feasible"] is True
    scheduled = [cid for t in res["terms"] for cid in t["course_ids"]]
    assert scheduled.count("bhcc:MAT281") == 1


def test_10_alternative_one_of_and_min_grade_propagation():
    catalog = _catalog()
    by_id = _by_id(catalog)
    node = {
        "kind": "MIN_GRADE",
        "min_grade": "C",
        "requirement": {
            "kind": "OR",
            "children": [
                {"kind": "COURSE", "course_id": "bhcc:CSC237"},
                {"kind": "COURSE", "course_id": "bhcc:CSC239"},
            ],
        },
    }
    assert not course_satisfied(node, StudentContext({"bhcc:CSC237": "D"}, set()), by_id)
    assert course_satisfied(node, StudentContext({"bhcc:CSC239": "C"}, set()), by_id)


def test_11_unknown_tuition_and_verified_bc_brandeis_umb():
    insts = _institutions()
    # BC recurring on-campus vs off-campus vs entering
    bc = insts["bc"]["tuition_fees"]
    assert bc["annual"]["tuition_plus_mandatory_fees_usd"] == 76424.0
    assert bc["annual_scenarios"]["off_campus_or_commuter"] == 75778.0
    # Brandeis AY 2026-2027 recurring fee is $598 (NOT $1,073 which combines tentative 2027-2028 $598 + $475).
    br = insts["brandeis"]["tuition_fees"]
    assert br["annual"]["mandatory_fees_usd"] == 598.0
    assert br["annual"]["tuition_plus_mandatory_fees_usd"] == 73678.0
    assert br["tentative_next_academic_year"]["combined_domestic_entering_student_fees_usd"] == 1073.0
    # UMass Boston regular-session per-credit rate
    umb = insts["umb"]["tuition_fees"]
    assert umb["per_credit"]["total_usd"] == 712.5
    assert umb["annual"]["tuition_plus_mandatory_fees_usd"] == 17146.0


def test_12_validate_all_and_acquire_merge_invariants():
    report = validate_all(ROOT / "data")
    assert report.ok(), report.errors
    assert report.stats["unparsed_prerequisite_text_count"] > 0
    # Ensure schema passes with zero cycles and 308 verified courses.
    assert report.stats["prerequisite_status_verified"] == 308
    assert report.stats["prerequisite_status_verified_none"] == 34
    assert report.stats["prerequisite_status_unverified_missing"] == 2
