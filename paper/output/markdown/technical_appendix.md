# Technical Appendix

Data dictionary, algorithm contracts and replication

**Author:** Wilfred Assolloh, Bunker Hill Community College

**Contact:** wilfred.assolloh@bhcc.edu

**Status:** Preliminary technical documentation; inspect source code for implementation details.

**Generated:** 2026-12-28

AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.

## 1. Input inventory and provenance

| Evidence layer | Current coverage | Interpretation |

| --- | --- | --- |

| Published tuition & mandatory fees | 12/12 verified records | Academic-year and billing-model specific; conditional fees may differ. |

| Transfer policy | 12/12 verified records | Published rules, not admissions or credit acceptance guarantees. |

| Structured pathways | 12/12 mapped | Structured partial audits; institutional review still applies. |

| BHCC catalog | 344 course rows | 307 prerequisite verified; 35 verified none; 2 missing; 0 other; 1 unknown-credit rows. |

A data record is not an official transcript or admission evaluation. Each source record carries a verification status independent of whether all downstream requirements are represented. Retain original provenance through automated refresh; do not silently replace curated records with incomplete acquisition results. The tables below document the active data bundle.

## 2. Institutional price and policy source register

The table links the recorded institutional source pages. Read the rate basis before comparing institutions; fee coverage, residency and full-time rules may differ. Consult the original record's notes and limitations for conditional charges.

| Institution | Rate year / basis | Price status | Price source URL | Policy source URL |

| --- | --- | --- | --- | --- |

| Bunker Hill Community College | Spring 2027 (per-credit table, Massachusetts in-state) | verified | https://www.bhcc.edu/tuition/ | https://www.bhcc.edu/studentcentral/academicrecords/graduationinformation/ |

| University of Massachusetts Boston | 2026-2027 in-state regular-session undergraduate tuition and mandatory fees | verified | https://www.umb.edu/bursar/tuition-fees/tuition-mandatory-fees/ | https://catalog.umb.edu/content.php?catoid=54&navoid=9270 |

| University of Massachusetts Amherst | 2026-2027 in-state undergraduate tuition and mandatory fees | verified | https://www.umass.edu/bursar/tuition/undergraduate-tuition | https://www.umass.edu/admissions/masstransfer |

| University of Massachusetts Lowell | 2026-2027 in-state undergraduate tuition and mandatory fees | verified | https://www.uml.edu/thesolutioncenter/bill/tuition-fees/undergraduate/ | https://www.uml.edu/admissions/transfers/ |

| University of Massachusetts Dartmouth | 2026-2027 MA resident undergraduate tuition and mandatory fees | verified | https://www.umassd.edu/bursar/tuition-and-fees/ | https://www.umassd.edu/transfer/application-process/ |

| Massachusetts Institute of Technology | 2026-2027 MIT undergraduate regular tuition and mandatory Student Life Fee | verified | https://registrar.mit.edu/registration-academics/tuition-fees/undergraduate | https://mitadmissions.org/apply/transfer/transfer-eligibility/ |

The provenance registry records retrieval date and verification status. A verified published price is not a promise of an individual student's actual billed price.

## Institutional price and policy source register (continued)

| Institution | Rate year / basis | Price status | Price source URL | Policy source URL |

| --- | --- | --- | --- | --- |

| Harvard University | 2026-2027 Harvard College undergraduate tuition and mandatory fees | verified | https://registrar.fas.harvard.edu/tuition-and-fees | https://college.harvard.edu/admissions/apply/transfer-applicants |

| Boston University | 2026-2027 Boston University undergraduate tuition and mandatory fees | verified | https://www.bu.edu/studentfinancials/your-bill/tuition-fees/ | https://www.bu.edu/academics/policies/transfer-of-undergraduate-credits/ |

| Boston College | 2026-2027 Boston College continuing on-campus undergraduate tuition and mandatory fees | verified | https://www.bc.edu/bc-web/offices/student-services/billing-student-accounts/tuition-fees.html | https://www.bc.edu/bc-web/admission/apply/transfer.html |

| Northeastern University | 2026-2027 Northeastern University undergraduate tuition and mandatory fees | verified | https://studentfinance.northeastern.edu/billing-payments/tuition-and-fees/ | https://admissions.northeastern.edu/academics/specialized-entry-programs/admissions-deadlines-decisions/ |

| Tufts University | 2026-2027 Tufts University AS&E undergraduate tuition and mandatory fees | verified | https://students.tufts.edu/financial-services/billing/estimate-your-bill | https://admissions.tufts.edu/apply/applying-as-a-transfer-candida/faqs/ |

| Brandeis University | 2026-2027 Brandeis University undergraduate tuition and recurring activity fee | verified | https://www.brandeis.edu/registrar/bulletin/2026-2027/financial-information/tuition-fees-expenses.html | https://www.brandeis.edu/registrar/transfer/transfer.html |

The provenance registry records retrieval date and verification status. A verified published price is not a promise of an individual student's actual billed price.

## Published rates in the current bundle

| Institution | Annual listed total | Per-credit listed total | Billing model |

| --- | --- | --- | --- |

| Bunker Hill Community College | Not available | $289.00 | See source |

| University of Massachusetts Boston | $17,146.00 | $712.50 | per_credit_and_full_time_flat_band |

| University of Massachusetts Amherst | $19,212.00 | $1,256.50 | See source |

| University of Massachusetts Lowell | $18,252.00 | $760.50 | per_credit_and_full_time_flat_band |

