#!/usr/bin/env python3
"""End-to-end local pipeline: acquire → validate."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def run(cmd: list[str]) -> None:
    print("+", " ".join(cmd))
    subprocess.check_call(cmd, cwd=ROOT)


def main() -> int:
    run([sys.executable, "scripts/acquire_data.py"])
    run([sys.executable, "scripts/validate_data.py"])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
