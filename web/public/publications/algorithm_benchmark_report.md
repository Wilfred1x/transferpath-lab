# Algorithm Benchmark Report

Paired synthetic evaluations of prerequisite-aware scheduling

**Author:** Wilfred Assolloh, Bunker Hill Community College

**Contact:** wilfred.assolloh@bhcc.edu

**Status:** Preliminary software benchmark; synthetic, fictional scenarios only.

**Generated:** 2026-12-28

AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.

## 1. Evaluation design

The harness compares a baseline greedy scheduler with the advanced Python optimizer on the same remaining course pool and synthetic completed-course set. Both methods receive the scenario's credit limit. The MILP also has a finite term horizon. Runtime is an implementation measurement and may vary substantially with hardware, dependency caches and process warmup.

**Figure 1:** 2/13 baseline feasible; 2/13 advanced feasible; 2/13 advanced MILP optimal. Figure 1. Counts are regenerated from benchmark_results.json. MILP optimal is a subset, not an improvement estimate.

The benchmark contains 13 fictional scenarios, not observations of students. The baseline is feasible in 2/13 and the advanced scheduler in 2/13. The MILP returned a labeled optimum in 2/13. Among 2 pairwise-feasible scenarios, 2 have equal term counts and 2 have equal modeled tuition. These results do not establish optimizer superiority, student outcomes, or causal savings.

For a feasible schedule, modeled BHCC tuition equals actual scheduled credits times the published $289.00 per-credit total. Null costs are retained for infeasible plans or unavailable rates. No university tuition or foregone wages enter this benchmark.

## 2. Complete scenario results

| Scenario | Pool n / rem. cr | Base feasible / terms / cr | Adv feasible / terms / cr | Base / adv cost | Status |

| --- | --- | --- | --- | --- | --- |

| zero-credits | 15 / 53 | No / 2 / 15 | No / 2 / 15 | Not available / Not available | Fallback / other |

| partial-degree | 6 / 14 | No / 1 / 6 | No / 1 / 6 | Not available / Not available | Fallback / other |

| developmental-math | 15 / 53 | No / 2 / 15 | No / 2 / 15 | Not available / Not available | Fallback / other |

| full-time | 6 / 19 | No / 1 / 15 | No / 1 / 15 | Not available / Not available | Fallback / other |

| part-time | 6 / 19 | No / 3 / 15 | No / 3 / 15 | Not available / Not available | Fallback / other |

| employment-constraints | 15 / 49 | No / 4 / 31 | No / 4 / 31 | Not available / Not available | Fallback / other |

| major-change | 15 / 53 | No / 2 / 15 | No / 2 / 15 | Not available / Not available | Fallback / other |

| university-comparison | 5 / 12 | Yes / 1 / 12 | Yes / 1 / 12 | $3,468.00 / $3,468.00 | MILP |

| unknown-equivalencies | 14 / 39 | Yes / 4 / 39 | Yes / 4 / 39 | $11,271.00 / $11,271.00 | MILP |

| repeated-courses | 15 / 49 | No / 3 / 31 | No / 3 / 31 | Not available / Not available | Fallback / other |

| alternative-prereqs | 15 / 53 | No / 2 / 15 | No / 2 / 15 | Not available / Not available | Fallback / other |

| concurrent-requirements | 6 / 20 | No / 2 / 12 | No / 2 / 12 | Not available / Not available | Fallback / other |

| infeasible-plan | 6 / 19 | No / 5 / 15 | No / 5 / 15 | Not available / Not available | Fallback / other |

For infeasible rows, scheduled terms and credits describe partial schedule output only. They are not time-to-degree predictions. The MILP label means optimal under the coded objective and model, not proof of minimum real-world time or cost.

## 3. Methodological and interpretation limits

| Evidence layer | Current coverage | Interpretation |

| --- | --- | --- |

| Published tuition & mandatory fees | 12/12 verified records | Academic-year and billing-model specific; conditional fees may differ. |

| Transfer policy | 12/12 verified records | Published rules, not admissions or credit acceptance guarantees. |

| Structured pathways | 12/12 mapped | Structured partial audits; institutional review still applies. |

| BHCC catalog | 344 course rows | 308 prerequisite verified; 34 verified none; 2 missing; 0 other; 1 unknown-credit rows. |

Pairwise comparisons are restricted to 2 scenarios where both methods report feasible. Explicit outputs include 0 horizon flags and 0 reported constraint violations. The harness does not randomly sample students or institution-level decisions; it is a regression and stress-test corpus.

| Stage | Operational method | Evidence or validation |

| --- | --- | --- |

| Source capture | Institutional public records, explicit year and billing model; no invented values. | Source URL, retrieval date, verification status and known limitations. |

| Prerequisites | Represent AND/OR, grades, placement and course nodes; flag unknowns. | AST evaluation and graph checks; use qualifying completed grades. |

| Pathway audit | Compare completed courses with partial structured requirement groups. | OR groups, destination match and unverified-equivalency flags. |

| Scheduling | Heuristic term packing; Python binary course-term MILP with constraints. | Check feasible schedules, credit limits, prerequisites, solver status. |

| Costing | Benchmark uses actual scheduled credits x $289.00 BHCC rate. | Preserve missing prices as null; distinguish units, annual rates and credit billing. |

## 4. Reproducibility and caveats

| Boundary | What it means for interpretation |

| --- | --- |

| Admission and transfer credit | Published pathways do not ensure admission, major applicability, or individual acceptance. Destination/pathway mismatch must suppress direct equivalencies. |

| Catalog and prerequisites | Rows are a documented subset; missing prerequisites are not proof of no requirements. Advisor review is required for ambiguous rules, eligibility and repeat policy. |

| Algorithm model | Simplified course availability, co-requisites, external requirements and schedule horizons limit conclusions. Browser optimizer is heuristic, not the Python MILP. |

| Costs | Sticker-price estimates do not include individualized aid, living costs, transportation, future fee changes, or assumed foregone wages. |

| Research design | Synthetic tests establish software behavior, not effectiveness, causality, adoption, savings, graduation rates or generalizability. |

Re-run scripts/benchmark_algorithms.py to refresh the JSON and CSV before publication; compare scenarios by ID, completion status, pool size and scheduled credits. Investigate any feasibility regression before interpreting term counts or costs. Retain failures and fallback labels rather than filtering them from the denominator.

## References and reproducibility

Hodara, Michelle and Martinez-Wenzl, Mary and Stevens, David and Mazzeo, Christopher (2017). Exploring Credit Mobility and Major-Specific Pathways: A Policy Analysis and Student Perspective on Community College to University Transfer. Community College Review. https://doi.org/10.1177/0091552117724197

Aulck, Lovenoor and West, Jevin (2017). Attrition and performance of community college transfers. PLOS ONE. https://doi.org/10.1371/journal.pone.0174683

Institutional sources: BHCC catalog (https://catalog.bhcc.edu/), Massachusetts Department of Higher Education MassTransfer maps (https://www.mass.edu/masstransfer/), and individual institutional tuition and transfer policy source URLs in the dataset records.

Replication repository: https://github.com/Wilfred1x/transferpath-lab. Inputs: data/institutions/institutions.json, data/course_catalogs/bhcc.json, data/degree_requirements/pathway_requirements.json, and research/results/benchmark_results.json. Literature metadata is checked using Crossref; verification of metadata is not a systematic review or evidence of local effects.
