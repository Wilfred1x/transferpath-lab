"""prerequisite_status annotation for BHCC catalog rows."""

from __future__ import annotations

from typing import Any

MASS_MATH_MAP = (
    "https://www.mass.edu/masstransfer/a2b/mapped/math_umboston.asp?from=3&ccprog=Mathematics+Concentration+(AA)"
)
MASS_BIOLOGY_MAP = (
    "https://www.mass.edu/masstransfer/a2b/mapped/biology_umboston.asp?from=3&ccprog=Liberal+Arts+(AA)"
)
MASS_CHEMISTRY_MAP = (
    "https://www.mass.edu/masstransfer/a2b/mapped/chemistry_umboston.asp?"
    "from=3&ccprog=Chemical+Science+Concentration+(AA)"
)
BHCC_CATALOG_MAT281 = (
    "https://bhcc.catalog.acalog.com/preview_course_nopop.php?catoid=15&coid=13487"
)

# Prerequisite AST edge verified from MassTransfer A2B map sequencing (public fetch 2026-12-27).
VERIFIED_PREREQ_EDGE: dict[str, str] = {
    "bhcc:MAT281": BHCC_CATALOG_MAT281,
    "bhcc:MAT282": MASS_MATH_MAP,
    "bhcc:MAT283": MASS_MATH_MAP,
    "bhcc:MAT285": MASS_MATH_MAP,
    "bhcc:MAT291": "https://catalog.bhcc.edu/preview_course_nopop.php?catoid=15&coid=13485",
    "bhcc:BIO196": "https://catalog.bhcc.edu/preview_course_nopop.php?catoid=15&coid=13080",
    "bhcc:CHM201": "https://catalog.bhcc.edu/preview_course_nopop.php?catoid=15&coid=13808",
    "bhcc:CHM202": "https://catalog.bhcc.edu/preview_course_nopop.php?catoid=15&coid=13801",
}

# Entry courses on those maps with no upstream BHCC course in the verified map table.
VERIFIED_NONE: dict[str, str] = {
    "bhcc:BIO195": MASS_BIOLOGY_MAP,
}

VALID_STATUSES = frozenset({"verified", "verified_none", "unverified_missing"})


def _catalog_verified(course: dict[str, Any]) -> bool:
    url = course.get("prerequisite_verification_source_url") or ""
    block = course.get("prerequisite_catalog_verification") or {}
    if any(host in url or host in str(block.get("source_url", ""))
           for host in ("catalog.bhcc.edu", "bhcc.catalog.acalog.com")):
        st = course.get("prerequisite_status")
        return st in {"verified", "verified_none"}
    return False


def annotate_course_prerequisite_status(course: dict[str, Any]) -> None:
    if _catalog_verified(course):
        return
    cid = course.get("id", "")
    if cid in VERIFIED_PREREQ_EDGE:
        course["prerequisite_status"] = "verified"
        course["prerequisite_verification_source_url"] = VERIFIED_PREREQ_EDGE[cid]
    elif cid in VERIFIED_NONE:
        course["prerequisite_status"] = "verified_none"
        course["prerequisite_verification_source_url"] = VERIFIED_NONE[cid]
    else:
        course["prerequisite_status"] = "unverified_missing"
        course["prerequisite_verification_source_url"] = None


def annotate_catalog(catalog: dict[str, Any]) -> dict[str, int]:
    counts = {"verified": 0, "verified_none": 0, "unverified_missing": 0}
    for course in catalog.get("courses", []):
        annotate_course_prerequisite_status(course)
        counts[course["prerequisite_status"]] += 1
    return counts


def count_statuses(catalog: dict[str, Any]) -> dict[str, int]:
    counts = {"verified": 0, "verified_none": 0, "unverified_missing": 0}
    for course in catalog.get("courses", []):
        st = course.get("prerequisite_status", "unverified_missing")
        if st in counts:
            counts[st] += 1
        else:
            counts["unverified_missing"] += 1
    catalog["prerequisite_status_notice"] = (
        "unverified_missing means prerequisite data was not fetched from catalog.bhcc.edu; "
        "do not treat as having no prerequisites."
    )
    return counts
