# TransferPath Lab Mastery Guide

**Learner:** Wilfred Assolloh, Bunker Hill Community College (`wilfred.assolloh@bhcc.edu`)

**Retrieval date:** 2026-12-27

**AI disclosure:** AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.

This guide contains **49 numbered sections** for oral defense, faculty review, and independent verification. Suggested readings cite only DOIs listed in `research/literature_review/_verified_entries.json`.

## Section 1: Community college transfer policy

### Plain-language overview
Transfer is a multi-year handoff between institutions.

### Mathematical framing (when applicable)
N/A

### Worked example
Compare two-year completion vs four-year entry paths.

### TransferPath Lab connection
Pathway Builder encodes public A2B maps.

### Code references
- `web/src/pages/PathwayBuilder.tsx`

### Exercise
List three policy documents shown in Data Sources.

### Independently verifiable calculation
Count documented pathways in pathways.json (6).

### Suggested reading
- Townsend et al. (1995) — https://doi.org/10.1353/rhe.1995.0022

### Potential professor questions
- Why unofficial tools still matter for policy literacy?

## Section 2: Townsend survival framework

### Plain-language overview
Receiving culture affects persistence.

### Mathematical framing (when applicable)
N/A

### Worked example
Student loses 6 credits post-audit—discuss advisor role.

### TransferPath Lab connection
Degree Audit surfaces gaps early.

### Code references
- `engine/degree_audit.py`

### Exercise
Write disclaimer text for an export.

### Independently verifiable calculation
6 lost credits = 6× per-credit tuition from economic_model.

### Suggested reading
- Townsend et al. (1995) — https://doi.org/10.1353/rhe.1995.0022

### Potential professor questions
- How is survival different from GPA?

## Section 3: Flaga transition process

### Plain-language overview
Transition spans social and bureaucratic steps.

### Mathematical framing (when applicable)
N/A

### Worked example
Timeline from CC acceptance to uni registration.

### TransferPath Lab connection
Transfer Tracker UI step list.

### Code references
- `web/src/pages/TransferTracker.tsx`

### Exercise
Map one transition friction to a UI field.

### Independently verifiable calculation
Count Transfer Tracker steps in source.

### Suggested reading
- Flaga et al. (2006) — https://doi.org/10.1080/10668920500248845

### Potential professor questions
- What cannot be automated in transition?

## Section 4: Hodara credit mobility

### Plain-language overview
Major-specific pathways dominate mobility.

### Mathematical framing (when applicable)
N/A

### Worked example
Pick economics pathway; count eq rows.

### TransferPath Lab connection
EquivalencyExplorer filters by pathway.

### Code references
- `engine/equivalencies_engine.py`

### Exercise
Filter equivalencies for pathway-econ-umass.

### Independently verifiable calculation
41 rows in mass_transfer snapshot (verify JSON).

### Suggested reading
- Townsend et al. (1995) — https://doi.org/10.1353/rhe.1995.0022

### Potential professor questions
- Define credit mobility vs transfer.

## Section 5: Taylor accelerated pathways

### Plain-language overview
Structured pathways shorten time-to-degree.

### Mathematical framing (when applicable)
N/A

### Worked example
Remove one summer term—effect on cost.

### TransferPath Lab connection
Scenario Lab term sliders.

### Code references
- `web/src/engine/scenarioSensitivity.ts`

### Exercise
Run sensitivity on cc_terms.

### Independently verifiable calculation
Δcost = Δterms × credits/term × rate.

### Suggested reading
- Taylor et al. (2015) — https://doi.org/10.1177/0091552115594880

### Potential professor questions
- What is acceleration without quality loss?

## Section 6: Aulck transfer outcomes

### Plain-language overview
Transfers show heterogeneous attrition.

### Mathematical framing (when applicable)
N/A

### Worked example
Interpret feasible=false schedule.

### TransferPath Lab connection
Research Lab shows benchmarks.

### Code references
- `web/src/pages/ResearchLab.tsx`

### Exercise
Open benchmark JSON; find infeasible scenario.

### Independently verifiable calculation
Count scenarios in benchmark_results.json.

