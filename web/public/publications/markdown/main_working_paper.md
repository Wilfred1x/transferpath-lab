# Main Working Paper

Information frictions and the economic costs of community college transfer: a computational decision-support framework

**Author:** Wilfred Assolloh, Bunker Hill Community College

**Contact:** wilfred.assolloh@bhcc.edu

**Status:** Preliminary working paper; unpublished; no human-subject data.

**Generated:** 2026-12-28

AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.

## Abstract

Community college transfer planning involves information distributed across course catalogs, articulation agreements, institutional billing policies and administrative judgment. This paper describes an open-source deterministic model that integrates public evidence, prerequisite-aware scheduling and transparent tuition projections. It evaluates the software on fictional benchmark inputs rather than estimating effects on actual students.

The benchmark contains 13 fictional scenarios, not observations of students. The baseline is feasible in 10/13 and the advanced scheduler in 10/13. The MILP returned a labeled optimum in 9/13. Among 10 pairwise-feasible scenarios, 10 have equal term counts and 10 have equal modeled tuition. These results do not establish optimizer superiority, student outcomes, or causal savings.

## 1. Research problem and contribution

Information frictions in this setting arise when relevant policy details are costly to discover or difficult to reconcile. Students may misread a published transfer map as a complete major-specific guarantee or treat seasonal tuition as a uniform per-credit price. A computational representation can make such assumptions explicit and reproducible, but cannot resolve institutional decisions that are not published.

The contribution is a transparent engineering and methodological artifact: source-labeled data, partial requirement audits, prerequisite-aware schedules, economic sensitivity and a reproducible benchmark suite. Neither the application nor the paper claims a causal effect on student behavior.

## 2. Literature and research framing

Hodara et al. (2017) study credit mobility and major-specific pathways; that distinction motivates explicit destination/program matching. Aulck and West (2017) study attrition and performance of community college transfers, motivating caution about heterogeneous educational trajectories. Hu (2020) discusses technology-mediated advising, which motivates transparent decision support rather than replacing advisor judgment.

Becker (1993) supplies the human-capital framing for resource and time costs; this project models published tuition and user-selected sensitivity inputs rather than estimating wage returns or opportunity costs from actual students. These sources are background, not evidence that TransferPath Lab improves transfer outcomes.

| Evidence layer | Current coverage | Interpretation |

| --- | --- | --- |

| Published tuition & mandatory fees | 12/12 verified records | Academic-year and billing-model specific; conditional fees may differ. |

| Transfer policy | 12/12 verified records | Published rules, not admissions or credit acceptance guarantees. |

| Structured pathways | 12/12 mapped | Structured partial audits; institutional review still applies. |

| BHCC catalog | 344 course rows | 307 prerequisite verified; 35 verified none; 2 missing; 0 other; 1 unknown-credit rows. |

## 3. Data construction

Records retain provenance, date, catalog year, verification status, and limitations. Public institutional data and documented partial pathways are integrated while unresolved course equivalencies, ambiguous prerequisites, or unspecified fees retain uncertainty. A structured pathway can be incomplete even if a source is verified.

## 4. Computational methodology

| Stage | Operational method | Evidence or validation |

| --- | --- | --- |

| Source capture | Institutional public records, explicit year and billing model; no invented values. | Source URL, retrieval date, verification status and known limitations. |

| Prerequisites | Represent AND/OR, grades, placement and course nodes; flag unknowns. | AST evaluation and graph checks; use qualifying completed grades. |

| Pathway audit | Compare completed courses with partial structured requirement groups. | OR groups, destination match and unverified-equivalency flags. |

| Scheduling | Heuristic term packing; Python binary course-term MILP with constraints. | Check feasible schedules, credit limits, prerequisites, solver status. |

| Costing | Benchmark uses actual scheduled credits x $289.00 BHCC rate. | Preserve missing prices as null; distinguish units, annual rates and credit billing. |

