#!/usr/bin/env python3
"""Run data validation and write quality report."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from engine.validation import validate_all  # noqa: E402
from scripts.acquire_data import sync_web_public_data  # noqa: E402


def main() -> int:
    report = validate_all(ROOT / "data")
    out = ROOT / "data" / "processed" / "data_quality_report.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report.to_dict(), indent=2), encoding="utf-8")
    sync_web_public_data()
    print(json.dumps(report.to_dict(), indent=2))
    return 0 if report.ok() else 1


if __name__ == "__main__":
    raise SystemExit(main())
