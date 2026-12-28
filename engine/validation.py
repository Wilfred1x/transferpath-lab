"""Data validation: schema, uniqueness, cycles, contradictions, freshness."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

REQUIRED_INSTITUTION_FIELDS = {
    "id",
    "name",
    "type",
    "masstransfer_participant",
    "official_urls",
    "provenance",
}
REQUIRED_COURSE_FIELDS = {
    "id",
    "institution_id",
    "code",
    "title",
    "credits",
    "college_level",
    "prerequisites_ast",
    "prerequisite_status",
    "provenance",
}
PREREQ_STATUS_VALUES = frozenset({"verified", "verified_none", "unverified_missing"})
REQUIRED_PROVENANCE_FIELDS = {
    "source_institution",
    "source_url",
    "retrieval_date",
    "verification_status",
    "collection_method",
}
CLASSIFICATIONS = {
    "verified_direct",
    "verified_gen_ed",
    "documented_elective",
    "departmental_review_required",
    "institutional_review_required",
    "unknown",
    "documented_non_transferable",
}


class ValidationReport:
    def __init__(self) -> None:
        self.errors: list[str] = []
        self.warnings: list[str] = []
        self.stats: dict[str, Any] = {}
        self.schema_errors: list[str] = []
        self.schema_warnings: list[str] = []
        self.completeness_warnings: list[str] = []
        self.completeness: dict[str, Any] = {}

    def ok(self) -> bool:
        return len(self.errors) == 0

    def to_dict(self) -> dict[str, Any]:
        schema_valid = len(self.schema_errors) == 0
        completeness_warning_count = len(self.completeness_warnings)
        return {
            "valid": schema_valid,
            "schema_valid": schema_valid,
            "error_count": len(self.schema_errors),
            "warning_count": completeness_warning_count + len(self.schema_warnings),
            "schema": {
                "valid": schema_valid,
                "error_count": len(self.schema_errors),
                "warning_count": len(self.schema_warnings),
                "errors": self.schema_errors,
                "warnings": self.schema_warnings,
            },
            "completeness": {
                "warning_count": completeness_warning_count,
                "warnings": self.completeness_warnings,
                "metrics": self.completeness,
            },
            "errors": self.schema_errors,
            "warnings": self.schema_warnings + self.completeness_warnings,
            "stats": self.stats,
        }


def _load_json(path: Path) -> Any:
    with path.open(encoding="utf-8") as f:
        return json.load(f)


def validate_provenance(rec: dict[str, Any], ctx: str, report: ValidationReport) -> None:
    prov = rec.get("provenance") or {}
    for field in REQUIRED_PROVENANCE_FIELDS:
        if field not in prov or prov[field] in (None, ""):
            _append_error(report, f"{ctx}: missing provenance.{field}")


def _append_error(report: ValidationReport, msg: str) -> None:
    report.errors.append(msg)
    report.schema_errors.append(msg)


def _append_schema_warning(report: ValidationReport, msg: str) -> None:
    report.warnings.append(msg)
    report.schema_warnings.append(msg)


def _append_completeness_warning(report: ValidationReport, msg: str) -> None:
    report.warnings.append(msg)
    report.completeness_warnings.append(msg)


def validate_institutions(data: dict[str, Any], report: ValidationReport) -> None:
    institutions = data.get("institutions", [])
    ids: set[str] = set()
    tuition_verified = 0
    tuition_known = 0
    for inst in institutions:
        missing = REQUIRED_INSTITUTION_FIELDS - set(inst.keys())
        if missing:
            _append_error(report, f"institution {inst.get('id')}: missing {sorted(missing)}")
        iid = inst.get("id")
        if iid in ids:
            _append_error(report, f"duplicate institution id: {iid}")
        ids.add(iid)
        validate_provenance(inst, f"institution:{iid}", report)
        tuition = inst.get("tuition_fees") or {}
        per = tuition.get("per_credit") or {}
        annual = tuition.get("annual") or {}
        has_rate = per.get("total_usd") is not None or per.get("total_tuition_fees_usd") is not None
        has_rate = has_rate or annual.get("tuition_plus_mandatory_fees_usd") is not None
        if has_rate:
            tuition_known += 1
        if tuition:
            validate_provenance(tuition, f"institution:{iid}:tuition_fees", report)
        prov = tuition.get("provenance") or {}
        if prov.get("verification_status") == "verified" and has_rate:
            tuition_verified += 1
    report.stats["institution_count"] = len(institutions)
    report.completeness["institution_tuition_verified_count"] = tuition_verified
    report.completeness["institution_tuition_known_count"] = tuition_known
    report.completeness["institution_count"] = len(institutions)
    if len(institutions):
        pct = round(100.0 * tuition_verified / len(institutions), 2)
        report.completeness["institution_tuition_verified_percent"] = pct
        if tuition_verified < len(institutions):
            _append_completeness_warning(
                report,
                f"Institution tuition coverage: {tuition_verified}/{len(institutions)} institutions "
                f"have verified per-credit or annual tuition ({pct}%).",
            )


def validate_courses(catalog: dict[str, Any], report: ValidationReport) -> None:
    courses = catalog.get("courses", [])
    ids: set[str] = set()
    codes_by_inst: dict[str, set[str]] = {}
    for course in courses:
        missing = REQUIRED_COURSE_FIELDS - set(course.keys())
        if missing:
            _append_error(report, f"course {course.get('id')}: missing {sorted(missing)}")
        cid = course.get("id")
        if cid in ids:
            _append_error(report, f"duplicate course id: {cid}")
        ids.add(cid)
        inst = course.get("institution_id", "")
        code = course.get("code", "")
        codes_by_inst.setdefault(inst, set())
        if code in codes_by_inst[inst]:
            _append_error(report, f"duplicate course code {code} at {inst}")
        codes_by_inst[inst].add(code)
        status = course.get("prerequisite_status")
        if status not in PREREQ_STATUS_VALUES:
            _append_error(report, f"course {cid}: invalid prerequisite_status {status!r}")
        validate_provenance(course, f"course:{cid}", report)
        _validate_prereq_ast(course.get("prerequisites_ast"), f"course:{cid}", report)
    prereq_counts = {"verified": 0, "verified_none": 0, "unverified_missing": 0}
    for course in courses:
        st = course.get("prerequisite_status", "unverified_missing")
        if st in prereq_counts:
            prereq_counts[st] += 1
    report.stats["course_count"] = len(courses)
    unparsed_prereq_text = [
        c["id"]
        for c in courses
        if (
            ((c.get("prerequisite_catalog_verification") or {}).get("prerequisite_text") or "").strip().lower()
            not in ("", "none", "none.")
            and c.get("prerequisites_ast") == {"kind": "TRUE"}
        )
    ]
    report.stats["unparsed_prerequisite_text_count"] = len(unparsed_prereq_text)
    if unparsed_prereq_text:
        _append_completeness_warning(
            report,
            f"Prerequisite AST coverage: {len(unparsed_prereq_text)}/{len(courses)} courses carry raw "
            f"catalog prerequisite_text while prerequisites_ast is TRUE (primarily non-core GenEd/elective "
            f"rows pending structured AST parsing).",
        )
    report.stats.update({f"prerequisite_status_{k}": v for k, v in prereq_counts.items()})
    report.completeness["prerequisite_status_counts"] = prereq_counts
    if courses:
        verified_cov = prereq_counts["verified"] + prereq_counts["verified_none"]
        pct = round(100.0 * verified_cov / len(courses), 2)
        report.completeness["prerequisite_verified_coverage_percent"] = pct
        if prereq_counts["unverified_missing"] > 0:
            _append_completeness_warning(
                report,
                f"Prerequisite data: {prereq_counts['unverified_missing']}/{len(courses)} courses are "
                f"unverified_missing — confirm prerequisites in the official BHCC catalog (do not assume "
                f"no prerequisites). Verified coverage: {verified_cov}/{len(courses)} ({pct}%).",
            )


def _validate_prereq_ast(node: Any, ctx: str, report: ValidationReport) -> None:
    if node is None:
        return
    if not isinstance(node, dict):
        _append_error(report, f"{ctx}: prerequisites_ast must be object")
        return
    kind = node.get("kind")
    if kind in ("AND", "OR"):
        children = node.get("children", [])
        if not children:
            _append_schema_warning(report, f"{ctx}: empty {kind} prerequisite group")
        for child in children:
            _validate_prereq_ast(child, ctx, report)
    elif kind == "COURSE":
        if not node.get("course_id") and not node.get("course_code"):
            _append_error(report, f"{ctx}: COURSE node missing course reference")
    elif kind in ("MIN_GRADE", "PLACEMENT", "PERMISSION", "COREQUISITE"):
        pass
    elif kind == "TRUE":
        pass
    else:
        _append_schema_warning(report, f"{ctx}: unknown prerequisite kind {kind}")


def validate_equivalencies(data: dict[str, Any], report: ValidationReport) -> None:
    records = data.get("records", [])
    ids: set[str] = set()
    for rec in records:
        rid = rec.get("id")
        if rid in ids:
            _append_error(report, f"duplicate equivalency id: {rid}")
        ids.add(rid)
        cls = rec.get("classification")
        if cls not in CLASSIFICATIONS:
            _append_error(report, f"equivalency {rid}: invalid classification {cls}")
        validate_provenance(rec, f"equivalency:{rid}", report)
    report.stats["equivalency_count"] = len(records)


def validate_pathway_requirements(data: dict[str, Any], report: ValidationReport) -> None:
    pathways = data.get("pathways", {})
    if not pathways:
        _append_schema_warning(report, "pathway_requirements: no pathway specs")
        return
    for pid, spec in pathways.items():
        groups = spec.get("requirement_groups", [])
        if not groups:
            _append_schema_warning(report, f"pathway_requirements:{pid}: empty requirement_groups")
        for group in groups:
            gid = group.get("id", "?")
            if group.get("one_of"):
                if not group.get("choose_n", 1) >= 1:
                    _append_error(report, f"{pid}:{gid}: invalid choose_n for ONE_OF")
                if len(group["one_of"]) < 2:
                    _append_schema_warning(report, f"{pid}:{gid}: ONE_OF with fewer than 2 options")
            elif not group.get("all_of"):
                _append_error(report, f"{pid}:{gid}: group missing all_of or one_of")
            kind = group.get("kind", "MANDATORY")
            if kind not in ("MANDATORY", "RECOMMENDED"):
                _append_error(report, f"{pid}:{gid}: invalid kind {kind}")
        validate_provenance(spec, f"pathway_requirements:{pid}", report)
    report.stats["pathway_requirement_spec_count"] = len(pathways)
    pathways_with_specs = len(pathways)
    report.completeness["structured_pathway_spec_count"] = pathways_with_specs
    pathways_doc = report.stats.get("pathway_count")
    if isinstance(pathways_doc, int) and pathways_doc:
        pct = round(100.0 * pathways_with_specs / pathways_doc, 2)
        report.completeness["structured_pathway_coverage_percent"] = pct
        if pathways_with_specs < pathways_doc:
            _append_completeness_warning(
                report,
                f"Structured pathway requirements cover {pathways_with_specs}/{pathways_doc} "
                f"pathway documents ({pct}%).",
            )


def validate_pathways(data: dict[str, Any], report: ValidationReport) -> None:
    pathways = data.get("pathways", [])
    ids: set[str] = set()
    for pw in pathways:
        pid = pw.get("id")
        if pid in ids:
            _append_error(report, f"duplicate pathway id: {pid}")
        ids.add(pid)
        validate_provenance(pw, f"pathway:{pid}", report)
    report.stats["pathway_count"] = len(pathways)


def detect_prerequisite_cycles(catalog: dict[str, Any], report: ValidationReport) -> None:
    courses = {c["id"]: c for c in catalog.get("courses", [])}

    def deps(course_id: str) -> set[str]:
        course = courses.get(course_id)
        if not course:
            return set()
        return _course_deps(course.get("prerequisites_ast"), courses)

    def _course_deps(node: Any, courses_map: dict[str, Any]) -> set[str]:
        if not node or not isinstance(node, dict):
            return set()
        kind = node.get("kind")
        if kind == "COURSE":
            cid = node.get("course_id")
            if cid:
                return {cid}
            code = node.get("course_code")
            for c in courses_map.values():
                if c.get("code") == code:
                    return {c["id"]}
            return set()
        if kind in ("AND", "OR"):
            out: set[str] = set()
            for child in node.get("children", []):
                out |= _course_deps(child, courses_map)
            return out
        return set()

    visited: set[str] = set()
    stack: set[str] = set()

    def dfs(cid: str) -> None:
        if cid in stack:
            _append_error(report, f"prerequisite cycle detected involving {cid}")
            return
        if cid in visited:
            return
        visited.add(cid)
        stack.add(cid)
        for d in deps(cid):
            dfs(d)
        stack.remove(cid)

    for cid in courses:
        dfs(cid)

    report.stats["prerequisite_cycle_check"] = "completed"


def validate_all(data_root: Path) -> ValidationReport:
    report = ValidationReport()
    institutions = _load_json(data_root / "institutions" / "institutions.json")
    catalog = _load_json(data_root / "course_catalogs" / "bhcc.json")
    equivalencies = _load_json(data_root / "equivalencies" / "mass_transfer.json")
    pathways = _load_json(data_root / "degree_requirements" / "pathways.json")
    req_path = data_root / "degree_requirements" / "pathway_requirements.json"
    pathway_requirements = _load_json(req_path) if req_path.exists() else {"pathways": {}}
    registry = _load_json(data_root / "institutions" / "source_registry.json")

    validate_pathways(pathways, report)
    validate_institutions(institutions, report)
    validate_courses(catalog, report)
    validate_equivalencies(equivalencies, report)
    validate_pathway_requirements(pathway_requirements, report)
    detect_prerequisite_cycles(catalog, report)

    if not registry.get("sources"):
        _append_schema_warning(report, "source_registry has no sources")
    report.stats["source_count"] = len(registry.get("sources", []))

    stale = [s["id"] for s in registry.get("sources", []) if s.get("retrieval_date") != "2026-12-27"]
    if stale:
        _append_schema_warning(report, f"stale source retrieval dates: {stale[:10]}")

    return report
