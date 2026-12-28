# TransferPath Lab

**Information Frictions and the Economic Costs of Community College Transfer: A Computational Decision-Support Framework**

Independent, **unofficial** decision-support software for Massachusetts community college transfer planning.

- **Author:** Wilfred Assolloh, Bunker Hill Community College
- **Contact:** wilfred.assolloh@bhcc.edu
- **Live site:** https://wilfred1x.github.io/transferpath-lab/

AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.

## Disclaimer

TransferPath Lab is not affiliated with or endorsed by BHCC, the Massachusetts Department of Higher Education, MassTransfer, or any four-year institution. Degree audits and transfer projections are **unofficial** and require advisor confirmation.

## Repository layout

| Path | Purpose |
| --- | --- |
| `data/` | Provenance-tagged institutional datasets |
| `engine/` | Python computational core |
| `web/` | React client (GitHub Pages) |
| `scripts/` | Acquisition, validation, benchmarks |
| `tests/` | Pytest suite |

## Quick start

```bash
make install-dev
make pipeline    # acquire, validate, tests, literature, benchmarks, publications, web build
```

Publications: `make publications` → `paper/output/` and `web/public/publications/`.  
**Release:** v1.4.0 — verified AY 2026–2027 institutional tuition (11/12 fully verified, 12/12 annual tuition published), transfer policies (12/12), structured CS/CIT pathways (12/12), and completed-course-aware SciPy MILP optimizer (10/13 feasible parity with baseline; 9/13 optimal).  
Audit: see `AUDIT_REPORT.md` (**v1.0.1** institutional accuracy remediation).

## Citation

See `CITATION.cff`.

## License

MIT — see `LICENSE`.