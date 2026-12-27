# TransferPath Lab — Institutional Data Accuracy Audit Report

**Author:** Wilfred Assolloh, Bunker Hill Community College (`wilfred.assolloh@bhcc.edu`)

**AI disclosure:** This report and remediation were produced with AI assistance (Cursor Cloud Agent); all institutional claims were checked against cited public sources before merge.

**Release audited:** `v1.1.3` (final corrective freeze) · **Date:** 2026-12-27

---

## v1.1.3 — Final Audit Table (six columns)

| Issue | Root cause | Files modified | Verification performed | Result | Remaining limitation |
|-------|------------|----------------|------------------------|--------|----------------------|
| Academic grade handling (`F`/`W`, earned vs attempted, repeats) | Degree audit and credits summed all `completedCourseIds` without `grade_passes`; prerequisites ignored failing grades | `engine/academic_progress.py`, `engine/degree_audit.py`, `engine/prerequisite_ast.py`, `web/src/engine/academicProgress.ts`, `web/src/engine/degreeAudit.ts`, `web/src/engine/prerequisiteAst.ts`, profile/planner pages | `tests/test_v113_regression.py` (cases 1–3, 10–11); `web/src/engine/v113Regression.test.ts`; manual ECO 201 `F` audit | **Fixed** | Course-level `min_grade` on degree requirements not fully sourced from BHCC catalog for every row; advisor verify |
| Destination vs pathway mismatch (e.g. MIT + UMass map) | Equivalencies filtered by pathway only, not profile destination | `engine/pathway_destination.py`, `web/src/engine/pathwayDestination.ts`, `PathwayMismatchBanner.tsx`, audit callers | Mismatch test case 4; UI banner on Degree Audit & Transfer Tracker | **Fixed** | Private institutions still require manual articulation; no MIT course-map data in bundle |
| Scenario Lab / exports showing `$0` for unknown tuition | `scenarioSensitivity.ts` coerced `null` with `?? 0`; Python `total_cost_usd` summed CC with missing uni as zero | `web/src/engine/scenarioSensitivity.ts`, `ScenarioLab.tsx`, `engine/economic_model.py`, `engine/scenario_sensitivity.py` | Cases 5–7; `formatUsdOrUnknown` in table/charts | **Fixed** | Opportunity cost remains user-entered assumption only |
| Economic scenario methodology (unequal outcomes) | Scenarios changed terms/credits without disclosure | `scenarioSensitivity.ts` / `scenario_sensitivity.py` `equivalentEducationalOutcome` flags | Case 7; Scenario Lab outcome notes | **Partially fixed** | Full credit-by-credit transfer remaining breakdown not exported to CSV yet |
| Missing `MAT 097`, `MAT 099`, `ACC 101` | Courses absent from partial A2B-derived catalog | `data/course_catalogs/bhcc.json` (+ public sync), `annotate_bhcc_prerequisite_status.py` | BHCC catalog URLs in provenance; developmental earned-credit test | **Fixed** | Prerequisites for ACC 101 (RDG-095) not AST-parsed |
| Pathway / Explorer / Research Lab logic | Pathway groups used attempted not passing work; compare scores looked like rankings | `PathwayBuilder.tsx`, `UniversityExplorer.tsx`, existing `benchmarkDiagnostics` | Cases 9–10; zero-term `syn-university-comparison` is baseline-infeasible (documented), not pool bug | **Partially fixed** | Duplicate equivalency rows across maps still possible in raw JSON |
| UI / accessibility / version sync | Stale `v1.1.0` footer label | `Layout.tsx`, version metadata files | Visual spot-check; `npm run build` | **Fixed** | No formal automated a11y audit in CI |
| Regression suite (14 cases) | Missing grade and mismatch tests | `tests/test_v113_regression.py`, `web/src/engine/v113Regression.test.ts` | `pytest` 48 passed; `vitest` 43 passed (incl. 13 v1.1.3 cases) | **Fixed** | Parity is logic-level, not byte-identical JSON |
| Publications / pipeline refresh | Required after data and economics changes | `scripts/*`, `research/publications/*` (re-run in CI) | `validate_data.py`, benchmarks, notebooks, `build_publications.py`, `verify_pdfs.py` on tag | **Fixed** | PDF diff only checks presence/hash, not every numeric claim |

