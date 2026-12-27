# Development Status

**Author:** Wilfred Assolloh, Bunker Hill Community College (`wilfred.assolloh@bhcc.edu`)

**Live demo:** https://wilfred1x.github.io/transferpath-lab/

## Milestones (2026-12-27)

| Milestone | Commit (main) | Status |
| --- | --- | --- |
| M1 — Data & validation | `9e312d2` | Complete |
| M2 — Engines & web app | `12a1d7c` | Complete |
| M3 — Optimizer & benchmarks | `23ed32b` | Complete |
| M4 — Product maturity | `5abe7e4` | Complete |
| M5 — Research & publications | (pending push) | Complete locally |

## Verification (local, 2026-12-27)

| Check | Result |
| --- | --- |
| `ruff check` | pass |
| `pytest` | **16 passed**, 0 failed |
| `npm run typecheck` (web) | pass |
| `vitest run` (web) | **9 passed**, 0 failed |
| `npm run build` (web) | pass |
| `scripts/benchmark_algorithms.py` | **13** synthetic scenarios |

## Institutional data coverage

| Source | Coverage |
| --- | --- |
| BHCC tuition (Spring 2027 table) | Verified per-credit totals |
| MassTransfer A2B maps & linked pathways | 6 documented pathways; 41 equivalency rows |
| BHCC courses | 27 rows from public A2B map parsing (no fabricated CSC catalog rows) |
| UMass Boston / Amherst / Dartmouth tuition | Verified where HTML tables fetched |
| UMass Lowell tuition | `partial` (JS-rendered official page) |
| Private institutions (MIT, Harvard, BU, BC, Northeastern, Tufts, Brandeis) | Transfer URLs fetched; equivalencies default `institutional_review_required` |

## Known limitations

- `catalog.bhcc.edu` returned empty/blocked responses during acquisition (documented in `data/DATA_DICTIONARY.md`).
- Browser optimizer is explicitly heuristic; Python path uses SciPy MILP when available in CI.