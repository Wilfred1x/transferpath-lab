# Changelog

## v1.5.1 — Final Comprehensive Stabilization Release (2026-12-28)

- **Official BHCC 2026–2027 STEM prerequisite AST fixes (`data/course_catalogs/bhcc.json` & mirror):**
  - Fixed `CHM-201` (`verified_none` → `verified`, `MAT-197` min `C` prereq + `ENG-111` pre/coreq), `CHM-202` (`CHM-201` min `C`), `CHM-251` (`CHM-202` min `C` AND `ENG-112` min `C`), and `CHM-252` (`CHM-251` min `C`).
  - Fixed `BIO-195` (`((ENG-095 AND RDG-095) OR ELL-103) AND MAT-194` min `C`), `BIO-196` (`BIO-195` min `C`), `BIO-207` (`MAT-197 AND BIO-195 AND (BIO-196 OR BIO-120)`), and `BIO-208` (`BIO-196` min `C` + `BIO-207` pre/coreq).
  - Fixed `MAT-291` wrong prerequisite (`MAT-282` → official `MAT-281` min `C`), added `min_grade: "C"` across `MAT-097..MAT-291` and explicit `course_id` on `PHY-251`/`PHY-252`, and populated `ENG-111`/`ENG-112` gateway ASTs.
  - Updated catalog status counts: **`308` verified, `34` verified_none, `2` unverified_missing** (`CSC-299`, `INT-299CSC`), and added validation completeness warning surfacing `230/344` remaining non-core courses with raw `prerequisite_text` while `prerequisites_ast` is `TRUE`.
  - Synced `scripts/acquire_data.py` fallback prerequisite defaults and `engine/prerequisite_status.py` official BHCC URLs so CI never regresses verified ASTs.
- **Scheduler & AST parity fixes (Python + TypeScript):**
  - Deduplicated `course_ids` preserving order, excluded failed grades in `completed_course_ids` from counting as completed, fixed retake grade overwrite so rescheduled failed courses unlock downstream prerequisites, added optional `placements` parameter, and propagated `min_grade` through `MIN_GRADE` wrapping `AND`/`OR`.
  - Added optional `completed_course_ids` support to `project_pathway_remaining_cc_cost`.
- **Honest benchmark reproduction (`research/results/benchmark_results.json`):**
  - Re-ran `scripts/benchmark_algorithms.py` without manipulating scenarios: with true `MAT`/`CHM`/`BIO`/`ENG` prerequisites enforced, **`2/13 (15.38%)`** synthetic scenarios are feasible under both baseline and advanced solvers (`0` sentinel violations, `0` constraint violations), honestly reporting unsatisfied external prerequisites on the other `8` previously passing scenarios.
- **Regression tests:** Added `tests/test_v151_stabilization.py` covering all 12 mandatory stabilization scenarios (`95 passed` in `pytest`).

## [1.5.0] - 2026-12-28

### Institutional data and pricing
- Verified Boston College continuing annual on-campus tuition and recurring fees ($76,424), commuter scenario ($75,778), and one-time entering fees; extra-course billing is separate.
- Reconciled Brandeis AY 2026–2027 tuition ($73,080) and recurring $598 activity fee with tentative 2027–2028 figures. Kept entering fees separate.
- Added UMass Boston MA-resident regular-session part-time $712.50 per credit plus $25 fixed mandatory charges per enrolled term; full-time continuing annual total $17,146.
- Kept MIT light-load $1,030 per MIT unit (minimum $6,180) separate from semester-credit-hour pricing; regular annual tuition and mandatory fee total $67,140.
- Verified tuition and recurring fee coverage now 12/12, using tuition-level provenance rather than institution-level provenance.

### Catalog and pathways
- Expanded the BHCC catalog to 344 entries with nine additional catalog-verified CS prerequisites and two internship entries whose prerequisites remain explicitly unverified. CSC-299 credits remain unknown.
- Linked catalog evidence to all three CS/CIT pathway records while retaining institutional-review-required destination equivalencies. Automatic source refresh preserves separately documented records.

