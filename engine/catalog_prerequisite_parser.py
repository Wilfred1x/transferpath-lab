"""Parse BHCC catalog prerequisite prose into prerequisite AST nodes."""

from __future__ import annotations

import re
from html import unescape
from typing import Any

CODE_RE = re.compile(r"\b([A-Z]{2,5})-(\d{3}[A-Za-z]?)\b", re.I)
MIN_GRADE_RE = re.compile(
    r"(?:minimum|min\.?)\s+grade\s+(?:of\s+)?([A-F][+-]?)|grade\s+of\s+([A-F][+-]?)\s+or\s+higher",
    re.I,
)
_GRADE_OR_PLACEHOLDER = "\u0001"


def _mask_grade_or_phrases(text: str) -> str:
    text = re.sub(r"\bor\s+higher\b", f"{_GRADE_OR_PLACEHOLDER}or higher", text, flags=re.I)
    text = re.sub(r"\bor\s+better\b", f"{_GRADE_OR_PLACEHOLDER}or better", text, flags=re.I)
    return text


def _unmask_grade_or_phrases(text: str) -> str:
    return text.replace(_GRADE_OR_PLACEHOLDER, "")


def _clean_text(raw: str) -> str:
    text = unescape(raw or "")
    text = text.replace("\u00a0", " ").replace("&#160;", " ")
    text = re.sub(r"\s+", " ", text).strip()
    return text


def catalog_code_to_bhcc(code: str) -> str:
    """MAT-281 -> MAT 281"""
    m = CODE_RE.search(code.replace(" ", "-"))
    if not m:
        return code.strip().upper()
    return f"{m.group(1).upper()} {m.group(2).upper()}"


def extract_min_grade(text: str) -> str | None:
    for m in MIN_GRADE_RE.finditer(text):
        g = m.group(1) or m.group(2)
        if g:
            return g.upper()
    return None


def _course_node(code: str, text: str) -> dict[str, Any]:
    node: dict[str, Any] = {"kind": "COURSE", "course_code": catalog_code_to_bhcc(code)}
    mg = extract_min_grade(text)
    if mg:
        node["min_grade"] = mg
    return node


def _normalize_prereq_prose(text: str) -> str:
    """Strip trailing catalog grade qualifiers that are not separate requirement clauses."""
    text = _clean_text(text)
    text = re.sub(r";\s*minimum\s+grade\s+[A-F][+-]?\.?$", "", text, flags=re.I)
    text = re.sub(r",\s*minimum\s+grade\s+[A-F][+-]?\.?$", "", text, flags=re.I)
    return text.strip()


def _split_and_clauses(text: str) -> list[str]:
    parts = re.split(r"\s*;\s*|\s+and\s+", text, flags=re.I)
    return [p.strip() for p in parts if p.strip()]


def _parse_conjunction_segment(segment: str) -> dict[str, Any] | None:
    segment = _clean_text(segment)
    if re.search(r"\s+and\s+", segment, re.I) and CODE_RE.search(segment):
        codes = CODE_RE.findall(segment)
        if len(codes) >= 2 and not re.search(r";\s*or\s+", segment, re.I):
            pieces = re.split(r"\s+and\s+", segment, flags=re.I)
            nodes: list[dict[str, Any]] = []
            for piece in pieces:
                node = _parse_or_clause(piece)
                if node is None:
                    return None
                if node.get("kind") != "TRUE":
                    nodes.append(node)
            if len(nodes) == 1:
                return nodes[0]
            if nodes:
                return {"kind": "AND", "children": nodes}
    return _parse_or_clause(segment)


def _parse_or_group(text: str) -> dict[str, Any] | None:
    text = _unmask_grade_or_phrases(_clean_text(text))
    if not text:
        return None
    masked = _mask_grade_or_phrases(text)
    if re.search(r";\s*or\s+", masked, re.I):
        segments = [_unmask_grade_or_phrases(s) for s in re.split(r";\s*or\s+", masked, flags=re.I)]
    elif re.search(r"\s+or\s+", masked, re.I) and len(CODE_RE.findall(text)) > 1:
        segments = [_unmask_grade_or_phrases(s) for s in re.split(r"\s+or\s+", masked, flags=re.I)]
    else:
        segments = [text]
    children: list[dict[str, Any]] = []
    for seg in segments:
        seg = seg.strip()
        if not seg:
            continue
        node = _parse_conjunction_segment(seg)
        if node is None:
            return None
        if node.get("kind") != "TRUE":
            children.append(node)
    if not children:
        return {"kind": "TRUE"}
    if len(children) == 1:
        return children[0]
    return {"kind": "OR", "children": children}


