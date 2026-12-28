#!/usr/bin/env python3
"""Generate evidence-linked academic PDFs, with Markdown companions, from current data."""

from __future__ import annotations

import hashlib
import json
import tomllib
from collections import Counter
from datetime import date
from pathlib import Path
from xml.sax.saxutils import escape

from pypdf import PdfReader
from reportlab.graphics.shapes import Drawing, Line, Rect, String
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    KeepTogether,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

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
REPO = "https://github.com/Wilfred1x/transferpath-lab"
BLUE = colors.HexColor("#133D58")
TEAL = colors.HexColor("#087F80")
GRAY = colors.HexColor("#526475")
LIGHT = colors.HexColor("#EDF4F6")
INK = colors.HexColor("#182E3D")

DOCS = {
    "executive_research_brief": "Executive Research Brief",
    "main_working_paper": "Main Working Paper",
    "technical_appendix": "Technical Appendix",
    "algorithm_benchmark_report": "Algorithm Benchmark Report",
    "proposed_empirical_study_protocol": "Proposed Empirical Study Protocol",
    "academic_research_poster": "Academic Research Poster & Companion Panels",
}

STYLE = getSampleStyleSheet()
STYLE.add(ParagraphStyle(
    "DocTitle", fontName="Helvetica-Bold", fontSize=24, leading=28, textColor=BLUE, spaceAfter=14
))
STYLE.add(ParagraphStyle(
    "DocSubtitle", fontSize=12, leading=17, textColor=GRAY, spaceAfter=12
))
STYLE.add(ParagraphStyle(
    "Section", fontName="Helvetica-Bold", fontSize=15, leading=19, textColor=BLUE, spaceBefore=12, spaceAfter=7
))
STYLE.add(ParagraphStyle(
    "Text", fontSize=10.5, leading=15, textColor=INK, spaceAfter=8
))
STYLE.add(ParagraphStyle(
    "Caption", fontSize=9, leading=12, textColor=GRAY, alignment=TA_CENTER, spaceAfter=12
))
STYLE.add(ParagraphStyle("Cell", fontSize=8.4, leading=11, textColor=INK))
STYLE.add(ParagraphStyle("CellHeader", fontName="Helvetica-Bold", fontSize=8.5,
                         leading=11, textColor=colors.white))


def read_json(relative: str):
    return json.loads((ROOT / relative).read_text(encoding="utf-8"))


def load_benchmark() -> dict:
    return read_json("research/results/benchmark_results.json")


def load_bhcc_coverage() -> dict:
    courses = read_json("data/course_catalogs/bhcc.json")["courses"]
    counts = Counter(c.get("prerequisite_status", "unverified_missing") for c in courses)
    return {
        "total": len(courses),
        "unverified_missing": counts["unverified_missing"],
        "verified": counts["verified"],
        "verified_none": counts["verified_none"],
        "developmental": sum(bool(c.get("developmental")) for c in courses),
        "other": len(courses) - sum(counts[k] for k in ("unverified_missing", "verified", "verified_none")),
        "unknown_credits": sum(c.get("credits") is None for c in courses),
    }


def provenance(record: dict | None) -> dict:
    return (record or {}).get("provenance") or {}


def money(value) -> str:
    return "Not available" if value is None else f"${value:,.2f}"


def evidence() -> dict:
    institutions = read_json("data/institutions/institutions.json")["institutions"]
    pathways = read_json("data/degree_requirements/pathways.json")["pathways"]
    specs = read_json("data/degree_requirements/pathway_requirements.json")["pathways"]
    rows = load_benchmark()["rows"]
    coverage = load_bhcc_coverage()
    tuition = sum(provenance(i.get("tuition_fees")).get("verification_status") == "verified"
                  for i in institutions)
    policies = sum(provenance(i.get("transfer_policy")).get("verification_status") == "verified"
                   for i in institutions)
    linked = {s.get("pathway_document_id") for s in specs.values()}
    structured = sum(p["id"] in linked for p in pathways)
    paired = [r for r in rows if r["baseline_feasible"] and r["advanced_feasible"]]
    optimal = sum(r["advanced_feasible"] and r["scenario_status"] == "valid_optimal" for r in rows)
    bhcc = next(i for i in institutions if i["id"] == "bhcc")
    rate = bhcc["tuition_fees"]["per_credit"]["total_usd"]
    return {
        "institutions": institutions, "tuition": tuition, "policies": policies,
        "pathway_count": len(pathways), "structured": structured, "coverage": coverage,
        "rows": rows, "n": len(rows), "rate": rate, "paired": paired, "optimal": optimal,
        "baseline": sum(r["baseline_feasible"] for r in rows),
        "advanced": sum(r["advanced_feasible"] for r in rows),
        "same_terms": sum(r["baseline_terms"] == r["advanced_terms"] for r in paired),
        "same_cost": sum(r["baseline_cost_usd"] == r["advanced_cost_usd"] for r in paired),
        "sentinels": sum(bool(r.get("term_horizon_sentinel")) for r in rows),
        "violations": sum(r.get("constraint_violations", 0) for r in rows),
        "verified_refs": {r["doi"]: r for r in read_json("research/literature_review/_verified_entries.json")},
    }