### Research and engineering
- Expanded all six publications into multi-page, cited research documents; methods, data coverage, synthetic benchmark results, limitations, and AI assistance are disclosed.
- Added CI lint and headless Playwright checks against the built site. Preserved local-first architecture; no accounts, telemetry, or backend.
- Synchronized package, citation, documentation, and application versions.

## [1.4.0] - 2026-12-28

### Added
- **Official AY 2026–2027 tuition & mandatory fees (`data/institutions/institutions.json`, synced to `web/public/data/`):** Populated verified tuition and mandatory fee records from official `.edu` bursar/SFS/registrar pages for UMass Boston, UMass Lowell, UMass Dartmouth, MIT, Harvard, Boston University, Boston College (annual tuition `$75,070`, `partial` pending mandatory fees breakdown), Northeastern, Tufts, and Brandeis — bringing tuition coverage from **2/12 → 11/12** verified (`12/12` with published annual tuition).
- **Transfer policy records (`12/12`):** Added official `transfer_policy` records (deadlines, minimum GPA where published, max transfer credits / residency rules, min transfer grades, MassTransfer participation, exact source URLs) across all 12 institutions.
- **Structured CS/CIT pathways (`9/12 → 12/12`):** Structured `pathway-cs-transfer-umass`, `pathway-cs-concentration-umass`, and `pathway-cit-cs-transfer-umb` in `data/degree_requirements/pathway_requirements.json` using verified 2026–2027 BHCC catalog courses (`ENG111`, `ENG112`, `MAT281`, `MAT282`, `PHY251`, `PHY252`, plus `RECOMMENDED` `one_of` electives) and explicitly tracking pending `CSC-*` catalog courses for future ingestion and MassTransfer A2B institutional review.
- **Regression tests:** Added `tests/test_v140_upgrade.py` and `web/src/engine/v140DataAndCoverage.test.ts`.

### Fixed
- **MILP optimizer (`engine/optimizer.py`, `engine/benchmarking.py`):** Fixed `optimize_schedule()` to accept and honor `completed_course_ids` and `completed_grades` (matching `engine/scheduler.py`), verify prerequisite AST satisfiability, enforce the correct prerequisite ordering direction (`build_adjacency(catalog)[cid]` returns prerequisites of `cid`, so `x[cid, t] + sum_{t2 >= t} x[prereq, t2] <= 1`), pass completed state into fallback calls, and classify `optimal=True` MILP runs as `valid_optimal`.
- **Benchmarks & publications:** Re-ran `benchmark_algorithms.py` and `build_publications.py` honestly with SciPy MILP active — advanced feasibility rose from **6/13 (46.2%) → 10/13 (76.9%)** (matching baseline **10/13**), with **9/13** solved to `valid_optimal` and **0** unintended term-horizon sentinels.

### Changed
- **Version metadata sync:** Updated `pyproject.toml`, `CITATION.cff`, `web/package.json`, `web/src/lib/appVersion.ts`, and `README.md` to `1.4.0`.

## [1.3.5] - 2026-12-28

### Catalog verification (100% coverage)
- Applied official **2026–2027** BHCC catalog (`catoid=15`) prerequisite/corequisite records for all **54** previously `unverified_missing` courses with real COIDs **13800–13918** (no stub `14800+` IDs remain).
- **After:** **298** `verified`, **35** `verified_none`, **0** `unverified_missing` (**333/333**). Each row includes `prerequisite_verification_source_url`, `prereq_raw`, and AST edges parsed via `engine/catalog_prerequisite_parser.py`.
- Expanded parser for BHCC prose (`; or` / `; and`, trailing minimum-grade qualifiers, certificate credit gates as `PERMISSION`, grade “or higher” masking).

