# Proposed Empirical Study Protocol

Draft for institutional and ethics review: TransferPath Lab randomized pilot

**Author:** Wilfred Assolloh, Bunker Hill Community College

**Contact:** wilfred.assolloh@bhcc.edu

**Status:** PROPOSED & UNAPPROVED — NO HUMAN SUBJECTS RECRUITED, NO IRB APPROVAL CLAIMED.

**Generated:** 2026-12-28

AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.

## 1. Rationale and objectives

The proposed research asks whether structured exposure to a local-first transfer planning tool improves the agreement between student-generated remaining-requirement checklists and blinded advisor assessments relative to standard static materials. A secondary question asks whether participants report lower information-search time. Hypotheses concern measured plan quality and planning confidence rather than graduation, earnings or institutional acceptance.

A two-arm randomized pilot is proposed at a single community college, subject to review and site authorization. Proposed eligibility includes degree-seeking adults aged 18 or older who express transfer intent within 24 months. Exclude individuals already committed under an individualized transfer agreement and research-team employees. Recruitment has not begun.

## 2. Intervention and comparison

| Control | Intervention | Safeguards |

| --- | --- | --- |

| Standard public pathway PDF and catalog links. | Same materials plus proposed 30-minute guided use of pathway selection, audit, scheduling and cost views. | Usual advising remains available to both groups. No requirement to share grades or identifying data. |

| Six-week follow-up. | Six-week follow-up; use is voluntary during the interval. | Advisor auditors are blinded to arm. Participants cannot be blinded to actual tool access. |

## 3. Evidence context (not study results)

| Evidence layer | Current coverage | Interpretation |

| --- | --- | --- |

| Published tuition & mandatory fees | 12/12 verified records | Academic-year and billing-model specific; conditional fees may differ. |

| Transfer policy | 12/12 verified records | Published rules, not admissions or credit acceptance guarantees. |

| Structured pathways | 12/12 mapped | Structured partial audits; institutional review still applies. |

| BHCC catalog | 344 course rows | 307 prerequisite verified; 35 verified none; 2 missing; 0 other; 1 unknown-credit rows. |

**Figure 1:** 10/13 baseline feasible; 10/13 advanced feasible; 9/13 advanced MILP optimal. Figure 1. Counts are regenerated from benchmark_results.json. MILP optimal is a subset, not an improvement estimate.

The benchmark contains 13 fictional scenarios, not observations of students. The baseline is feasible in 10/13 and the advanced scheduler in 10/13. The MILP returned a labeled optimum in 9/13. Among 10 pairwise-feasible scenarios, 10 have equal term counts and 10 have equal modeled tuition. These results do not establish optimizer superiority, student outcomes, or causal savings.

These synthetic engineering tests support the feasibility of evaluating the application; they are not observations from the proposed study, and may not be used as a proxy for participant effect sizes, power estimates, or research consent.

## 4. Outcome measures and analysis

| Measure | Definition and timing |

| --- | --- |

| Primary | Jaccard similarity at six weeks: number of shared course codes divided by number in the union of student checklist and blinded advisor audit. Specify empty-set rules in preregistration. |

| Secondary | Change in participant-reported information-search hours from baseline; five-item planning confidence scale at follow-up. |

| Exploratory | First-generation and enrollment-load interactions; not powered for subgroup claims. |

| Process | Optional participant-completed usage diary. No in-app telemetry, analytics, accounts or browser tracking; no automatic transmission of academic records. |

Proposed intent-to-treat analysis: regress primary similarity on assigned arm, adjusting for baseline major category and completed credits. Report missingness, uncertainty intervals, and available-case estimates; pre-specify missing-data sensitivity and secondary multiplicity control before recruitment. Subgroup results are exploratory only.

Pilot target: 80 randomized (40 per arm) for feasibility, not a definitive power guarantee. Illustrative normal approximation, assuming independent equal-variance outcomes, two-sided alpha .05, 80% power, SD .20 and mean difference .15: 2 x (.20)^2 x (1.96 + .84)^2 / (.15)^2, or about 28 per arm before attrition. Both SD and difference are hypothetical and must be justified before confirmatory design; bounded outcomes, attrition and site effects can change required sample size.

## 5. Ethics, data handling and interpretation

| Boundary | What it means for interpretation |

| --- | --- |

| Admission and transfer credit | Published pathways do not ensure admission, major applicability, or individual acceptance. Destination/pathway mismatch must suppress direct equivalencies. |

| Catalog and prerequisites | Rows are a documented subset; missing prerequisites are not proof of no requirements. Advisor review is required for ambiguous rules, eligibility and repeat policy. |

| Algorithm model | Simplified course availability, co-requisites, external requirements and schedule horizons limit conclusions. Browser optimizer is heuristic, not the Python MILP. |

| Costs | Sticker-price estimates do not include individualized aid, living costs, transportation, future fee changes, or assumed foregone wages. |

| Research design | Synthetic tests establish software behavior, not effectiveness, causality, adoption, savings, graduation rates or generalizability. |

Before any recruitment, obtain institutional permission and appropriate review, register the protocol, finalize the consent and privacy plan, and validate the instruments. Participants may withdraw without grade or advising penalty. Optional export sharing requires separate consent; scrub identifiers before any permitted disclosure. Identifiable research data must remain in approved encrypted campus storage, separate from the application.

No submissions, approvals, recruitment, participant records, effect estimates or completed analyses are claimed. The study is a draft proposal only. Report outcomes irrespective of direction if and when approved research is conducted.

## References and reproducibility

Hodara, Michelle and Martinez-Wenzl, Mary and Stevens, David and Mazzeo, Christopher (2017). Exploring Credit Mobility and Major-Specific Pathways: A Policy Analysis and Student Perspective on Community College to University Transfer. Community College Review. https://doi.org/10.1177/0091552117724197

Aulck, Lovenoor and West, Jevin (2017). Attrition and performance of community college transfers. PLOS ONE. https://doi.org/10.1371/journal.pone.0174683

Institutional sources: BHCC catalog (https://catalog.bhcc.edu/), Massachusetts Department of Higher Education MassTransfer maps (https://www.mass.edu/masstransfer/), and individual institutional tuition and transfer policy source URLs in the dataset records.

Replication repository: https://github.com/Wilfred1x/transferpath-lab. Inputs: data/institutions/institutions.json, data/course_catalogs/bhcc.json, data/degree_requirements/pathway_requirements.json, and research/results/benchmark_results.json. Literature metadata is checked using Crossref; verification of metadata is not a systematic review or evidence of local effects.
