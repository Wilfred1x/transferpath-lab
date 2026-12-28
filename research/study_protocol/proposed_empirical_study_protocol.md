# Proposed Empirical Study Protocol: Transfer Planning Decision Support

**PROPOSED & UNAPPROVED — NO HUMAN SUBJECTS RECRUITED, NO IRB APPROVAL CLAIMED**

**Principal investigator (proposed):** Wilfred Assolloh, Bunker Hill Community College (`wilfred.assolloh@bhcc.edu`)

**Document version:** 0.1 (draft for institutional review only)

**AI disclosure:** AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.

---

## 1. Background and rationale

Community college students planning transfer face information frictions: articulation rules, prerequisite chains, and cost of delay are distributed across catalogs and advisors. TransferPath Lab provides unofficial, provenance-tagged computational support. This protocol proposes a pragmatic trial to measure whether structured exposure to the tool improves **plan quality** and **planning confidence** compared to standard advising materials alone—not whether the tool replaces advisors or guarantees outcomes.

---

## 2. Research question and hypotheses

**Primary research question (RQ1):** Among community college students with intent to transfer within 24 months, does access to TransferPath Lab decision-support features improve the accuracy of self-reported remaining requirement lists (relative to an advisor blinded audit) compared to a static pathway PDF?

**Secondary questions:**
- **RQ2:** Does tool access reduce perceived information search time?
- **RQ3:** Are effects heterogeneous by first-generation status or part-time enrollment?

**Hypotheses (directional, falsifiable):**
- **H1:** The intervention arm will show higher agreement between student-generated requirement lists and advisor audits (primary outcome).
- **H2:** The intervention arm will report lower mean information-search hours (secondary).
- **H3:** Heterogeneity will be explored; no fabricated subgroup point estimates are assumed a priori.

---

## 3. Design summary

| Element | Specification |
| --- | --- |
| Design | Two-arm parallel randomized controlled pilot |
| Setting | Single community college site (to be named in IRB submission) |
| Duration | One academic term recruitment; 6-week follow-up per participant |
| Blinding | Participants cannot be blinded to tool access; advisors conducting audits blinded to arm |

---

## 4. Study arms

### Arm A — Control
- Standard institutional transfer materials (public pathway PDF, catalog links) via email/LMS module.
- No guided TransferPath Lab walkthrough; the application does not require an account.

### Arm B — Intervention
- Same baseline materials **plus** structured TransferPath Lab onboarding (30-minute guided session checklist: pathway selection, degree audit export, semester plan, economic scenario).
- Encouraged but not required to revisit tool during follow-up.

**Concomitant care:** All participants retain access to regular advising appointments; protocol does not restrict advising visits.

---

## 5. Population, eligibility, and recruitment

**Target population:** Degree-seeking students at the participating community college who indicate transfer intent.

**Inclusion criteria (proposed):**
- Enrolled at least half-time or part-time with documented transfer intent survey item ≥ 4/5.
- Intended transfer within 24 months.
- Age 18+.

**Exclusion criteria (proposed):**
- Already accepted and committed to a specific four-year program with signed transfer agreement individualized beyond public maps.
- Employees of the research team.

**Recruitment (proposed, not begun):**
- Email and LMS announcements co-signed by advising leadership after IRB approval.
- Information sessions; no extra credit contingent on participation unless IRB approves equitable incentives.
- **No recruitment counts or response rates are reported here** (study not started).

**Sample size:** Pilot target *n* = 80 randomized (40 per arm) unless power analysis below dictates revision after variance estimates from a prior feasibility wave.

---

## 6. Consent process

- Written or electronic informed consent mirroring IRB template.
- Consent will state: unofficial tool output; no guarantee of credit acceptance; right to withdraw without grade penalty.
- Separate checkbox for optional de-identified use of exported plan JSON in replication repository (default off).

---

## 7. Data collection instruments