### Final critical bug fixes
- **Semester Planner (`Generate Suggested Schedule`):** Replaced naive `slice(0, 2)` / `slice(2)` seeding with constraint-aware `scheduleCourses()` + pre-save `validateSemesterPlan()` check. Respects `maxCreditsPerTerm`, prerequisite sequencing (e.g., `MAT-282` strictly before `MAT-283`), creates additional terms as needed, and refuses to overwrite an existing plan when infeasible.
- **Failed-grade requirement tracking:** Fixed `TransferTracker.tsx` passing raw `completedCourseIds` to `RequirementGroupsPanel` (now passes `passingCompletedSet(...)` so `F`, `W`, `I`, `INC`, `IP`, and below-threshold grades never render as `Satisfied` / `Completed`). Unified `PrerequisiteExplorer.tsx` node completion coloring with `passingCompletedSet(...)`.
- **Incompatible destination/pathway suppression:** Gated `spec` / `RequirementGroupsPanel` in both `TransferTracker.tsx` and `DegreeAudit.tsx` on `destinationPathwayCompatibility.compatible && !equivalencySuppressed` so incompatible UMass courses are suppressed when destination is changed (e.g., to `MIT`).
- **Version metadata sync:** Updated `pyproject.toml` and `CITATION.cff` to `1.3.5`.

### Data and publications
- Regenerated validation report, benchmarks (**6/13** pairwise comparable scenarios after stricter prereq graph), six PDFs + Markdown briefs, and synced `web/public/data/` and `web/public/publications/`.

AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.

## [1.3.4] - 2026-12-28

### Catalog integrity (stub COIDs)
- Reclassified **54** courses tied to Acalog stub COIDs (`coid >= 14800`) from false `verified_none` to **`unverified_missing`** with explicit notes (no fabricated prerequisite absence). PHY-251/PHY-252 remain **verified** at real COIDs `13835`/`13836`.
- Trimmed `bhcc_catalog_coid_supplement.json` to physics overrides only; retained improved COID scoring in `verify_bhcc_prerequisites.py` for future runs.

### UX and research sync
- Pathway mismatch banner: **Switch destination to match pathway** and **Clear incompatible pathway** one-click actions.
- Publications and benchmark briefs report **10/13** pairwise comparable scenarios and live catalog counts (**250** verified, **29** verified_none, **54** unverified_missing).

AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.

## [1.3.3] - 2026-12-28

### Scheduling, validation, and benchmark integrity
- Python and TypeScript schedulers seed **completed courses** into prerequisite checks, evaluate readiness with `course_satisfied` (OR/AND/min-grade aware), and **reject credit-cap violations** instead of returning valid schedules.
- Benchmark baselines pass completed-course context; unavailable baseline rows dropped from six to two scenarios where the heuristic genuinely cannot finish underspecified pathway pools (`syn-full-time`, `syn-part-time`).

### Catalog verification (PHY-251 / PHY-252 root cause)
- **Root cause:** COID probing kept the **highest** `coid` per title; stub pages (`coid=14858/14859`) overwrote full catalog pages (`13835/13836`) with empty bodies, which were misclassified as `verified_none`.
- Fixed COID ranking by page content score, stub detection (`Credits:` required for `verified_none`), curl fallback fetch, COID index cache, and corrected supplement entries for physics courses.
- PHY-251 / PHY-252 verification restored to `verified` with official prerequisite AST edges (`MAT 281` min C; `PHY 251` + `MAT 282` coreq).

### Dashboard, pathways, and transfer UX
- Overview **earned/attempted credits** use academic record totals even when no pathway is selected (synthetic biology demo = **8** earned credits).
- Biology synthetic demo loads with **map-bhcc-biology-liberal-arts-umb**; transfer checklists are institution-specific (no MassTransfer GPA line for MIT).
- Invalid semester plans archive to **Previous draft** when pathway, destination, or academic record changes.