### Suggested reading
- Aulck et al. (2017) — https://doi.org/10.1371/journal.pone.0174683

### Potential professor questions
- Can software change attrition?

## Section 7: Transfer shock (Cejda)

### Plain-language overview
GPA dip varies by discipline.

### Mathematical framing (when applicable)
N/A

### Worked example
Heavy STEM term—15 credits.

### TransferPath Lab connection
Semester Planner credit cap.

### Code references
- `engine/scheduler.py`

### Exercise
Set max_credits_per_term=12.

### Independently verifiable calculation
Terms needed ≥ ceil(total_credits/12).

### Suggested reading
- Cejda et al. (1997) — https://doi.org/10.1080/1066892970210301

### Potential professor questions
- Define transfer shock.

## Section 8: Alleviating shock (Rhine)

### Plain-language overview
Environmental supports matter.

### Mathematical framing (when applicable)
N/A

### Worked example
Advisor report includes warnings.

### TransferPath Lab connection
AdvisorReports page.

### Code references
- `web/src/lib/advisorReport.ts`

### Exercise
Generate report with validation errors.

### Independently verifiable calculation
Count validation issue types in planValidation.

### Suggested reading
- Cejda et al. (1997) — https://doi.org/10.1080/1066892970210301

### Potential professor questions
- Software vs environment?

## Section 9: Reverse transfer (Robinson)

### Plain-language overview
Backward credit policies award associates.

### Mathematical framing (when applicable)
N/A

### Worked example
Mark associate progress unofficially.

### TransferPath Lab connection
About/Methodology disclaimers.

### Code references
- `web/src/pages/About.tsx`

### Exercise
Find reverse transfer mention in literature_review.md.

### Independently verifiable calculation
2 reverse_transfer themed DOIs in verified list.

### Suggested reading
- Cortes-Lopez et al. (2020) — https://doi.org/10.1080/10668926.2018.1556358

### Potential professor questions
- What is Credit When It's Due?

## Section 10: Reverse credit meanings (Cortes-Lopez)

### Plain-language overview
Associate degree value is contested.

### Mathematical framing (when applicable)
N/A

### Worked example
Discuss credential vs accumulation.

### TransferPath Lab connection
Profile tracks completed courses only.

### Code references
- `web/src/context/ProfileContext.tsx`

### Exercise
List completed courses without degree claim.

### Independently verifiable calculation
N/A

### Suggested reading
- Cortes-Lopez et al. (2020) — https://doi.org/10.1080/10668926.2018.1556358

### Potential professor questions
- Multiple meanings of AA?

## Section 11: Transfer credit loss

### Plain-language overview
Credits may not apply to major.

### Mathematical framing (when applicable)
N/A

### Worked example
Course counts at CC not in pathway.

### TransferPath Lab connection
Audit shows remaining requirements.

### Code references
- `engine/degree_audit.py`

### Exercise
Complete 3/10 pathway courses; compute remaining.

### Independently verifiable calculation
remaining = 10-3=7.

### Suggested reading
- (2018) *ADFL Bulletin* article — https://doi.org/10.1632/adfl.44.2.69

### Potential professor questions
- Loss vs elective?

## Section 12: Departmental equivalency (ADFL)

### Plain-language overview
Departments interpret transfer.

### Mathematical framing (when applicable)
N/A

### Worked example
institutional_review_required row.

### TransferPath Lab connection
Equivalency status badges.

### Code references
- `web/src/pages/EquivalencyExplorer.tsx`

### Exercise
Count review_required in JSON.

### Independently verifiable calculation
grep mass_transfer.json.

### Suggested reading
- (2018) *ADFL Bulletin* article — https://doi.org/10.1632/adfl.44.2.69

### Potential professor questions
- Why language departments differ?

## Section 13: Overlooked populations (Zhang)

### Plain-language overview
Some CC students lack advising models.

### Mathematical framing (when applicable)
N/A

### Worked example
Part-time 6-credit schedule.

### TransferPath Lab connection
Scheduler with low credit cap.

### Code references
- `engine/scheduler.py`

