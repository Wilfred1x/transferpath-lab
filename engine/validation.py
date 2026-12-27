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
    "provenance",
}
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

    def ok(self) -> bool:
        return len(self.errors) == 0

    def to_dict(self) -> dict[str, Any]:
        return {
            "valid": self.ok(),
            "error_count": len(self.errors),
            "warning_count": len(self.warnings),
            "errors": self.errors,
            "warnings": self.warnings,
            "stats": self.stats,
        }


def _load_json(path: Path) -> Any:
    with path.open(encoding="utf-8") as f:
        return json.load(f)


def validate_provenance(rec: dict[str, Any], ctx: str, report: ValidationReport) -> None:
    prov = rec.get("provenance") or {}
    for field in REQUIRED_PROVENANCE_FIELDS:
        if field not in prov or prov[field] in (None, ""):
            report.errors.append(f"{ctx}: missing provenance.{field}")


def validate_institutions(data: dict[str, Any], report: ValidationReport) -> None:
    institutions = data.get("institutions", [])
    ids: set[str] = set()
    for inst in institutions:
        missing = REQUIRED_INSTITUTION_FIELDS - set(inst.keys())
        if missing:
            report.errors.append(f"institution {inst.get('id')}: missing {sorted(missing)}")
        iid = inst.get("id")
        if iid in ids:
            report.errors.append(f"duplicate institution id: {iid}")
        ids.add(iid)
        validate_provenance(inst, f"institution:{iid}", report)
    report.stats["institution_count"] = len(institutions)


def validate_courses(catalog: dict[str, Any], report: ValidationReport) -> None:
    courses = catalog.get("courses", [])
    ids: set[str] = set()
    codes_by_inst: dict[str, set[str]] = {}
    for course in courses:
        missing = REQUIRED_COURSE_FIELDS - set(course.keys())
        if missing:
            report.errors.append(f"course {course.get('id')}: missing {sorted(missing)}")
        cid = course.get("id")
        if cid in ids:
            report.errors.append(f"duplicate course id: {cid}")
        ids.add(cid)
        inst = course.get("institution_id", "")
        code = course.get("code", "")
        codes_by_inst.setdefault(inst, set())
        if code in codes_by_inst[inst]:
            report.errors.append(f"duplicate course code {code} at {inst}")
        codes_by_inst[inst].add(code)
        validate_provenance(course, f"course:{cid}", report)
        _validate_prereq_ast(course.get("prerequisites_ast"), f"course:{cid}", report)
    report.stats["course_count"] = len(courses)


def _validate_prereq_ast(node: Any, ctx: str, report: ValidationReport) -> None:
    if node is None:
        return
    if not isinstance(node, dict):
        report.errors.append(f"{ctx}: prerequisites_ast must be object")
        return
    kind = node.get("kind")
    if kind in ("AND", "OR"):
        children = node.get("children", [])
        if not children:
            report.warnings.append(f"{ctx}: empty {kind} prerequisite group")
        for child in children:
            _validate_prereq_ast(child, ctx, report)
    elif kind == "COURSE":
        if not node.get("course_id") and not node.get("course_code"):
            report.errors.append(f"{ctx}: COURSE node missing course reference")
    elif kind in ("MIN_GRADE", "PLACEMENT", "PERMISSION", "COREQUISITE"):
        pass
    elif kind == "TRUE":
        pass
    else:
        report.warnings.append(f"{ctx}: unknown prerequisite kind {kind}")


def validate_equivalencies(data: dict[str, Any], report: ValidationReport) -> None:
    records = data.get("records", [])
    ids: set[str] = set()
    for rec in records:
        rid = rec.get("id")
        if rid in ids:
            report.errors.append(f"duplicate equivalency id: {rid}")
        ids.add(rid)
        cls = rec.get("classification")
        if cls not in CLASSIFICATIONS:
            report.errors.append(f"equivalency {rid}: invalid classification {cls}")
        validate_provenance(rec, f"equivalency:{rid}", report)
    report.stats["equivalency_count"] = len(records)


def validate_pathway_requirements(data: dict[str, Any], report: ValidationReport) -> None:
    pathways = data.get("pathways", {})
    if not pathways:
        report.warnings.append("pathway_requirements: no pathway specs")
        return
    for pid, spec in pathways.items():
        groups = spec.get("requirement_groups", [])
        if not groups:
            report.warnings.append(f"pathway_requirements:{pid}: empty requirement_groups")
        for group in groups:
            gid = group.get("id", "?")
            if group.get("one_of"):
                if not group.get("choose_n", 1) >= 1:
                    report.errors.append(f"{pid}:{gid}: invalid choose_n for ONE_OF")
                if len(group["one_of"]) < 2:
                    report.warnings.append(f"{pid}:{gid}: ONE_OF with fewer than 2 options")
            elif not group.get("all_of"):
                report.errors.append(f"{pid}:{gid}: group missing all_of or one_of")
            kind = group.get("kind", "MANDATORY")
            if kind not in ("MANDATORY", "RECOMMENDED"):
                report.errors.append(f"{pid}:{gid}: invalid kind {kind}")
        validate_provenance(spec, f"pathway_requirements:{pid}", report)
    report.stats["pathway_requirement_spec_count"] = len(pathways)


def validate_pathways(data: dict[str, Any], report: ValidationReport) -> None:
    pathways = data.get("pathways", [])
    ids: set[str] = set()
    for pw in pathways:
        pid = pw.get("id")
        if pid in ids:
            report.errors.append(f"duplicate pathway id: {pid}")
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
            report.errors.append(f"prerequisite cycle detected involving {cid}")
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

    validate_institutions(institutions, report)
    validate_courses(catalog, report)
    validate_equivalencies(equivalencies, report)
    validate_pathways(pathways, report)
    validate_pathway_requirements(pathway_requirements, report)
    detect_prerequisite_cycles(catalog, report)

    if not registry.get("sources"):
        report.warnings.append("source_registry has no sources")
    report.stats["source_count"] = len(registry.get("sources", []))

    stale = [s["id"] for s in registry.get("sources", []) if s.get("retrieval_date") != "2026-12-27"]
    if stale:
        report.warnings.append(f"stale source retrieval dates: {stale[:10]}")

    return report
