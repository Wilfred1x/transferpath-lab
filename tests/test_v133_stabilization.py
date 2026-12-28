"""Regression tests for TransferPath Lab v1.3.3+ stabilization release."""

from __future__ import annotations

import json
from pathlib import Path

from engine.catalog_prerequisite_parser import parse_prerequisite_text
from engine.prerequisite_status import annotate_catalog
from engine.scheduler import schedule_courses
from scripts.verify_bhcc_prerequisites import classify_page, page_content_score

ROOT = Path(__file__).resolve().parents[1]


PHY251_FIXTURE = """
<p><h1 id='course_preview_title'>PHY-251 Physics I/Lab</h1><hr>Calculus-based physics.<br>
<strong>Prerequisites</strong> MAT-281 with a minimum grade of C<br>
<strong>Credits:</strong> <strong>4</strong></p>
"""


def test_phy251_catalog_page_has_mat281_prerequisite() -> None:
    html = PHY251_FIXTURE
    assert page_content_score(html) >= 20
    status, text = classify_page(html)
    assert status == "verified"
    assert text
    assert "MAT-281" in text.upper()
    ast = parse_prerequisite_text(text)
    assert ast and ast.get("kind") != "TRUE"


def test_scheduler_seeds_completed_and_respects_credit_cap() -> None:
    catalog = json.loads((ROOT / "data" / "course_catalogs" / "bhcc.json").read_text())
    completed = ["bhcc:MAT281"]
    remaining = [c["id"] for c in catalog["courses"] if c["code"].startswith("MAT 28") and c["id"] != "bhcc:MAT281"]
    result = schedule_courses(
        catalog,
        course_ids=remaining,
        max_credits_per_term=8,
        completed_course_ids=completed,
        completed_grades={"bhcc:MAT281": "B"},
    )
    for term in result.get("terms", []):
        assert term["credits"] <= 8
    assert not result.get("feasible") or all(t["credits"] <= 8 for t in result["terms"])


def test_bhcc_catalog_verification_coverage_v150() -> None:
    catalog = json.loads((ROOT / "data" / "course_catalogs" / "bhcc.json").read_text())
    counts = annotate_catalog(catalog)
    assert len(catalog["courses"]) == 344
    assert counts == {"verified": 307, "verified_none": 35, "unverified_missing": 2}
    stubs = [
        c
        for c in catalog["courses"]
        if int((c.get("prerequisite_catalog_verification") or {}).get("coid") or 0) >= 14800
    ]
    assert stubs == []
    assert {c["id"] for c in catalog["courses"] if c.get("prerequisite_status") == "unverified_missing"} == {
        "bhcc:CSC299", "bhcc:INT299CSC",
    }


def test_phy251_not_verified_none_in_catalog() -> None:
    catalog = json.loads((ROOT / "data" / "course_catalogs" / "bhcc.json").read_text())
    phy = next(c for c in catalog["courses"] if c["id"] == "bhcc:PHY251")
    status = phy.get("prerequisite_catalog_verification", {}).get("verification_status")
    if status == "verified_none":
        raise AssertionError("PHY-251 must not be verified_none after catalog reaudit")
    if status == "verified":
        ast = phy.get("prerequisites_ast") or {}
        assert ast.get("kind") != "TRUE" or phy.get("prerequisite_status") == "verified_none"
    assert phy["prerequisite_catalog_verification"]["coid"] == 13835


def test_verified_batch_spot_checks() -> None:
    catalog = json.loads((ROOT / "data" / "course_catalogs" / "bhcc.json").read_text())
    by_code = {c["code"]: c for c in catalog["courses"]}

    bme = by_code["BME 100"]
    assert bme["prerequisite_catalog_verification"]["coid"] == 13800
    assert bme["corequisites_ast"] == {"kind": "COURSE", "course_code": "MAT 282"}
    assert bme["prerequisites_ast"]["kind"] == "AND"

    chm = by_code["CHM 121"]
    assert chm["prerequisites_ast"]["kind"] == "OR"
    assert chm["prerequisite_catalog_verification"]["coid"] == 13802

    enr = by_code["ENR 267"]
    assert enr["prerequisites_ast"] == {
        "kind": "COURSE",
        "course_code": "ENR 260",
        "min_grade": "C",
    }
    assert enr["corequisites_ast"] == {"kind": "COURSE", "course_code": "MAT 285"}

    eco = by_code["ECO 220"]
    assert eco["prerequisites_ast"]["kind"] == "OR"
    assert len(eco["prerequisites_ast"]["children"]) == 8

    kor = by_code["KOR 101"]
    assert kor["prerequisite_status"] == "verified_none"
    assert kor["prerequisites_ast"] == {"kind": "TRUE"}

    phy252 = by_code["PHY 252"]
    assert phy252["prerequisite_status"] == "verified"
    assert phy252["prerequisite_catalog_verification"]["coid"] == 13836
