# Development Status — v1.2.0

**Author:** Wilfred Assolloh, Bunker Hill Community College (`wilfred.assolloh@bhcc.edu`)

**Live demo:** https://wilfred1x.github.io/transferpath-lab/

## Release

| Tag | Focus |
| --- | --- |
| `v1.2.0` | Six-workspace UI/UX overhaul, contextual tabs, planner mismatch suppression, benchmark optimizer column, scenario chart incomplete-cost guard |
| `v1.1.4` | Part-time tuition $30,156, MAT 281 verified prereq, audit remediation |
| `v1.1.3` | Final corrective: grade-aware audits, destination/pathway mismatch guards, unknown tuition never $0, verified MAT/ACC catalog |
| `v1.1.2` | Benchmark chart filter, conditional schedule feasibility, full-time flat-band university tuition |
| `v1.1.1` | `prerequisite_status` coverage, benchmark pool scoping, UMass Amherst verified tuition, data completeness dashboard |
| `v1.1.0` | Sidebar navigation, code splitting, prerequisite downstream unlocks, tuition/sentinel integrity, Research Lab diagnostics |
| `v1.0.2` | UI/UX polish — prerequisite subgraph filters, OR requirement cards, grouped nav, tuition display, poster `.md` |
| `v1.0.1` | Institutional data accuracy audit — OR requirements, BA economics, 330-course BHCC catalog, partial audit scope, CI literature fix |
| `v1.0.0` | Milestones M1–M6 complete |

## Verification (2026-12-27, v1.0.2)

| Check | Result |
| --- | --- |
| `ruff check` | pass |
| `pytest` | **21 passed** |
| `npm run typecheck` | pass |
| `vitest run` | **16 passed** |
| `npm run build` | pass |
| `scripts/validate_data.py` | valid |
| `scripts/verify_literature.py` | 18 verified DOIs, 0 errors |
| `scripts/benchmark_algorithms.py` | 13 scenarios |
| `scripts/verify_pdfs.py` | 6 PDFs |

## Data counts

| Dataset | Count |
| --- | --- |
| BHCC courses (`bhcc.json`) | **330** |
| MassTransfer equivalencies | 41 |
| Pathway documents (`pathways.json`) | 12 |
| Structured pathway requirement specs | 9 |

## Requirement matrix (highlights)

| Requirement | Status | Notes |
| --- | --- | --- |
| OR / ONE_OF pathway logic | **Verified** | `pathway_requirements.json` + shared Python/TS engines |
| Full BHCC catalog scrape | **Partial** | Gen Ed MassTransfer list + maps; `catalog.bhcc.edu` still blocked |
| Complete associate-degree audit | **Not in scope** | Partial transfer-pathway only until official AA rules modeled |
| Pareto optimizer | **Deferred** | `ROADMAP.md` |

See `AUDIT_REPORT.md` for finding-by-finding evidence.