### Exercise
Schedule 30 credits at 6/term.

### Independently verifiable calculation
30/6=5 terms minimum.

### Suggested reading
- Hu et al. (2020) — https://doi.org/10.1080/10668926.2020.1798304

### Potential professor questions
- Who is overlooked?

## Section 14: Technology-mediated advising (Hu)

### Plain-language overview
Digital parity post-COVID.

### Mathematical framing (when applicable)
N/A

### Worked example
Export audit for asynchronous advising.

### TransferPath Lab connection
download.ts helpers.

### Code references
- `web/src/lib/download.ts`

### Exercise
Export JSON plan.

### Independently verifiable calculation
File size > 0 bytes.

### Suggested reading
- Hu et al. (2020) — https://doi.org/10.1080/10668926.2020.1798304

### Potential professor questions
- Equalized vs identical advising?

## Section 15: Information frictions (Allen)

### Plain-language overview
Agents act on incomplete rules knowledge.

### Mathematical framing (when applicable)
Friction f increases search time S.

### Worked example
Student searches 5 sites vs 1 tool.

### TransferPath Lab connection
DataSources centralizes URLs.

### Code references
- `web/src/pages/DataSources.tsx`

### Exercise
List 3 source_urls.

### Independently verifiable calculation
3 URLs manually countable.

### Suggested reading
- Allen et al. (2014) — https://doi.org/10.3982/ecta10984

### Potential professor questions
- Define information friction in transfer.

## Section 16: Behavioral org economics (Duquette)

### Plain-language overview
Institutional agents have incentives.

### Mathematical framing (when applicable)
N/A

### Worked example
Registrar override on equiv.

### TransferPath Lab connection
review_required flags.

### Code references
- `engine/equivalencies.py`

### Exercise
Find one review_required record.

### Independently verifiable calculation
Count in equivalencies file.

### Suggested reading
- Duquette et al. (2018) — https://doi.org/10.1016/j.jebo.2018.04.006

### Potential professor questions
- Behavioral frictions for staff?

## Section 17: Human capital (Becker)

### Plain-language overview
Education raises productive capacity.

### Mathematical framing (when applicable)
HC investment I = tuition + foregone wages.

### Worked example
2 extra terms tuition only.

### TransferPath Lab connection
economic_model.project_transfer_costs

### Code references
- `engine/economic_model.py`

### Exercise
Compute cc_cost for 4 terms × 15 cr.

### Independently verifiable calculation
cc_cost = 60 × rate.

### Suggested reading
- Becker et al. (1993) — https://doi.org/10.7208/chicago/9780226041223.001.0001

### Potential professor questions
- Human vs signaling capital?

## Section 18: Poverty traps / persistence (Kraay)

### Plain-language overview
Non-linear threshold dynamics.

### Mathematical framing (when applicable)
N/A

### Worked example
Part-time below 12 credits aid threshold.

### TransferPath Lab connection
Scenario Lab notes.

### Code references
- `web/src/pages/ScenarioLab.tsx`

### Exercise
Document hypothetical aid cliff.

### Independently verifiable calculation
N/A—qualitative.

### Suggested reading
- Kraay et al. (2014) — https://doi.org/10.1257/jep.28.3.127

### Potential professor questions
- Traps in education context?

## Section 19: Opportunity cost of delay

### Plain-language overview
Extra terms forfeit earnings.

### Mathematical framing (when applicable)
OC = w × months

### Worked example
Delay 1 year at $20/hr full-time.

### TransferPath Lab connection
Economic Simulator UI.

### Code references
- `web/src/engine/economicModel.ts`

### Exercise
Compare 2 vs 3 CC years total cost.

### Independently verifiable calculation
Δ uni years × rate × 30 credits.

### Suggested reading
- Kraay et al. (2014) — https://doi.org/10.1257/jep.28.3.127

### Potential professor questions
- Why not hard-code wages?

## Section 20: Prerequisite graphs as DAGs

### Plain-language overview
Courses depend on predecessors.

### Mathematical framing (when applicable)
Vertices V, edges E, require acyclic.

### Worked example
A→B→C chain.

