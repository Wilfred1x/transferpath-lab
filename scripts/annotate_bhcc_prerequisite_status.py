#!/usr/bin/env python3
"""Annotate prerequisite_status on BHCC catalog and sync web/public copy."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from engine.prerequisite_status import annotate_catalog  # noqa: E402
from scripts.acquire_data import sync_web_public_data  # noqa: E402


def main() -> int:
    catalog_path = ROOT / "data" / "course_catalogs" / "bhcc.json"
    catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
    counts = annotate_catalog(catalog)
    catalog_path.write_text(json.dumps(catalog, indent=2), encoding="utf-8")
    sync_web_public_data()
    print(json.dumps({"prerequisite_status_counts": counts}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
