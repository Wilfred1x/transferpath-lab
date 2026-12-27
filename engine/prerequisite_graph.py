"""Prerequisite graph utilities (Milestone 2 parity with web/src/engine/prerequisiteGraph.ts)."""

from __future__ import annotations

from typing import Any


def course_deps(node: Any, courses_map: dict[str, Any]) -> set[str]:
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
            out |= course_deps(child, courses_map)
        return out
    return set()


def build_adjacency(catalog: dict[str, Any]) -> dict[str, set[str]]:
    courses = {c["id"]: c for c in catalog.get("courses", [])}
    adj: dict[str, set[str]] = {cid: set() for cid in courses}
    for cid, course in courses.items():
        for dep in course_deps(course.get("prerequisites_ast"), courses):
            if dep in courses:
                adj[cid].add(dep)
    return adj


def detect_prerequisite_cycles(catalog: dict[str, Any]) -> list[str]:
    courses = {c["id"]: c for c in catalog.get("courses", [])}
    adj = build_adjacency(catalog)
    errors: list[str] = []
    visited: set[str] = set()
    stack: set[str] = set()

    def dfs(cid: str) -> None:
        if cid in stack:
            errors.append(f"prerequisite cycle detected involving {cid}")
            return
        if cid in visited:
            return
        visited.add(cid)
        stack.add(cid)
        for d in adj.get(cid, ()):
            dfs(d)
        stack.remove(cid)

    for cid in courses:
        dfs(cid)
    return errors


def topological_order(catalog: dict[str, Any]) -> list[str] | None:
    """Kahn's algorithm; returns None if cycle."""
    courses = {c["id"]: c for c in catalog.get("courses", [])}
    adj = build_adjacency(catalog)
    in_degree = {cid: 0 for cid in courses}
    for cid, deps in adj.items():
        for d in deps:
            in_degree[cid] += 1
    queue = [cid for cid, deg in in_degree.items() if deg == 0]
    queue.sort()
    order: list[str] = []
    while queue:
        cid = queue.pop(0)
        order.append(cid)
        for other, deps in adj.items():
            if cid in deps:
                in_degree[other] -= 1
                if in_degree[other] == 0:
                    queue.append(other)
        queue.sort()
    if len(order) != len(courses):
        return None
    return order
