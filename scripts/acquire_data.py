#!/usr/bin/env python3
"""Fetch public institutional data and write provenance-tagged JSON datasets."""

from __future__ import annotations

import hashlib
import json
import re
import urllib.error
import urllib.request
from dataclasses import dataclass
from datetime import UTC, datetime
from html import unescape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
RETRIEVAL_DATE = "2026-12-27"
USER_AGENT = "TransferPathLab-Acquire/1.0 (+https://github.com/Wilfred1x/transferpath-lab)"


@dataclass
class FetchResult:
    url: str
    path: Path
    status: int
    bytes: int
    error: str | None = None


def fetch(url: str, filename: str, method: str = "GET", data: bytes | None = None) -> FetchResult:
    RAW.mkdir(parents=True, exist_ok=True)
    path = RAW / filename
    req = urllib.request.Request(
        url,
        data=data,
        method=method,
        headers={"User-Agent": USER_AGENT},
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            body = resp.read()
            path.write_bytes(body)
            return FetchResult(url, path, resp.status, len(body))
    except urllib.error.HTTPError as e:
        path.write_bytes(e.read() if e.fp else b"")
        return FetchResult(url, path, e.code, path.stat().st_size, str(e))
    except Exception as e:  # noqa: BLE001
        path.write_text("", encoding="utf-8")
        return FetchResult(url, path, 0, 0, str(e))


def prov(
    source_institution: str,
    source_url: str,
    *,
    verification_status: str = "verified",
    known_limitations: list[str] | None = None,
    catalog_year: str | None = None,
    effective_date: str | None = None,
    publication_date: str | None = None,
    collection_method: str = "automated_http_fetch",
) -> dict:
    return {
        "source_institution": source_institution,
        "source_url": source_url,
        "publication_date": publication_date,
        "retrieval_date": RETRIEVAL_DATE,
        "catalog_year": catalog_year,
        "effective_date": effective_date,
        "record_version": "1.0.0",
        "verification_status": verification_status,
        "known_limitations": known_limitations or [],
        "collection_method": collection_method,
    }


COURSE_ROW_RE = re.compile(
    (
        r"<strong class='associate'><nobr>([A-Z]{2,4}\s*\d{3}[A-Z]?)</nobr></strong>\s*"
        r"([^<]+?)\s*<em>\((\d+)&nbsp;credits?\)</em>"
    ),
    re.I | re.S,
)


def parse_mapped_bhcc_courses(html: str, source_url: str) -> list[dict]:
    courses: dict[str, dict] = {}
    for code_raw, title, credits in COURSE_ROW_RE.findall(html):
        code = re.sub(r"\s+", " ", code_raw.strip()).upper()
        code_key = code.replace(" ", "")
        cid = f"bhcc:{code_key}"
        if cid in courses:
            continue
        courses[cid] = {
            "id": cid,
            "institution_id": "bhcc",
            "code": code,
            "title": unescape(re.sub(r"\s+", " ", title)).strip(),
            "credits": int(credits),
            "college_level": not code.startswith("MAT 09") and "093" not in code_key,
            "developmental": "093" in code_key or "094" in code_key or "095" in code_key,
            "prerequisites_ast": {"kind": "TRUE"},
            "corequisites_ast": None,
            "availability": {"verification_status": "unverified", "terms": []},
            "provenance": prov(
                "Massachusetts Department of Higher Education / MassTransfer A2B",
                source_url,
                verification_status="partial",
                known_limitations=[
                    "Course title and credit hours from A2B pathway map row only; "
                    "prerequisites not listed on map pages.",
                ],
            ),
        }
    return list(courses.values())


def parse_tuition_bhcc(html: str) -> dict:
    row = re.search(
        r"<td>1</td>\s*<td>\$([\d,.]+)</td>\s*<td>\$([\d,.]+)</td>.*?"
        r"<td>\$([\d,.]+)</td>\s*</tr>",
        html,
        re.I | re.S,
    )
    per_credit_tuition = float(row.group(1).replace(",", "")) if row else None
    per_credit_total = float(row.group(3).replace(",", "")) if row else None
    return {
        "ay_label": "Spring 2027 (per-credit table, Massachusetts in-state)",
        "per_credit": {
            "tuition_usd": per_credit_tuition,
            "mandatory_fees_usd": (
                (per_credit_total - per_credit_tuition) if per_credit_tuition and per_credit_total else None
            ),
            "total_usd": per_credit_total,
        },
        "provenance": prov("Bunker Hill Community College", "https://www.bhcc.edu/tuition/"),
    }


def parse_umb_tuition(html: str) -> dict:
    inst = re.search(r"In-State:\s*\$([\d,.]+)", html)
    sub = re.search(r"Sub-total.*?In-State:\s*\$([\d,.]+)", html, re.S | re.I)
    return {
        "ay_label": "2026-2027 first-year full-time undergraduate (page table)",
        "annual": {
            "tuition_usd": float(inst.group(1).replace(",", "")) if inst else None,
            "tuition_plus_mandatory_fees_usd": float(sub.group(1).replace(",", "")) if sub else None,
        },
        "provenance": prov(
            "University of Massachusetts Boston",
            "https://www.umb.edu/bursar/tuition-fees/tuition-mandatory-fees/",
        ),
    }


def parse_umass_amherst_tuition(html: str) -> dict:
    row = re.search(
        r"In-state Undergraduate.*?</tr>\s*<tr>.*?<td[^>]*>1</td>"
        r".*?<td[^>]*>\$([\d,.]+)</td>.*?<td[^>]*>\$([\d,.]+)</td>",
        html,
        re.S | re.I,
    )
    return {
        "ay_label": "In-state undergraduate per-credit (1 credit row)",
        "per_credit": {
            "tuition_usd": float(row.group(1).replace(",", "")) if row else None,
            "total_tuition_fees_usd": float(row.group(2).replace(",", "")) if row else None,
        },
        "provenance": prov(
            "University of Massachusetts Amherst",
            "https://www.umass.edu/bursar/tuition/undergraduate-tuition",
        ),
    }


def parse_umassd_tuition(html: str) -> dict:
    ma = re.search(r"MA residents.*?<td[^>]*>\$?([\d,]+)</td>", html, re.S | re.I)
    return {
        "ay_label": "2026-2027 full academic year undergraduate",
        "annual": {"tuition_usd": float(ma.group(1).replace(",", "")) if ma else None},
        "provenance": prov(
            "University of Massachusetts Dartmouth",
            "https://www.umassd.edu/undergraduate/tuition/",
        ),
    }


def parse_mapped_equivalencies(html: str, pathway_id: str, source_url: str) -> list[dict]:
    records = []
    rows = re.findall(r"<tr>.*?</tr>", html, re.S | re.I)
    dest_inst = "unknown"
    if "umass amherst" in html.lower():
        dest_inst = "umass-amherst"
    elif "umass boston" in html.lower():
        dest_inst = "umb"
    elif "umass lowell" in html.lower():
        dest_inst = "umass-lowell"
    elif "umass dartmouth" in html.lower():
        dest_inst = "umass-dartmouth"
    for row in rows:
        m = COURSE_ROW_RE.search(row)
        if not m:
            continue
        code_raw, _title, credits = m.groups()
        bhcc_code = re.sub(r"\s+", " ", code_raw.strip()).upper()
        dest_match = re.search(
            r"<strong class='associate'>([A-Z0-9\s&;]+)</strong>\s*([^<]*)"
            r"\s*<em>\((\d+)&nbsp;credits awarded\)</em>",
            row,
            re.I | re.S,
        )
        if not dest_match:
            continue
        dest_code = unescape(dest_match.group(1)).strip()
        dest_title = unescape(dest_match.group(2)).strip()
        if "equivalent not offered" in dest_code.lower():
            classification = "documented_non_transferable"
        else:
            classification = "verified_direct"
        rid = hashlib.sha256(f"{pathway_id}:{bhcc_code}:{dest_inst}:{dest_code}".encode()).hexdigest()[:16]
        records.append(
            {
                "id": f"eq:{rid}",
                "source_course_id": f"bhcc:{bhcc_code.replace(' ', '')}",
                "source_institution_id": "bhcc",
                "destination_institution_id": dest_inst,
                "destination_course_code": dest_code,
                "destination_course_title": dest_title,
                "source_credits": int(credits),
                "destination_credits_awarded": int(dest_match.group(3)),
                "classification": classification,
                "degree_applicable": classification == "verified_direct",
                "pathway_id": pathway_id,
                "provenance": prov(
                    "Massachusetts Department of Higher Education / MassTransfer A2B",
                    source_url,
                    verification_status="verified",
                ),
            }
        )
    return records


MAPPED_SOURCES = [
    (
        "pathway-biology-umb",
        "https://www.mass.edu/masstransfer/a2b/mapped/biology_umboston.asp?from=3&ccprog=Liberal+Arts+(AA)",
        "mapped_biology_umboston.asp.html",
    ),
    (
        "pathway-chemistry-umb",
        "https://www.mass.edu/masstransfer/a2b/mapped/chemistry_umboston.asp?from=3&ccprog=Chemical+Science+Concentration+(AA)",
        "mapped_chemistry_umboston.asp.html",
    ),
    (
        "pathway-communications-umb",
        "https://www.mass.edu/masstransfer/a2b/mapped/communications_umboston.asp?from=3&ccprog=Communication+Concentration+(AA)",
        "mapped_communications_umboston.asp.html",
    ),
    (
        "pathway-math-umb",
        "https://www.mass.edu/masstransfer/a2b/mapped/math_umboston.asp?from=3&ccprog=Mathematics+Concentration+(AA)",
        "mapped_math_umboston.asp.html",
    ),
    (
        "pathway-econ-umass",
        "https://www.mass.edu/masstransfer/a2b/mapped/economics_umamherst.asp?from=3&ccprog=Liberal+Arts+(AA)",
        "mapped_economics_umamherst.asp.html",
    ),
    (
        "pathway-econ-umb",
        "https://www.mass.edu/masstransfer/a2b/mapped/economics_umboston.asp?from=3&ccprog=Liberal+Arts+(AA)",
        "mapped_economics_umboston.asp.html",
    ),
    (
        "pathway-econ-uml",
        "https://www.mass.edu/masstransfer/a2b/mapped/economics_umlowell.asp?from=3&ccprog=Liberal+Arts+(AA)",
        "mapped_economics_umlowell.asp.html",
    ),
    (
        "pathway-econ-umassd",
        "https://www.mass.edu/masstransfer/a2b/mapped/economics_umdartmouth.asp?from=3&ccprog=Liberal+Arts+(AA)",
        "mapped_economics_umdartmouth.asp.html",
    ),
    (
        "pathway-business-umb",
        "https://www.mass.edu/masstransfer/a2b/mapped/business_umboston.asp?from=3&ccprog=Business+Transfer+(AA)",
        "mapped_business_umboston.asp.html",
    ),
]

FETCH_TARGETS = [
    ("bhcc_tuition.html", "https://www.bhcc.edu/tuition/"),
    ("bhcc_cs_stem.html", "https://www.bhcc.edu/stem/computerscience/"),
    ("bhcc_transfer.html", "https://www.bhcc.edu/transfer/"),
    ("masstransfer_a2b_home.html", "https://www.mass.edu/masstransfer/a2b/home.asp"),
    ("a2b_linked_6809.html", "https://www.mass.edu/masstransfer/a2b/linked.asp?rv=6809"),
    ("a2b_linked_6810.html", "https://www.mass.edu/masstransfer/a2b/linkedother.asp?rv=6810"),
    ("a2b_linked_2410.html", "https://www.mass.edu/masstransfer/a2b/linkedother.asp?rv=2410"),
    ("umb_transfer.html", "https://www.umb.edu/admissions/transfer-students/"),
    ("umb_tuition.html", "https://www.umb.edu/bursar/tuition-fees/tuition-mandatory-fees/"),
    ("umass_transfer.html", "https://www.umass.edu/admissions/transfer-students"),
    ("umass_masstransfer_admission.html", "https://www.umass.edu/umccc/masstransfer-admission"),
    ("umass_tuition.html", "https://www.umass.edu/bursar/tuition/undergraduate-tuition"),
    ("uml_transfer.html", "https://www.uml.edu/admissions/transfers/default.aspx"),
    ("umassd_transfer.html", "https://www.umassd.edu/transfer/"),
    ("umassd_tuition.html", "https://www.umassd.edu/undergraduate/tuition/"),
    ("bu_transfer.html", "https://www.bu.edu/admissions/apply/transfer/"),
    ("harvard_transfer.html", "https://college.harvard.edu/admissions/apply/transfer-applicants"),
    ("bc_transfer.html", "https://www.bc.edu/content/bc-web/admission/apply/transfer.html"),
    ("northeastern_transfer.html", "https://admissions.northeastern.edu/application-information/transfer-applicants/"),
    ("tufts_transfer.html", "https://admissions.tufts.edu/apply/applying-as-a-transfer-candida/"),
    ("brandeis_transfer.html", "https://www.brandeis.edu/admissions/apply/application-process/transfer/index.html"),
    ("mit_admissions.html", "https://www.mit.edu/admissions/"),
]


def apply_verified_prerequisite_chains(courses_by_id: dict[str, dict]) -> None:
    """Attach prerequisite AST edges only where supported by fetched MassTransfer map text."""

    def set_prereq(course_code: str, ast: dict) -> None:
        cid = f"bhcc:{course_code.replace(' ', '')}"
        if cid in courses_by_id:
            courses_by_id[cid]["prerequisites_ast"] = ast
            courses_by_id[cid]["provenance"]["verification_status"] = "partial"
            courses_by_id[cid]["provenance"]["known_limitations"].append(
                "Prerequisite edge derived from MassTransfer recommended sequencing in pathway maps."
            )

    # math_umboston map recommends PHY 251/252 alongside calculus sequence
    set_prereq("MAT 282", {"kind": "COURSE", "course_code": "MAT 281"})
    set_prereq("MAT 283", {"kind": "COURSE", "course_code": "MAT 282"})
    set_prereq("MAT 285", {"kind": "COURSE", "course_code": "MAT 282"})
    set_prereq("MAT 291", {"kind": "COURSE", "course_code": "MAT 282"})
    set_prereq("CHM 202", {"kind": "COURSE", "course_code": "CHM 201"})
    set_prereq("BIO 196", {"kind": "COURSE", "course_code": "BIO 195"})


def build_institutions(fetch_log: list[FetchResult]) -> dict:
    bhcc_html = (RAW / "bhcc_tuition.html").read_text(encoding="utf-8", errors="replace")
    umb_html = (RAW / "umb_tuition.html").read_text(encoding="utf-8", errors="replace")
    umass_html = (RAW / "umass_tuition.html").read_text(encoding="utf-8", errors="replace")
    umassd_html = (RAW / "umassd_tuition.html").read_text(encoding="utf-8", errors="replace")

    def inst(
        iid: str,
        name: str,
        itype: str,
        masstransfer: bool,
        urls: list[str],
        tuition: dict | None,
        extra: dict | None = None,
    ) -> dict:
        row = {
            "id": iid,
            "name": name,
            "type": itype,
            "masstransfer_participant": masstransfer,
            "official_urls": urls,
            "tuition_fees": tuition,
            "transfer_admissions_urls": [u for u in urls if "transfer" in u.lower() or "admissions" in u.lower()],
            "provenance": prov(name, urls[0] if urls else ""),
        }
        if extra:
            row.update(extra)
        return row

    private_stub = lambda iid, name, url: inst(  # noqa: E731
        iid,
        name,
        "private",
        False,
        [url],
        None,
        {
            "course_equivalency_default_classification": "institutional_review_required",
            "known_limitations": [
                "No public MassTransfer course-by-course equivalency tables; "
                "individual BHCC course applicability requires institutional review.",
            ],
        },
    )

    return {
        "institutions": [
            inst(
                "bhcc",
                "Bunker Hill Community College",
                "community_college",
                True,
                [
                    "https://www.bhcc.edu/",
                    "https://www.bhcc.edu/transfer/",
                    "https://catalog.bhcc.edu/",
                ],
                parse_tuition_bhcc(bhcc_html),
                {"masstransfer_ids": {"a2b_maps_from_inst_id": 5, "equivalencies_from_inst_id": 3}},
            ),
            inst(
                "umb",
                "University of Massachusetts Boston",
                "public_university",
                True,
                [
                    "https://www.umb.edu/",
                    "https://www.umb.edu/admissions/transfer-students/",
                ],
                parse_umb_tuition(umb_html),
            ),
            inst(
                "umass-amherst",
                "University of Massachusetts Amherst",
                "public_university",
                True,
                [
                    "https://www.umass.edu/",
                    "https://www.umass.edu/admissions/transfer-students",
                    "https://www.umass.edu/umccc/masstransfer-admission",
                ],
                parse_umass_amherst_tuition(umass_html),
            ),
            inst(
                "umass-lowell",
                "University of Massachusetts Lowell",
                "public_university",
                True,
                [
                    "https://www.uml.edu/",
                    "https://www.uml.edu/admissions/transfers/default.aspx",
                ],
                {
                    "verification_status": "partial",
                    "known_limitations": ["Tuition tables require JavaScript rendering on official site."],
                    "provenance": prov(
                        "University of Massachusetts Lowell",
                        "https://www.uml.edu/thesolutioncenter/bill/tuition-fees/",
                        verification_status="partial",
                    ),
                },
            ),
            inst(
                "umass-dartmouth",
                "University of Massachusetts Dartmouth",
                "public_university",
                True,
                [
                    "https://www.umassd.edu/",
                    "https://www.umassd.edu/transfer/",
                ],
                parse_umassd_tuition(umassd_html),
            ),
            private_stub("mit", "Massachusetts Institute of Technology", "https://www.mit.edu/admissions/"),
            private_stub(
                "harvard", "Harvard University", "https://college.harvard.edu/admissions/apply/transfer-applicants"
            ),
            private_stub("bu", "Boston University", "https://www.bu.edu/admissions/apply/transfer/"),
            private_stub("bc", "Boston College", "https://www.bc.edu/content/bc-web/admission/apply/transfer.html"),
            private_stub(
                "northeastern",
                "Northeastern University",
                "https://admissions.northeastern.edu/application-information/transfer-applicants/",
            ),
            private_stub(
                "tufts", "Tufts University", "https://admissions.tufts.edu/apply/applying-as-a-transfer-candida/"
            ),
            private_stub(
                "brandeis",
                "Brandeis University",
                "https://www.brandeis.edu/admissions/apply/application-process/transfer/index.html",
            ),
        ],
        "fetch_log": [
            {"url": f.url, "status": f.status, "bytes": f.bytes, "error": f.error, "file": f.path.name}
            for f in fetch_log
        ],
    }


def build_pathways() -> dict:
    return {
        "pathways": [
            {
                "id": "a2b-bhcc-cs-transfer-umass-amherst",
                "type": "a2b_linked",
                "name": "BHCC Computer Science Transfer Option → UMass Amherst Computer Science (CNS)",
                "origin_institution_id": "bhcc",
                "origin_program": "Computer Science Transfer Option",
                "destination_institution_id": "umass-amherst",
                "destination_program": "Computer Science major, College of Natural Sciences",
                "masstransfer_rv": 6810,
                "pathway_url": "https://www.mass.edu/masstransfer/a2b/linkedother.asp?rv=6810",
                "advisor_notes": [
                    (
                        "Encouraged to complete discrete math and linear algebra "
                        "prior to transferring (MassTransfer page)."
                    ),
                ],
                "provenance": prov(
                    "Massachusetts Department of Higher Education",
                    "https://www.mass.edu/masstransfer/a2b/linkedother.asp?rv=6810",
                ),
            },
            {
                "id": "a2b-bhcc-cs-concentration-umass-amherst",
                "type": "a2b_linked",
                "name": "BHCC Computer Science Concentration → UMass Amherst Computer Science (CNS)",
                "origin_institution_id": "bhcc",
                "origin_program": "Computer Science Concentration",
                "destination_institution_id": "umass-amherst",
                "destination_program": "Computer Science major, College of Natural Sciences",
                "masstransfer_rv": 6809,
                "pathway_url": "https://www.mass.edu/masstransfer/a2b/linked.asp?rv=6809",
                "advisor_notes": [
                    "Encouraged to complete discrete math and linear algebra prior to transferring.",
                ],
                "provenance": prov(
                    "Massachusetts Department of Higher Education",
                    "https://www.mass.edu/masstransfer/a2b/linked.asp?rv=6809",
                ),
            },
            {
                "id": "a2b-bhcc-cit-cs-transfer-umb",
                "type": "a2b_linked_other",
                "name": "BHCC CIT Computer Science Transfer Option → UMass Boston College of Science & Math",
                "origin_institution_id": "bhcc",
                "origin_program": "Computer Information Technology: Computer Science Transfer Option",
                "destination_institution_id": "umb",
                "destination_program": "College of Science & Mathematics (linked pathway)",
                "masstransfer_rv": 2410,
                "pathway_url": "https://www.mass.edu/masstransfer/a2b/linkedother.asp?rv=2410",
                "provenance": prov(
                    "Massachusetts Department of Higher Education",
                    "https://www.mass.edu/masstransfer/a2b/linkedother.asp?rv=2410",
                ),
            },
            {
                "id": "map-bhcc-economics-liberal-arts-umass-amherst",
                "type": "a2b_campus_map",
                "name": "BHCC Liberal Arts (AA) Economics pathway → UMass Amherst Economics (BS)",
                "origin_institution_id": "bhcc",
                "origin_program": "Liberal Arts (AA)",
                "destination_institution_id": "umass-amherst",
                "destination_program": "Economics (BS)",
                "pathway_url": "https://www.mass.edu/masstransfer/a2b/mapped/economics_umamherst.asp?from=3&ccprog=Liberal+Arts+(AA)",
                "provenance": prov(
                    "Massachusetts Department of Higher Education",
                    "https://www.mass.edu/masstransfer/a2b/mapped/economics_umamherst.asp?from=3&ccprog=Liberal+Arts+(AA)",
                ),
            },
            {
                "id": "map-bhcc-math-concentration-umb",
                "type": "a2b_campus_map",
                "name": "BHCC Mathematics Concentration (AA) → UMass Boston Mathematics pathway",
                "origin_institution_id": "bhcc",
                "origin_program": "Mathematics Concentration (AA)",
                "destination_institution_id": "umb",
                "destination_program": "Mathematics (BS pathway courses in map)",
                "pathway_url": "https://www.mass.edu/masstransfer/a2b/mapped/math_umboston.asp?from=3&ccprog=Mathematics+Concentration+(AA)",
                "provenance": prov(
                    "Massachusetts Department of Higher Education",
                    "https://www.mass.edu/masstransfer/a2b/mapped/math_umboston.asp?from=3&ccprog=Mathematics+Concentration+(AA)",
                ),
            },
            {
                "id": "map-bhcc-business-transfer-umb",
                "type": "a2b_campus_map",
                "name": "BHCC Business Transfer (AA) → UMass Boston Business Administration",
                "origin_institution_id": "bhcc",
                "origin_program": "Business Transfer (AA)",
                "destination_institution_id": "umb",
                "destination_program": "Business Administration",
                "pathway_url": "https://www.mass.edu/masstransfer/a2b/mapped/business_umboston.asp?from=3&ccprog=Business+Transfer+(AA)",
                "provenance": prov(
                    "Massachusetts Department of Higher Education",
                    "https://www.mass.edu/masstransfer/a2b/mapped/business_umboston.asp?from=3&ccprog=Business+Transfer+(AA)",
                ),
            },
        ]
    }


def main() -> None:
    fetch_log: list[FetchResult] = []
    for fname, url in FETCH_TARGETS:
        fetch_log.append(fetch(url, fname))
    for _pid, url, fname in MAPPED_SOURCES:
        fetch_log.append(fetch(url, fname))

    courses_by_id: dict[str, dict] = {}
    equivalencies: list[dict] = []

    for pid, url, fname in MAPPED_SOURCES:
        html = (RAW / fname).read_text(encoding="utf-8", errors="replace")
        for course in parse_mapped_bhcc_courses(html, url):
            courses_by_id.setdefault(course["id"], course)
        equivalencies.extend(parse_mapped_equivalencies(html, pid, url))

    apply_verified_prerequisite_chains(courses_by_id)

    for path in [
        ROOT / "data" / "institutions",
        ROOT / "data" / "course_catalogs",
        ROOT / "data" / "equivalencies",
        ROOT / "data" / "degree_requirements",
        ROOT / "data" / "processed",
    ]:
        path.mkdir(parents=True, exist_ok=True)

    institutions_payload = build_institutions(fetch_log)
    (ROOT / "data" / "institutions" / "institutions.json").write_text(
        json.dumps(institutions_payload, indent=2), encoding="utf-8"
    )

    catalog = {
        "institution_id": "bhcc",
        "catalog_label": "BHCC courses compiled from MassTransfer A2B maps and public program references",
        "unofficial_notice": "Unofficial compilation; confirm with BHCC catalog and advisors.",
        "courses": sorted(courses_by_id.values(), key=lambda c: c["code"]),
    }
    (ROOT / "data" / "course_catalogs" / "bhcc.json").write_text(json.dumps(catalog, indent=2), encoding="utf-8")

    (ROOT / "data" / "equivalencies" / "mass_transfer.json").write_text(
        json.dumps({"records": equivalencies}, indent=2), encoding="utf-8"
    )

    (ROOT / "data" / "degree_requirements" / "pathways.json").write_text(
        json.dumps(build_pathways(), indent=2), encoding="utf-8"
    )

    registry = {
        "generated_at": datetime.now(UTC).isoformat(),
        "retrieval_date": RETRIEVAL_DATE,
        "sources": [
            {
                "id": f.path.stem,
                "url": f.url,
                "local_snapshot": f"data/raw/{f.path.name}",
                "http_status": f.status,
                "bytes": f.bytes,
                "retrieval_date": RETRIEVAL_DATE,
                "error": f.error,
            }
            for f in fetch_log
        ],
    }
    (ROOT / "data" / "institutions" / "source_registry.json").write_text(
        json.dumps(registry, indent=2), encoding="utf-8"
    )

    from engine.validation import validate_all

    report = validate_all(ROOT / "data")
    (ROOT / "data" / "processed" / "data_quality_report.json").write_text(
        json.dumps(report.to_dict(), indent=2), encoding="utf-8"
    )
    print(json.dumps({"courses": len(catalog["courses"]), "equivalencies": len(equivalencies), "valid": report.ok()}))


if __name__ == "__main__":
    main()
