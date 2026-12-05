"""Invariants for the handoff dossier pack.

Pins the pack shape, the unsupported/disagreement pages, Markdown section order
and run-id determinism. If these drift, the downloadable dossier no longer
matches the handoff theme.
"""
import unittest

from core import dossier

CONCLUSIONS = [
    "Getting a flu vaccine gives you the flu.",
    "Hand washing with soap reduces diarrhoeal disease in children.",
]
SOURCES = [
    {"name": "CDC", "text": "It is impossible to get influenza from the injected vaccine because the vaccine does not contain live virus."},
    {"name": "Hand hygiene", "text": "Hand washing with soap reduces diarrhoeal disease in children."},
]


class TestDossierPack(unittest.TestCase):
    def test_fixtures_all_pass(self):
        run = dossier.run_fixtures()
        assert run["all_pass"] is True, run["cases"]

    def test_pack_shape_and_summary_counts(self):
        pack = dossier.build_dossier(CONCLUSIONS, SOURCES)
        assert pack["mode"] == "handoff dossier"
        assert pack["summary"] == {
            "conclusions": 2,
            "supported": 1,
            "refuted": 1,
            "unsupported": 0,
            "disagreements": 0,
            "sources": 2,
        }
        ids = [c["conclusion_id"] for c in pack["conclusions"]]
        assert ids == ["C1", "C2"]
        for c in pack["conclusions"]:
            assert c["mappings"], c["conclusion_id"]

    def test_unsupported_and_disagreement_pages(self):
        pack = dossier.build_dossier(
            ["Coffee stunts growth in children."],
            [{"name": "Vitamin D", "text": "Vitamin D is important for bone health in adults."}],
        )
        assert pack["summary"]["unsupported"] == 1
        assert pack["unsupported"][0]["conclusion_id"] == "C1"
        assert pack["disagreements"] == []

        conflict = dossier.build_dossier(
            ["Getting a flu vaccine gives you the flu."],
            [
                {"name": "CDC", "text": "It is impossible to get influenza from the injected vaccine because the vaccine does not contain live virus."},
                {"name": "Claim restated", "text": "Getting a flu vaccine gives you the flu."},
            ],
        )
        assert conflict["summary"]["disagreements"] == 1
        d = conflict["disagreements"][0]
        assert d["supporting"] == ["Claim restated"]
        assert d["refuting"] == ["CDC"]

    def test_run_id_is_deterministic(self):
        first = dossier.build_dossier(CONCLUSIONS, SOURCES)
        second = dossier.build_dossier(CONCLUSIONS, SOURCES)
        assert first["receipt"]["run_id"] == second["receipt"]["run_id"]

    def test_markdown_sections_are_present(self):
        md = dossier.to_markdown(dossier.build_dossier(CONCLUSIONS, SOURCES))
        for section in ("## Source shortlist",
                        "## Conclusions mapped to material",
                        "## Unsupported conclusions",
                        "## Source disagreement"):
            assert section in md, section

    def test_validation_errors(self):
        assert dossier.build_dossier([], SOURCES)["error"] == "empty_conclusions"
        assert dossier.build_dossier(CONCLUSIONS, [])["error"] == "empty_sources"

    def test_fixtures_loader_and_report_entry(self):
        cases = dossier.fixtures()
        assert cases["cases"][0]["id"] == "dossier-01-two-conclusions-mapped"
        pack = dossier.from_report(
            "Getting a flu vaccine gives you the flu.\n"
            "Hand washing with soap reduces diarrhoeal disease in children.",
            SOURCES,
        )
        assert pack["summary"]["conclusions"] == 2


if __name__ == "__main__":
    unittest.main()
