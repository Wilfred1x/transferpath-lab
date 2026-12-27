# Data Dictionary

Retrieval date for this release: **2026-12-27**.

## Provenance fields (all institutional records)

| Field | Description |
| --- | --- |
| `source_institution` | Organization that published the underlying record |
| `source_url` | Canonical public URL |
| `publication_date` | Document publication date when known |
| `retrieval_date` | UTC date data were fetched (`2026-12-27`) |
| `catalog_year` | Academic catalog year when applicable |
| `effective_date` | Policy/tuition effective date when stated |
| `record_version` | Semver for dataset row |
| `verification_status` | `verified`, `partial`, `unverified`, or `unknown` |
| `known_limitations` | Human-readable caveats |
| `collection_method` | e.g. `automated_http_fetch` |

## Course catalog (`data/course_catalogs/bhcc.json`)

Courses are compiled from **MassTransfer A2B campus-to-campus maps** (verified titles/credits) plus prerequisite AST edits flagged `partial` when inferred from map sequencing.

**Limitation:** `catalog.bhcc.edu` returned empty responses to automated fetch during acquisition; standalone CSC-prefix codes were **not** added without a public row.

## Equivalency classifications

- `verified_direct` — MassTransfer map lists destination course credit award
- `documented_non_transferable` — Map states equivalent not offered at sending institution
- `institutional_review_required` — Default for private destinations without public equivalency tables
- `unknown` — No public documentation located

## Synthetic data

Files under `data/synthetic/` are **fictional benchmark scenarios** for algorithm testing only.