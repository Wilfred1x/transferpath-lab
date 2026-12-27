# TransferPath Lab v1.0.0 — Audit Report

**Auditor role:** AI-assisted self-audit (Wilfred Assolloh). **Not** independent external expert review.

**Date:** 2026-12-27

## Summary

| Severity | Open (pre-remediation) | Remediated in M6 |
|----------|------------------------|------------------|
| Critical | 0 | — |
| High | 2 | 2 |
| Medium | 3 | 1 |
| Low | 2 | documented |

---

## Critical

_(none)_

---

## High

### H1 — Incomplete BHCC course catalog in automated acquisition

- **Location:** `scripts/acquire_data.py`, `data/course_catalogs/bhcc.json`
- **Evidence:** 27 courses from MassTransfer map parsing; `catalog.bhcc.edu` returned empty/blocked in acquisition logs.
- **Consequences:** Prerequisite explorer and audits cover mapped pathway courses only.
- **Reproduction:** Run `python scripts/acquire_data.py` and compare course count to official catalog.
- **Remediation:** Documented in `docs/LIMITATIONS.md` and Data Quality dashboard; no fabricated CSC rows added.
- **Verification:** `data/processed/data_quality_report.json` valid; UI labels unofficial.

### H2 — Wrong university id in economic notebook (fixed)

- **Location:** `research/notebooks/03_economic_sensitivity_analysis.ipynb`
- **Evidence:** Used `umass-boston` id not in `institutions.json` (`umb` is correct).
- **Consequences:** Notebook printed `None` totals until fixed.
- **Remediation:** Changed to `umb`; re-executed via `scripts/execute_notebooks.py`.
- **Verification:** Notebook output `base_total 13872.0`.

---

## Medium

### M1 — Pareto multi-objective optimizer not implemented

- **Location:** `engine/optimizer.py`, `web/src/engine/optimizer.ts`
- **Status:** Deferred; MILP minimizes terms only; documented in `ROADMAP.md` / `docs/LIMITATIONS.md`.

### M2 — Large client JavaScript bundle (>500 kB)

- **Location:** `web/vite.config.ts` build output
- **Status:** Accepted for v1.0.0; consider code-splitting in future release.

### M3 — Publication PDFs are plain reportlab text layouts

- **Location:** `scripts/build_publications.py`
- **Remediation:** Added `scripts/verify_pdfs.py` with `pdftotext` + SHA-256 checks in M6 pipeline.

---

## Low

### L1 — Mastery guide Sections 1–49 use a consistent template

- **Location:** `docs/MASTERY_GUIDE.md` via `scripts/generate_mastery_guide.py`
- **Note:** Intended as structured study scaffold; deepen individually over time.

### L2 — GitHub push may append Co-authored-by trailer from hosting environment

- **Mitigation:** Commits authored locally with clean messages; author email `wilfred.assolloh@bhcc.edu`.

---

## Remediation log (M6)

| ID | Action | Commit |
|----|--------|--------|
| H2 | Fix notebook + re-execute | M5 `83485ec` |
| M3 | `scripts/verify_pdfs.py`, Makefile `verify-pdfs` | M6 |
| H1 | Limits documentation cross-links | M6 docs/README |

AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.