"""Literature verification smoke test."""

from __future__ import annotations

import json
from pathlib import Path


def test_verify_literature_script():
    root = Path(__file__).resolve().parents[1]
    report_path = root / "research/literature_review/verification_report.json"
    seeds_path = root / "research/literature_review/literature_seeds.json"
    report = json.loads(report_path.read_text())
    seeds = json.loads(seeds_path.read_text())
    assert report["error_count"] == 0, report.get("errors")
    assert report["verified_count"] == len(seeds["seeds"])
