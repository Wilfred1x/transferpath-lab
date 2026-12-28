# Academic Research Poster & Companion Panels

Information frictions and the economic costs of transfer planning

**Author:** Wilfred Assolloh, Bunker Hill Community College

**Contact:** wilfred.assolloh@bhcc.edu

**Status:** Preliminary research poster; companion panels document evidence and caveats.

**Generated:** 2026-12-28

AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.

## Problem and approach

Transfer rules, prerequisite chains and tuition categories are dispersed across institutions. TransferPath Lab integrates documented public data and reproducible computations to support discussion of academic and economic tradeoffs. The application is unofficial and does not predict admission or accepted credits.

| Evidence layer | Current coverage | Interpretation |

| --- | --- | --- |

| Published tuition & mandatory fees | 12/12 verified records | Academic-year and billing-model specific; conditional fees may differ. |

| Transfer policy | 12/12 verified records | Published rules, not admissions or credit acceptance guarantees. |

| Structured pathways | 12/12 mapped | Structured partial audits; institutional review still applies. |

| BHCC catalog | 344 course rows | 307 prerequisite verified; 35 verified none; 2 missing; 0 other; 1 unknown-credit rows. |

**Figure 1:** 10/13 baseline feasible; 10/13 advanced feasible; 9/13 advanced MILP optimal. Figure 1. Counts are regenerated from benchmark_results.json. MILP optimal is a subset, not an improvement estimate.

## Companion panel A | Methods and results

| Stage | Operational method | Evidence or validation |

| --- | --- | --- |

| Source capture | Institutional public records, explicit year and billing model; no invented values. | Source URL, retrieval date, verification status and known limitations. |

| Prerequisites | Represent AND/OR, grades, placement and course nodes; flag unknowns. | AST evaluation and graph checks; use qualifying completed grades. |

| Pathway audit | Compare completed courses with partial structured requirement groups. | OR groups, destination match and unverified-equivalency flags. |

| Scheduling | Heuristic term packing; Python binary course-term MILP with constraints. | Check feasible schedules, credit limits, prerequisites, solver status. |

| Costing | Benchmark uses actual scheduled credits x $289.00 BHCC rate. | Preserve missing prices as null; distinguish units, annual rates and credit billing. |

The benchmark contains 13 fictional scenarios, not observations of students. The baseline is feasible in 10/13 and the advanced scheduler in 10/13. The MILP returned a labeled optimum in 9/13. Among 10 pairwise-feasible scenarios, 10 have equal term counts and 10 have equal modeled tuition. These results do not establish optimizer superiority, student outcomes, or causal savings.

A local-first architecture keeps the planning state on the user's device. The Python replication engine tests a mixed-integer formulation where SciPy is installed; the live browser uses a heuristic. Source URLs and uncertainty flags permit manual review. A verified rate or partial requirement record is not equivalent to a verified whole degree plan.

## Companion panel B | Interpretation and future research

| Boundary | What it means for interpretation |

| --- | --- |

| Admission and transfer credit | Published pathways do not ensure admission, major applicability, or individual acceptance. Destination/pathway mismatch must suppress direct equivalencies. |

| Catalog and prerequisites | Rows are a documented subset; missing prerequisites are not proof of no requirements. Advisor review is required for ambiguous rules, eligibility and repeat policy. |

| Algorithm model | Simplified course availability, co-requisites, external requirements and schedule horizons limit conclusions. Browser optimizer is heuristic, not the Python MILP. |

| Costs | Sticker-price estimates do not include individualized aid, living costs, transportation, future fee changes, or assumed foregone wages. |

| Research design | Synthetic tests establish software behavior, not effectiveness, causality, adoption, savings, graduation rates or generalizability. |

Future research could test whether the decision-support tool changes advisor-audit agreement or perceived search time. The study protocol is proposed and unapproved; no participants have been recruited and no empirical results are presented. The immediate contribution is the transparent, testable integration of policy, course and pricing inputs.

## References and reproducibility

Hodara, Michelle and Martinez-Wenzl, Mary and Stevens, David and Mazzeo, Christopher (2017). Exploring Credit Mobility and Major-Specific Pathways: A Policy Analysis and Student Perspective on Community College to University Transfer. Community College Review. https://doi.org/10.1177/0091552117724197

Aulck, Lovenoor and West, Jevin (2017). Attrition and performance of community college transfers. PLOS ONE. https://doi.org/10.1371/journal.pone.0174683

Institutional sources: BHCC catalog (https://catalog.bhcc.edu/), Massachusetts Department of Higher Education MassTransfer maps (https://www.mass.edu/masstransfer/), and individual institutional tuition and transfer policy source URLs in the dataset records.

Replication repository: https://github.com/Wilfred1x/transferpath-lab. Inputs: data/institutions/institutions.json, data/course_catalogs/bhcc.json, data/degree_requirements/pathway_requirements.json, and research/results/benchmark_results.json. Literature metadata is checked using Crossref; verification of metadata is not a systematic review or evidence of local effects.