COMMON_REFS = [
    "10.1177/0091552117724197",
    "10.1371/journal.pone.0174683",
    "10.10668926.2020.1798304",
    "10.7208/chicago/9780226041223.001.0001",
]


class Publication:
    def __init__(self, title: str, subtitle: str, status: str):
        self.title = title
        self.story = []
        self.md = [f"# {title}", subtitle, f"**Author:** {AUTHOR_LINE}", f"**Contact:** {CONTACT}",
                   f"**Status:** {status}", f"**Generated:** {date.today().isoformat()}", AI_DISCLOSURE]
        self.story.extend([
            Paragraph("TRANSFERPATH LAB  /  RESEARCH SERIES", STYLE["Caption"]),
            Paragraph(escape(title), STYLE["DocTitle"]),
            Paragraph(escape(subtitle), STYLE["DocSubtitle"]),
            Paragraph(escape(AUTHOR_LINE), STYLE["Text"]),
            Paragraph(escape(CONTACT), STYLE["Text"]),
            Paragraph(escape(status), STYLE["Text"]),
            Spacer(1, 8),
            Paragraph(escape(AI_DISCLOSURE), STYLE["Caption"]),
        ])

    def heading(self, title: str, *, new_page: bool = False):
        if new_page:
            self.story.append(PageBreak())
        self.story.append(Paragraph(escape(title), STYLE["Section"]))
        self.md.append(f"## {title}")

    def para(self, text: str):
        self.story.append(Paragraph(escape(text), STYLE["Text"]))
        self.md.append(text)

    def table(self, headers, rows, widths=None):
        all_rows = [headers, *rows]
        styles = [STYLE["CellHeader"], STYLE["Cell"]]
        cells = [[Paragraph(escape(str(cell)), styles[int(idx > 0)]) for cell in row]
                 for idx, row in enumerate(all_rows)]
        table = Table(cells, colWidths=widths, repeatRows=1, hAlign="LEFT")
        table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), BLUE),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT]),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ("LEFTPADDING", (0, 0), (-1, -1), 7),
            ("RIGHTPADDING", (0, 0), (-1, -1), 7),
            ("LINEBELOW", (0, -1), (-1, -1), 0.6, BLUE),
        ]))
        self.story.extend([table, Spacer(1, 8)])
        self.md.extend(["| " + " | ".join(str(cell).replace("|", "/") for cell in headers) + " |",
                        "| " + " | ".join("---" for _ in headers) + " |",
                        *["| " + " | ".join(str(cell).replace("|", "/") for cell in row) + " |" for row in rows]])

    def chart(self, e):
        chart = Drawing(480, 126)
        n = max(e["n"], 1)
        chart.add(String(0, 112, "Synthetic scheduling outcomes", fontName="Helvetica-Bold",
                         fontSize=11, fillColor=BLUE))
        for i, (label, count, fill) in enumerate([
            ("Baseline feasible", e["baseline"], BLUE),
            ("Advanced feasible", e["advanced"], TEAL),
            ("Advanced MILP optimal", e["optimal"], GRAY),
        ]):
            y = 79 - i * 25
            chart.add(String(0, y + 4, label, fontName="Helvetica", fontSize=9, fillColor=INK))
            chart.add(Rect(132, y, 292, 15, strokeColor=None, fillColor=LIGHT))
            chart.add(Rect(132, y, 292 * count / n, 15, strokeColor=None, fillColor=fill))
            chart.add(String(431, y + 4, f"{count}/{e['n']}", fontName="Helvetica-Bold", fontSize=9,
                             fillColor=INK))
        chart.add(Line(132, 16, 424, 16, strokeColor=GRAY, strokeWidth=0.5))
        chart.add(String(132, 4, "0", fontSize=8, fillColor=GRAY))
        chart.add(String(414, 4, str(e["n"]), fontSize=8, fillColor=GRAY))
        caption = ("Figure 1. Counts are regenerated from benchmark_results.json. "
                   "MILP optimal is a subset, not an improvement estimate.")
        self.story.append(KeepTogether([chart, Paragraph(caption, STYLE["Caption"])]))
        self.md.append(f"**Figure 1:** {e['baseline']}/{e['n']} baseline feasible; "
                       f"{e['advanced']}/{e['n']} advanced feasible; "
                       f"{e['optimal']}/{e['n']} advanced MILP optimal. {caption}")

    def references(self, e, dois=COMMON_REFS, *, new_page=False):
        self.heading("References and reproducibility", new_page=new_page)
        for doi in dois:
            ref = e["verified_refs"].get(doi)
            if ref and ref.get("verification_status") == "verified":
                self.para(f"{ref['authors']} ({ref['year']}). {ref['title']}. "
                          f"{ref['journal']}. https://doi.org/{doi}")
        self.para("Institutional sources: BHCC catalog (https://catalog.bhcc.edu/), Massachusetts Department "
                  "of Higher Education MassTransfer maps (https://www.mass.edu/masstransfer/), and "
                  "individual institutional tuition and transfer policy source URLs in the dataset records.")
        self.para(f"Replication repository: {REPO}. Inputs: data/institutions/institutions.json, "
                  "data/course_catalogs/bhcc.json, data/degree_requirements/pathway_requirements.json, "
                  "and research/results/benchmark_results.json. Literature metadata is checked using "
                  "Crossref; verification of metadata is not a systematic review or evidence of local effects.")

    def finish(self, stem, version):
        path = OUT_PAPER / f"{stem}.pdf"
        doc = SimpleDocTemplate(str(path), pagesize=(612, 792), rightMargin=54, leftMargin=54,
                                topMargin=50, bottomMargin=48, title=self.title, author=AUTHOR_LINE)

        def page_footer(c, document):
            c.saveState()
            c.setStrokeColor(TEAL)
            c.line(54, 39, 558, 39)
            c.setFont("Helvetica", 8)
            c.setFillColor(GRAY)
            c.drawString(54, 26, f"TransferPath Lab  |  v{version}  |  Preliminary, unpublished")
            c.drawRightString(558, 26, f"{document.page}")
            c.restoreState()

        def invariant_canvas(*args, **kwargs):
            kwargs["invariant"] = 1
            return canvas.Canvas(*args, **kwargs)

        doc.build(self.story, onFirstPage=page_footer, onLaterPages=page_footer, canvasmaker=invariant_canvas)
        md = "\n\n".join(self.md) + "\n"
        (OUT_MD / f"{stem}.md").write_text(md, encoding="utf-8")
        (OUT_WEB / f"{stem}.md").write_text(md, encoding="utf-8")
        (OUT_WEB / "markdown" / f"{stem}.md").write_text(md, encoding="utf-8")
        (OUT_WEB / path.name).write_bytes(path.read_bytes())
        return {"file": path.name, "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
                "pages": len(PdfReader(path).pages)}