### TransferPath Lab connection
build_adjacency

### Code references
- `engine/prerequisite_graph.py`

### Exercise
Detect cycle in toy catalog.

### Independently verifiable calculation
Cycle list length 0 if DAG.

### Suggested reading
- Awasthi et al. (2026) — https://doi.org/10.3390/a19040308

### Potential professor questions
- DAG vs general graph?

## Section 21: Prerequisite AST

### Plain-language overview
AND/OR composition.

### Mathematical framing (when applicable)
Tree traversal depth d.

### Worked example
(A AND B) OR C.

### TransferPath Lab connection
prerequisite_ast.py

### Code references
- `engine/prerequisite_ast.py`

### Exercise
Parse sample AST node kinds.

### Independently verifiable calculation
Count leaves = course deps.

### Suggested reading
- Awasthi et al. (2026) — https://doi.org/10.3390/a19040308

### Potential professor questions
- OR vs AND scheduling impact?

## Section 22: Cycle detection

### Plain-language overview
Cycles break topological schedule.

### Mathematical framing (when applicable)
DFS back-edge.

### Worked example
Inject fake cycle in test.

### TransferPath Lab connection
detect_prerequisite_cycles

### Code references
- `engine/prerequisite_graph.py`

### Exercise
Run pytest prerequisite test.

### Independently verifiable calculation
pytest -k prerequisite

### Suggested reading
- Awasthi et al. (2026) — https://doi.org/10.3390/a19040308

### Potential professor questions
- What if catalog has cycle?

## Section 23: Topological readiness

### Plain-language overview
Ready when deps complete.

### Mathematical framing (when applicable)
ready = {c : deps(c) ⊆ completed}

### Worked example
Term 1: no-dep courses.

### TransferPath Lab connection
scheduler loop

### Code references
- `engine/scheduler.py`

### Exercise
Schedule 5 independent courses.

### Independently verifiable calculation
1 term if credits allow.

### Suggested reading
- Awasthi et al. (2026) — https://doi.org/10.3390/a19040308

### Potential professor questions
- Ready set definition?

## Section 24: Greedy credit packing

### Plain-language overview
Fill term by credit sort.

### Mathematical framing (when applicable)
cap C, greedy by credits desc.

### Worked example
15-cap, courses 4+4+4+3.

### TransferPath Lab connection
schedule_courses

### Code references
- `engine/scheduler.py`

### Exercise
max_credits_per_term=15.

### Independently verifiable calculation
Sum term credits ≤ 15.

### Suggested reading
- Rouhayem et al. (2026) — https://doi.org/10.21203/rs.3.rs-12103297/v1

### Potential professor questions
- Greedy optimality?

## Section 25: MILP assignment formulation

### Plain-language overview
Binary x[c,t] assign course to term.

### Mathematical framing (when applicable)
min Σ t·x[c,t] s.t. prerequisites.

### Worked example
2 courses, 2 terms.

### TransferPath Lab connection
optimize_schedule

### Code references
- `engine/optimizer.py`

### Exercise
Run optimizer with scipy in CI.

### Independently verifiable calculation
Compare terms vs greedy.

### Suggested reading
- Rouhayem et al. (2026) — https://doi.org/10.21203/rs.3.rs-12103297/v1

### Potential professor questions
- Why binary variables?

## Section 26: SciPy MILP fallback

### Plain-language overview
Browser lacks scipy.

### Mathematical framing (when applicable)
N/A

### Worked example
Compare method labels in output.

### TransferPath Lab connection
optimizer.ts heuristic

### Code references
- `web/src/engine/optimizer.ts`

### Exercise
Read optimality_label in JSON benchmark.

### Independently verifiable calculation
method field present.

### Suggested reading
- Rouhayem et al. (2026) — https://doi.org/10.21203/rs.3.rs-12103297/v1

### Potential professor questions
- When is heuristic enough?

## Section 27: Python–TypeScript parity

### Plain-language overview
Same inputs → same audits.

### Mathematical framing (when applicable)
N/A

### Worked example
Run parity.test.ts.

### TransferPath Lab connection
parity.test.ts

