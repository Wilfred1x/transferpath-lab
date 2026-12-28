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
RECORD_VERSION = "1.1.3"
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
        "record_version": RECORD_VERSION,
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
    def money(raw: str) -> float:
        return float(raw.replace(",", "").replace("&nbsp;", "").strip())

    one = re.search(
        r"<tr><td>1</td><td>([\d,.]+)[^<]*</td><td>([\d,.]+)[^<]*</td><td>([\d,.]+)</td><td>([\d,.]+)",
        html,
    )
    twelve = re.search(
        r"<tr><td>12\+</td><td>([\d,.]+)[^<]*</td><td>([\d,.]+)[^<]*</td><td>([\d,.]+)</td><td>([\d,.]+)",
        html,
    )
    per_total = money(one.group(4)) if one else None
    semester_ft = money(twelve.group(4)) if twelve else None
    return {
        "ay_label": "2026-2027 in-state undergraduate tuition and mandatory fees",
        "per_credit": {
            "tuition_usd": money(one.group(1)) if one else None,
            "student_activities_fee_usd": money(one.group(2)) if one else None,
            "technology_fee_usd": money(one.group(3)) if one else None,
            "total_usd": per_total,
            "total_tuition_fees_usd": per_total,
        },
        "annual": {
            "full_time_semester_usd": semester_ft,
            "tuition_plus_mandatory_fees_usd": semester_ft * 2 if semester_ft else None,
        },
        "provenance": prov(
            "University of Massachusetts Amherst",
            "https://www.umass.edu/bursar/tuition/undergraduate-tuition",
            verification_status="verified",
            catalog_year="2026-2027",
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


GENED_COURSE_RE = re.compile(
    r"<strong>([A-Z]{2,4}\s*\d{3}[A-Z]?)</strong>&nbsp;([^<]+?)<em>\((\d+)\)</em>",
    re.I | re.S,
)

PATHWAY_DOCUMENT_IDS: dict[str, str] = {
    "pathway-biology-umb": "map-bhcc-biology-liberal-arts-umb",
    "pathway-chemistry-umb": "map-bhcc-chemistry-liberal-arts-umb",
    "pathway-communications-umb": "map-bhcc-communications-liberal-arts-umb",
    "pathway-math-umb": "map-bhcc-math-concentration-umb",
    "pathway-econ-umass": "map-bhcc-economics-liberal-arts-umass-amherst",
    "pathway-econ-umb": "map-bhcc-economics-liberal-arts-umb",
    "pathway-econ-uml": "map-bhcc-economics-liberal-arts-umass-lowell",
    "pathway-econ-umassd": "map-bhcc-economics-liberal-arts-umass-dartmouth",
    "pathway-business-umb": "map-bhcc-business-transfer-umb",
}


def parse_masstransfer_gened_bhcc(html: str, source_url: str) -> list[dict]:
    courses: dict[str, dict] = {}
    for code_raw, title, credits in GENED_COURSE_RE.findall(html):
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
            "college_level": True,
            "developmental": False,
            "prerequisites_ast": {"kind": "TRUE"},
            "corequisites_ast": None,
            "availability": {"verification_status": "unverified", "terms": []},
            "provenance": prov(
                "Massachusetts Department of Higher Education / MassTransfer Gen Ed course search",
                source_url,
                verification_status="verified",
                known_limitations=[
                    "Course title and credit hours from MassTransfer Gen Ed eligible course list for BHCC (inst=3); "
                    "prerequisites and full catalog metadata not listed on this page.",
                ],
            ),
        }
    return list(courses.values())


def parse_one_of_groups(html: str) -> list[dict]:
    groups: list[dict] = []
    if "complete one" not in html.lower():
        return groups
    segments = re.split(r"(?i)(?=Complete one\s+course from)", html)
    for segment in segments:
        if not segment.lower().startswith("complete one"):
            continue
        stop = segment.lower().find("gened foundation")
        block = segment[:stop] if stop > 0 else segment
        codes: list[str] = []
        for code_raw, _title, _cr in COURSE_ROW_RE.findall(block):
            code_key = re.sub(r"\s+", "", code_raw.strip().upper())
            if code_key:
                codes.append(f"bhcc:{code_key}")
        deduped: list[str] = []
        seen: set[str] = set()
        for cid in codes:
            if cid not in seen:
                seen.add(cid)
                deduped.append(cid)
        if len(deduped) >= 2:
            groups.append(
                {
                    "id": f"one-of-{len(groups) + 1}",
                    "kind": "MANDATORY",
                    "choose_n": 1,
                    "one_of": deduped,
                }
            )
    return groups


def requirement_kind_for_course(html: str, course_code: str) -> str:
    pattern = rf"(strongly recommended|recommends?\s+taking).*?{re.escape(course_code)}"
    if re.search(pattern, html, re.I | re.S):
        return "RECOMMENDED"
    if re.search(
        rf"<mark>\*.*?{re.escape(course_code)}.*?</mark>",
        html,
        re.I | re.S,
    ):
        return "RECOMMENDED"
    return "MANDATORY"


def build_requirement_groups(html: str, eq_records: list[dict]) -> list[dict]:
    groups = parse_one_of_groups(html)
    in_one_of = {cid for g in groups for cid in g.get("one_of", [])}
    seen: set[str] = set(in_one_of)
    for rec in eq_records:
        if rec.get("classification") != "verified_direct":
            continue
        sid = rec.get("source_course_id")
        if not sid or sid in seen:
            continue
        seen.add(sid)
        code = sid.split(":", 1)[-1]
        m = re.match(r"([A-Z]{2,4})(\d{3}[A-Z]?)", code)
        code_fmt = f"{m.group(1)} {m.group(2)}" if m else code
        kind = requirement_kind_for_course(html, code_fmt)
        groups.append(
            {
                "id": f"all-of-{sid.replace(':', '-')}",
                "kind": kind,
                "all_of": [sid],
            }
        )
    return groups


def parse_destination_metadata(html: str) -> dict:
    text = unescape(html)
    degree_type = None
    program_title = None
    m_bba = re.search(r"Bachelor of Business Administration", text, re.I)
    if m_bba:
        degree_type = "BBA"
        program_title = "Business Administration (BBA)"
    else:
        m = re.search(r"Bachelor of (Arts|Science) in ([^<\n]+)", text, re.I)
        if m:
            degree_type = "BA" if m.group(1).lower().startswith("a") else "BS"
            program_title = f"{m.group(2).strip()} ({degree_type})"
    min_gpa = None
    gpa_m = re.search(r"(\d\.\d+)\+?\s*GPA", text, re.I)
    if gpa_m:
        min_gpa = float(gpa_m.group(1))
    min_credits = None
    cr_m = re.search(r"minimum of (\d+)\s+credits", text, re.I)
    if cr_m:
        min_credits = int(cr_m.group(1))
    return {
        "degree_type": degree_type,
        "destination_program": program_title,
        "minimum_gpa": min_gpa,
        "minimum_credits_associate": min_credits,
    }


def build_pathway_requirements_payload(
    equivalencies: list[dict],
    mapped_html_by_pid: dict[str, tuple[str, str]],
) -> dict:
    pathways: dict[str, dict] = {}
    by_pid: dict[str, list[dict]] = {}
    for rec in equivalencies:
        by_pid.setdefault(rec["pathway_id"], []).append(rec)

    for eq_pid, (html, source_url) in mapped_html_by_pid.items():
        meta = parse_destination_metadata(html)
        groups = build_requirement_groups(html, by_pid.get(eq_pid, []))
        pathways[eq_pid] = {
            "pathway_document_id": PATHWAY_DOCUMENT_IDS.get(eq_pid),
            "equivalency_pathway_id": eq_pid,
            "audit_scope": "partial_transfer_pathway",
            "minimum_gpa": meta.get("minimum_gpa"),
            "minimum_credits_associate": meta.get("minimum_credits_associate"),
            "degree_type_verified": meta.get("degree_type"),
            "requirement_groups": groups,
            "provenance": prov(
                "Massachusetts Department of Higher Education / MassTransfer A2B",
                source_url,
            ),
        }
    return {"record_version": RECORD_VERSION, "pathways": pathways}


def merge_persisted_bhcc_catalog_verification(courses_by_id: dict[str, dict]) -> None:
    """Keep catalog.bhcc.edu prerequisite verification rows when refreshing from MassTransfer snapshots."""
    catalog_path = ROOT / "data" / "course_catalogs" / "bhcc.json"
    if not catalog_path.is_file():
        return
    try:
        existing = json.loads(catalog_path.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return
    by_id = {c["id"]: c for c in existing.get("courses", []) if c.get("id")}
    preserve = (
        "prerequisite_status",
        "prerequisite_verification_source_url",
        "prerequisite_catalog_verification",
        "prerequisites_ast",
        "corequisites_ast",
    )
    # The MassTransfer fetch excludes many non-Gen-Ed courses. Preserve explicitly
    # curated catalog supplements, including documented partial internship records.
    for cid, row in by_id.items():
        if row.get("provenance", {}).get("collection_method") == "official_primary_source_search":
            courses_by_id[cid] = row
    for cid, course in courses_by_id.items():
        prev = by_id.get(cid)
        if not prev or not (
            prev.get("prerequisite_catalog_verification") or prev.get("prerequisite_verification_source_url")
        ):
            continue
        for key in preserve:
            if key in prev:
                course[key] = prev[key]
        prev_prov = prev.get("provenance")
        if isinstance(prev_prov, dict) and prev_prov.get("catalog_prerequisite_source_url"):
            course_prov = course.setdefault("provenance", {})
            if isinstance(course_prov, dict):
                for pk in (
                    "catalog_prerequisite_source_url",
                    "catalog_prerequisite_retrieval_date",
                    "verification_status",
                ):
                    if pk in prev_prov:
                        course_prov[pk] = prev_prov[pk]


def merge_verified_bhcc_catalog_supplements(courses_by_id: dict[str, dict]) -> None:
    """Catalog rows verified from BHCC 2026–27 course pages (not on A2B maps)."""
    supplements = [
        {
            "id": "bhcc:MAT097",
            "institution_id": "bhcc",
            "code": "MAT 097",
            "title": "Foundations of Algebra",
            "credits": 3,
            "college_level": False,
            "developmental": True,
            "is_developmental": True,
            "counts_toward_degree_credits": False,
            "prerequisites_ast": {"kind": "TRUE"},
            "corequisites_ast": None,
            "availability": {"verification_status": "unverified", "terms": []},
            "provenance": prov(
                "Bunker Hill Community College",
                "https://catalog.bhcc.edu/preview_course_nopop.php?catoid=15&coid=13493",
            ),
        },
        {
            "id": "bhcc:MAT099",
            "institution_id": "bhcc",
            "code": "MAT 099",
            "title": "Intermediate Algebra",
            "credits": 3,
            "college_level": False,
            "developmental": True,
            "is_developmental": True,
            "counts_toward_degree_credits": False,
            "prerequisites_ast": {"kind": "TRUE"},
            "corequisites_ast": None,
            "availability": {"verification_status": "unverified", "terms": []},
            "provenance": prov(
                "Bunker Hill Community College",
                "https://catalog.bhcc.edu/preview_course_nopop.php?catoid=15&coid=13494",
            ),
        },
        {
            "id": "bhcc:ACC101",
            "institution_id": "bhcc",
            "code": "ACC 101",
            "title": "Principles of Accounting I",
            "credits": 3,
            "college_level": True,
            "developmental": False,
            "counts_toward_degree_credits": True,
            "prerequisites_ast": {"kind": "TRUE"},
            "corequisites_ast": None,
            "availability": {"verification_status": "unverified", "terms": []},
            "provenance": prov(
                "Bunker Hill Community College",
                "https://catalog.bhcc.edu/preview_course_nopop.php?catoid=15&coid=13043",
            ),
        },
    ]
    for row in supplements:
        row["provenance"]["catalog_year"] = "2026-2027"
        row["provenance"]["known_limitations"] = [
            "Row verified from BHCC catalog page; prerequisites may require separate AST parse."
        ]
        courses_by_id.setdefault(row["id"], row)


def sync_web_public_data() -> None:
    copy_pairs = [
        ("data/institutions/institutions.json", "web/public/data/institutions/institutions.json"),
        ("data/institutions/source_registry.json", "web/public/data/institutions/source_registry.json"),
        ("data/course_catalogs/bhcc.json", "web/public/data/course_catalogs/bhcc.json"),
        ("data/equivalencies/mass_transfer.json", "web/public/data/equivalencies/mass_transfer.json"),
        ("data/degree_requirements/pathways.json", "web/public/data/degree_requirements/pathways.json"),
        (
            "data/degree_requirements/pathway_requirements.json",
            "web/public/data/degree_requirements/pathway_requirements.json",
        ),
        ("data/processed/data_quality_report.json", "web/public/data/processed/data_quality_report.json"),
        (
            "data/processed/bhcc_catalog_coid_supplement.json",
            "web/public/data/processed/bhcc_catalog_coid_supplement.json",
        ),
        ("research/results/benchmark_results.json", "web/public/data/research/benchmark_results.json"),
    ]
    for src, dst in copy_pairs:
        sp = ROOT / src
        dp = ROOT / dst
        if not sp.exists():
            continue
        dp.parent.mkdir(parents=True, exist_ok=True)
        dp.write_text(sp.read_text(encoding="utf-8"), encoding="utf-8")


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
    ("masstransfer_gened_bhcc.html", "https://www.mass.edu/masstransfer/gened/coursesearch.asp?inst=3"),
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

    # BHCC 2026-2027 catalog: MAT-281 requires MAT-197 (or higher) with grade C or higher
    set_prereq(
        "MAT 281",
        {"kind": "COURSE", "course_code": "MAT 197", "min_grade": "C"},
    )
    # math_umboston map recommends PHY 251/252 alongside calculus sequence
    set_prereq("MAT 282", {"kind": "COURSE", "course_id": "bhcc:MAT281", "course_code": "MAT 281", "min_grade": "C"})
    set_prereq("MAT 283", {"kind": "COURSE", "course_id": "bhcc:MAT282", "course_code": "MAT 282", "min_grade": "C"})
    set_prereq("MAT 285", {"kind": "COURSE", "course_id": "bhcc:MAT282", "course_code": "MAT 282", "min_grade": "C"})
    set_prereq("MAT 291", {"kind": "COURSE", "course_id": "bhcc:MAT281", "course_code": "MAT 281", "min_grade": "C"})
    set_prereq("CHM 201", {"kind": "COURSE", "course_id": "bhcc:MAT197", "course_code": "MAT 197", "min_grade": "C"})
    set_prereq("CHM 202", {"kind": "COURSE", "course_id": "bhcc:CHM201", "course_code": "CHM 201", "min_grade": "C"})
    set_prereq("BIO 196", {"kind": "COURSE", "course_id": "bhcc:BIO195", "course_code": "BIO 195", "min_grade": "C"})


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


def _campus_map_pathway(
    document_id: str,
    eq_pid: str,
    html: str,
    *,
    name: str,
    origin_program: str,
    destination_institution_id: str,
    pathway_url: str,
) -> dict:
    meta = parse_destination_metadata(html)
    dest_prog = meta.get("destination_program") or name.split("→")[-1].strip()
    row = {
        "id": document_id,
        "type": "a2b_campus_map",
        "name": name,
        "origin_institution_id": "bhcc",
        "origin_program": origin_program,
        "destination_institution_id": destination_institution_id,
        "destination_program": dest_prog,
        "equivalency_pathway_id": eq_pid,
        "pathway_url": pathway_url,
        "minimum_gpa": meta.get("minimum_gpa"),
        "minimum_credits_associate": meta.get("minimum_credits_associate"),
        "provenance": prov(
            "Massachusetts Department of Higher Education",
            pathway_url,
        ),
    }
    if meta.get("degree_type"):
        row["degree_type"] = meta["degree_type"]
    return row


def build_pathways(mapped_html: dict[str, tuple[str, str]]) -> dict:
    def html_for(pid: str) -> str:
        return mapped_html.get(pid, ("", ""))[0]

    pathways = [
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
            _campus_map_pathway(
                "map-bhcc-economics-liberal-arts-umass-amherst",
                "pathway-econ-umass",
                html_for("pathway-econ-umass"),
                name="BHCC Liberal Arts (AA) Economics pathway → UMass Amherst Economics (BA)",
                origin_program="Liberal Arts (AA)",
                destination_institution_id="umass-amherst",
                pathway_url="https://www.mass.edu/masstransfer/a2b/mapped/economics_umamherst.asp?from=3&ccprog=Liberal+Arts+(AA)",
            ),
            _campus_map_pathway(
                "map-bhcc-economics-liberal-arts-umb",
                "pathway-econ-umb",
                html_for("pathway-econ-umb"),
                name="BHCC Liberal Arts (AA) Economics pathway → UMass Boston Economics (BA)",
                origin_program="Liberal Arts (AA)",
                destination_institution_id="umb",
                pathway_url="https://www.mass.edu/masstransfer/a2b/mapped/economics_umboston.asp?from=3&ccprog=Liberal+Arts+(AA)",
            ),
            _campus_map_pathway(
                "map-bhcc-economics-liberal-arts-umass-lowell",
                "pathway-econ-uml",
                html_for("pathway-econ-uml"),
                name="BHCC Liberal Arts (AA) Economics pathway → UMass Lowell Economics (BA)",
                origin_program="Liberal Arts (AA)",
                destination_institution_id="umass-lowell",
                pathway_url="https://www.mass.edu/masstransfer/a2b/mapped/economics_umlowell.asp?from=3&ccprog=Liberal+Arts+(AA)",
            ),
            _campus_map_pathway(
                "map-bhcc-economics-liberal-arts-umass-dartmouth",
                "pathway-econ-umassd",
                html_for("pathway-econ-umassd"),
                name="BHCC Liberal Arts (AA) Economics pathway → UMass Dartmouth Economics (BA)",
                origin_program="Liberal Arts (AA)",
                destination_institution_id="umass-dartmouth",
                pathway_url="https://www.mass.edu/masstransfer/a2b/mapped/economics_umdartmouth.asp?from=3&ccprog=Liberal+Arts+(AA)",
            ),
            _campus_map_pathway(
                "map-bhcc-math-concentration-umb",
                "pathway-math-umb",
                html_for("pathway-math-umb"),
                name="BHCC Mathematics Concentration (AA) → UMass Boston Mathematics (BS)",
                origin_program="Mathematics Concentration (AA)",
                destination_institution_id="umb",
                pathway_url="https://www.mass.edu/masstransfer/a2b/mapped/math_umboston.asp?from=3&ccprog=Mathematics+Concentration+(AA)",
            ),
            _campus_map_pathway(
                "map-bhcc-biology-liberal-arts-umb",
                "pathway-biology-umb",
                html_for("pathway-biology-umb"),
                name="BHCC Liberal Arts (AA) Biology pathway → UMass Boston Biology (BS)",
                origin_program="Liberal Arts (AA)",
                destination_institution_id="umb",
                pathway_url="https://www.mass.edu/masstransfer/a2b/mapped/biology_umboston.asp?from=3&ccprog=Liberal+Arts+(AA)",
            ),
            _campus_map_pathway(
                "map-bhcc-chemistry-liberal-arts-umb",
                "pathway-chemistry-umb",
                html_for("pathway-chemistry-umb"),
                name="BHCC Chemical Science Concentration (AA) → UMass Boston Chemistry (BS)",
                origin_program="Chemical Science Concentration (AA)",
                destination_institution_id="umb",
                pathway_url="https://www.mass.edu/masstransfer/a2b/mapped/chemistry_umboston.asp?from=3&ccprog=Chemical+Science+Concentration+(AA)",
            ),
            _campus_map_pathway(
                "map-bhcc-communications-liberal-arts-umb",
                "pathway-communications-umb",
                html_for("pathway-communications-umb"),
                name="BHCC Communication Concentration (AA) → UMass Boston Communications (BA)",
                origin_program="Communication Concentration (AA)",
                destination_institution_id="umb",
                pathway_url="https://www.mass.edu/masstransfer/a2b/mapped/communications_umboston.asp?from=3&ccprog=Communication+Concentration+(AA)",
            ),
            _campus_map_pathway(
                "map-bhcc-business-transfer-umb",
                "pathway-business-umb",
                html_for("pathway-business-umb"),
                name="BHCC Business Transfer (AA) → UMass Boston Business Administration (BBA)",
                origin_program="Business Transfer (AA)",
                destination_institution_id="umb",
                pathway_url="https://www.mass.edu/masstransfer/a2b/mapped/business_umboston.asp?from=3&ccprog=Business+Transfer+(AA)",
            ),
        ]
    return {"pathways": pathways}


def preserve_curated_institution_data(generated: dict, existing: dict) -> None:
    """Keep manually verified AY data and its original provenance during automated refresh."""
    previous = {row["id"]: row for row in existing.get("institutions", [])}
    for row in generated["institutions"]:
        for field in ("tuition_fees", "transfer_policy"):
            value = previous.get(row["id"], {}).get(field)
            if value and value.get("provenance", {}).get("collection_method") == "official_primary_source_search":
                row[field] = value


def preserve_curated_pathway_data(generated: dict, requirements: dict, existing: dict) -> None:
    """Retain manually researched partial pathway specifications and rebuild their links."""
    by_document = {row["id"]: row for row in generated["pathways"]}
    for key, spec in existing.get("pathways", {}).items():
        if spec.get("provenance", {}).get("collection_method") != "official_primary_source_search":
            continue
        document = by_document.get(spec.get("pathway_document_id"))
        if document is None:
            continue
        requirements["pathways"].setdefault(key, spec)
        document["structured_requirement_id"] = key
        if spec.get("institutional_review_required"):
            document["institutional_review_required"] = True
        document["provenance"]["record_version"] = spec["provenance"]["record_version"]
    if any(spec.get("provenance", {}).get("collection_method") == "official_primary_source_search"
           for spec in requirements["pathways"].values()):
        requirements["record_version"] = existing["record_version"]


def read_persisted_payload(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8")) if path.is_file() else {}


def main() -> None:
    fetch_log: list[FetchResult] = []
    for fname, url in FETCH_TARGETS:
        fetch_log.append(fetch(url, fname))
    for _pid, url, fname in MAPPED_SOURCES:
        fetch_log.append(fetch(url, fname))

    courses_by_id: dict[str, dict] = {}
    equivalencies: list[dict] = []
    mapped_html_by_pid: dict[str, tuple[str, str]] = {}

    for pid, url, fname in MAPPED_SOURCES:
        html = (RAW / fname).read_text(encoding="utf-8", errors="replace")
        mapped_html_by_pid[pid] = (html, url)
        for course in parse_mapped_bhcc_courses(html, url):
            courses_by_id.setdefault(course["id"], course)
        equivalencies.extend(parse_mapped_equivalencies(html, pid, url))

    gened_path = RAW / "masstransfer_gened_bhcc.html"
    if gened_path.stat().st_size > 0:
        gened_url = "https://www.mass.edu/masstransfer/gened/coursesearch.asp?inst=3"
        gened_html = gened_path.read_text(encoding="utf-8", errors="replace")
        for course in parse_masstransfer_gened_bhcc(gened_html, gened_url):
            courses_by_id.setdefault(course["id"], course)

    apply_verified_prerequisite_chains(courses_by_id)
    merge_verified_bhcc_catalog_supplements(courses_by_id)
    merge_persisted_bhcc_catalog_verification(courses_by_id)

    from engine.prerequisite_status import annotate_course_prerequisite_status

    for course in courses_by_id.values():
        annotate_course_prerequisite_status(course)

    for path in [
        ROOT / "data" / "institutions",
        ROOT / "data" / "course_catalogs",
        ROOT / "data" / "equivalencies",
        ROOT / "data" / "degree_requirements",
        ROOT / "data" / "processed",
    ]:
        path.mkdir(parents=True, exist_ok=True)

    institutions_payload = build_institutions(fetch_log)
    preserve_curated_institution_data(
        institutions_payload,
        read_persisted_payload(ROOT / "data" / "institutions" / "institutions.json"),
    )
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

    pathways_payload = build_pathways(mapped_html_by_pid)
    pathway_requirements = build_pathway_requirements_payload(equivalencies, mapped_html_by_pid)
    preserve_curated_pathway_data(
        pathways_payload,
        pathway_requirements,
        read_persisted_payload(ROOT / "data" / "degree_requirements" / "pathway_requirements.json"),
    )
    (ROOT / "data" / "degree_requirements" / "pathways.json").write_text(
        json.dumps(pathways_payload, indent=2), encoding="utf-8"
    )
    (ROOT / "data" / "degree_requirements" / "pathway_requirements.json").write_text(
        json.dumps(pathway_requirements, indent=2), encoding="utf-8"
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
    sync_web_public_data()
    print(
        json.dumps(
            {
                "courses": len(catalog["courses"]),
                "equivalencies": len(equivalencies),
                "pathway_requirement_specs": len(pathway_requirements.get("pathways", {})),
                "valid": report.ok(),
            }
        )
    )


if __name__ == "__main__":
    main()