def coverage_table(p, e):
    n = len(e["institutions"])
    c = e["coverage"]
    p.table(
        ["Evidence layer", "Current coverage", "Interpretation"],
        [
            ("Published tuition & mandatory fees", f"{e['tuition']}/{n} verified records",
             "Academic-year and billing-model specific; conditional fees may differ."),
            ("Transfer policy", f"{e['policies']}/{n} verified records",
             "Published rules, not admissions or credit acceptance guarantees."),
            ("Structured pathways", f"{e['structured']}/{e['pathway_count']} mapped",
             "Structured partial audits; institutional review still applies."),
            ("BHCC catalog", f"{c['total']} course rows",
             f"{c['verified']} prerequisite verified; {c['verified_none']} verified none; "
             f"{c['unverified_missing']} missing; {c['other']} other; {c['unknown_credits']} unknown-credit rows."),
        ], [134, 106, 252]
    )


def benchmark_paragraph(p, e):
    p.para(f"The benchmark contains {e['n']} fictional scenarios, not observations of students. "
           f"The baseline is feasible in {e['baseline']}/{e['n']} and the advanced scheduler in "
           f"{e['advanced']}/{e['n']}. The MILP returned a labeled optimum in {e['optimal']}/{e['n']}. "
           f"Among {len(e['paired'])} pairwise-feasible scenarios, {e['same_terms']} have equal term "
           f"counts and {e['same_cost']} have equal modeled tuition. "
           "These results do not establish optimizer superiority, student outcomes, or causal savings.")


