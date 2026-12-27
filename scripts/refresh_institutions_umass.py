#!/usr/bin/env python3
"""Re-parse institutions.json tuition from cached raw HTML snapshots."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts.acquire_data import build_institutions, sync_web_public_data  # noqa: E402


def main() -> int:
    fetch_log = []
    payload = build_institutions(fetch_log)
    out = ROOT / "data" / "institutions" / "institutions.json"
    out.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    umass = next(i for i in payload["institutions"] if i["id"] == "umass-amherst")
    per = umass.get("tuition_fees", {}).get("per_credit", {})
    sync_web_public_data()
    print(json.dumps({"umass_per_credit_total_usd": per.get("total_usd"), "source": umass["provenance"]["source_url"]}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
