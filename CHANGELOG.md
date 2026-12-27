# Changelog

## [1.0.2] - 2026-12-27

### UI & UX polish (browser audit)
- Prerequisite Explorer: pathway/department/course-focus subgraphs (no 330-node canvas), zoom controls, status legend.
- Degree Audit & Pathway Builder: visual `ONE_OF` requirement cards; human-readable pathway titles and classification labels.
- Publications: `academic_research_poster.md` generated alongside PDF.
- Navigation: grouped five-column menu (Plan, Transfer, Tools, Research, About) with profile pill — no horizontal clip.
- Economic Simulator: verified annual vs per-credit tuition display, explicit partial-data warnings, improved chart.

## [1.0.1] - 2026-12-27

### Institutional accuracy remediation
- Structured `pathway_requirements.json` with `ALL_OF` / `ONE_OF` / `MANDATORY` / `RECOMMENDED` groups; economics math OR-group from official MassTransfer map.
- UMass Amherst Economics corrected to **BA**; all nine campus-map pathways audited and documented in `AUDIT_REPORT.md`.
- BHCC catalog expanded to **330** verified courses via MassTransfer Gen Ed search (`inst=3`) plus A2B maps (provenance on every row).
- `audit_scope: partial_transfer_pathway` in engines and UI; no implied 60-credit associate completion.
- CI fix: literature pytest uses committed verification report; Crossref retries in `verify_literature.py`.
- Regression tests: `tests/test_v101_remediation.py`, `web/src/engine/requirementGroups.test.ts`.
- `acquire_data.py` syncs `data/` → `web/public/data/` including pathway requirements.

## [1.0.0] - 2026-12-27

### Milestone 6
- `AUDIT_REPORT.md`, `scripts/verify_pdfs.py`, version bump, requirement matrix in `DEVELOPMENT_STATUS.md`.

### Milestone 5 — `83485ec`

- Crossref-verified literature review (18 DOIs), `paper/references.bib`, study protocol, executed notebooks.
- `scripts/build_publications.py` PDFs in `paper/output/` and `web/public/publications/`.
- Full `docs/` set including 49-section `MASTERY_GUIDE.md`.
- Publications, Methodology, Documentation web routes; CI literature/benchmark/publication steps.

## [Unreleased] — Milestone 4 — `5abe7e4`

- Semester Planner, Scenario Lab charts, university comparison export, advisor JSON/CSV, data quality dashboard, feedback page, expanded tests.

## [0.1.0] - 2026-12-27

### Milestone 3 — `23ed32b`

- SciPy MILP optimizer with honest heuristic fallback (`engine/optimizer.py`, `web/src/engine/optimizer.ts`)
- Thirteen fictional synthetic benchmark archetypes (`data/synthetic/scenarios.json`)
- Benchmark pipeline (`engine/benchmarking.py`, `scripts/benchmark_algorithms.py`, `research/results/*`)
- Research Lab and Scenario Lab pages (GitHub Pages client)

### Milestone 2 — `12a1d7c`

- Python/TypeScript engine parity (prerequisite graph, audit, equivalencies, scheduler, economics)
- Full React HashRouter application with localStorage profiles and public dataset copies
- Vitest parity smoke + App navigation test (**5** vitest tests)

### Milestone 1 — `9e312d2`

- Repository scaffolding, live data acquisition, validation (`scripts/acquire_data.py`)
- Provenance-tagged institutional datasets and CI/GitHub Pages workflow
- Pytest data integrity suite foundation (**5** tests at M1; **12** pytest after M3)