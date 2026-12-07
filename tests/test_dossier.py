"""Invariants for the handoff dossier pack.

Pins the pack shape, the unsupported/disagreement pages, Markdown section order
and run-id determinism. If these drift, the downloadable dossier no longer
matches the handoff theme.
"""
import unittest
from unittest import mock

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
            "ai_assisted_conclusions": 0,
            "ai_model_calls": 0,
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

    def test_live_ai_is_bounded_and_labelled(self):
        calls = []

        def fake_batch(claim, sources, live=False, ai_limit=0, model=None):
            calls.append((claim, live, ai_limit))
            rows = [{"sha256": "h%d" % i, "name": "S%d" % i, "chars": 10,
                     "verdict": "not_in_source", "quote": None,
                     "mode": "ai" if live else "rules"}
                    for i in range(1, 3)]
            return {"rows": rows,
                    "summary": {"ai_used": 1 if live else 0}}

        four = ["Claim %d" % n for n in range(1, 5)]
        with mock.patch.object(dossier.court_batch, "run_batch", fake_batch):
            pack = dossier.build_dossier(four, SOURCES, live=True, model="fake-3b")
        assert [c[1:] for c in calls] == [(True, 1), (True, 1), (False, 0), (False, 0)]
        assert pack["summary"]["ai_assisted_conclusions"] == 2
        assert pack["summary"]["ai_model_calls"] == 2
        assert [c["ai_assisted"] for c in pack["conclusions"]] == [True, True, False, False]
        assert pack["receipt"]["model"] == "fake-3b"
        assert "bounded AI bridge" in pack["receipt"]["engine"]
        md = dossier.to_markdown(pack)
        assert "AI BRIDGE" in md and "AI bridge: 2 conclusion(s)" in md

    def test_rules_only_never_claims_ai(self):
        pack = dossier.build_dossier(CONCLUSIONS, SOURCES)
        assert pack["summary"]["ai_assisted_conclusions"] == 0
        assert pack["receipt"]["model"] is None
        assert all(not c["ai_assisted"] for c in pack["conclusions"])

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