def limitations(p):
    p.table(["Boundary", "What it means for interpretation"], [
        ("Admission and transfer credit", "Published pathways do not ensure admission, major applicability, or "
         "individual acceptance. Destination/pathway mismatch must suppress direct equivalencies."),
        ("Catalog and prerequisites", "Rows are a documented subset; missing prerequisites are not proof of no "
         "requirements. Advisor review is required for ambiguous rules, eligibility and repeat policy."),
        ("Algorithm model", "Simplified course availability, co-requisites, external requirements and schedule "
         "horizons limit conclusions. Browser optimizer is heuristic, not the Python MILP."),
        ("Costs", "Sticker-price estimates do not include individualized aid, living costs, "
         "transportation, future fee changes, or assumed foregone wages."),
        ("Research design", "Synthetic tests establish software behavior, not effectiveness, "
         "causality, adoption, savings, graduation rates or generalizability."),
    ], [147, 345])


def methodology(p, e):
    p.table(["Stage", "Operational method", "Evidence or validation"], [
        ("Source capture", "Institutional public records, explicit year and billing model; no invented values.",
         "Source URL, retrieval date, verification status and known limitations."),
        ("Prerequisites", "Represent AND/OR, grades, placement and course nodes; flag unknowns.",
         "AST evaluation and graph checks; use qualifying completed grades."),
        ("Pathway audit", "Compare completed courses with partial structured requirement groups.",
         "OR groups, destination match and unverified-equivalency flags."),
        ("Scheduling", "Heuristic term packing; Python binary course-term MILP with constraints.",
         "Check feasible schedules, credit limits, prerequisites, solver status."),
        ("Costing", f"Benchmark uses actual scheduled credits x {money(e['rate'])} BHCC rate.",
         "Preserve missing prices as null; distinguish units, annual rates and credit billing."),
    ], [86, 210, 196])


def executive(e):
    p = Publication(DOCS["executive_research_brief"],
                    "Information frictions and the economic costs of community college transfer",
                    "Preliminary decision-support research; not institutional advising.")
    p.heading("Executive findings")
    p.para("TransferPath Lab brings dispersed course prerequisites, published transfer policies and tuition "
           "tables into one local-first planning environment. The goal is to make the cost and timing "
           "consequences of uncertain planning assumptions easier to inspect before consulting an advisor.")
    coverage_table(p, e)
    p.chart(e)
    p.heading("Interpretation for students and advisors", new_page=True)
    benchmark_paragraph(p, e)
    p.para("A practical workflow begins by selecting the intended destination and program, entering a "
           "provisional record of completed coursework, auditing remaining requirement groups and reviewing "
           "the semester plan. The results can be exported for discussion; the software does not register "
           "courses, guarantee equivalencies, confirm financial aid, or override college policies.")
    methodology(p, e)
    p.heading("Decision-use boundaries and next steps", new_page=True)
    limitations(p)
    p.para("A student should confirm billing category, course availability, placement and transfer decisions "
           "with official offices. A discrepancy between baseline and advanced schedules is a prompt to "
           "inspect constraints rather than evidence that one method is better. The unapproved study "
           "protocol proposes future measurement of planning quality; no human-subject results exist.")
    p.references(e, dois=COMMON_REFS[:2])
    return p


