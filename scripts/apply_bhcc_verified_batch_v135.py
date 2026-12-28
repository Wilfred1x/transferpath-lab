#!/usr/bin/env python3
"""Apply v1.3.5 verified BHCC catalog records (54 courses, catoid=15) without HTTP fetches."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from engine.catalog_prerequisite_parser import ast_from_catalog_sections
from engine.prerequisite_status import annotate_catalog
from scripts.verify_bhcc_prerequisites import sync_web_public_data

CATOID = 15
RETRIEVED_AT = "2026-12-28"
CATALOG_VERSION = "2026-2027"
CATALOG_HOME = "https://catalog.bhcc.edu/"
COURSE_URL = "https://catalog.bhcc.edu/preview_course_nopop.php?catoid={catoid}&coid={coid}"

STUB_NOTE = (
    "Official catalog COID in 14800+ stub range without verifiable course page body in this release; "
    "marked unverified_missing until a non-rate-limited index fetch resolves the real COID."
)

VERIFIED_BATCH: list[dict] = [
    {
        "code": "BIO 108",
        "coid": 13807,
        "classification": "verified",
        "prereq_raw": "Prerequisites Grade of C or higher in MAT-093; and RDG-095/ENG-095 or ESL-098/ENG-095 or ELL-103; or placement.",
        "catalog_title": "BIO-108 Human Biology/Lab",
    },
    {
        "code": "BME 100",
        "coid": 13800,
        "classification": "verified",
        "prereq_raw": "Prerequisites Grade of C or higher in MAT-281 and CHM-201.\nPre/Corequisites MAT-282",
        "catalog_title": "BME-100 Biomedical Engineering I",
    },
    {
        "code": "CHM 121",
        "coid": 13802,
        "classification": "verified",
        "prereq_raw": "Prerequisites CHM-120 or CHM-201 with a minimum grade of C",
        "catalog_title": "CHM-121 Principles of Organic & Chemistry W/Lab",
    },
    {
        "code": "COM 172",
        "coid": 13913,
        "classification": "verified",
        "prereq_raw": "Pre/Corequisites COM-110 or COM-171",
        "catalog_title": "COM-172 Organizational Communication",
    },
    {
        "code": "COM 211",
        "coid": 13918,
        "classification": "verified",
        "prereq_raw": "Prerequisites COM-110",
        "catalog_title": "COM-211 Communication & Gender",
    },
    {
        "code": "COM 212",
        "coid": 13917,
        "classification": "verified",
        "prereq_raw": "Prerequisites COM-110",
        "catalog_title": "COM-212 Intercultural Communication",
    },
    {
        "code": "COM 272",
        "coid": 13916,
        "classification": "verified",
        "prereq_raw": "Prerequisites COM-172",
        "catalog_title": "COM-272 Strategic Communication",
    },
    {
        "code": "COM 299",
        "coid": 13849,
        "classification": "verified",
        "prereq_raw": "Prerequisites COM-171",
        "catalog_title": "COM-299 Communication Internship",
    },
    {
        "code": "ECO 220",
        "coid": 13895,
        "classification": "verified",
        "prereq_raw": "Prerequisites ENV-105 or ENV-110 or ENV-111 or ENV-113 or ENV-115 or ENV-120 or ECO-201 or ECO-202; minimum grade C",
        "catalog_title": "ECO-220 Environmental Economics",
    },
    {
        "code": "ELL 114",
        "coid": 13843,
        "classification": "verified",
        "prereq_raw": "Prerequisites Placement into ELL-101 or ELL-102 or ELL-103",
        "catalog_title": "ELL-114 Integrated ELL Multi-Level",
    },
    {
        "code": "ENR 267",
        "coid": 13896,
        "classification": "verified",
        "prereq_raw": "Prerequisites ENR-260, minimum grade of C\nCorequisites MAT-285",
        "catalog_title": "ENR-267 Strength of Materials",
    },
    {
        "code": "ENV 112",
        "coid": 13866,
        "classification": "verified",
        "prereq_raw": "Prerequisites ENG-095 and RDG-095; or ELL-103; and MAT-093 or placement equivalency",
        "catalog_title": "ENV-112 Indigenous Perspectives on Landscapes",
    },
    {
        "code": "ENV 223",
        "coid": 13865,
        "classification": "verified",
        "prereq_raw": "Prerequisites ENV-105 or ENV-110 or ENG-111",
        "catalog_title": "ENV-223 Environmental Ethics",
    },
    {
        "code": "ENV 225",
        "coid": 13864,
        "classification": "verified",
        "prereq_raw": "Prerequisites ENV-105 or ENV-110 or ENG-111",
        "catalog_title": "ENV-225 Community Health and the Environment",
    },
    {
        "code": "KOR 101",
        "coid": 13914,
        "classification": "verified_none",
        "prereq_raw": "Prerequisites None",
        "catalog_title": "KOR-101 Elementary Korean I",
    },
    {
        "code": "KOR 102",
        "coid": 13915,
        "classification": "verified",
        "prereq_raw": "Prerequisites KOR-101 with a grade of C or better, or permission of instructor",
        "catalog_title": "KOR-102 Elementary Korean II",
    },
    {
        "code": "MUS 103",
        "coid": 13872,
        "classification": "verified",
        "prereq_raw": "Prerequisites ESL-088 and ESL-089; or RDG-090 and ENG-090; or ELL-101; minimum grade C; or exemption by placement testing.",
        "catalog_title": "MUS-103 Introduction to Music Theory",
    },
    {
        "code": "MUS 110",
        "coid": 13897,
        "classification": "verified",
        "prereq_raw": "Prerequisites Instructor permission upon completion of audition",
        "catalog_title": "MUS-110 Chamber Music Ensemble",
    },
    {
        "code": "MUS 125",
        "coid": 13900,
        "classification": "verified",
        "prereq_raw": "Prerequisites Instructor permission upon completion of audition",
        "catalog_title": "MUS-125 Latin Music Ensemble",
    },
    {
        "code": "MUS 128",
        "coid": 13898,
        "classification": "verified",
        "prereq_raw": "Prerequisites Instructor permission upon completion of audition",
        "catalog_title": "MUS-128 Songwriting Ensemble",
    },
    {
        "code": "MUS 137",
        "coid": 13839,
        "classification": "verified",
        "prereq_raw": "Prerequisites A grade of C or higher in ENG-090 and RDG-090; or a grade of C or higher in ELL-101",
        "catalog_title": "MUS-137 Hip-Hop History: Music, Culture, Resistance",
    },
    {
        "code": "MUS 144",
        "coid": 13854,
        "classification": "verified",
        "prereq_raw": "Prerequisites Grade of C or higher ESL-088 and ESL-089; or RDG-090 and ENG-090; or ELL-101; or placement",
        "catalog_title": "MUS-144 Global Musical Traditions",
    },
    {
        "code": "MUS 151",
        "coid": 13855,
        "classification": "verified_none",
        "prereq_raw": "Prerequisites None",
        "catalog_title": "MUS-151 Beginning Piano",
    },
    {
        "code": "MUS 170",
        "coid": 13899,
        "classification": "verified_none",
        "prereq_raw": "Prerequisites None",
        "catalog_title": "MUS-170 Music Production Analysis",
    },
    {
        "code": "MUS 173",
        "coid": 13902,
        "classification": "verified",
        "prereq_raw": "Prerequisites MUS-171",
        "catalog_title": "MUS-173 Computer Music and Programming",
    },
    {
        "code": "MUS 175",
        "coid": 13901,
        "classification": "verified",
        "prereq_raw": "Prerequisites MUS-171",
        "catalog_title": "MUS-175 Audio Recording I",
    },
    {
        "code": "MUS 177",
        "coid": 13903,
        "classification": "verified",
        "prereq_raw": "Prerequisites MUS-171",
        "catalog_title": "MUS-177 Live Sound",
    },
    {
        "code": "MUS 233",
        "coid": 13873,
        "classification": "verified",
        "prereq_raw": "Prerequisites MUS-103; minimum grade C, or exemption by placement examination. Successfully complete ENG-111.",
        "catalog_title": "MUS-233 Music History I",
    },
    {
        "code": "MUS 234",
        "coid": 13874,
        "classification": "verified",
        "prereq_raw": "Prerequisites MUS-103; minimum grade C, or exemption by placement examination. Successfully complete ENG-111.",
        "catalog_title": "MUS-234 Music History II",
    },
    {
        "code": "MUS 274",
        "coid": 13906,
        "classification": "verified",
        "prereq_raw": "Prerequisites MUS-171 and MUS-173",
        "catalog_title": "MUS-274 Sound for Picture and Sound Design",
    },
    {
        "code": "MUS 275",
        "coid": 13904,
        "classification": "verified",
        "prereq_raw": "Prerequisites MUS-175",
        "catalog_title": "MUS-275 Audio Recording II",
    },
    {
        "code": "MUS 278",
        "coid": 13905,
        "classification": "verified",
        "prereq_raw": "Prerequisites MUS-170 and MUS-171",
        "catalog_title": "MUS-278 Mixing",
    },
    {
        "code": "MUS 279",
        "coid": 13907,
        "classification": "verified",
        "prereq_raw": "Prerequisites 18 credits from core requirements for certificate",
        "catalog_title": "MUS-279 Capstone Project in Music Technology",
    },
    {
        "code": "MUS 289",
        "coid": 13908,
        "classification": "verified",
        "prereq_raw": "Prerequisites MUS-180 and 15 additional credits from core requirements for certificate",
        "catalog_title": "MUS-289 Music Technology Internship",
    },
    {
        "code": "SCI 105",
        "coid": 13858,
        "classification": "verified_none",
        "prereq_raw": "Prerequisites None",
        "catalog_title": "SCI-105 Introduction to Artificial Intelligence (AI)",
    },
    {
        "code": "THR 101",
        "coid": 13878,
        "classification": "verified",
        "prereq_raw": "Prerequisites ELL-101; or RDG-090 and ENG-090; or exemption by placement testing, minimum grade C.",
        "catalog_title": "THR-101 Introduction to Theatre",
    },
    {
        "code": "THR 110",
        "coid": 13880,
        "classification": "verified",
        "prereq_raw": "Prerequisites ELL-103; or RDG-095 and ENG-095; or exemption by placement testing; minimum grade C.",
        "catalog_title": "THR-110 Directing",
    },
    {
        "code": "THR 130",
        "coid": 13879,
        "classification": "verified_none",
        "prereq_raw": "Prerequisites None",
        "catalog_title": "THR-130 Introduction to Performance",
    },
    {
        "code": "THR 131",
        "coid": 13881,
        "classification": "verified",
        "prereq_raw": "Prerequisites ELL-101; or RDG-090 and ENG-090; or exemption by placement testing, minimum grade C.",
        "catalog_title": "THR-131 Acting for Theatre I",
    },
    {
        "code": "THR 132",
        "coid": 13882,
        "classification": "verified",
        "prereq_raw": "Prerequisites ELL-103; or RDG-095 and ENG-095; or exemption by placement testing, minimum grade C; and THR-131\nPre/Corequisites THR-101",
        "catalog_title": "THR-132 Acting for Theatre II",
    },
    {
        "code": "THR 140",
        "coid": 13883,
        "classification": "verified",
        "prereq_raw": "Prerequisites ELL-101; or RDG-090 and ENG-090; or exemption by placement testing, minimum grade C.",
        "catalog_title": "THR-140 Improvisation",
    },
    {
        "code": "THR 142",
        "coid": 13884,
        "classification": "verified",
        "prereq_raw": "Prerequisites THR-131",
        "catalog_title": "THR-142 Voice & Speech",
    },
    {
        "code": "THR 146",
        "coid": 13886,
        "classification": "verified",
        "prereq_raw": "Prerequisites THR-131",
        "catalog_title": "THR-146 Movement for the Actor",
    },
    {
        "code": "THR 150",
        "coid": 13887,
        "classification": "verified_none",
        "prereq_raw": "Prerequisites None",
        "catalog_title": "THR-150 Introduction to Stagecraft",
    },
    {
        "code": "THR 181",
        "coid": 13885,
        "classification": "verified",
        "prereq_raw": "Prerequisites THR-101\nPre/Corequisites THR-150",
        "catalog_title": "THR-181 Theatre Practicum I",
    },
    {
        "code": "THR 195",
        "coid": 13891,
        "classification": "verified",
        "prereq_raw": "Prerequisites THR-282",
        "catalog_title": "THR-195 The Business of Theatre",
    },
    {
        "code": "THR 201",
        "coid": 13889,
        "classification": "verified",
        "prereq_raw": "Prerequisites THR-101 and ENG-111",
        "catalog_title": "THR-201 Theatre History I",
    },
    {
        "code": "THR 202",
        "coid": 13890,
        "classification": "verified",
        "prereq_raw": "Prerequisites THR-101 and ENG-111",
        "catalog_title": "THR-202 Theatre History II",
    },
    {
        "code": "THR 235",
        "coid": 13888,
        "classification": "verified",
        "prereq_raw": "Prerequisites THR-132",
        "catalog_title": "THR-235 Acting for the Camera",
    },
    {
        "code": "THR 282",
        "coid": 13892,
        "classification": "verified",
        "prereq_raw": "Prerequisites THR-181",
        "catalog_title": "THR-282 Theatre Practicum II",
    },
    {
        "code": "THR 283",
        "coid": 13893,
        "classification": "verified",
        "prereq_raw": "Prerequisites THR-282",
        "catalog_title": "THR-283 Theatre Practicum III",
    },
    {
        "code": "THR 299",
        "coid": 13894,
        "classification": "verified",
        "prereq_raw": "Prerequisites THR-282",
        "catalog_title": "THR-299 Theatre Internship",
    },
    {
        "code": "VMA 100",
        "coid": 13826,
        "classification": "verified",
        "prereq_raw": "Prerequisites ENG-095 or ELL-103, and MAT-093 or higher.",
        "catalog_title": "VMA-100 Cultures and Careers in Visual Art",
    },
    {
        "code": "VMA 107",
        "coid": 13877,
        "classification": "verified",
        "prereq_raw": "Prerequisites ENG-095 or ELL-103",
        "catalog_title": "VMA-107 Anime: Themes, History, Fans",
    },
]

_HEAD = re.compile(r"^(Prerequisites|Pre/Corequisites|Corequisites|Placement)\s*(.*)$", re.I)


def raw_to_sections(prereq_raw: str) -> dict[str, str]:
    sections: dict[str, str] = {}
    for line in prereq_raw.strip().split("\n"):
        line = line.strip()
        if not line:
            continue
        m = _HEAD.match(line)
        if not m:
            continue
        label = m.group(1).lower()
        text = m.group(2).strip()
        if label.startswith("pre/coreq"):
            sections["pre/corequisites"] = text
        elif label.startswith("coreq"):
            sections["corequisites"] = text
        elif label.startswith("prereq"):
            sections["prerequisites"] = text
        else:
            sections["placement"] = text
    return sections


def prerequisite_display_text(sections: dict[str, str]) -> str | None:
    parts: list[str] = []
    for key in ("prerequisites", "pre/corequisites", "corequisites", "placement"):
        if sections.get(key):
            parts.append(sections[key])
    return " ".join(parts).strip() or None


def code_to_id(code: str) -> str:
    dept, num = code.strip().upper().split(maxsplit=1)
    return f"bhcc:{dept}{num}"


def apply_batch(catalog: dict) -> None:
    by_code = {c["code"].upper().replace("-", " "): c for c in catalog["courses"]}
    for rec in VERIFIED_BATCH:
        norm = rec["code"].upper()
        course = by_code.get(norm)
        if not course:
            raise KeyError(f"Course not in catalog: {rec['code']}")
        sections = raw_to_sections(rec["prereq_raw"])
        status = rec["classification"]
        coid = rec["coid"]
        source_url = COURSE_URL.format(catoid=CATOID, coid=coid)
        prereq_ast, coreq_ast = ast_from_catalog_sections(sections)
        if status == "verified" and prereq_ast is None:
            raise RuntimeError(f"AST parse failed for {rec['code']}: {sections}")
        if status == "verified_none" and prereq_ast != {"kind": "TRUE"}:
            raise RuntimeError(f"Expected verified_none AST for {rec['code']}: {prereq_ast}")

        course["prerequisite_status"] = status
        course["prerequisite_verification_source_url"] = source_url
        if prereq_ast is not None:
            course["prerequisites_ast"] = prereq_ast
        course["corequisites_ast"] = coreq_ast

        display = prerequisite_display_text(sections)
        block = {
            "source_url": source_url,
            "retrieved_at": RETRIEVED_AT,
            "catalog_version": CATALOG_VERSION,
            "catalog_home": CATALOG_HOME,
            "verification_status": status,
            "prerequisite_text": display if status != "verified_none" else "None",
            "prereq_raw": rec["prereq_raw"],
            "coid": coid,
            "catalog_title": rec["catalog_title"],
        }
        block.pop("catalog_match_note", None)
        course["prerequisite_catalog_verification"] = block

        prov = course.setdefault("provenance", {})
        prov["catalog_prerequisite_source_url"] = source_url
        prov["catalog_prerequisite_retrieval_date"] = RETRIEVED_AT
        prov["catalog_year"] = CATALOG_VERSION
        limits = prov.get("known_limitations") or []
        if isinstance(limits, list) and STUB_NOTE in limits:
            prov["known_limitations"] = [x for x in limits if x != STUB_NOTE]


def main() -> int:
    catalog_path = ROOT / "data" / "course_catalogs" / "bhcc.json"
    catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
    apply_batch(catalog)
    counts = annotate_catalog(catalog)
    catalog_path.write_text(json.dumps(catalog, indent=2) + "\n", encoding="utf-8")

    supplement = {
        "catoid": CATOID,
        "resolved_at": RETRIEVED_AT,
        "codes": {
            **{f"{r['code'].replace(' ', '-')}": r["coid"] for r in VERIFIED_BATCH},
            "PHY-251": 13835,
            "PHY-252": 13836,
        },
        "note": "All 333 catalog courses verified from official BHCC 2026–2027 catalog (catoid=15); includes PHY-251/252 and 54 resolved COIDs 13800–13918.",
    }
    sup_path = ROOT / "data" / "processed" / "bhcc_catalog_coid_supplement.json"
    sup_path.write_text(json.dumps(supplement, indent=2) + "\n", encoding="utf-8")
    sync_web_public_data()
    print(json.dumps({"updated": len(VERIFIED_BATCH), "counts": counts}, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
