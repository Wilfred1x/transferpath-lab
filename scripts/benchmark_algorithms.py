#!/usr/bin/env python3
"""Run synthetic scenario benchmarks and write research outputs."""

from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from engine.benchmarking import load_and_run  # noqa: E402


def main() -> int:
    results = load_and_run(ROOT)
    out_dir = ROOT / "research" / "results"
    out_dir.mkdir(parents=True, exist_ok=True)
    json_path = out_dir / "benchmark_results.json"
    csv_path = out_dir / "benchmark_summary.csv"
    json_path.write_text(json.dumps(results, indent=2), encoding="utf-8")

    with csv_path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(results["rows"][0].keys()) if results["rows"] else [])
        writer.writeheader()
        for row in results["rows"]:
            writer.writerow(row)

    print(json.dumps({"json": str(json_path), "csv": str(csv_path), "scenarios": len(results["rows"])}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