def working_paper(e):
    p = Publication(DOCS["main_working_paper"],
                    "Information frictions and the economic costs of community college transfer: "
                    "a computational decision-support framework",
                    "Preliminary working paper; unpublished; no human-subject data.")
    p.heading("Abstract")
    p.para("Community college transfer planning involves information distributed across course catalogs, "
           "articulation agreements, institutional billing policies and administrative judgment. This paper "
           "describes an open-source deterministic model that integrates public evidence, prerequisite-aware "
           "scheduling and transparent tuition projections. It evaluates the software on fictional "
           "benchmark inputs rather than estimating effects on actual students.")
    benchmark_paragraph(p, e)
    p.heading("1. Research problem and contribution")
    p.para("Information frictions in this setting arise when relevant policy details are costly to discover "
           "or difficult to reconcile. Students may misread a published transfer map as a complete "
           "major-specific guarantee or treat seasonal tuition as a uniform per-credit price. A computational "
           "representation can make such assumptions explicit and reproducible, but cannot resolve "
           "institutional decisions that are not published.")
    p.para("The contribution is a transparent engineering and methodological artifact: source-labeled data, "
           "partial requirement audits, prerequisite-aware schedules, economic sensitivity and a reproducible "
           "benchmark suite. Neither the application nor the paper claims a causal effect on student behavior.")
    p.heading("2. Literature and research framing", new_page=True)
    p.para("Hodara et al. (2017) study credit mobility and major-specific pathways; that distinction motivates "
           "explicit destination/program matching. Aulck and West (2017) study attrition and performance of "
           "community college transfers, motivating caution about heterogeneous educational trajectories. "
           "Hu (2020) discusses technology-mediated advising, which motivates transparent decision support "
           "rather than replacing advisor judgment.")
    p.para("Becker (1993) supplies the human-capital framing for resource and time costs; this project "
           "models published tuition and user-selected sensitivity inputs rather than estimating wage "
           "returns or opportunity costs from actual students. These sources are background, not evidence "
           "that TransferPath Lab improves transfer outcomes.")
    coverage_table(p, e)
    p.heading("3. Data construction")
    p.para("Records retain provenance, date, catalog year, verification status, and limitations. Public "
           "institutional data and documented partial pathways are integrated while unresolved "
           "course equivalencies, ambiguous prerequisites, or unspecified fees retain uncertainty. "
           "A structured pathway can be incomplete even if a source is verified.")
    p.heading("4. Computational methodology", new_page=True)
    methodology(p, e)
    p.para("Define binary x(c,t) to equal 1 if course c is assigned to term t. The Python MILP assigns each "
           "remaining course exactly once, restricts total credits in each term to the user-defined cap, "
           "and constrains coded prerequisite ordering. The default objective minimizes the sum of "
           "term indices across assigned courses, not a guaranteed minimum calendar graduation date. "
           "Availability and alternative-prerequisite modeling are simplified.")
    p.para("The baseline scheduler evaluates prerequisites against completed courses and packs eligible "
           "courses subject to credit capacity. The advanced scheduler may fall back to this heuristic "
           "when MILP is unavailable or infeasible. Browser execution uses a heuristic; solver labels "
           "must not imply that the live browser is solving the Python MILP.")
    p.heading("5. Benchmark results and interpretation", new_page=True)
    p.chart(e)
    benchmark_paragraph(p, e)
    p.para(f"Observed benchmark flags: {e['sentinels']} term-horizon sentinels and "
           f"{e['violations']} recorded constraint violations. These counters cover the implemented checks "
           "only, not every real-world policy requirement. A null cost represents an infeasible or "
           "unpriced schedule, never a zero-dollar outcome.")
    p.para("Because the benchmark scenarios use different course pools and remaining-credit totals, costs "
           "across scenarios are not an apples-to-apples comparison. Within a scenario, a cost difference "
           "would reflect scheduled credit differences and the pricing rule rather than evidence "
           "of actual tuition bills. The sample is purposive and not statistically representative.")
    p.heading("6. Limitations and future empirical work", new_page=True)
    limitations(p)
    p.para("A prospective randomized pilot could evaluate agreement with blinded advisor audits and "
           "self-reported search time, but recruitment, intervention, analyses and publication would "
           "require prior institutional review and consent. No empirical outcomes, statistical "
           "significance tests, transfer predictions or causal effects are reported here.")
    p.references(e, new_page=True)
    return p


