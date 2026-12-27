# Replication Guide

1. `pip install -e ".[dev,optimize,publish]"` and `cd web && npm ci`
2. `python scripts/acquire_data.py` (requires network; reproduces `data/raw/`)
3. `python scripts/validate_data.py`
4. `python scripts/benchmark_algorithms.py`
5. `python scripts/verify_literature.py`
6. `python scripts/build_publications.py`
7. `python scripts/execute_notebooks.py`
8. `pytest` and `cd web && npm test && npm run build`

AI-assisted tools were used during project development, including programming, debugging, statistical implementation, cross-checking numerical results, and document preparation.