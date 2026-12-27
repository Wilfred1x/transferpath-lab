# Methodology — Computational Framework

**Author:** Wilfred Assolloh (`wilfred.assolloh@bhcc.edu`)

**Date:** 2026-12-27

**AI disclosure:** AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.

## Research framing

TransferPath Lab operationalizes **information frictions** in transfer planning: students must reconcile prerequisites, articulated pathways, and term capacity under tuition constraints. Methods combine public institutional data, graph algorithms, mathematical optimization, and transparent cost arithmetic—without claiming causal effects on graduation unless a separate IRB-approved study (see `research/study_protocol/proposed_empirical_study_protocol.md`) is completed.

## Data methodology

1. **Acquisition:** `scripts/acquire_data.py` fetches public URLs recorded in `data/institutions/source_registry.json`.
2. **Provenance:** Each dataset carries `verification_status` (`verified`, `partial`, `unverified`) and `retrieval_date` aligned with `engine/provenance.py`.
3. **Validation:** `scripts/validate_data.py` and pytest enforce schema shapes documented in `data/DATA_DICTIONARY.md`.
4. **Synthetic benchmarks:** `data/synthetic/scenarios.json` generates stress tests without real student records.

No fabricated course rows: BHCC course inventory derives from documented A2B parsing where full catalog fetch failed (see `DEVELOPMENT_STATUS.md`).

## Prerequisite representation

Courses store prerequisites as an **abstract syntax tree** (`prerequisites_ast`) with `AND` / `OR` / `COURSE` nodes. Python (`engine/prerequisite_graph.py`) and TypeScript (`web/src/engine/prerequisiteGraph.ts`) flatten ASTs to adjacency lists for scheduling and cycle detection.

## Degree audit methodology

`engine/degree_audit.py` maps pathway document IDs to equivalency pathway aliases, lists source courses from MassTransfer-style tables, and compares against a user-supplied completed set. Status labels distinguish completed, remaining, and rows requiring institutional review.

## Scheduling and optimization

**Heuristic scheduler** (`engine/scheduler.py`): each term, select prerequisite-ready courses, pack by descending credits subject to `max_credits_per_term`.

**MILP optimizer** (`engine/optimizer.py`): binary variables \(x_{c,t}\) assign courses to terms; constraints include one assignment per course, per-term credit caps, and prerequisite ordering (\(t_{\text{dep}} \le t_{\text{course}}\)). Objective defaults to minimizing weighted term index. Browser build uses TypeScript heuristic (`web/src/engine/optimizer.ts`); CI exercises SciPy MILP when installed.

## Economic projection methodology

`engine/economic_model.py` computes:

\[
\text{CC cost} = (\text{terms} \times \text{credits/term}) \times r_{\text{cc}}, \quad
\text{Uni cost} = (\text{years} \times \text{credits/year}) \times r_{\text{uni}}
\]

where \(r\) is verified per-credit total from institutional JSON. Foregone earnings are **not** embedded as hard-coded wage data in the engine; Scenario Lab exposes user-adjustable sensitivity.

## Benchmarking methodology

`scripts/benchmark_algorithms.py` runs Python scheduler vs MILP across synthetic scenarios, writing `research/results/benchmark_results.json` mirrored to `web/public/data/research/`. Metrics include feasibility, term count, and optimality labels.

## Web validation methodology

`web/src/engine/planValidation.ts` aggregates structural checks (credit overload, unknown courses, prerequisite violations) for advisor-facing reports (`web/src/lib/advisorReport.ts`).

## Limitations of methodological claims

- Outputs are **decision support**, not registration.
- Optimizer omits section availability, co-requisites, and repeat policies unless modeled in JSON.
- Literature synthesis uses only Crossref-verified DOIs in `research/literature_review/_verified_entries.json`.

## Reproducibility hooks

See `docs/REPLICATION_GUIDE.md`. CI commands mirror local `Makefile` targets.

Contact: `wilfred.assolloh@bhcc.edu`