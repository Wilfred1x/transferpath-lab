#!/usr/bin/env python3
"""Verify BHCC prerequisite metadata from official catalog.bhcc.edu course pages."""

from __future__ import annotations

import json
import re
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from engine.prerequisite_status import annotate_catalog, count_statuses  # noqa: E402
from scripts.acquire_data import sync_web_public_data  # noqa: E402

CATOID = "15"
CATALOG_HOME = "https://catalog.bhcc.edu/"
COURSE_URL = "https://catalog.bhcc.edu/preview_course_nopop.php?catoid={catoid}&coid={coid}"
COID_MIN, COID_MAX = 12_800, 13_800
RETRIEVED_AT = "2026-12-28"
CATALOG_VERSION = "2026-2027"
UA = "TransferPathLab/1.3.1 (catalog verification; wilfred.assolloh@bhcc.edu)"


def norm_catalog_code(code: str) -> str:
    return re.sub(r"\s+", "-", code.strip().upper())


def code_key(code: str) -> str:
    m = re.match(r"([A-Za-z]+)\s*(\d{3}[A-Za-z]?)", code.replace("-", " "))
    if not m:
        return norm_catalog_code(code)
    return f"{m.group(1).upper()}-{m.group(2).upper()}"


def fetch(url: str, *, timeout: float = 12.0) -> str | None:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.read().decode("utf-8", errors="replace")
    except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError):
        return None


def title_code(html: str) -> str | None:
    m = re.search(r"<title>\s*([A-Z]{2,5}-\d{3}[A-Za-z]?)\s", html)
    return m.group(1).upper() if m else None


def build_coid_index() -> dict[str, tuple[int, str]]:
    """Map catalog code key (MAT-281) -> (coid, source_url)."""

    def probe(coid: int) -> tuple[str, int, str] | None:
        url = COURSE_URL.format(catoid=CATOID, coid=coid)
        html = fetch(url, timeout=10.0)
        if not html or len(html) < 500:
            return None
        tc = title_code(html)
        if not tc:
            return None
        return (tc, coid, url)

    index: dict[str, tuple[int, str]] = {}
    with ThreadPoolExecutor(max_workers=32) as pool:
        futures = {pool.submit(probe, coid): coid for coid in range(COID_MIN, COID_MAX)}
        for fut in as_completed(futures):
            row = fut.result()
            if row:
                index[row[0]] = (row[1], row[2])
    return index


_PREREQ_HEAD = re.compile(
    r"(?is)<strong>\s*(Pre/Corequisites?|Corequisites?|Prerequisites?|Placement)\s*</strong>\s*(.*?)"
    r"(?=<strong>\s*(?:Gen\.\s*Ed\.|Mass Transfer|Credits:)|<br>\s*<hr>|</p>)"
)


def parse_requirement_sections(html: str) -> dict[str, str]:
    sections: dict[str, str] = {}
    for m in _PREREQ_HEAD.finditer(html):
        label = re.sub(r"\s+", " ", m.group(1)).strip().lower()
        raw = m.group(2)
        text = re.sub(r"<[^>]+>", " ", raw)
        text = re.sub(r"\s+", " ", text).strip()
        if text:
            sections[label] = text
    return sections


def classify_page(html: str) -> tuple[str, str | None]:
    """Return (verification_status, prerequisite_text_or_none)."""
    sections = parse_requirement_sections(html)
    combined = " ".join(sections.values()).strip()
    if not sections:
        return ("unverified_missing", None)
    lowered = combined.lower()
    if lowered in {"none", "none.", "n/a", "not applicable"} or re.fullmatch(
        r"none\.?", lowered
    ):
        return ("verified_none", combined or None)
    if re.search(r"\bno\s+prerequisites?\b", lowered):
        return ("verified_none", combined)
    if combined:
        return ("verified", combined)
    return ("unverified_missing", None)


def pathway_course_ids() -> set[str]:
    path = ROOT / "data/degree_requirements/pathway_requirements.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    out: set[str] = set()
    for spec in data.get("pathways", {}).values():
        for group in spec.get("requirement_groups", []):
            out.update(group.get("one_of") or [])
            out.update(group.get("all_of") or [])
    return out


def apply_catalog_verification(catalog: dict) -> dict[str, int]:
    home = fetch(CATALOG_HOME, timeout=15.0)
    if not home or "catoid=15" not in home:
        raise RuntimeError("catalog.bhcc.edu homepage unreachable or missing catoid=15")

    index = build_coid_index()
    priority = pathway_course_ids()
    courses = catalog.get("courses", [])

    def sort_key(c: dict) -> tuple[int, str]:
        return (0 if c.get("id") in priority else 1, c.get("code", ""))

    courses_sorted = sorted(courses, key=sort_key)

    def verify_one(course: dict) -> None:
        ck = code_key(course.get("code", ""))
        hit = index.get(ck)
        if not hit:
            return
        coid, source_url = hit
        html = fetch(source_url)
        if not html:
            return
        status, prereq_text = classify_page(html)
        if status == "unverified_missing":
            return
        course["prerequisite_status"] = status
        course["prerequisite_verification_source_url"] = source_url
        course["prerequisite_catalog_verification"] = {
            "source_url": source_url,
            "retrieved_at": RETRIEVED_AT,
            "catalog_version": CATALOG_VERSION,
            "catalog_home": CATALOG_HOME,
            "verification_status": status,
            "prerequisite_text": prereq_text,
            "coid": coid,
        }
        prov = course.setdefault("provenance", {})
        prov["catalog_prerequisite_source_url"] = source_url
        prov["catalog_prerequisite_retrieval_date"] = RETRIEVED_AT
        prov["catalog_year"] = CATALOG_VERSION

    with ThreadPoolExecutor(max_workers=16) as pool:
        list(pool.map(verify_one, courses_sorted))

    annotate_catalog(catalog)
    return count_statuses(catalog)


def main() -> int:
    catalog_path = ROOT / "data" / "course_catalogs" / "bhcc.json"
    catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
    before = count_statuses(catalog)
    total = len(catalog.get("courses", []))

    after = apply_catalog_verification(catalog)
    catalog["catalog_verification_run"] = {
        "retrieved_at": RETRIEVED_AT,
        "catalog_home": CATALOG_HOME,
        "catoid": CATOID,
        "run_at_utc": datetime.now(timezone.utc).isoformat(),
    }
    catalog_path.write_text(json.dumps(catalog, indent=2) + "\n", encoding="utf-8")
    sync_web_public_data()

    def pct(n: int) -> float:
        return round((n / total) * 1000) / 10 if total else 0.0

    verified_plus_none = after["verified"] + after["verified_none"]
    print(
        json.dumps(
            {
                "before": before,
                "after": after,
                "total_courses": total,
                "verified_plus_none": verified_plus_none,
                "verified_coverage_percent": pct(verified_plus_none),
            },
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