### Code references
- `web/src/engine/parity.test.ts`

### Exercise
npm run test parity.

### Independently verifiable calculation
All tests pass.

### Suggested reading
- Awasthi et al. (2026) — https://doi.org/10.3390/a19040308

### Potential professor questions
- Why dual engines?

## Section 28: Degree audit logic

### Plain-language overview
Map pathway to required sources.

### Mathematical framing (when applicable)
R = required, K = completed.

### Worked example
50% pathway done.

### TransferPath Lab connection
run_degree_audit

### Code references
- `engine/degree_audit.py`

### Exercise
pytest degree audit tests.

### Independently verifiable calculation
|remaining|=|R|-|K|.

### Suggested reading
- (2018) *ADFL Bulletin* article — https://doi.org/10.1632/adfl.44.2.69

### Potential professor questions
- Unofficial audit limits?

## Section 29: Equivalency engine

### Plain-language overview
Filter records by pathway.

### Mathematical framing (when applicable)
Filter predicate P.

### Worked example
pathway-business-umb rows.

### TransferPath Lab connection
filter_records

### Code references
- `engine/equivalencies_engine.py`

### Exercise
Count rows for one pathway.

### Independently verifiable calculation
Manual JSON filter.

### Suggested reading
- (2018) *ADFL Bulletin* article — https://doi.org/10.1632/adfl.44.2.69

### Potential professor questions
- Status institutional_review?

## Section 30: Pathway alias map

### Plain-language overview
Document IDs map to eq IDs.

### Mathematical framing (when applicable)
alias: d → p.

### Worked example
map-bhcc-economics...

### TransferPath Lab connection
PATHWAY_EQ_ALIAS

### Code references
- `engine/degree_audit.py`

### Exercise
List 6 aliases.

### Independently verifiable calculation
len(PATHWAY_EQ_ALIAS)==6.

### Suggested reading
- Taylor et al. (2015) — https://doi.org/10.1177/0091552115594880

### Potential professor questions
- Why aliases needed?

## Section 31: Plan validation

### Plain-language overview
Aggregate feasibility checks.

### Mathematical framing (when applicable)
Violation set V.

### Worked example
Overload term.

### TransferPath Lab connection
validatePlan

### Code references
- `web/src/engine/planValidation.ts`

### Exercise
Trigger prerequisite violation.

### Independently verifiable calculation
issues.length ≥ 1.

### Suggested reading
- Hu et al. (2020) — https://doi.org/10.1080/10668926.2020.1798304

### Potential professor questions
- Validation vs audit?

## Section 32: University compare

### Plain-language overview
Side-by-side tuition/feasibility.

### Mathematical framing (when applicable)
N/A

### Worked example
Compare 2 universities.

### TransferPath Lab connection
universityCompare.ts

### Code references
- `web/src/engine/universityCompare.ts`

### Exercise
Run universityCompare.test.ts.

### Independently verifiable calculation
Test pass count.

### Suggested reading
- Townsend et al. (1995) — https://doi.org/10.1353/rhe.1995.0022

### Potential professor questions
- Compare metrics used?

## Section 33: Advisor reports

### Plain-language overview
Human-readable summary.

### Mathematical framing (when applicable)
N/A

### Worked example
Export PDF/print view.

### TransferPath Lab connection
advisorReport.ts

### Code references
- `web/src/lib/advisorReport.ts`

### Exercise
Open AdvisorReports route.

### Independently verifiable calculation
Sections include disclaimers.

### Suggested reading
- Hu et al. (2020) — https://doi.org/10.1080/10668926.2020.1798304

### Potential professor questions
- Advisor workflow fit?

## Section 34: Economic tuition arithmetic

### Plain-language overview
Per-credit totals.

### Mathematical framing (when applicable)
cost = credits × rate.

### Worked example
BHCC 4 terms.

### TransferPath Lab connection
per_credit_total

### Code references
- `engine/economic_model.py`

### Exercise
Load institutions.json rate.

### Independently verifiable calculation
Manual multiply.

### Suggested reading
- Becker et al. (1993) — https://doi.org/10.7208/chicago/9780226041223.001.0001