def _parse_or_clause(clause: str) -> dict[str, Any] | None:
    clause = _clean_text(clause)
    if not clause:
        return None
    lowered = clause.lower()
    if lowered in {"none", "none.", "n/a", "not applicable"}:
        return {"kind": "TRUE"}
    if re.search(r"\bno\s+prerequisites?\b", lowered):
        return {"kind": "TRUE"}
    if "placement" in lowered and not CODE_RE.search(clause):
        return {"kind": "PLACEMENT", "test": "catalog_placement"}
    if re.search(r"\bpermission\b", lowered):
        return {"kind": "PERMISSION"}
    if re.search(r"\bcredits?\s+from\s+core\s+requirements", lowered):
        return {"kind": "PERMISSION"}

    codes = CODE_RE.findall(clause)
    if not codes:
        return None

    masked_clause = _mask_grade_or_phrases(clause)
    or_parts = re.split(r"\s+or\s+", masked_clause, flags=re.I)
    or_segments = [_unmask_grade_or_phrases(p.strip()) for p in or_parts if p.strip()]
    if len(or_segments) > 1:
        children: list[dict[str, Any]] = []
        for seg in or_segments:
            seg_codes = CODE_RE.findall(seg)
            if not seg_codes:
                if "placement" in seg.lower():
                    children.append({"kind": "PLACEMENT", "test": "catalog_placement"})
                continue
            c0 = seg_codes[0]
            children.append(_course_node(f"{c0[0]}-{c0[1]}", seg))
        if len(children) == 1:
            return children[0]
        if children:
            return {"kind": "OR", "children": children}

    c0 = codes[0]
    return _course_node(f"{c0[0]}-{c0[1]}", clause)


def parse_prerequisite_text(text: str | None) -> dict[str, Any] | None:
    """Return AST for prerequisites, TRUE for verified none, None if ambiguous."""
    if text is None:
        return {"kind": "TRUE"}
    cleaned = _clean_text(text)
    if not cleaned:
        return {"kind": "TRUE"}
    lowered = cleaned.lower()
    if lowered in {"none", "none.", "n/a", "not applicable"} or re.search(r"\bno\s+prerequisites?\b", lowered):
        return {"kind": "TRUE"}

    cleaned = _normalize_prereq_prose(cleaned)
    if re.search(r";\s+and\s+", cleaned, re.I) or re.search(r";\s*or\s+", cleaned, re.I):
        and_clauses = re.split(r"\s*;\s+and\s+", cleaned, flags=re.I)
        nodes: list[dict[str, Any]] = []
        for clause in and_clauses:
            node = _parse_or_group(clause)
            if node is None:
                return None
            if node.get("kind") != "TRUE":
                nodes.append(node)
    else:
        node = _parse_or_group(cleaned)
        if node is None:
            return None
        nodes = [] if node.get("kind") == "TRUE" else [node]

    if not nodes:
        return {"kind": "TRUE"}
    if len(nodes) == 1:
        return nodes[0]
    return {"kind": "AND", "children": nodes}


def combine_section_text(sections: dict[str, str]) -> str:
    parts: list[str] = []
    for key in (
        "prerequisites",
        "prerequisite",
        "corequisites",
        "corequisite",
        "pre/corequisites",
        "pre/corequisite",
        "placement",
    ):
        val = sections.get(key)
        if val:
            parts.append(val)
    return " ".join(parts).strip()


def ast_from_catalog_sections(sections: dict[str, str]) -> tuple[dict[str, Any] | None, dict[str, Any] | None]:
    """Build prerequisites_ast and corequisites_ast from parsed HTML sections."""
    prereq_parts: list[str] = []
    coreq_parts: list[str] = []
    for key, val in sections.items():
        if "coreq" in key or "pre/coreq" in key:
            coreq_parts.append(val)
        elif "prereq" in key:
            prereq_parts.append(val)
        elif key == "placement":
            prereq_parts.append(val)

    prereq_text = " ; ".join(prereq_parts).strip() or None
    coreq_text = " ; ".join(coreq_parts).strip() or None
    prereq_ast = parse_prerequisite_text(prereq_text) if prereq_text else {"kind": "TRUE"}
    coreq_ast = parse_prerequisite_text(coreq_text) if coreq_text else None
    return prereq_ast, coreq_ast
