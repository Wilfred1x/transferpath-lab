"""Shared provenance metadata helpers."""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Any

RETRIEVAL_DATE = "2026-12-27"


@dataclass
class Provenance:
    source_institution: str
    source_url: str
    publication_date: str | None = None
    retrieval_date: str = RETRIEVAL_DATE
    catalog_year: str | None = None
    effective_date: str | None = None
    record_version: str = "1.0.0"
    verification_status: str = "verified"  # verified|partial|unverified|unknown
    known_limitations: list[str] = field(default_factory=list)
    collection_method: str = "automated_http_fetch"

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def merge_provenance(base: dict[str, Any], **kwargs: Any) -> dict[str, Any]:
    out = dict(base)
    out.update(kwargs)
    return out