### Potential professor questions
- partial vs verified tuition?

## Section 35: Scenario sensitivity

### Plain-language overview
What-if parameters.

### Mathematical framing (when applicable)
∂cost/∂terms.

### Worked example
±1 CC term.

### TransferPath Lab connection
scenarioSensitivity.ts

### Code references
- `web/src/engine/scenarioSensitivity.ts`

### Exercise
Move slider; record delta.

### Independently verifiable calculation
Numerical difference.

### Suggested reading
- Kraay et al. (2014) — https://doi.org/10.1257/jep.28.3.127

### Potential professor questions
- Sensitivity without causality?

## Section 36: Data provenance registry

### Plain-language overview
Source tracking.

### Mathematical framing (when applicable)
N/A

### Worked example
Find retrieval_date.

### TransferPath Lab connection
provenance.py

### Code references
- `engine/provenance.py`

### Exercise
RETRIEVAL_DATE constant.

### Independently verifiable calculation
2026-12-27.

### Suggested reading
- Allen et al. (2014) — https://doi.org/10.3982/ecta10984

### Potential professor questions
- verification_status values?

## Section 37: Acquisition pipeline

### Plain-language overview
HTTP fetch automation.

### Mathematical framing (when applicable)
N/A

### Worked example
acquire_data.py run.

### TransferPath Lab connection
scripts/acquire_data.py

### Code references
- `scripts/acquire_data.py`

### Exercise
CI runs acquire step.

### Independently verifiable calculation
Exit code 0.

### Suggested reading
- Allen et al. (2014) — https://doi.org/10.3982/ecta10984

### Potential professor questions
- Blocked catalog handling?

## Section 38: Validation pipeline

### Plain-language overview
Schema checks.

### Mathematical framing (when applicable)
N/A

### Worked example
validate_data.py.

### TransferPath Lab connection
scripts/validate_data.py

### Code references
- `scripts/validate_data.py`

### Exercise
Run locally.

### Independently verifiable calculation
data_quality_report.json.

### Suggested reading
- Allen et al. (2014) — https://doi.org/10.3982/ecta10984

### Potential professor questions
- What fails validation?

## Section 39: Synthetic benchmarks

### Plain-language overview
Stress algorithms.

### Mathematical framing (when applicable)
N/A

### Worked example
scenarios.json.

### TransferPath Lab connection
data/synthetic/scenarios.json

### Code references
- `data/synthetic/scenarios.json`

### Exercise
Count scenarios (13).

### Independently verifiable calculation
benchmark script output.

### Suggested reading
- Rouhayem et al. (2026) — https://doi.org/10.21203/rs.3.rs-12103297/v1

### Potential professor questions
- Why synthetic?

## Section 40: Benchmarking methodology

### Plain-language overview
Compare greedy vs MILP.

### Mathematical framing (when applicable)
gap = T_g - T_opt.

### Worked example
benchmark_algorithms.py

### TransferPath Lab connection
engine/benchmarking.py

### Code references
- `engine/benchmarking.py`

### Exercise
Re-run benchmark script.

### Independently verifiable calculation
13 scenarios.

### Suggested reading
- Rouhayem et al. (2026) — https://doi.org/10.21203/rs.3.rs-12103297/v1

### Potential professor questions
- Optimality label meaning?

## Section 41: React client architecture

### Plain-language overview
SPA HashRouter.

### Mathematical framing (when applicable)
N/A

### Worked example
App.tsx routes.

### TransferPath Lab connection
web/src/App.tsx

### Code references
- `web/src/App.tsx`

### Exercise
Count Route elements.

### Independently verifiable calculation
~20 routes.

### Suggested reading
- Hu et al. (2020) — https://doi.org/10.1080/10668926.2020.1798304

### Potential professor questions
- Why HashRouter?

## Section 42: Accessibility (a11y)

### Plain-language overview
Skip links, focus.

### Mathematical framing (when applicable)
N/A

### Worked example
SkipLink component.

### TransferPath Lab connection
web/src/components/SkipLink.tsx

### Code references
- `web/src/components/SkipLink.tsx`

