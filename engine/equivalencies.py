"""Transfer equivalency lookup."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any


@dataclass
class EquivalencyIndex:
    records: list[dict[str, Any]]

    @classmethod
    def from_json(cls, payload: dict[str, Any]) -> EquivalencyIndex:
        return cls(records=payload.get("records", []))

    def lookup(self, course_id: str, destination_institution_id: str) -> dict[str, Any] | None:
        for rec in self.records:
            if (
                rec.get("source_course_id") == course_id
                and rec.get("destination_institution_id") == destination_institution_id
            ):
                return rec
        return None

    def search(
        self,
        query: str = "",
        destination: str | None = None,
        classification: str | None = None,
    ) -> list[dict[str, Any]]:
        q = query.lower().strip()
        out = []
        for rec in self.records:
            if destination and rec.get("destination_institution_id") != destination:
                continue
            if classification and rec.get("classification") != classification:
                continue
            hay = f"{rec.get('source_course_id','')} {rec.get('destination_course_code','')}".lower()
            if q and q not in hay:
                continue
            out.append(rec)
        return out
