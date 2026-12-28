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


def load_bhcc_coverage() -> dict:
    p = ROOT / "data/course_catalogs/bhcc.json"
    if not p.exists():
        return {"total": 0, "unverified_missing": 0, "verified": 0, "verified_none": 0, "developmental": 0}
    catalog = json.loads(p.read_text())
    courses = catalog.get("courses", []) if isinstance(catalog, dict) else catalog
    counts = {"total": len(courses), "unverified_missing": 0, "verified": 0, "verified_none": 0, "developmental": 0}
    for c in courses:
        status = c.get("prerequisite_status", "unverified_missing")
        if status in counts:
            counts[status] += 1
        if c.get("developmental"):
            counts["developmental"] += 1
    return counts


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
    _width, height = letter
    y = height - 50
    c.setFont("Helvetica", 10)
    for line in lines:
        if y < 50:
            c.showPage()
            c.setFont("Helvetica", 10)
            y = height - 50
        c.drawString(50, y, line[:105])
        y -= 13
    c.save()
    web_copy = OUT_WEB / f"{name}.pdf"
    web_copy.write_bytes(path.read_bytes())
    return path


def poster_pdf(scenario_n: int, cov: dict) -> Path:
    try:
        from reportlab.lib.pagesizes import letter
        from reportlab.pdfgen import canvas
    except ImportError as exc:
        raise SystemExit("reportlab required") from exc

    OUT_PAPER.mkdir(parents=True, exist_ok=True)
    OUT_WEB.mkdir(parents=True, exist_ok=True)
    path = OUT_PAPER / "academic_research_poster.pdf"
    c = canvas.Canvas(str(path), pagesize=letter)
    _w, h = letter
    c.setFont("Helvetica-Bold", 18)
    c.drawString(40, h - 50, "TransferPath Lab")
    c.setFont("Helvetica", 11)
    c.drawString(40, h - 70, "Information Frictions & Community College Transfer Costs")
    c.drawString(40, h - 90, AUTHOR_LINE)
    c.drawString(40, h - 105, CONTACT)
    c.setFont("Helvetica", 9)
    c.drawString(40, h - 130, "Unofficial decision-support; verified public institutional data only.")
    c.drawString(
        40,
        h - 150,
        f"BHCC catalog: {cov['total']} courses ({cov['verified']} verified prereqs, "
        f"{cov['verified_none']} verified none, {cov['unverified_missing']} unverified).",
    )
    c.drawString(
        40,
        h - 166,
        f"Synthetic benchmarks: {scenario_n} archetypes (actual scheduled credits x $289/cr; pools vary).",
    )
    c.drawString(40, 80, AI_DISCLOSURE[:100])
    c.save()
    (OUT_WEB / "academic_research_poster.pdf").write_bytes(path.read_bytes())
    return path


def _fmt_cost(val: float | None) -> str:
    return f"${val:,.0f}" if val is not None else "n/a"