### Engineering
- Added `engine/catalog_prerequisite_parser.py`, v1.3.3 regression tests (Python + Vitest), and `bhcc_catalog_coid_index.json` cache support in verify script.

AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.

## [1.3.2] - 2026-12-28

### Prerequisite catalog completeness
- Closed the remaining **56** `unverified_missing` courses: v1.3.1 `verify_bhcc_prerequisites.py` stopped at `COID_MAX=13800`, missing arts/theatre/gen-ed pages in Acalog range **13800–14999** (e.g. `COM-211` at `coid=14941`).
- Added `data/processed/bhcc_catalog_coid_supplement.json` and improved Acalog popup parsing (`verified_none` when the official page has no prerequisite/corequisite/placement lines).
- **After:** **248** `verified`, **85** `verified_none`, **0** `unverified_missing` (**333/333 = 100%** catalog URL match). **Before (v1.3.1):** 248 / 29 / 56 (83.2%).

### Engineering
- `acquire_data.py` preserves supplemental catalog verification fields; Playwright upgraded (**0** `npm audit` vulnerabilities); lint warnings cleared; E2E screenshots wait for hydrated Overview before capture (`v132_*` artifacts).

AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.

## [1.3.1] - 2026-12-28

### Prerequisite catalog verification
- Added `scripts/verify_bhcc_prerequisites.py` to verify courses against official `https://catalog.bhcc.edu/` pages (`catoid=15`, `preview_course_nopop.php`).
- Coverage after automated run (**2026-12-28**): **248** `verified`, **29** `verified_none`, **56** `unverified_missing` (**277/333 = 83.2%** verified+none). Prior baseline: **7 / 2 / 324 (2.7%)**.
- Catalog-verified rows preserve `source_url`, `retrieved_at`, and `catalog_version` metadata; unmapped or ambiguous courses remain `unverified_missing`.

### UX, accessibility, and E2E
- Plain-language pass on student workspaces; semester planner assumptions moved behind a disclosure.
- **Create Profile** CTAs on Semester Planner and Degree Audit empty states.
- Consolidated Playwright audit: `web/e2e/v131-audit.spec.ts` (6 widths × light/dark overflow checks + 8 user scenarios).

AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.

## [1.3.0] - 2026-12-28

### User experience & reliability
- First-time visitors with no saved profiles see **Create My Academic Profile** and **Explore a Demo** on Overview; guided onboarding at `/#/onboarding` with skippable steps and session resume.
- Personal vs synthetic demo profiles are badged in Overview, sidebar, and Academic Profile; blank profiles no longer default to UMass Amherst.
- Broken Overview link **Choose a documented pathway** now routes to `/#/pathways`; unknown hash routes show a recovery page instead of silent redirect.
- **Authoritative pathway progress** uses mandatory requirement groups (`web/src/lib/pathwayProgress.ts`) — e.g. UMass Amherst Economics with ECO 201 + ECO 202 shows **2/3 (66.7%)** on Overview and matches Degree Audit / Transfer Tracker.
- Semester Planner plain-language controls: **Generate Suggested Schedule**, **Courses to Schedule**, **Choose one of these courses**, **Prerequisite Information Not Verified**.
- Dashboard storage schema migrates to version 2 without dropping existing profiles.

### Prerequisite data
- BHCC catalog (`https://catalog.bhcc.edu/`) is reachable from the release environment; automated keyword search did not return parseable course URLs for bulk updates in this run.
- Verified prerequisite coverage remains **7 verified, 2 verified_none, 324 unverified_missing** (333 total, **2.7%** verified+none) — no prerequisites were inferred or fabricated.

### Tests
- Vitest: `pathwayProgress.test.ts`; Pytest: `test_v130_pathway_progress.py`; Playwright: `v130-personas.spec.ts` and updated smoke suite.

AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.

## [1.2.2] - 2026-12-28

### Maintenance