def technical(e):
    p = Publication(DOCS["technical_appendix"], "Data dictionary, algorithm contracts and replication",
                    "Preliminary technical documentation; inspect source code for implementation details.")
    p.heading("1. Input inventory and provenance")
    coverage_table(p, e)
    p.para("A data record is not an official transcript or admission evaluation. Each source record carries "
           "a verification status independent of whether all downstream requirements are represented. "
           "Retain original provenance through automated refresh; do not silently replace curated "
           "records with incomplete acquisition results. The tables below document the active data bundle.")
    p.heading("2. Institutional price and policy source register", new_page=True)
    rows = []
    for i in e["institutions"]:
        tf = i.get("tuition_fees") or {}
        tp = i.get("transfer_policy") or {}
        rows.append((i["name"], tf.get("ay_label", "Unknown"),
                     provenance(tf).get("verification_status", "missing"),
                     provenance(tf).get("source_url", "Not available"),
                     provenance(tp).get("source_url", "Not available")))
    headers = ["Institution", "Rate year / basis", "Price status", "Price source URL", "Policy source URL"]
    p.para("The table links the recorded institutional source pages. Read the rate basis before comparing "
           "institutions; fee coverage, residency and full-time rules may differ. Consult the original "
           "record's notes and limitations for conditional charges.")
    for idx in range(0, len(rows), 6):
        if idx:
            p.heading("Institutional price and policy source register (continued)", new_page=True)
        p.table(headers, rows[idx:idx + 6], [90, 97, 48, 128, 129])
        p.para("The provenance registry records retrieval date and verification status. A verified "
               "published price is not a promise of an individual student's actual billed price.")
    p.heading("Published rates in the current bundle", new_page=True)
    rate_rows = []
    for i in e["institutions"]:
        tf = i.get("tuition_fees") or {}
        annual = tf.get("annual") or {}
        pc = tf.get("per_credit") or {}
        rate_rows.append((i["name"], money(annual.get("tuition_plus_mandatory_fees_usd")),
                          money(pc.get("total_usd")), tf.get("billing_model", "See source") or "See source"))
    p.table(["Institution", "Annual listed total", "Per-credit listed total", "Billing model"],
            rate_rows, [130, 100, 105, 157])
    p.para("Listed totals are not interchangeable: some per-credit amounts exclude mandatory fees, annual "
           "totals may apply only to full-time or on-campus students, and some institutions bill by units "
           "rather than semester credit hours. Missing amounts are not zero. Refer to the original records "
           "for any one-time charges, different residency categories or tentative academic-year rates.")
    p.heading("3. Model contracts", new_page=True)
    p.table(["Module", "Contract and critical guard"], [
        ("prerequisite_ast / prerequisite_graph", "Use documented AND/OR/COURSE nodes and grade thresholds. "
         "An unknown prerequisite is not equivalent to verified no prerequisite."),
        ("academic_progress", "A failed, withdrawn, incomplete or in-progress course cannot be "
         "silently treated as completed credit."),
        ("degree_audit / pathway_pool", "A pathway is partial, with OR requirement groups and "
         "institutional review for unresolved or mismatched destination mappings."),
        ("scheduler / optimizer", "Heuristic term packing and SciPy MILP; completed IDs seed context; "
         "course credit capacity and coded ordering are constraints; label fallback honestly."),
        ("economic_model / benchmarking", "Use documented billing units; do not substitute an MIT unit "
         "as a semester credit. Infeasible benchmark costs and unavailable rates are null."),
        ("web client", "Client-side TypeScript computation; no backend accounts, analytics or telemetry. "
         "Exports are intentionally initiated and users should not share unnecessary identifiers."),
    ], [150, 342])
    p.chart(e)
    p.heading("4. Validation and reproducibility", new_page=True)
    methodology(p, e)
    p.para("Replication sequence: install the documented development, optimizer and publication dependencies; "
           "run scripts/acquire_data.py; run scripts/validate_data.py and pytest; run "
           "scripts/benchmark_algorithms.py; run scripts/build_publications.py and verify_pdfs.py; "
           "in web/, run type checking, lint, tests and build. Dependency versions and solver "
           "availability can affect runtime, so record the environment and commit when comparing runs.")
    limitations(p)
    p.references(e, new_page=True)
    return p


