# Data Provenance

**Contact:** `wilfred.assolloh@bhcc.edu`

Institutional records in `data/` include provenance objects on every course, equivalency, pathway, and institution row. Fields include `source_url`, `retrieval_date` (2026-12-27 for the bundled release), `verification_status`, and `known_limitations`.

Acquisition pipeline: `scripts/acquire_data.py` (live HTTP fetch) → raw snapshots under `data/raw/` → structured JSON → `scripts/validate_data.py`.

See `data/institutions/source_registry.json` and `data/DATA_DICTIONARY.md`.