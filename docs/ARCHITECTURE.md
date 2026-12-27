# TransferPath Lab — System Architecture

**Author:** Wilfred Assolloh (`wilfred.assolloh@bhcc.edu`)

**Retrieval / revision date:** 2026-12-27

**AI disclosure:** AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.

## Purpose

TransferPath Lab is a **client-side React** application deployed to **GitHub Pages**, backed by a **Python `engine/`** package used in CI for validation, optimization benchmarks, and data pipelines. There is no proprietary backend server in production; static JSON under `web/public/data/` ships with each build.

## High-level diagram

```mermaid
flowchart TB
  subgraph client [Browser - React SPA]
    UI[Pages & Components]
    TSENG[web/src/engine TypeScript engines]
    UI --> TSENG
    TSENG --> JSON[(Static JSON data)]
  end
  subgraph ci [GitHub Actions CI]
    PY[engine/ Python]
    SCR[scripts/ acquire validate benchmark]
    TEST[pytest + vitest + ruff]
    SCR --> PY
    TEST --> PY
    TEST --> client
  end
  subgraph deploy [GitHub Pages]
    DIST[web/dist]
  end
  client --> DIST
  ci --> DIST
```

## Repository layers

| Layer | Path | Responsibility |
| --- | --- | --- |
| Data | `data/`, `web/public/data/` | Provenance-tagged catalogs, pathways, equivalencies, tuition |
| Python engine | `engine/` | Degree audit, graphs, scheduler, MILP optimizer, economics, provenance helpers |
| TypeScript engine | `web/src/engine/` | Browser parity for audits, scheduling, heuristics, validation |
| Web UI | `web/src/pages/`, `web/src/components/` | Hash-routed SPA experiences |
| Tooling | `scripts/` | HTTP acquisition, validation, algorithm benchmarks |
| Tests | `tests/`, `web/src/**/*.test.ts` | Python and Vitest coverage |
| Research | `research/` | Notebooks, benchmarks, literature, proposed protocols |

## Web application structure

- **Router:** `HashRouter` in `web/src/App.tsx` (GitHub Pages–friendly paths).
- **State:** `ProfileContext` (student plan selections), `ThemeContext` (a11y-aware theming).
- **Engines invoked in-browser:** `degreeAudit.ts`, `scheduler.ts`, `optimizer.ts` (heuristic), `prerequisiteGraph.ts`, `economicModel.ts`, `planValidation.ts`, `universityCompare.ts`, `scenarioSensitivity.ts`.

## Python engine structure

- **Scheduling:** `engine/scheduler.py` — greedy term packing under prerequisite adjacency.
- **Optimization:** `engine/optimizer.py` — SciPy MILP (`milp`) when `[optimize]` extras installed; documented fallback.
- **Graphs:** `engine/prerequisite_graph.py`, `engine/prerequisite_ast.py`.
- **Policy logic:** `engine/degree_audit.py`, `engine/equivalencies_engine.py`.
- **Economics:** `engine/economic_model.py`.
- **Metadata:** `engine/provenance.py` with `RETRIEVAL_DATE = "2026-12-27"`.

## CI/CD

Workflow: `.github/workflows/ci-deploy.yml`

1. Checkout, Python 3.12, `pip install -e ".[dev,optimize]"`.
2. `scripts/acquire_data.py`, `ruff`, `pytest`, `scripts/validate_data.py`.
3. Node 22: `npm ci`, typecheck, Vitest, production build.
4. On `main`, upload `web/dist` to GitHub Pages.

## Design constraints

- **Unofficial outputs:** No registrar integration; audits are illustrative.
- **No user PII on server:** Profiles live in browser storage only (see `docs/PRIVACY.md`).
- **Deterministic engines:** Same inputs → same outputs for replication tests (`parity.test.ts`, pytest).

## Extension points

- Additional institutions: extend `data/institutions/` and equivalency tables with provenance.
- Stronger optimization: optional OR-Tools (`pyproject.toml` `optimize` extra).
- Future empirical study: `research/study_protocol/` (proposed, unapproved).

Contact: `wilfred.assolloh@bhcc.edu`