- Research Lab term-comparison chart includes only scenarios where baseline and optimizer term counts are both feasible; partial or unavailable rows are listed in an exclusion callout (never plotted as 0).
- Re-synced `research/results/benchmark_results.json` with `web/public/data/research/benchmark_results.json`.
- Root hash route (`/#/`) defaults to Overview; dataset landing page moved to `/#/home`.

## [1.2.1] - 2026-12-28

### Visual polish (no feature or dataset changes)

- Design tokens, WCAG AA dark-mode contrast for navigation, forms, tables, and charts.
- Overview dashboard: mapped-pathway KPIs, progress bar, next actions, semester summary.
- Prerequisite graph: rectangular nodes, fit/zoom controls, theme-aware colors.
- Transfer Explorer: human-readable pathway labels and destination-specific official links.
- Economic simulator: prominent cost totals and UMass Amherst part-time verification preset.
- Research publications and benchmark table readability improvements.

## [1.2.0] - 2026-12-28

### UI/UX overhaul (six workspaces)
- Primary navigation consolidated into **Overview**, **Academic Profile**, **Academic Planner**, **Transfer Explorer**, **Cost Analysis**, and **Research**, with contextual workspace tabs and Lucide icons (no abbreviated collapse labels).
- Help & settings secondary group: Getting Started, Documentation, About, Privacy, Feedback.
- Overview dashboard reframed as actionable academic summary; profile import/export moved under profile management.
- Publications page uses descriptive titles and accurate v1.2.0 labeling (no stale v1.1.0 build text).

### Functional fixes (v1.1.4 audit carryover)
- Semester Planner suppresses scheduling when destination and pathway map mismatch (e.g., MIT + UMass economics).
- Research Lab benchmark table adds **Optimizer results** column with `null` / `infeasible` / `unavailable`.
- Scenario Lab charts omit incomplete cost stacks; totals table keeps Unknown / Verify for partial estimates.

### Tests
- Vitest: semester planner mismatch, benchmark formatters; Playwright E2E smoke suite.

## [1.1.4] - 2026-12-27
- **Critical — Part-time tuition fix:** Fixed `projectTransferCosts` / `project_transfer_costs` to compute billed credits from `universityCreditsPerSemester × 2 × universityYears` when credits/semester is supplied (UMass Amherst 6 cr/term × 2 yrs = **24 credits × $1,256.50 = $30,156**, previously `$75,390`). Added Python negative-input guard and aligned fractional-year math across Python and TypeScript.
- **Critical — Destination/pathway mismatch & missing pathway:** Removed internal `__policy__` placeholder row from `transferCreditRows` / `transfer_credit_rows`. `DegreeAudit`, `TransferTracker`, and `Dashboard` now suppress `0`-remaining / verified-feasibility displays on mismatch and show `"Cannot evaluate — no pathway selected."` when no pathway is selected.
- **Prerequisite integrity:** Corrected `MAT 281` (Calculus I) in `bhcc.json` from `verified_none` to `verified` (`MAT 197`, min grade `C`) citing the official BHCC 2026–2027 catalog.
- **Pathway Builder consistency:** Evaluate passing completed courses against all displayed pathway cards (not only the currently active pathway).
- **Targeted UI fixes:** Improved collapsed sidebar labels and icon buttons (no clipping), added pathway/destination column in `EquivalencyExplorer`, and synced version labels to `v1.1.4`.

## [1.1.3] - 2026-12-27

