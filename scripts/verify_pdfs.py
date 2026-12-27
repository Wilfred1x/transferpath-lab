#!/usr/bin/env python3
"""Verify generated publication PDFs (text extraction and contact email)."""

from __future__ import annotations

import hashlib
import json
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PDF_DIR = ROOT / "paper/output"
CONTACT = "wilfred.assolloh@bhcc.edu"
FORBIDDEN = "@gmail.com"


def extract_text(path: Path) -> str:
    if shutil.which("pdftotext"):
        proc = subprocess.run(
            ["pdftotext", str(path), "-"],
            check=False,
            capture_output=True,
            text=True,
        )
        if proc.returncode == 0:
            return proc.stdout
    try:
        from pypdf import PdfReader
    except ImportError as exc:
        raise RuntimeError("Install poppler-utils (pdftotext) or pip install pypdf") from exc
    reader = PdfReader(str(path))
    return "\n".join((page.extract_text() or "") for page in reader.pages)


def page_count(path: Path) -> int:
    text = extract_text(path)
    if FORBIDDEN in text.lower():
        raise AssertionError(f"Forbidden address in {path.name}")
    try:
        from pypdf import PdfReader

        return len(PdfReader(str(path)).pages)
    except ImportError:
        return max(1, len([ln for ln in text.splitlines() if ln.strip()]) // 40)


def main() -> int:
    manifest = []
    for pdf in sorted(PDF_DIR.glob("*.pdf")):
        sha = hashlib.sha256(pdf.read_bytes()).hexdigest()
        text = extract_text(pdf)
        if FORBIDDEN in text.lower():
            raise SystemExit(f"Gmail found in {pdf.name}")
        pages = page_count(pdf)
        manifest.append({"file": pdf.name, "sha256": sha, "pages": pages, "has_contact": CONTACT in text})
        print(pdf.name, "pages", pages, "sha256", sha[:16])
    out = PDF_DIR / "pdf_verification.json"
    out.write_text(json.dumps(manifest, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
