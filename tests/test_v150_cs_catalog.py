"""CS/CIT catalog ingestion and conservative handling of incomplete internship data."""
from __future__ import annotations

import json
from pathlib import Path

from engine.degree_audit import run_degree_audit
from engine.optimizer import optimize_schedule
from engine.prerequisite_ast import StudentContext, course_satisfied
from engine.scheduler import schedule_courses

ROOT = Path(__file__).resolve().parents[1]


def _read(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def test_cs_catalog_course_credits_prerequisites_and_unknowns():
    catalog = _read("data/course_catalogs/bhcc.json")
    by_id = {c["id"]: c for c in catalog["courses"]}
    assert len(by_id) == 344
    expected = {
        "CSC120": 4, "CSC236": 3, "CSC237": 4, "CSC239": 4,
        "CSC242": 3, "CSC244": 3, "CSC284": 3, "CSC285": 3, "CSC287": 3,
    }
    for code, credits in expected.items():
        c = by_id[f"bhcc:{code}"]
        assert c["credits"] == credits
        assert c["prerequisite_status"] == "verified"
        assert "catoid=15" in c["prerequisite_verification_source_url"]
        assert c["prerequisite_catalog_verification"]["catalog_version"] == "2026-2027"
        assert c["prerequisite_catalog_verification"]["prerequisite_text"]
    assert by_id["bhcc:CSC299"]["credits"] is None
    assert by_id["bhcc:INT299CSC"]["credits"] == 3
    for cid in ["bhcc:CSC299", "bhcc:INT299CSC"]:
        assert by_id[cid]["prerequisite_status"] == "unverified_missing"
        assert by_id[cid]["prerequisites_ast"] is None
    for c in ("CSC244", "CSC236"):
        ast = by_id[f"bhcc:{c}"]["prerequisites_ast"]
        assert ast["kind"] == "OR"
    ast = by_id["bhcc:CSC244"]["prerequisites_ast"]
    assert course_satisfied(ast, StudentContext({"bhcc:CSC239": "C"}, set()), by_id)
    assert not course_satisfied(ast, StudentContext({"bhcc:CSC239": "F"}, set()), by_id)
    ast = by_id["bhcc:CSC242"]["prerequisites_ast"]
    assert course_satisfied(ast, StudentContext({"bhcc:CSC239": "C", "bhcc:MAT281": "A"}, set()), by_id)
    assert not course_satisfied(ast, StudentContext({"bhcc:CSC239": "C"}, set()), by_id)


def test_unknown_internship_credit_cannot_be_scheduled_as_zero():
    catalog = _read("data/course_catalogs/bhcc.json")
    ids = ["bhcc:CSC299"]
    baseline = schedule_courses(catalog, course_ids=ids)
    advanced = optimize_schedule(catalog, ids, max_terms=3)
    assert baseline["feasible"] is False and advanced["feasible"] is False
    assert baseline["unscheduled"] == advanced["unscheduled"] == ids
    assert "Unverified course credits" in baseline["message"]
    assert advanced["optimal"] is False


def test_catalog_candidate_links_do_not_claim_destination_equivalencies():
    catalog = _read("data/course_catalogs/bhcc.json")
    requirements = _read("data/degree_requirements/pathway_requirements.json")
    for key, spec in requirements["pathways"].items():
        if key not in ("pathway-cs-transfer-umass", "pathway-cs-concentration-umass", "pathway-cit-cs-transfer-umb"):
            continue
        assert len(spec["catalog_candidate_course_ids"]) == 11
        audit = run_degree_audit(
            completed_course_ids=set(), grades={},
            pathway_document_id=spec["pathway_document_id"],
            equivalencies={"records": []}, catalog=catalog,
            pathway_requirements=requirements,
        )
        assert len(audit["transfer_credit_rows"]) == 11
        assert all(r["classification"] == "institutional_review_required"
                   and r["destination_credits_awarded"] is None
                   for r in audit["transfer_credit_rows"])
        assert set(audit["required_course_ids"]).isdisjoint(spec["catalog_candidate_course_ids"])