Define binary x(c,t) to equal 1 if course c is assigned to term t. The Python MILP assigns each remaining course exactly once, restricts total credits in each term to the user-defined cap, and constrains coded prerequisite ordering. The default objective minimizes the sum of term indices across assigned courses, not a guaranteed minimum calendar graduation date. Availability and alternative-prerequisite modeling are simplified.

The baseline scheduler evaluates prerequisites against completed courses and packs eligible courses subject to credit capacity. The advanced scheduler may fall back to this heuristic when MILP is unavailable or infeasible. Browser execution uses a heuristic; solver labels must not imply that the live browser is solving the Python MILP.

## 5. Benchmark results and interpretation

**Figure 1:** 10/13 baseline feasible; 10/13 advanced feasible; 9/13 advanced MILP optimal. Figure 1. Counts are regenerated from benchmark_results.json. MILP optimal is a subset, not an improvement estimate.

The benchmark contains 13 fictional scenarios, not observations of students. The baseline is feasible in 10/13 and the advanced scheduler in 10/13. The MILP returned a labeled optimum in 9/13. Among 10 pairwise-feasible scenarios, 10 have equal term counts and 10 have equal modeled tuition. These results do not establish optimizer superiority, student outcomes, or causal savings.

Observed benchmark flags: 0 term-horizon sentinels and 0 recorded constraint violations. These counters cover the implemented checks only, not every real-world policy requirement. A null cost represents an infeasible or unpriced schedule, never a zero-dollar outcome.

Because the benchmark scenarios use different course pools and remaining-credit totals, costs across scenarios are not an apples-to-apples comparison. Within a scenario, a cost difference would reflect scheduled credit differences and the pricing rule rather than evidence of actual tuition bills. The sample is purposive and not statistically representative.

## 6. Limitations and future empirical work

| Boundary | What it means for interpretation |

| --- | --- |

| Admission and transfer credit | Published pathways do not ensure admission, major applicability, or individual acceptance. Destination/pathway mismatch must suppress direct equivalencies. |

| Catalog and prerequisites | Rows are a documented subset; missing prerequisites are not proof of no requirements. Advisor review is required for ambiguous rules, eligibility and repeat policy. |

| Algorithm model | Simplified course availability, co-requisites, external requirements and schedule horizons limit conclusions. Browser optimizer is heuristic, not the Python MILP. |

| Costs | Sticker-price estimates do not include individualized aid, living costs, transportation, future fee changes, or assumed foregone wages. |

| Research design | Synthetic tests establish software behavior, not effectiveness, causality, adoption, savings, graduation rates or generalizability. |

A prospective randomized pilot could evaluate agreement with blinded advisor audits and self-reported search time, but recruitment, intervention, analyses and publication would require prior institutional review and consent. No empirical outcomes, statistical significance tests, transfer predictions or causal effects are reported here.

## References and reproducibility

Hodara, Michelle and Martinez-Wenzl, Mary and Stevens, David and Mazzeo, Christopher (2017). Exploring Credit Mobility and Major-Specific Pathways: A Policy Analysis and Student Perspective on Community College to University Transfer. Community College Review. https://doi.org/10.1177/0091552117724197

Aulck, Lovenoor and West, Jevin (2017). Attrition and performance of community college transfers. PLOS ONE. https://doi.org/10.1371/journal.pone.0174683

Becker, Gary S. (1993). Human Capital. University of Chicago Press. https://doi.org/10.7208/chicago/9780226041223.001.0001

Institutional sources: BHCC catalog (https://catalog.bhcc.edu/), Massachusetts Department of Higher Education MassTransfer maps (https://www.mass.edu/masstransfer/), and individual institutional tuition and transfer policy source URLs in the dataset records.

Replication repository: https://github.com/Wilfred1x/transferpath-lab. Inputs: data/institutions/institutions.json, data/course_catalogs/bhcc.json, data/degree_requirements/pathway_requirements.json, and research/results/benchmark_results.json. Literature metadata is checked using Crossref; verification of metadata is not a systematic review or evidence of local effects.