### Final corrective release (feature freeze)
- **Grades:** Separate attempted vs earned credits; `F`/`W` never satisfy requirements or earn degree credit; repeat attempts de-duplicated; prerequisite AST uses `grade_passes`.
- **Destination vs pathway:** Mismatch banner; MassTransfer direct equivalencies suppressed for private/unmapped destinations (`institutional_review_required`).
- **Scenario Lab / economics:** Unknown tuition stays `null` / “Unknown / Verify” (never `$0`); unequal-outcome scenarios labeled; Python `total_cost_usd` requires both CC and university components.
- **Catalog:** Verified `MAT 097`, `MAT 099`, `ACC 101` from [BHCC 2026–27 catalog](https://catalog.bhcc.edu/) with developmental flags.
- **Explorer / pathways:** User-defined compare disclaimer; Pathway Builder uses passing coursework only.

### Tests
- Pytest `tests/test_v113_regression.py` (14 cases); Vitest `v113Regression.test.ts`.

## [1.1.2] - 2026-12-27

### Final freeze fixes
- **Research Lab chart:** comparative Recharts series use `rowsForComparativeChart` (excludes `infeasible`, `incomplete_cutoff`, and horizon sentinels); full table retains all 13 scenarios with status badges.
- **Conditional schedule feasibility:** Python/TS schedulers expose `feasibility_qualification` and unverified prerequisite counts; UI badges in Dashboard, Semester Planner, Degree Audit, and Advisor Reports.
- **University tuition billing:** full-time (≥12 cr/term) uses verified flat semester rate ($9,606/semester UMass Amherst → $38,424 for 4 semesters); part-time uses per-credit ($1,256.50).

### Tests
- Pytest `test_v112.py`; Vitest benchmark chart filter, schedule qualification, and UMass full-time vs part-time economics.

## [1.1.1] - 2026-12-27

### Verified data & diagnostics
- **`prerequisite_status`** on every BHCC course (`verified`, `verified_none`, `unverified_missing`); MassTransfer A2B map chains for MAT/BIO/CHM; UI distinguishes verified none vs unverified missing; Explorer coverage counts and authoritative graph edges only.
- **Benchmark scenarios:** scoped pathway/subject pools (no unintended 41-term sentinels); `scenario_status` (`valid_heuristic`, `infeasible`, …); Research Lab horizontal bar labels and status table.
- **UMass Amherst tuition:** verified 2026–27 in-state per-credit total $1,256.50 from UMass Bursar; Economic Simulator combined BHCC + UMass cost.
- **Data Quality Dashboard:** schema vs completeness sections; prerequisite/tuition/pathway coverage metrics.
- **UI:** document title; demo import navigates to Dashboard; Cytoscape label readability.

### Tests
- Pytest `test_v111.py`; Vitest prerequisite status, data quality, UMass economics, demo navigation.

## [1.1.0] - 2026-12-27

### Application overhaul
- **Navigation:** collapsible vertical sidebar (My Workspace, Explore, Research, Support), mobile drawer, breadcrumbs, profile switcher, persistent theme toggle.
- **Performance:** route-level `React.lazy` + Suspense; Vite manual vendor chunks; main entry bundle split (no chunk-size warnings).
- **Prerequisite Explorer:** reverse-adjacency downstream unlocks in focus mode; Unconnected tab; critical-path highlighting; zoom/fit/reset/fullscreen; searchable topological order; table/list toggle.
- **Tuition integrity:** `null` rates stay missing (`Unknown / Verify`); combined totals only when both CC and university costs known; university comparison excludes null tuition from weighted tuition dimension; negative inputs rejected in Economic Simulator.
- **Benchmark diagnostics:** flag 41-term horizon sentinels (`course_pool_filter: ALL`); omit from Research Lab charts; search + CSV/JSON export; Python benchmark costs omit sentinels.
- **Workspace pages:** dashboard timestamps and delete confirmations; duplicate demo profile guard; paginated academic profile manager; semester planner four-state heuristic banner; Transfer Tracker checklist (`localStorage`) + ONE_OF panel.

### Tests
- Vitest: reverse adjacency (MAT 281, BIO 195, CHM 201), tuition totals, sentinel exclusion, university compare.
- Pytest: `test_v110_prereq_reverse.py`, `test_v110_benchmark_sentinels.py`.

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