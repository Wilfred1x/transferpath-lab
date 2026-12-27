.PHONY: install install-dev acquire validate test lint typecheck web-test web-build web-typecheck benchmark pipeline ci

install:
	python3 -m pip install -e ".[dev]"

install-dev: install
	python3 -m pip install -e ".[optimize]" || true
	cd web && npm ci

acquire:
	python3 scripts/acquire_data.py

validate:
	python3 scripts/validate_data.py

lint:
	python3 -m ruff check engine scripts tests

test:
	python3 -m pytest tests -q

web-typecheck:
	cd web && npm run typecheck

web-test:
	cd web && npm run test

web-build:
	cd web && npm run build

benchmark:
	python3 scripts/benchmark_algorithms.py

literature:
	python3 scripts/verify_literature.py

notebooks:
	PYTHONPATH=. python3 scripts/execute_notebooks.py

publications:
	PYTHONPATH=. python3 scripts/build_publications.py

verify-pdfs:
	python3 scripts/verify_pdfs.py

pipeline: acquire validate lint test literature benchmark notebooks publications verify-pdfs web-typecheck web-test web-build

ci: lint test validate literature benchmark publications verify-pdfs web-typecheck web-test web-build