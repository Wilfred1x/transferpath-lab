"""End-to-end dataset refresh using the committed official source snapshots."""

import json
import shutil
from pathlib import Path

from scripts import acquire_data

ROOT = Path(__file__).resolve().parents[1]


def test_refresh_retains_v150_data(tmp_path, monkeypatch):
    shutil.copytree(ROOT / "data", tmp_path / "data")
    monkeypatch.setattr(acquire_data, "ROOT", tmp_path)
    raw = tmp_path / "data" / "raw"
    monkeypatch.setattr(acquire_data, "RAW", raw)

    def snapshot(url, filename, **_kwargs):
        path = raw / filename
        return acquire_data.FetchResult(url, path, 200, path.stat().st_size)

    monkeypatch.setattr(acquire_data, "fetch", snapshot)
    acquire_data.main()

    def read(relative):
        data_file = tmp_path / "data" / relative
        public_file = tmp_path / "web" / "public" / "data" / relative
        assert data_file.read_bytes() == public_file.read_bytes()
        return json.loads(data_file.read_text(encoding="utf-8"))

    institutions = read("institutions/institutions.json")["institutions"]
    assert len(institutions) == 12
    assert sum(
        row["tuition_fees"]["provenance"]["verification_status"] == "verified"
        for row in institutions
    ) == 12
    assert all(row.get("transfer_policy") for row in institutions)
    catalog = read("course_catalogs/bhcc.json")["courses"]
    assert len(catalog) == 344
    by_id = {row["id"]: row for row in catalog}
    assert by_id["bhcc:CSC299"]["credits"] is None
    assert by_id["bhcc:CSC299"]["prerequisite_status"] == "unverified_missing"
    assert by_id["bhcc:INT299CSC"]["prerequisite_status"] == "unverified_missing"
    requirements = read("degree_requirements/pathway_requirements.json")["pathways"]
    assert len(requirements) == 12
    pathways = read("degree_requirements/pathways.json")["pathways"]
    assert sum(bool(row.get("structured_requirement_id")) for row in pathways) == 3
