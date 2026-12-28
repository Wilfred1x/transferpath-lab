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
# v1.3.1 used COID_MAX=13800 and missed arts/PHYS courses in the 13800–14999 Acalog range.
COID_MIN, COID_MAX = 12_800, 15_000
CATALOG_VERSION = "2026-2027"
COID_PROBE_WORKERS = 16
COID_FETCH_RETRIES = 3
UA = "TransferPathLab/1.3.2 (catalog verification; wilfred.assolloh@bhcc.edu)"
RETRIEVED_AT = "2026-12-28"


def norm_catalog_code(code: str) -> str:
    return re.sub(r"\s+", "-", code.strip().upper())


def code_key(code: str) -> str:
    m = re.match(r"([A-Za-z]+)\s*(\d{3}[A-Za-z]?)", code.replace("-", " "))
    if not m:
        return norm_catalog_code(code)
    return f"{m.group(1).upper()}-{m.group(2).upper()}"


def fetch(url: str, *, timeout: float = 12.0) -> str | None:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(COID_FETCH_RETRIES):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                raw = resp.read()
                if resp.status == 202 and not raw and attempt + 1 < COID_FETCH_RETRIES:
                    continue
                if not raw:
                    return None
                return raw.decode("utf-8", errors="replace")
        except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError):
            if attempt + 1 >= COID_FETCH_RETRIES:
                return None
    return None


def title_code(html: str) -> str | None:
    m = re.search(r"<title>\s*([A-Z]{2,5}-\d{3}[A-Za-z]?)\s", html)
    return m.group(1).upper() if m else None


def load_coid_supplement() -> dict[str, tuple[int, str]]:
    path = ROOT / "data" / "processed" / "bhcc_catalog_coid_supplement.json"
    if not path.is_file():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    out: dict[str, tuple[int, str]] = {}
    for key, coid in (data.get("codes") or {}).items():
        coid_i = int(coid)
        url = COURSE_URL.format(catoid=CATOID, coid=coid_i)
        out[key.upper()] = (coid_i, url)
    return out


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
    with ThreadPoolExecutor(max_workers=COID_PROBE_WORKERS) as pool:
        futures = {pool.submit(probe, coid): coid for coid in range(COID_MIN, COID_MAX)}
        for fut in as_completed(futures):
            row = fut.result()
            if not row:
                continue
            key, coid, url = row
            prev = index.get(key)
            if not prev or coid > prev[0]:
                index[key] = (coid, url)
    for key, hit in load_coid_supplement().items():
        prev = index.get(key)
        if not prev or hit[0] > prev[0]:
            index[key] = hit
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


def search_catalog_coid(code: str) -> tuple[int, str] | None:
    """Fallback when COID sweep missed a code (keyword search on official catalog)."""
    from urllib.parse import quote_plus

    catalog_code = norm_catalog_code(code)
    url = f"https://catalog.bhcc.edu/search.php?catoid={CATOID}&search={quote_plus(catalog_code)}"
    html = fetch(url, timeout=15.0)
    if not html:
        return None
    coids = [int(m) for m in re.findall(r"preview_course_nopop\.php\?catoid=15&coid=(\d+)", html)]
    for coid in sorted(set(coids), reverse=True):
        page_url = COURSE_URL.format(catoid=CATOID, coid=coid)
        page = fetch(page_url)
        if page and title_code(page) == catalog_code:
            return coid, page_url
    return None


def apply_unmatched_note(course: dict, *, reason: str) -> None:
    block = course.setdefault("prerequisite_catalog_verification", {})
    block.update(
        {
            "catalog_home": CATALOG_HOME,
            "retrieved_at": RETRIEVED_AT,
            "catalog_version": CATALOG_VERSION,
            "verification_status": "unverified_missing",
            "catalog_match_note": reason,
        }
    )


def _course_detail_window(html: str) -> str:
    """Narrow HTML to the Acalog popup course block (avoids catalog chrome matches)."""
    code = title_code(html)
    if code:
        pat = re.compile(rf"<h1[^>]*>\s*{re.escape(code)}[^<]*</h1>", re.I | re.S)
        m = pat.search(html)
        if m:
            start = m.start()
            end = html.find("Back to Top", start)
            if end < 0:
                end = start + 4000
            return html[start:end]
    m = re.search(r"<h1[^>]*>.*?</h1>", html, re.I | re.S)
    if not m:
        return html[-6000:]
    start = m.start()
    return html[start : start + 4000]


def classify_page(html: str) -> tuple[str, str | None]:
    """Return (verification_status, prerequisite_text_or_none)."""
    detail = _course_detail_window(html)
    sections = parse_requirement_sections(detail)
    if not sections:
        sections = parse_requirement_sections(html)
    combined = " ".join(sections.values()).strip()
    if not sections:
        if re.search(r"<h1[^>]*>", detail, re.I) and not re.search(
            r"(?:Prerequisites?|Corequisites?|Pre/Corequisites?|Placement)\s*:?",
            detail,
            re.I,
        ):
            return ("verified_none", None)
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
        if course.get("prerequisite_catalog_verification", {}).get("verification_status") in {
            "verified",
            "verified_none",
        }:
            return
        ck = code_key(course.get("code", ""))
        hit = index.get(ck)
        if not hit:
            hit = search_catalog_coid(course.get("code", ""))
        if not hit:
            apply_unmatched_note(
                course,
                reason=(
                    "No matching preview_course_nopop.php page for this course code in catalog "
                    f"catoid={CATOID} (2026–2027). May be retired or listed only on external MassTransfer snapshots."
                ),
            )
            return
        coid, source_url = hit
        html = fetch(source_url)
        if not html:
            apply_unmatched_note(
                course,
                reason="Catalog course page URL resolved but could not be fetched for prerequisite text.",
            )
            return
        status, prereq_text = classify_page(html)
        if status == "unverified_missing":
            apply_unmatched_note(
                course,
                reason="Official catalog page fetched but prerequisite/corequisite sections were not parseable.",
            )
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
