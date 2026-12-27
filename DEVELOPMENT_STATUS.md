# Development Status

**Author:** Wilfred Assolloh, Bunker Hill Community College (`wilfred.assolloh@bhcc.edu`)

**Live demo:** https://wilfred1x.github.io/transferpath-lab/

## Milestone 1 — Data & validation

| Item | Status |
| --- | --- |
| Institutional fetch pipeline | Complete |
| BHCC course rows from MassTransfer maps | 27 courses |
| MassTransfer equivalency rows | 41 records |
| Documented A2B/pathway entries | 6 pathways |
| `pytest` data integrity | See latest CI run |

## Known data limitations (2026-12-27)

- `catalog.bhcc.edu` blocked automated course-catalog scraping (0-byte/202 responses).
- UMass Lowell tuition tables are JavaScript-rendered; marked `partial`.
- Private university course equivalencies default to `institutional_review_required`.

## Test counts

Updated after each milestone commit (see CI artifacts).