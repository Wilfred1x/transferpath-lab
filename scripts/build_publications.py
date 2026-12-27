#!/usr/bin/env python3
"""Generate publication-grade PDFs and companion Markdown from repository outputs."""

from __future__ import annotations

import hashlib
import json
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RESULTS = ROOT / "research/results"
OUT_PAPER = ROOT / "paper/output"
OUT_WEB = ROOT / "web/public/publications"
OUT_MD = OUT_PAPER / "markdown"

AI_DISCLOSURE = (
    "AI-assisted tools were used during project development, including programming, debugging, "
    "statistical implementation, cross-checking numerical results, and document preparation."
)
AUTHOR_LINE = "Wilfred Assolloh, Bunker Hill Community College"
CONTACT = "wilfred.assolloh@bhcc.edu"

DOCS = [
    ("executive_research_brief", "Executive Research Brief (Preliminary)"),
    ("main_working_paper", "Main Working Paper (Preliminary / Unpublished)"),
    ("technical_appendix", "Technical Appendix"),
    ("algorithm_benchmark_report", "Algorithm Benchmark Report"),
    ("proposed_empirical_study_protocol", "Proposed Empirical Study Protocol (Unapproved)"),
]


def load_benchmark() -> dict:
    p = RESULTS / "benchmark_results.json"
    return json.loads(p.read_text()) if p.exists() else {}


def md_header(title: str) -> str:
    return (
        f"# {title}\n\n"
        f"**Author:** {AUTHOR_LINE}  \n"
        f"**Contact:** {CONTACT}  \n"
        f"**Status:** Preliminary, unpublished research artifact from TransferPath Lab.  \n"
        f"**Generated:** {date.today().isoformat()}  \n\n"
        f"*{AI_DISCLOSURE}*\n\n"
        "---\n\n"
    )


def write_markdown(name: str, body: str) -> Path:
    OUT_MD.mkdir(parents=True, exist_ok=True)
    path = OUT_MD / f"{name}.md"
    path.write_text(body)
    return path


def pdf_from_text(name: str, lines: list[str]) -> Path:
    try:
        from reportlab.lib.pagesizes import letter
        from reportlab.pdfgen import canvas
    except ImportError as exc:
        raise SystemExit("reportlab required: pip install reportlab") from exc

    OUT_PAPER.mkdir(parents=True, exist_ok=True)
    OUT_WEB.mkdir(parents=True, exist_ok=True)
    path = OUT_PAPER / f"{name}.pdf"
    c = canvas.Canvas(str(path), pagesize=letter)
    width, height = letter
    y = height - 50
    for line in lines:
        if y < 50:
            c.showPage()
            y = height - 50
        c.drawString(50, y, line[:110])
        y -= 14
    c.save()
    web_copy = OUT_WEB / f"{name}.pdf"
    web_copy.write_bytes(path.read_bytes())
    return path


def poster_pdf() -> Path:
    try:
        from reportlab.lib.pagesizes import letter
        from reportlab.pdfgen import canvas
    except ImportError as exc:
        raise SystemExit("reportlab required") from exc

    OUT_PAPER.mkdir(parents=True, exist_ok=True)
    OUT_WEB.mkdir(parents=True, exist_ok=True)
    path = OUT_PAPER / "academic_research_poster.pdf"
    c = canvas.Canvas(str(path), pagesize=letter)
    w, h = letter
    c.setFont("Helvetica-Bold", 18)
    c.drawString(40, h - 50, "TransferPath Lab")
    c.setFont("Helvetica", 11)
    c.drawString(40, h - 70, "Information Frictions & Community College Transfer Costs")
    c.drawString(40, h - 90, AUTHOR_LINE)
    c.drawString(40, h - 105, CONTACT)
    c.setFont("Helvetica", 9)
    c.drawString(40, h - 130, "Unofficial decision-support; verified public institutional data only.")
    c.drawString(40, 80, AI_DISCLOSURE[:100])
    c.save()
    (OUT_WEB / "academic_research_poster.pdf").write_bytes(path.read_bytes())
    return path


