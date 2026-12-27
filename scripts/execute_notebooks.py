#!/usr/bin/env python3
"""Execute notebook code cells in-process (nbconvert fallback for CI)."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def execute_notebook(path: Path) -> None:
    nb = json.loads(path.read_text())
    g = {"__name__": "__main__"}
    sys.path.insert(0, str(ROOT))
    for i, cell in enumerate(nb.get("cells", [])):
        if cell.get("cell_type") != "code":
            continue
        source = "".join(cell.get("source", []))
        try:
            exec(compile(source, f"{path.name}:cell{i}", "exec"), g, g)  # noqa: S102
            cell["outputs"] = [{"output_type": "stream", "name": "stdout", "text": ["ok\n"]}]
            cell["execution_count"] = i + 1
        except Exception as exc:
            cell["outputs"] = [
                {
                    "output_type": "error",
                    "ename": type(exc).__name__,
                    "evalue": str(exc),
                    "traceback": [str(exc)],
                }
            ]
            path.write_text(json.dumps(nb, indent=1))
            raise
    path.write_text(json.dumps(nb, indent=1))
    print(f"Executed {path.name}")


def main() -> int:
    for nb in sorted((ROOT / "research/notebooks").glob("*.ipynb")):
        execute_notebook(nb)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