---

## v1.1.2 freeze — three final fixes (2026-12-27)

| # | Issue | Fix | Verification |
|---|--------|-----|--------------|
| 1 | Research Lab caption excluded infeasible runs but chart still plotted `syn-infeasible-plan` | `rowsForComparativeChart` filters `infeasible`, `incomplete_cutoff`, and sentinels | `web/src/engine/benchmarkDiagnostics.test.ts` |
| 2 | Schedules labeled “Feasible” despite `unverified_missing` prerequisite coverage | `feasibility_qualification` on Python/TS schedulers and plan validation; UI badges | `tests/test_v112.py`, `scheduleQualification.test.ts` |
| 3 | UMass full-time modeled as 60 × per-credit ($75,390) instead of 4 × $9,606 semester flat band ($38,424) | `full_time_flat_band` vs `part_time_per_credit` in `economic_model.py` / `economicModel.ts` | `tests/test_v112.py`, `economicModel.test.ts` |

**UMass Amherst AY 2026–27 source:** [Bursar undergraduate tuition](https://www.umass.edu/bursar/tuition/undergraduate-tuition) — 12+ credits/semester **$9,606.00**; 1 credit **$1,256.50** total (retrieval 2026-12-27).

---

**Prior release audited:** `v1.0.1` · **Date:** 2026-12-27

---

## Executive summary

`v1.0.1` remediates eight independent-review findings from `v1.0.0`, prioritizing MassTransfer pathway fidelity (OR-groups, degree titles), CI reliability, verified BHCC course expansion, partial-vs-complete audit labeling, cross-engine regression tests, and publication/deploy refresh.

| Metric | v1.0.0 (pre-fix) | v1.0.1 (verified) |
|--------|------------------|-------------------|
| BHCC courses in `bhcc.json` | 27 | **330** |
| Campus-map pathway specs (`pathway_requirements.json`) | 0 (flat AND from equivalencies) | **9** structured specs |
| Pathway documents in `pathways.json` | 6 | **12** (all linked + campus maps) |
| Economics UMass Amherst degree label | Incorrect `Economics (BS)` | **`Economics (BA)`** per [MassTransfer map](https://www.mass.edu/masstransfer/a2b/mapped/economics_umamherst.asp?from=3&ccprog=Liberal+Arts+(AA)) |

------

## Finding 1 — OR requirement groups (Economics math and all campus maps)

**Issue:** `MAT 231`, `MAT 281`, and `MAT 181` were treated as cumulative AND requirements because `source_courses_for_pathway()` flattened equivalency rows.

**Root cause:** No structured requirement schema; engines consumed equivalency lists only.

**Fix:**

- `data/degree_requirements/pathway_requirements.json` generated with `ALL_OF`, `ONE_OF` (`choose_n: 1`), `MANDATORY`, and `RECOMMENDED` groups.
- `engine/requirement_groups.py` and `web/src/engine/requirementGroups.ts` expand groups for audit, scheduler, MILP, and pathway cost projection.
- `scripts/acquire_data.py` parses `Complete one course from…` blocks from raw map HTML (verified on economics_umamherst map).

**Verification:** `tests/test_v101_remediation.py`, `web/src/engine/requirementGroups.test.ts` — scheduler/MILP/economic pricer schedule **one** math course.

---

## Finding 2 — Degree classification and destination program titles

**Issue:** UMass Amherst Economics labeled `BS` in `pathways.json`.

**Source evidence:** Map text: “Bachelor of Arts in Economics” (`data/raw/mapped_economics_umamherst.asp.html`).

**Fix:** `parse_destination_metadata()` in acquisition; all nine campus-map pathways re-verified:

| Equivalency id | Corrected degree (from map) | Discrepancy fixed |
|----------------|-----------------------------|-------------------|
| `pathway-econ-umass` | BA Economics | BS → **BA** |
| `pathway-econ-umb` | BA Economics | Added to `pathways.json` |
| `pathway-econ-uml` | BA Economics | Added to `pathways.json` |
| `pathway-econ-umassd` | BA Economics | Added to `pathways.json` |
| `pathway-math-umb` | BS Mathematics | Title normalized |
| `pathway-biology-umb` | BS Biology | Added + verified |
| `pathway-chemistry-umb` | BS Chemistry | Added + verified |
| `pathway-communications-umb` | BA Communications | Added + verified |
| `pathway-business-umb` | BBA | Title normalized |

Linked A2B CS pathways (rv 6809/6810/2410) unchanged; no course-level maps in bundle.

---

## Finding 3 — GitHub Actions `build-test` pytest failure

**Issue:** [Run 52075437561](https://github.com/Wilfred1x/transferpath-lab/actions/runs/52075437561) failed `tests/test_literature.py::test_verify_literature_script` with live Crossref flake (`Verified 17 references; 1 errors`).

**Root cause:** Pytest re-invoked `verify_literature.py` against Crossref on every run.

**Fix:** Pytest asserts committed `verification_report.json` matches seed count; `verify_literature.py` adds exponential backoff retries (CI step unchanged).

---

## Finding 4 — BHCC course catalog expansion (no fabrication)

**Issue:** 27 rows from pathway maps only.

**Fix:** Merge [MassTransfer Gen Ed course search BHCC (`inst=3`)](https://www.mass.edu/masstransfer/gened/coursesearch.asp?inst=3) plus existing A2B map rows. Each course retains `provenance` (`source_url`, `retrieval_date`, `verification_status`, `collection_method`, `known_limitations`).

**Count:** 27 → **330** verified rows (`collection_method`: `automated_http_fetch`).

**Limitation:** Full `catalog.bhcc.edu` remains unavailable to automated fetch; map-only prerequisites still partial.

---

## Finding 5 — Partial transfer-pathway vs complete associate audit

**Issue:** UI could imply full degree completion from mapped courses only.

**Fix:** `audit_scope: partial_transfer_pathway` on all campus-map specs; `associate_degree_complete: false` always for this scope; banner text on Degree Audit / advisor exports.

---

## Finding 6 — Direct source audit of imported MassTransfer pathways

All equivalency-backed campus maps audited against linked `pathway_url` snapshots in `data/raw/mapped_*.html`. OR-groups only on economics_umamherst (others are ALL_OF major rows). Recommended coursework: `MAT 197` on economics_umamherst marked `RECOMMENDED`; business map PSY 101 recommendation captured via gen-ed list not duplicated as false equivalency.

---

## Finding 7 — Regression tests

| Suite | New / updated | Count (this release) |
|-------|---------------|----------------------|
| `ruff check` | — | clean |
| `pytest` | `tests/test_v101_remediation.py` | **21 passed** |
| `vitest` | `requirementGroups.test.ts` | **12 passed** |
| `tsc` | pathway requirements types | clean |
| `vite build` | — | success |

Scenarios cover: BA label, ONE_OF math, partial audit, satisfied ONE_OF with credit pricing, cross-engine schedule parity.

---

## Finding 8 — Benchmarks, notebooks, publications, deploy

Pipeline re-run: `validate_data.py`, `benchmark_algorithms.py`, `execute_notebooks.py`, `build_publications.py`, `verify_pdfs.py`, `npm run build`.

**PDF SHA-256 (verify_pdfs.py):**

| File | SHA-256 |
|------|---------|
| academic_research_poster.pdf | `b64853b0511e35d7…` |
| algorithm_benchmark_report.pdf | `7c779fcb0a73c5fa…` |
| executive_research_brief.pdf | `787c21257416eb06…` |
| main_working_paper.pdf | `c0450f0fd375ce35…` |
| proposed_empirical_study_protocol.pdf | `299e0ed8b4381dfa…` |
| technical_appendix.pdf | `6bf43c8906cc3351…` |

(Full hashes in `paper/output/pdf_verification.json`.)

---

## Prior v1.0.0 audit items (still open / accepted)

- **Pareto multi-objective optimizer** — deferred (`ROADMAP.md`).
- **Large client bundle** — accepted; code-splitting future work.
- **Publication PDF layout** — simple reportlab; verified via `verify_pdfs.py`.

---

## Remediation log (v1.0.1)

| ID | Action |
|----|--------|
| R1–R8 | Structured requirements, BA fix, CI literature test, gen-ed catalog expansion, audit scope UI, pathway metadata audit, regression tests, full pipeline + tag `v1.0.1` |