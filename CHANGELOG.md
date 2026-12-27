# Changelog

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