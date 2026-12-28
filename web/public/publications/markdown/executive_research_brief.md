# Executive Research Brief

Information frictions and the economic costs of community college transfer

**Author:** Wilfred Assolloh, Bunker Hill Community College

**Contact:** wilfred.assolloh@bhcc.edu

**Status:** Preliminary decision-support research; not institutional advising.

**Generated:** 2026-12-28

AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.

## Executive findings

TransferPath Lab brings dispersed course prerequisites, published transfer policies and tuition tables into one local-first planning environment. The goal is to make the cost and timing consequences of uncertain planning assumptions easier to inspect before consulting an advisor.

| Evidence layer | Current coverage | Interpretation |

| --- | --- | --- |

| Published tuition & mandatory fees | 12/12 verified records | Academic-year and billing-model specific; conditional fees may differ. |

| Transfer policy | 12/12 verified records | Published rules, not admissions or credit acceptance guarantees. |

| Structured pathways | 12/12 mapped | Structured partial audits; institutional review still applies. |

| BHCC catalog | 344 course rows | 307 prerequisite verified; 35 verified none; 2 missing; 0 other; 1 unknown-credit rows. |

**Figure 1:** 10/13 baseline feasible; 10/13 advanced feasible; 9/13 advanced MILP optimal. Figure 1. Counts are regenerated from benchmark_results.json. MILP optimal is a subset, not an improvement estimate.

## Interpretation for students and advisors

The benchmark contains 13 fictional scenarios, not observations of students. The baseline is feasible in 10/13 and the advanced scheduler in 10/13. The MILP returned a labeled optimum in 9/13. Among 10 pairwise-feasible scenarios, 10 have equal term counts and 10 have equal modeled tuition. These results do not establish optimizer superiority, student outcomes, or causal savings.

A practical workflow begins by selecting the intended destination and program, entering a provisional record of completed coursework, auditing remaining requirement groups and reviewing the semester plan. The results can be exported for discussion; the software does not register courses, guarantee equivalencies, confirm financial aid, or override college policies.

| Stage | Operational method | Evidence or validation |

| --- | --- | --- |

| Source capture | Institutional public records, explicit year and billing model; no invented values. | Source URL, retrieval date, verification status and known limitations. |

| Prerequisites | Represent AND/OR, grades, placement and course nodes; flag unknowns. | AST evaluation and graph checks; use qualifying completed grades. |

| Pathway audit | Compare completed courses with partial structured requirement groups. | OR groups, destination match and unverified-equivalency flags. |

| Scheduling | Heuristic term packing; Python binary course-term MILP with constraints. | Check feasible schedules, credit limits, prerequisites, solver status. |

| Costing | Benchmark uses actual scheduled credits x $289.00 BHCC rate. | Preserve missing prices as null; distinguish units, annual rates and credit billing. |

## Decision-use boundaries and next steps

| Boundary | What it means for interpretation |

| --- | --- |

| Admission and transfer credit | Published pathways do not ensure admission, major applicability, or individual acceptance. Destination/pathway mismatch must suppress direct equivalencies. |

| Catalog and prerequisites | Rows are a documented subset; missing prerequisites are not proof of no requirements. Advisor review is required for ambiguous rules, eligibility and repeat policy. |

| Algorithm model | Simplified course availability, co-requisites, external requirements and schedule horizons limit conclusions. Browser optimizer is heuristic, not the Python MILP. |

| Costs | Sticker-price estimates do not include individualized aid, living costs, transportation, future fee changes, or assumed foregone wages. |

| Research design | Synthetic tests establish software behavior, not effectiveness, causality, adoption, savings, graduation rates or generalizability. |

A student should confirm billing category, course availability, placement and transfer decisions with official offices. A discrepancy between baseline and advanced schedules is a prompt to inspect constraints rather than evidence that one method is better. The unapproved study protocol proposes future measurement of planning quality; no human-subject results exist.

## References and reproducibility

Hodara, Michelle and Martinez-Wenzl, Mary and Stevens, David and Mazzeo, Christopher (2017). Exploring Credit Mobility and Major-Specific Pathways: A Policy Analysis and Student Perspective on Community College to University Transfer. Community College Review. https://doi.org/10.1177/0091552117724197

Aulck, Lovenoor and West, Jevin (2017). Attrition and performance of community college transfers. PLOS ONE. https://doi.org/10.1371/journal.pone.0174683

Institutional sources: BHCC catalog (https://catalog.bhcc.edu/), Massachusetts Department of Higher Education MassTransfer maps (https://www.mass.edu/masstransfer/), and individual institutional tuition and transfer policy source URLs in the dataset records.

Replication repository: https://github.com/Wilfred1x/transferpath-lab. Inputs: data/institutions/institutions.json, data/course_catalogs/bhcc.json, data/degree_requirements/pathway_requirements.json, and research/results/benchmark_results.json. Literature metadata is checked using Crossref; verification of metadata is not a systematic review or evidence of local effects.