def benchmark_report(e):
    p = Publication(DOCS["algorithm_benchmark_report"],
                    "Paired synthetic evaluations of prerequisite-aware scheduling",
                    "Preliminary software benchmark; synthetic, fictional scenarios only.")
    p.heading("1. Evaluation design")
    p.para("The harness compares a baseline greedy scheduler with the advanced Python optimizer on the same "
           "remaining course pool and synthetic completed-course set. Both methods receive the scenario's "
           "credit limit. The MILP also has a finite term horizon. Runtime is an implementation measurement "
           "and may vary substantially with hardware, dependency caches and process warmup.")
    p.chart(e)
    benchmark_paragraph(p, e)
    p.para(f"For a feasible schedule, modeled BHCC tuition equals actual scheduled credits times "
           f"the published {money(e['rate'])} per-credit total. Null costs are retained for "
           "infeasible plans or unavailable rates. No university tuition or foregone wages enter this benchmark.")
    p.heading("2. Complete scenario results", new_page=True)
    rows = []
    for r in e["rows"]:
        b = "Yes" if r["baseline_feasible"] else "No"
        a = "Yes" if r["advanced_feasible"] else "No"
        rows.append((
            r["scenario_id"].removeprefix("syn-"),
            f"{r['course_pool_size']} / {r['remaining_pool_credits']:g}",
            f"{b} / {r['baseline_terms']} / {r['baseline_scheduled_credits']:g}",
            f"{a} / {r['advanced_terms']} / {r['advanced_scheduled_credits']:g}",
            f"{money(r['baseline_cost_usd'])} / {money(r['advanced_cost_usd'])}",
            "MILP" if r["scenario_status"] == "valid_optimal" and r["advanced_feasible"] else "Fallback / other",
        ))
    p.table(["Scenario", "Pool n / rem. cr", "Base feasible / terms / cr", "Adv feasible / terms / cr",
             "Base / adv cost", "Status"], rows, [102, 65, 77, 77, 105, 66])
    p.para("For infeasible rows, scheduled terms and credits describe partial schedule output only. "
           "They are not time-to-degree predictions. The MILP label means optimal under the coded "
           "objective and model, not proof of minimum real-world time or cost.")
    p.heading("3. Methodological and interpretation limits", new_page=True)
    coverage_table(p, e)
    p.para(f"Pairwise comparisons are restricted to {len(e['paired'])} scenarios where both methods "
           f"report feasible. Explicit outputs include {e['sentinels']} horizon flags and "
           f"{e['violations']} reported constraint violations. The harness does not randomly sample "
           "students or institution-level decisions; it is a regression and stress-test corpus.")
    methodology(p, e)
    p.heading("4. Reproducibility and caveats", new_page=True)
    limitations(p)
    p.para("Re-run scripts/benchmark_algorithms.py to refresh the JSON and CSV before publication; "
           "compare scenarios by ID, completion status, pool size and scheduled credits. Investigate "
           "any feasibility regression before interpreting term counts or costs. Retain failures and "
           "fallback labels rather than filtering them from the denominator.")
    p.references(e, dois=COMMON_REFS[:2])
    return p


def protocol(e):
    p = Publication(DOCS["proposed_empirical_study_protocol"],
                    "Draft for institutional and ethics review: TransferPath Lab randomized pilot",
                    "PROPOSED & UNAPPROVED — NO HUMAN SUBJECTS RECRUITED, NO IRB APPROVAL CLAIMED.")
    p.heading("1. Rationale and objectives")
    p.para("The proposed research asks whether structured exposure to a local-first transfer planning tool "
           "improves the agreement between student-generated remaining-requirement checklists and blinded "
           "advisor assessments relative to standard static materials. A secondary question asks whether "
           "participants report lower information-search time. Hypotheses concern measured plan quality "
           "and planning confidence rather than graduation, earnings or institutional acceptance.")
    p.para("A two-arm randomized pilot is proposed at a single community college, subject to review and "
           "site authorization. Proposed eligibility includes degree-seeking adults aged 18 or older "
           "who express transfer intent within 24 months. Exclude individuals already committed under "
           "an individualized transfer agreement and research-team employees. Recruitment has not begun.")
    p.heading("2. Intervention and comparison")
    p.table(["Control", "Intervention", "Safeguards"], [
        ("Standard public pathway PDF and catalog links.",
         "Same materials plus proposed 30-minute guided use of pathway selection, audit, scheduling and cost views.",
         "Usual advising remains available to both groups. No requirement to share grades or identifying data."),
        ("Six-week follow-up.", "Six-week follow-up; use is voluntary during the interval.",
         "Advisor auditors are blinded to arm. Participants cannot be blinded to actual tool access."),
    ], [136, 173, 183])
    p.heading("3. Evidence context (not study results)", new_page=True)
    coverage_table(p, e)
    p.chart(e)
    benchmark_paragraph(p, e)
    p.para("These synthetic engineering tests support the feasibility of evaluating the application; "
           "they are not observations from the proposed study, and may not be used as a proxy for "
           "participant effect sizes, power estimates, or research consent.")
    p.heading("4. Outcome measures and analysis", new_page=True)
    p.table(["Measure", "Definition and timing"], [
        ("Primary", "Jaccard similarity at six weeks: number of shared course codes divided by "
         "number in the union of student checklist and blinded advisor audit. Specify empty-set rules "
         "in preregistration."),
        ("Secondary", "Change in participant-reported information-search hours from baseline; "
         "five-item planning confidence scale at follow-up."),
        ("Exploratory", "First-generation and enrollment-load interactions; not powered for subgroup claims."),
        ("Process", "Optional participant-completed usage diary. No in-app telemetry, analytics, "
         "accounts or browser tracking; no automatic transmission of academic records."),
    ], [123, 369])
    p.para("Proposed intent-to-treat analysis: regress primary similarity on assigned arm, adjusting for "
           "baseline major category and completed credits. Report missingness, uncertainty intervals, "
           "and available-case estimates; pre-specify missing-data sensitivity and secondary multiplicity "
           "control before recruitment. Subgroup results are exploratory only.")
    p.para("Pilot target: 80 randomized (40 per arm) for feasibility, not a definitive power guarantee. "
           "Illustrative normal approximation, assuming independent equal-variance outcomes, two-sided "
           "alpha .05, 80% power, SD .20 and mean difference .15: "
           "2 x (.20)^2 x (1.96 + .84)^2 / (.15)^2, or about 28 per arm before attrition. "
           "Both SD and difference are hypothetical and must be justified before confirmatory design; "
           "bounded outcomes, attrition and site effects can change required sample size.")
    p.heading("5. Ethics, data handling and interpretation", new_page=True)
    limitations(p)
    p.para("Before any recruitment, obtain institutional permission and appropriate review, register the "
           "protocol, finalize the consent and privacy plan, and validate the instruments. Participants "
           "may withdraw without grade or advising penalty. Optional export sharing requires separate "
           "consent; scrub identifiers before any permitted disclosure. Identifiable research data "
           "must remain in approved encrypted campus storage, separate from the application.")
    p.para("No submissions, approvals, recruitment, participant records, effect estimates or completed "
           "analyses are claimed. The study is a draft proposal only. Report outcomes irrespective "
           "of direction if and when approved research is conducted.")
    p.references(e, dois=COMMON_REFS[:3], new_page=True)
    return p