def main() -> int:
    bench = load_benchmark()
    summary = bench.get("summary", {})
    rows = bench.get("rows", [])
    scenario_n = summary.get("scenario_count", len(rows))
    comparable_n = sum(1 for r in rows if r.get("baseline_feasible") and r.get("advanced_feasible"))
    cov = load_bhcc_coverage()

    sample_lines = []
    for r in rows:
        b_cost = _fmt_cost(r.get("baseline_cost_usd"))
        a_cost = _fmt_cost(r.get("advanced_cost_usd"))
        sample_lines.append(
            f"- `{r.get('scenario_id')}`: pool={r.get('course_pool_size')} "
            f"({r.get('remaining_pool_credits')} cr rem) | "
            f"base={r.get('baseline_terms')}t / {r.get('baseline_scheduled_credits')}cr / {b_cost} | "
            f"adv={r.get('advanced_terms')}t / {r.get('advanced_scheduled_credits')}cr / {a_cost}"
        )

    bodies = {
        "executive_research_brief": md_header("Executive Research Brief")
        + "## Summary\n\n"
        "TransferPath Lab is an unofficial, client-side decision-support framework for Massachusetts "
        "community college transfer planning. It combines provenance-tagged institutional data, prerequisite "
        "graphs, unofficial degree audits, economic projections from published tuition, and reproducible "
        "algorithm benchmarks on synthetic scenarios.\n\n"
        f"Latest benchmark bundle reports **{scenario_n}** synthetic archetypes "
        f"(actual scheduled credits priced at BHCC's published $289/cr rate; "
        "scenario pools vary from 5 to 15 courses). "
        f"Aggregate feasibility (baseline scheduler): {summary.get('baseline_feasible_rate', 'see JSON'):.4f}; "
        f"advanced scheduler: {summary.get('advanced_feasible_rate', 'see JSON'):.4f}. "
        f"Pairwise comparable scenarios (both baseline and optimizer feasible): **{comparable_n} of {scenario_n}**.\n\n"
        f"BHCC catalog coverage: **{cov['total']}** courses "
        f"({cov['verified']} verified prereqs, {cov['verified_none']} verified none, "
        f"{cov['unverified_missing']} unverified/missing, {cov['developmental']} developmental).\n",
        "main_working_paper": md_header("Working Paper")
        + "## Research framing\n\n"
        "This working paper connects transfer credit loss and advising frictions (see verified literature review) "
        "to a transparent computational model. No human subjects data are included.\n\n"
        "## Methods & Coverage Disclosures\n\n"
        "Data acquisition from public pages with full provenance; dual Python/TypeScript engines; MILP scheduling "
        "where SciPy is available; GitHub Pages deployment without a backend. "
        f"Current BHCC catalog includes {cov['total']} courses; {cov['unverified_missing']} "
        f"({(cov['unverified_missing'] / cov['total'] * 100) if cov['total'] else 0:.1f}%) have unverified/missing "
        "prerequisite metadata. Missing university tuition is preserved as null (never coerced to $0). "
        "Benchmark tuition uses actual scheduled credits rather than fixed 12-credit term assumptions.\n",
        "technical_appendix": md_header("Technical Appendix")
        + "## Engine modules\n\n"
        "- `engine/prerequisite_graph.py` — DAG, reverse adjacency, and cycle detection\n"
        "- `engine/academic_progress.py` — normalized grade/status rules (F/W/I/IP excluded from completion)\n"
        "- `engine/degree_audit.py` — unofficial pathway audit\n"
        "- `engine/scheduler.py` / `engine/optimizer.py` — baseline and MILP\n"
        "- `engine/economic_model.py` — tuition projections (null preserved; negative inputs rejected)\n"
        "- `engine/benchmarking.py` — synthetic scenario harness (actual scheduled credits x rate)\n",
        "algorithm_benchmark_report": md_header("Algorithm Benchmark Report")
        + f"Source: `research/results/benchmark_results.json` ({scenario_n} synthetic scenarios; "
        f"{comparable_n} with both baseline and optimizer feasible; "
        "actual scheduled credits x $289/cr).\n\n"
        "Note: Course pool sizes vary across archetypes (5–15 courses); "
        "credit totals and costs are NOT apples-to-apples across different archetypes.\n\n"
        f"```json\n{json.dumps(summary, indent=2)[:3000]}\n```\n\n"
        "## Scenario Results\n\n"
        + "\n".join(sample_lines)
        + "\n",
        "proposed_empirical_study_protocol": md_header("Proposed Empirical Study Protocol")
        + "**PROPOSED & UNAPPROVED — NO HUMAN SUBJECTS RECRUITED, NO IRB APPROVAL CLAIMED.**\n\n"
        "See `research/study_protocol/proposed_empirical_study_protocol.md` for full protocol text.\n",
    }

    OUT_WEB.mkdir(parents=True, exist_ok=True)
    manifest = []
    for stem, title in DOCS:
        md_path = write_markdown(stem, bodies[stem])
        (OUT_WEB / f"{stem}.md").write_text(md_path.read_text())
        pdf_lines = [title, AUTHOR_LINE, CONTACT, "", *bodies[stem].replace("#", "").split("\n")]
        pdf_path = pdf_from_text(stem, pdf_lines)
        digest = hashlib.sha256(pdf_path.read_bytes()).hexdigest()
        manifest.append({"file": pdf_path.name, "sha256": digest, "pages": "see pdftotext"})

    poster_body = md_header("Academic Research Poster") + (
        "## Poster summary\n\n"
        "One-page poster overview of **TransferPath Lab**: unofficial Massachusetts transfer decision support, "
        "provenance-tagged institutional data, prerequisite graphs, pathway audits with OR-requirement groups, "
        "economic projections from verified tuition only, and reproducible scheduling benchmarks.\n\n"
        f"Latest synthetic benchmark scenarios in bundle: **{scenario_n}** "
        f"(actual scheduled credits x $289/cr; pools vary from 5 to 15 courses).\n\n"
        f"BHCC catalog coverage: **{cov['total']}** courses "
        f"({cov['verified']} verified prereqs, {cov['verified_none']} verified none, "
        f"{cov['unverified_missing']} unverified/missing).\n"
    )
    write_markdown("academic_research_poster", poster_body)
    (OUT_WEB / "academic_research_poster.md").write_text((OUT_MD / "academic_research_poster.md").read_text())

    poster = poster_pdf(scenario_n, cov)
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
