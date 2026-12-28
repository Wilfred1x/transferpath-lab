#!/usr/bin/env python3
"""Verify complete PDF bundle, evidence labels, extraction and web copies."""

from __future__ import annotations

import hashlib
import json
import re
import shutil
import subprocess
from pathlib import Path

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
PDF_DIR = ROOT / "paper/output"
WEB_DIR = ROOT / "web/public/publications"
CONTACT = "wilfred.assolloh@bhcc.edu"
FORBIDDEN = "@gmail.com"
EXPECTED_STEMS = {
    "executive_research_brief", "main_working_paper", "technical_appendix",
    "algorithm_benchmark_report", "proposed_empirical_study_protocol", "academic_research_poster",
}


def extract_text(path: Path) -> str:
    if shutil.which("pdftotext"):
        proc = subprocess.run(
            ["pdftotext", str(path), "-"],
            check=False, capture_output=True, text=True,
        )
        if proc.returncode == 0:
            return proc.stdout
    return "\n".join((page.extract_text() or "") for page in PdfReader(str(path)).pages)


def page_count(path: Path) -> int:
    return len(PdfReader(str(path)).pages)


def require(condition, message):
    if not condition:
        raise AssertionError(message)


def main() -> int:
    pdfs = sorted(PDF_DIR.glob("*.pdf"))
    require({p.stem for p in pdfs} == EXPECTED_STEMS, "Missing or unexpected publication PDFs")
    published = json.loads((PDF_DIR / "manifest.json").read_text(encoding="utf-8"))
    require(len(published) == len(EXPECTED_STEMS), "Manifest does not list exactly six documents")
    committed = {entry["file"]: entry for entry in published}
    require((PDF_DIR / "manifest.json").read_bytes() == (WEB_DIR / "manifest.json").read_bytes(),
            "Web publication manifest differs")
    report = []
    for pdf in pdfs:
        sha = hashlib.sha256(pdf.read_bytes()).hexdigest()
        text = extract_text(pdf)
        compact = " ".join(text.split())
        folded = compact.lower()
        pages = page_count(pdf)
        words = len(re.findall(r"\S+", compact))
        require(FORBIDDEN not in folded, f"Forbidden personal email in {pdf.name}")
        require(CONTACT in text, f"School contact missing from {pdf.name}")
        require(pages >= 2 and words >= 500, f"{pdf.name} is not a substantive multi-page document")
        require("ai-assisted tools" in folded, f"AI disclosure missing in {pdf.name}")
        require("synthetic" in folded and "milp" in folded,
                f"Synthetic benchmark labels missing in {pdf.name}")
        require("baseline feasible" in folded and "advanced feasible" in folded,
                f"Benchmark chart missing in {pdf.name}")
        require("verified records" in folded and "course rows" in folded,
                f"Source coverage missing in {pdf.name}")
        require("https://doi.org/" in folded, f"Literature citations missing in {pdf.name}")
        require("limitations" in folded or "boundar" in folded,
                f"Limitations disclosure missing in {pdf.name}")
        require(committed.get(pdf.name, {}).get("sha256") == sha
                and committed[pdf.name]["pages"] == pages, f"Manifest mismatch: {pdf.name}")
        require((WEB_DIR / pdf.name).read_bytes() == pdf.read_bytes(),
                f"Web PDF differs: {pdf.name}")
        require((WEB_DIR / f"{pdf.stem}.md").read_bytes()
                == (PDF_DIR / "markdown" / f"{pdf.stem}.md").read_bytes(),
                f"Web Markdown differs: {pdf.stem}")
        require((WEB_DIR / "markdown" / f"{pdf.stem}.md").read_bytes()
                == (PDF_DIR / "markdown" / f"{pdf.stem}.md").read_bytes(),
                f"Legacy web Markdown differs: {pdf.stem}")
        if pdf.stem == "proposed_empirical_study_protocol":
            require("no human subjects recruited" in folded and "no irb approval claimed" in folded,
                    "Proposed protocol missing ethics gate")
        report.append({"file": pdf.name, "sha256": sha, "pages": pages, "words": words, "has_contact": True})
        print(pdf.name, "pages", pages, "words", words, "sha256", sha[:16])
    (PDF_DIR / "pdf_verification.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