def main() -> int:
    bench = load_benchmark()
    summary = bench.get("summary", {})
    scenario_n = len(bench.get("scenarios", []))

    bodies = {
        "executive_research_brief": md_header("Executive Research Brief")
        + "## Summary\n\n"
        "TransferPath Lab is an unofficial, client-side decision-support framework for Massachusetts "
        "community college transfer planning. It combines provenance-tagged institutional data, prerequisite "
        "graphs, unofficial degree audits, economic projections from published tuition, and reproducible "
        "algorithm benchmarks on synthetic scenarios.\n\n"
        f"Latest benchmark bundle reports **{scenario_n}** synthetic archetypes. "
        f"Aggregate feasibility (baseline scheduler): {summary.get('baseline_feasible_rate', 'see JSON')}.\n",
        "main_working_paper": md_header("Working Paper")
        + "## Research framing\n\n"
        "This working paper connects transfer credit loss and advising frictions (see verified literature review) "
        "to a transparent computational model. No human subjects data are included.\n\n"
        "## Methods\n\n"
        "Data acquisition from public pages with full provenance; dual Python/TypeScript engines; MILP scheduling "
        "where SciPy is available; GitHub Pages deployment without a backend.\n",
        "technical_appendix": md_header("Technical Appendix")
        + "## Engine modules\n\n"
        "- `engine/prerequisite_graph.py` — DAG and cycle detection\n"
        "- `engine/degree_audit.py` — unofficial pathway audit\n"
        "- `engine/scheduler.py` / `engine/optimizer.py` — baseline and MILP\n"
        "- `engine/economic_model.py` — tuition projections\n"
        "- `engine/benchmarking.py` — synthetic scenario harness\n",
        "algorithm_benchmark_report": md_header("Algorithm Benchmark Report")
        + f"Source: `research/results/benchmark_results.json` (generated {bench.get('generated_at', 'n/a')}).\n\n"
        f"```json\n{json.dumps(summary, indent=2)[:3000]}\n```\n",
        "proposed_empirical_study_protocol": md_header("Proposed Empirical Study Protocol")
        + "**PROPOSED & UNAPPROVED — NO HUMAN SUBJECTS RECRUITED, NO IRB APPROVAL CLAIMED.**\n\n"
        "See `research/study_protocol/proposed_empirical_study_protocol.md` for full protocol text.\n",
    }

    OUT_WEB.mkdir(parents=True, exist_ok=True)
    manifest = []
    for stem, title in DOCS:
        md_path = write_markdown(stem, bodies[stem])
        shutil_copy_md = OUT_WEB / f"{stem}.md"
        shutil_copy_md.write_text(md_path.read_text())
        pdf_path = pdf_from_text(
            stem,
            [title, AUTHOR_LINE, CONTACT, "", *bodies[stem].replace("#", "").split("\n")[:40]],
        )
        digest = hashlib.sha256(pdf_path.read_bytes()).hexdigest()
        manifest.append({"file": pdf_path.name, "sha256": digest, "pages": "see pdftotext"})

    poster_body = md_header("Academic Research Poster") + (
        "## Poster summary\n\n"
        "One-page poster overview of **TransferPath Lab**: unofficial Massachusetts transfer decision support, "
        "provenance-tagged institutional data, prerequisite graphs, pathway audits with OR-requirement groups, "
        "economic projections from verified tuition only, and reproducible scheduling benchmarks.\n\n"
        f"Latest synthetic benchmark scenarios in bundle: **{scenario_n}**.\n"
    )
    write_markdown("academic_research_poster", poster_body)
    (OUT_WEB / "academic_research_poster.md").write_text((OUT_MD / "academic_research_poster.md").read_text())

    poster = poster_pdf()
    manifest.append(
        {
            "file": poster.name,
            "sha256": hashlib.sha256(poster.read_bytes()).hexdigest(),
        }
    )

    manifest_path = OUT_PAPER / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2))
    (OUT_WEB / "manifest.json").write_text(manifest_path.read_text())
    print(f"Wrote {len(manifest)} PDFs to {OUT_PAPER} and {OUT_WEB}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