| Instrument | Timing | Purpose |
| --- | --- | --- |
| Baseline demographics & transfer intent | T0 | Covariates |
| Information search time diary (7-day recall) | T0, T1 | RQ2 |
| Student requirement checklist (free entry) | T1 | Primary outcome source |
| Advisor blinded audit rubric | T1 | Primary outcome gold standard |
| Planning confidence Likert (5-item) | T1 | Exploratory |
| Optional participant-completed usage diary (intervention only; no telemetry) | T0–T1 | Process measure |

---

## 8. Prespecified outcomes

**Primary outcome:** Jaccard similarity between student checklist course codes and advisor audit set at T1:

\[
J = \frac{|S_{\text{student}} \cap S_{\text{advisor}}|}{|S_{\text{student}} \cup S_{\text{advisor}}|}
\]

**Secondary outcomes:**
- Self-reported information search hours (T1 minus T0).
- Planning confidence scale mean.
- Optional participant-reported time-on-tool (intervention arm only).

**Exploratory:** Subgroup interactions (first-generation × arm); not powered for definitive subgroup claims.

---

## 9. Analysis plan

1. **Intent-to-treat:** Compare arms on primary outcome using linear regression of \(J\) on arm indicator, adjusting for baseline pathway major category and credits completed.
2. **Missing data:** Primary analysis uses available case; sensitivity analysis with multiple imputation if missingness > 10%.
3. **Secondary outcomes:** Parallel regression models; Holm correction for two secondary tests.
4. **Process:** Descriptive analysis of optional participant-reported usage diaries only. No in-app telemetry, analytics, or automated data transmission.
5. **Software:** Pre-registration on OSF before enrollment; analysis in Python (statsmodels) with locked random seed; scripts published under `research/study_protocol/analysis/` upon approval.

**Interim analyses:** None planned before 50% primary outcome collection unless Data Safety Monitoring recommends stopping for harm.

---

## 10. Power considerations

Pilot *n* = 80 is chosen for feasibility, not definitive power. Assuming standard deviation of Jaccard similarity ≈ 0.20 (placeholder—**to be replaced with pilot variance**), detecting a 0.15 mean difference between arms at α = 0.05 two-sided and 80% power yields approximately 28 participants per arm before attrition using the independent equal-variance normal approximation: 2 × 0.20² × (1.96 + 0.84)² / 0.15². These values are illustrative assumptions only, not observed estimates; bounded outcomes, attrition, and site effects may change the required sample. The pilot is not a definitive confirmatory test; sample size must be justified using appropriate evidence before confirmatory recruitment.

---

## 11. Data protection and retention

- Identifiers stored in encrypted campus-managed storage; keys held by PI.
- Analysis datasets de-identified with random study IDs.
- Plan exports (if consented) scrub names and student IDs before any public release.
- Retention: destroy identifiers 3 years post-study unless IRB extends for audit.

---

## 12. Risks, benefits, and ethical limitations

**Benefits:** Potential improvement in planning accuracy; contribution to evidence on advising technology.

**Risks:** Misinterpretation of unofficial audits; anxiety if gaps are surfaced—mitigated by advisor referral script and disclaimers.

**Ethical limitations:**
- Single-site pilot limits generalizability.
- Advisor audits remain human judgments; gold standard is imperfect.
- Tool embeds Massachusetts-oriented public data; non-Massachusetts transfers not represented.
- No IRB approval is claimed in this document; no subjects recruited.

---

## 13. Dissemination

Results reported regardless of direction. Preprint and open analysis code only after IRB closure and de-identification. Literature citations in publications will use Crossref-verified DOIs only (`research/literature_review/_verified_entries.json`).

---

## 14. Approval status

| Gate | Status |
| --- | --- |
| IRB submission | Not submitted |
| Human subjects enrolled | Zero |
| ClinicalTrials.gov registration | Not applicable (educational pilot) |

Contact: `wilfred.assolloh@bhcc.edu`