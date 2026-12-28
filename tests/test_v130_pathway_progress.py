"""Python/TypeScript parity for mandatory requirement-group progress (v1.3.0)."""

from engine.requirement_groups import pathway_progress

ECON_UMass = {
    "pathway_document_id": "map-bhcc-economics-liberal-arts-umass-amherst",
    "equivalency_pathway_id": "pathway-econ-umass",
    "audit_scope": "partial_transfer_pathway",
    "requirement_groups": [
        {
            "id": "one-of-1",
            "kind": "MANDATORY",
            "choose_n": 1,
            "one_of": ["bhcc:MAT231", "bhcc:MAT281", "bhcc:MAT181"],
        },
        {"id": "eco201", "kind": "MANDATORY", "all_of": ["bhcc:ECO201"]},
        {"id": "eco202", "kind": "MANDATORY", "all_of": ["bhcc:ECO202"]},
        {"id": "mat197", "kind": "RECOMMENDED", "all_of": ["bhcc:MAT197"]},
    ],
}


def test_eco201_eco202_two_of_three_groups():
    passing = {"bhcc:ECO201", "bhcc:ECO202"}
    p = pathway_progress(ECON_UMass, passing)
    assert p["mandatory_groups_satisfied"] == 2
    assert p["mandatory_groups_total"] == 3
    pct = round(p["mandatory_groups_satisfied"] / p["mandatory_groups_total"] * 1000) / 10
    assert pct == 66.7
    assert p["pathway_mapped_complete"] is False


def test_one_of_counted_once_with_multiple_alts():
    passing = {"bhcc:ECO201", "bhcc:ECO202", "bhcc:MAT181", "bhcc:MAT281"}
    p = pathway_progress(ECON_UMass, passing)
    assert p["mandatory_groups_satisfied"] == 3
    assert p["pathway_mapped_complete"] is True
