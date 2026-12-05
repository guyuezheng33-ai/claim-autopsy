/* Frozen offline handoff pack. Generated from core/dossier.py rules-only; not a live run. */
window.DOSSIER_REPLAY = {
 "mode": "handoff dossier",
 "input": {
  "conclusions": [
   "Getting a flu vaccine gives you the flu.",
   "Hand washing with soap reduces diarrhoeal disease in children."
  ]
 },
 "sources": [
  {
   "source_id": "S1",
   "name": "CDC",
   "sha256": "13b95aaa1ef7d038b3aa9a3624745c285d186c807323a0240bc3143866d2fb8f",
   "chars": 108
  },
  {
   "source_id": "S2",
   "name": "Hand hygiene",
   "sha256": "e62037c374adbde170a69dcf3617ad20314e4ae58ee34473bfc71ffb3500e77f",
   "chars": 62
  }
 ],
 "conclusions": [
  {
   "conclusion_id": "C1",
   "text": "Getting a flu vaccine gives you the flu.",
   "alignment": "refuted",
   "mappings": [
    {
     "source_id": "S1",
     "name": "CDC",
     "alignment": "refuted",
     "quote": {
      "quote": "It is impossible to get influenza from the injected vaccine because the vaccine does not contain live virus.",
      "evidence_id": "S1-P1",
      "char_start": 0,
      "char_end": 108,
      "origin": "rule",
      "bridge": null
     }
    },
    {
     "source_id": "S2",
     "name": "Hand hygiene",
     "alignment": "not_in_source",
     "quote": null
    }
   ],
   "sources_supporting": [],
   "sources_refuting": [
    "CDC"
   ]
  },
  {
   "conclusion_id": "C2",
   "text": "Hand washing with soap reduces diarrhoeal disease in children.",
   "alignment": "supported",
   "mappings": [
    {
     "source_id": "S1",
     "name": "CDC",
     "alignment": "not_in_source",
     "quote": null
    },
    {
     "source_id": "S2",
     "name": "Hand hygiene",
     "alignment": "supported",
     "quote": {
      "quote": "Hand washing with soap reduces diarrhoeal disease in children.",
      "evidence_id": "S1-P1",
      "char_start": 0,
      "char_end": 62,
      "origin": "rule",
      "bridge": null
     }
    }
   ],
   "sources_supporting": [
    "Hand hygiene"
   ],
   "sources_refuting": []
  }
 ],
 "unsupported": [],
 "disagreements": [],
 "summary": {
  "conclusions": 2,
  "supported": 1,
  "refuted": 1,
  "unsupported": 0,
  "disagreements": 0,
  "sources": 2
 },
 "receipt": {
  "run_id": "ddda8d81d73f6282",
  "generated_at": "2026-12-05T03:29:09.523239+00:00",
  "model": null,
  "engine": "deterministic matcher + rules triage"
 },
 "disclaimer": "Each source is matched on its own. A disagreement means the supplied sources split; this pack does not pick a winner, and it is not an authoritative fact-check.",
 "markdown": "# Handoff dossier\n\n- Run: `ddda8d81d73f6282`\n- Generated: 2026-12-05T03:29:09.523239+00:00\n- Conclusions: 2 · Sources: 2\n\n## Source shortlist\n\n| Source | Name | Characters |\n| --- | --- | --- |\n| S1 | CDC | 108 |\n| S2 | Hand hygiene | 62 |\n\n## Conclusions mapped to material\n\n### C1 — Refuted by a source\n\n> Getting a flu vaccine gives you the flu.\n\n- CDC (refuted): `It is impossible to get influenza from the injected vaccine because the vaccine does not contain live virus.` · chars 0–108 · RULE\n- Hand hygiene (not_in_source): no accepted quotation.\n\n### C2 — Resting on a source\n\n> Hand washing with soap reduces diarrhoeal disease in children.\n\n- CDC (not_in_source): no accepted quotation.\n- Hand hygiene (supported): `Hand washing with soap reduces diarrhoeal disease in children.` · chars 0–62 · RULE\n\n## Unsupported conclusions\n\n- None.\n\n## Source disagreement\n\n- None.\n\n---\nEach source is matched on its own. A disagreement means the supplied sources split; this pack does not pick a winner, and it is not an authoritative fact-check.",
 "demo_label": "RECORDED HANDOFF PACK · RULES TRIAGE",
 "recorded_at": "2026-12-05T03:29:09+00:00",
 "replay_sources": [
  {
   "name": "CDC",
   "text": "It is impossible to get influenza from the injected vaccine because the vaccine does not contain live virus."
  },
  {
   "name": "Hand hygiene",
   "text": "Hand washing with soap reduces diarrhoeal disease in children."
  }
 ]
};