def poster(e):
    p = Publication(DOCS["academic_research_poster"],
                    "Information frictions and the economic costs of transfer planning",
                    "Preliminary research poster; companion panels document evidence and caveats.")
    p.heading("Problem and approach")
    p.para("Transfer rules, prerequisite chains and tuition categories are dispersed across institutions. "
           "TransferPath Lab integrates documented public data and reproducible computations "
           "to support discussion of academic and economic tradeoffs. The application is unofficial "
           "and does not predict admission or accepted credits.")
    coverage_table(p, e)
    p.chart(e)
    p.heading("Companion panel A | Methods and results", new_page=True)
    methodology(p, e)
    benchmark_paragraph(p, e)
    p.para("A local-first architecture keeps the planning state on the user's device. The Python "
           "replication engine tests a mixed-integer formulation where SciPy is installed; "
           "the live browser uses a heuristic. Source URLs and uncertainty flags permit manual review. "
           "A verified rate or partial requirement record is not equivalent to a verified whole degree plan.")
    p.heading("Companion panel B | Interpretation and future research", new_page=True)
    limitations(p)
    p.para("Future research could test whether the decision-support tool changes advisor-audit agreement "
           "or perceived search time. The study protocol is proposed and unapproved; no participants "
           "have been recruited and no empirical results are presented. The immediate contribution "
           "is the transparent, testable integration of policy, course and pricing inputs.")
    p.references(e, dois=COMMON_REFS[:3])
    return p


def main() -> int:
    version = tomllib.loads((ROOT / "pyproject.toml").read_text(encoding="utf-8"))["project"]["version"]
    e = evidence()
    for folder in (OUT_PAPER, OUT_WEB, OUT_MD, OUT_WEB / "markdown"):
        folder.mkdir(parents=True, exist_ok=True)
    builders = [executive, working_paper, technical, benchmark_report, protocol, poster]
    manifest = [build(e).finish(stem, version) for stem, build in zip(DOCS, builders, strict=True)]
    manifest_text = json.dumps(manifest, indent=2) + "\n"
    (OUT_PAPER / "manifest.json").write_text(manifest_text, encoding="utf-8")
    (OUT_WEB / "manifest.json").write_text(manifest_text, encoding="utf-8")
    for row in manifest:
        print(row["file"], "pages", row["pages"])
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