### Exercise
Tab to skip link.

### Independently verifiable calculation
Visible on focus.

### Suggested reading
- Hu et al. (2020) — https://doi.org/10.1080/10668926.2020.1798304

### Potential professor questions
- WCAG scope?

## Section 43: CI/CD and Pages deploy

### Plain-language overview
Test before deploy.

### Mathematical framing (when applicable)
N/A

### Worked example
ci-deploy.yml.

### TransferPath Lab connection
.github/workflows/ci-deploy.yml

### Code references
- `.github/workflows/ci-deploy.yml`

### Exercise
List CI jobs.

### Independently verifiable calculation
build-test, deploy.

### Suggested reading
- Allen et al. (2014) — https://doi.org/10.3982/ecta10984

### Potential professor questions
- When deploy runs?

## Section 44: Literature verification

### Plain-language overview
Crossref only cites.

### Mathematical framing (when applicable)
N/A

### Worked example
verify_literature.py.

### TransferPath Lab connection
scripts/verify_literature.py

### Code references
- `scripts/verify_literature.py`

### Exercise
18 verified DOIs.

### Independently verifiable calculation
len(_verified_entries).

### Suggested reading
- Allen et al. (2014) — https://doi.org/10.3982/ecta10984

### Potential professor questions
- No fabricated refs policy?

## Section 45: Publications pipeline

### Plain-language overview
Build pub metadata.

### Mathematical framing (when applicable)
N/A

### Worked example
build_publications.py.

### TransferPath Lab connection
scripts/build_publications.py

### Code references
- `web/src/pages/Publications.tsx`

### Exercise
Open Publications page.

### Independently verifiable calculation
File exists.

### Suggested reading
- Townsend et al. (1995) — https://doi.org/10.1353/rhe.1995.0022

### Potential professor questions
- Preprint vs verified refs?

## Section 46: Awasthi curriculum sequencing

### Plain-language overview
ML+graph sequencing CS.

### Mathematical framing (when applicable)
N/A

### Worked example
Contrast deterministic scheduler.

### TransferPath Lab connection
Research literature link.

### Code references
- `research/literature_review/literature_review.md`

### Exercise
Read section 7.

### Independently verifiable calculation
DOI 10.3390/a19040308.

### Suggested reading
- Awasthi et al. (2026) — https://doi.org/10.3390/a19040308

### Potential professor questions
- Explainable AI role?

## Section 47: Rouhayem timetabling OR

### Plain-language overview
CP-SAT vs MILP classes.

### Mathematical framing (when applicable)
N/A

### Worked example
Relate to course-term MILP.

### TransferPath Lab connection
optimizer.py constraints.

### Code references
- `engine/optimizer.py`

### Exercise
Name three constraint types.

### Independently verifiable calculation
assignment, capacity, prereq.

### Suggested reading
- Rouhayem et al. (2026) — https://doi.org/10.21203/rs.3.rs-12103297/v1

### Potential professor questions
- Room constraints omitted?

## Section 48: Research ethics & IRB stance

### Plain-language overview
Proposed study only.

### Mathematical framing (when applicable)
N/A

### Worked example
study_protocol banner.

### TransferPath Lab connection
docs/RESEARCH_ETHICS.md

### Code references
- `research/study_protocol/proposed_empirical_study_protocol.md`

### Exercise
Quote PROPOSED label.

### Independently verifiable calculation
No IRB number present.

### Suggested reading
- Hu et al. (2020) — https://doi.org/10.1080/10668926.2020.1798304

### Potential professor questions
- When is IRB needed?

## Section 49: Mastery synthesis for defense

### Plain-language overview
Integrate themes.

### Mathematical framing (when applicable)
N/A

### Worked example
Prepare 5-min pitch.

### TransferPath Lab connection
Entire repo narrative.

### Code references
- `README.md`

### Exercise
Outline FRictions→Engine→UI.

### Independently verifiable calculation
49 sections completed.

### Suggested reading
- Allen et al. (2014) — https://doi.org/10.3982/ecta10984

### Potential professor questions
- Top three professor questions?
