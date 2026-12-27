# Development Status — v1.0.0

**Author:** Wilfred Assolloh, Bunker Hill Community College (`wilfred.assolloh@bhcc.edu`)

**Live demo:** https://wilfred1x.github.io/transferpath-lab/

## Milestones

| Milestone | Commit | Status |
| --- | --- | --- |
| M1 — Data & validation | `9e312d2` | Complete |
| M2 — Engines & web app | `12a1d7c` | Complete |
| M3 — Optimizer & benchmarks | `23ed32b` | Complete |
| M4 — Product maturity | `5abe7e4` | Complete |
| M5 — Research & publications | `83485ec` | Complete |
| M6 — Audit & v1.0.0 | `5a737d9` (tag `v1.0.0`) | Complete |

## Verification (2026-12-27)

| Check | Result |
| --- | --- |
| `ruff check` | pass |
| `pytest` | **17 passed**, 0 failed |
| `npm run typecheck` | pass |
| `vitest run` | **9 passed**, 0 failed |
| `npm run build` | pass |
| `scripts/validate_data.py` | valid |
| `scripts/verify_literature.py` | 18 verified DOIs |
| `scripts/benchmark_algorithms.py` | 13 scenarios |
| `scripts/verify_pdfs.py` | pass (pdftotext) |

## Requirement matrix

| Requirement | Status | Notes |
| --- | --- | --- |
| Provenance-tagged institutional data | **Verified** | `validate_data.py`; 27 BHCC courses from public maps |
| Dual Python/TS engines | **Tested** | pytest + vitest parity |
| MILP optimizer (Python) | **Implemented** | SciPy; heuristic browser fallback labeled |
| Pareto frontier optimizer | **Deferred** | See `AUDIT_REPORT.md` M1 |
| Full BHCC catalog scrape | **Blocked** | catalog.bhcc.edu blocked to bot |
| Literature review (Crossref) | **Verified** | 18 DOIs, `verification_report.json` |
| Publication PDFs | **Implemented** | `paper/output/`, `web/public/publications/` |
| Executed notebooks | **Implemented** | `scripts/execute_notebooks.py` |
| WCAG-oriented UI | **Implemented** | Skip link, ARIA, themes (M4) |
| IRB / human subjects | **N/A** | Protocol proposed only, unapproved |

## Known limitations

See `docs/LIMITATIONS.md` and `AUDIT_REPORT.md`.