| University of Massachusetts Dartmouth | $16,773.00 | $698.87 | per_credit_and_full_time_flat_band |

| Massachusetts Institute of Technology | $67,140.00 | Not available | full_time_flat_band |

| Harvard University | $68,442.00 | Not available | full_time_flat_band |

| Boston University | $74,594.00 | $2,282.00 | per_credit_and_full_time_flat_band |

| Boston College | $76,424.00 | Not available | full_time_flat_band |

| Northeastern University | $72,700.00 | $2,221.00 | per_credit_and_full_time_flat_band |

| Tufts University | $76,558.00 | $3,119.00 | per_credit_and_full_time_flat_band |

| Brandeis University | $73,678.00 | Not available | full_time_flat_band |

Listed totals are not interchangeable: some per-credit amounts exclude mandatory fees, annual totals may apply only to full-time or on-campus students, and some institutions bill by units rather than semester credit hours. Missing amounts are not zero. Refer to the original records for any one-time charges, different residency categories or tentative academic-year rates.

## 3. Model contracts

| Module | Contract and critical guard |

| --- | --- |

| prerequisite_ast / prerequisite_graph | Use documented AND/OR/COURSE nodes and grade thresholds. An unknown prerequisite is not equivalent to verified no prerequisite. |

| academic_progress | A failed, withdrawn, incomplete or in-progress course cannot be silently treated as completed credit. |

| degree_audit / pathway_pool | A pathway is partial, with OR requirement groups and institutional review for unresolved or mismatched destination mappings. |

| scheduler / optimizer | Heuristic term packing and SciPy MILP; completed IDs seed context; course credit capacity and coded ordering are constraints; label fallback honestly. |

| economic_model / benchmarking | Use documented billing units; do not substitute an MIT unit as a semester credit. Infeasible benchmark costs and unavailable rates are null. |

| web client | Client-side TypeScript computation; no backend accounts, analytics or telemetry. Exports are intentionally initiated and users should not share unnecessary identifiers. |

**Figure 1:** 10/13 baseline feasible; 10/13 advanced feasible; 9/13 advanced MILP optimal. Figure 1. Counts are regenerated from benchmark_results.json. MILP optimal is a subset, not an improvement estimate.

## 4. Validation and reproducibility

| Stage | Operational method | Evidence or validation |

| --- | --- | --- |

| Source capture | Institutional public records, explicit year and billing model; no invented values. | Source URL, retrieval date, verification status and known limitations. |

| Prerequisites | Represent AND/OR, grades, placement and course nodes; flag unknowns. | AST evaluation and graph checks; use qualifying completed grades. |

| Pathway audit | Compare completed courses with partial structured requirement groups. | OR groups, destination match and unverified-equivalency flags. |

| Scheduling | Heuristic term packing; Python binary course-term MILP with constraints. | Check feasible schedules, credit limits, prerequisites, solver status. |

| Costing | Benchmark uses actual scheduled credits x $289.00 BHCC rate. | Preserve missing prices as null; distinguish units, annual rates and credit billing. |

Replication sequence: install the documented development, optimizer and publication dependencies; run scripts/acquire_data.py; run scripts/validate_data.py and pytest; run scripts/benchmark_algorithms.py; run scripts/build_publications.py and verify_pdfs.py; in web/, run type checking, lint, tests and build. Dependency versions and solver availability can affect runtime, so record the environment and commit when comparing runs.

| Boundary | What it means for interpretation |

| --- | --- |

| Admission and transfer credit | Published pathways do not ensure admission, major applicability, or individual acceptance. Destination/pathway mismatch must suppress direct equivalencies. |

| Catalog and prerequisites | Rows are a documented subset; missing prerequisites are not proof of no requirements. Advisor review is required for ambiguous rules, eligibility and repeat policy. |

| Algorithm model | Simplified course availability, co-requisites, external requirements and schedule horizons limit conclusions. Browser optimizer is heuristic, not the Python MILP. |

| Costs | Sticker-price estimates do not include individualized aid, living costs, transportation, future fee changes, or assumed foregone wages. |

| Research design | Synthetic tests establish software behavior, not effectiveness, causality, adoption, savings, graduation rates or generalizability. |

## References and reproducibility

Hodara, Michelle and Martinez-Wenzl, Mary and Stevens, David and Mazzeo, Christopher (2017). Exploring Credit Mobility and Major-Specific Pathways: A Policy Analysis and Student Perspective on Community College to University Transfer. Community College Review. https://doi.org/10.1177/0091552117724197

Aulck, Lovenoor and West, Jevin (2017). Attrition and performance of community college transfers. PLOS ONE. https://doi.org/10.1371/journal.pone.0174683

Becker, Gary S. (1993). Human Capital. University of Chicago Press. https://doi.org/10.7208/chicago/9780226041223.001.0001

Institutional sources: BHCC catalog (https://catalog.bhcc.edu/), Massachusetts Department of Higher Education MassTransfer maps (https://www.mass.edu/masstransfer/), and individual institutional tuition and transfer policy source URLs in the dataset records.

Replication repository: https://github.com/Wilfred1x/transferpath-lab. Inputs: data/institutions/institutions.json, data/course_catalogs/bhcc.json, data/degree_requirements/pathway_requirements.json, and research/results/benchmark_results.json. Literature metadata is checked using Crossref; verification of metadata is not a systematic review or evidence of local effects.
