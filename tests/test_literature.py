"""Literature verification smoke test."""

from __future__ import annotations

import json
import subprocess
from pathlib import Path


def test_verify_literature_script():
    root = Path(__file__).resolve().parents[1]
    proc = subprocess.run(
        ["python3", "scripts/verify_literature.py"],
        cwd=root,
        check=False,
        capture_output=True,
        text=True,
    )
    assert proc.returncode == 0, proc.stderr
    report = json.loads((root / "research/literature_review/verification_report.json").read_text())
    assert report["error_count"] == 0
    assert report["verified_count"] >= 15
