# Claim Autopsy

[![tests](https://github.com/guyuezheng33-ai/claim-autopsy/actions/workflows/tests.yml/badge.svg)](https://github.com/guyuezheng33-ai/claim-autopsy/actions/workflows/tests.yml)

**Every conclusion in an inherited report, mapped to the material behind it — exported as a Markdown dossier.**

You took over a report nobody walked you through. Open it alongside the candidate sources; Claim Autopsy lines each conclusion up with the passage that backs it, sets aside the lines that stand on nothing here, and flags where the sources disagree. What you leave with is a dossier: a line-by-line handoff pack you can read through and pass on.

It works only on the text in front of you. It does not browse the open web, and it does not say whether the material itself is true. Its job is the handoff map: which passage rests on which source, and where the map has gaps.

## Read this first: status, three checks, one failure case

- **Live hosted demo (2026-12-10):** a permanent **rules-only** service is live on Cloud Run at `https://claim-autopsy-503152003830.asia-southeast1.run.app/` — the full UI plus the same deterministic API over the public internet (`/api/health` 48/48, `model_live:false`; no hosted 3B model). The **Qwen2.5-3B endpoint is still not deployed**, and the GitHub Pages page (`.../web/index.html?judge=1`) remains an offline replay that says so in a top note: every AI result there is a labelled recording of a real earlier run, and nothing is labelled live. Live 3B AI runs on your machine:
  `git clone https://github.com/guyuezheng33-ai/claim-autopsy && cd claim-autopsy && python serve.py`, then open `http://127.0.0.1:8765`. That is rules-only until the local model (`python tools/get_model.py`, 1.96 GiB / 2.10 GB) and llama.cpp's `llama-server` are present.
- **Where the AI is:** in the citation court (`/api/trial`, `/api/trial_stream`, `/api/trial_multi`) a local Qwen model argues prosecution and defence, and a deterministic judge strikes every quotation the source does not contain. The handoff dossier pack (`/api/dossier`) uses the same model for a **bounded bridge** when one is reachable: at most one source per conclusion and two conclusions per pack. Rules still decide everything else, and the pack labels which conclusions were re-checked. Without a model it stays rules-only and says so.
- **The verdict flip, zero install:** on the public page, **See the verdict flip →** replays a recorded 3B run on eight fixed synonym cases: rules return `not_in_source`, a grounded anchor bridge returns `supported`, and removing the bridge returns `not_in_source` again. Same claim, same source, same judge — only the grounded bridge changes.
- **Three commands anyone can re-run** (Python 3.11+, standard library, no model, no key, no network):
  1. `python -m unittest discover -s tests -t .` → 19 tests pass.
  2. `python -m core.court --fixtures` → `"passed": 33, "total": 33`, including a fabricated quotation struck as `quote_not_found`.
  3. `python -m core.audit final` → `Result 48/48  all_pass=True`. Node.js is needed for the page-parity gates. Gate A38 clicks the built page only when Playwright and Edge/Chromium are installed; without them it passes with the text "no browser available", so read its detail line. For the final submission run `python -m core.audit final --strict`: then a missing browser makes A38 fail instead of skipping.
- **One failure case you can reproduce:** without the AI bridge the matcher is wrong on synonyms. On 8 fixed cases where the source does back the claim in other words (for example aspirin / acetylsalicylic acid), the rules-only matcher answers `not_in_source` 8 times out of 8: `python tools/run_ai_uplift.py --out uplift_check.json` prints `"rule_loss": 8` (the default writes a gitignored scratch file under evidence/; pass `--out evidence/ai_uplift.json` deliberately to update the recorded live result). The recorded live 3B run fixed all 8 only through grounded anchor bridges, and removing the anchors returns all 8 to `not_in_source`. Out of sample, the legacy corpus kernel did no better than chance: on the one-time 360-claim hold-back slice (2026-11-20 kernel) it decided 10 claims and got 5 wrong (`evidence/external_eval_holdback.json`).
- **External review:** 2 recorded external-reviewer sessions (gate A40 prints `2 by an external operator`, outcomes `{'used': 2}`, both `would_pay=no`); the other 6 sessions are builder self-tests. Protocol and verbatim notes: [`EXTERNAL_REVIEW.md`](EXTERNAL_REVIEW.md).

![Handoff dossier: report conclusions on the left, each lined up with its source passage; unsupported lines and source disagreements listed below](evidence/screenshots/20-court-landing.png)

105.5-second (1:45) 1080p captioned, narrated HD walkthrough — large-text cards plus real screenshots of the live Cloud Run app and labelled recorded judge-path runs (synthesized TTS voiceover): [`web/demo.html`](web/demo.html) (embeds [`evidence/demo_60s.mp4`](evidence/demo_60s.mp4)); YouTube Unlisted: <https://www.youtube.com/watch?v=5gPsrlhwK4s>.

## What a user gets

- **A line-by-line dossier.** Each conclusion is paired with the source passage behind it, the exact sentence and character range, and an evidence id. Lines the material does not back are listed separately with the nearest passage shown.
- **Two-sided reading before you commit (citation court).** AI proposes the material that fits a claim and the material that pulls against it, each with a verbatim quotation; the matching is settled by a deterministic Python layer, never by the model. The handoff pack uses the same matcher rules-only.
- **A pack you can take away.** The dossier has a content-addressed `run_id`, source hash, model name and full ledger. The same input produces the same output. Copy the JSON or download the Markdown pack.
- **Built for a real passage.** Paste the source, or load a `.txt`/`.md` file (or drop one on the box). The character count is shown before the run, and a source over the 20,000-character limit is rejected with a plain explanation instead of a silent truncation.
- **A working fallback.** If no model is available, the pack still assembles from rules alone. The page says so; it never pretends a model ran.
- **Multi-source triage.** One conclusion against up to 8 candidate sources. Rules triage every source first; AI is spent only on sources the rules cannot settle. Duplicate sources collapse by SHA-256, and a fit-and-pull split is reported as a cross-source disagreement without picking a winner.
- **A grounded term bridge.** When the source uses a synonym (aspirin / acetylsalicylic acid), the model may propose anchor pairs. The matching layer rewrites the conclusion with those pairs and reruns every structural check. Anchors cannot touch negation, relation verbs or numbers; ungrounded anchors are dropped.

Who it is for: researchers and analysts who inherit reports they did not write, editors working from an AI-assisted draft, and anyone handed a confident sentence with a vague source.

## Why this is not another chatbot answer

| Question | Generic chatbot / label checker | Claim Autopsy |
|---|---|---|
| Who owns the verdict | The model answers | A deterministic Python judge issues the verdict; the model never writes one |
| What backs a claim | A paraphrase or a label | A verbatim quotation, character offsets, an evidence id and a quote hash |
| A bad argument | Hidden or smoothed over | Kept in the struck ledger with a reason code (`quote_not_found`, `side_mismatch`, `unknown_evidence`, `anchor_not_grounded`, …) |
| The AI's job | Generate the answer | Propose prosecution / defence arguments under a strict schema; one call per side |
| Proof the AI contributed | "The model said so" | Controlled 8-case uplift baseline: rules lose → grounded bridge wins → without the bridge it loses again |
| Reproducibility | A conversation | A content-addressed receipt: same input, same `run_id`, source hash, argument ledger |

Where this sits next to existing verification approaches — open-domain FEVER-style claim verification, citation/provenance checking, and chatbot answer labels — is compared row by row in [`SUBMISSION.md`](SUBMISSION.md) section 3.

## Quick start

**Zero-install review (no clone, no model, no key):** open the **live Cloud Run demo** `https://claim-autopsy-503152003830.asia-southeast1.run.app/` for the full app backed by the same deterministic API (rules-only, no hosted 3B model), or open the public Pages page for the offline judge track. On Pages the preloaded dossier, the five-step judge path (`?judge=1`) and the recorded court runs are all labelled recordings, and **Build dossier** on new text says that the text was not run; the in-page **Check against a source I paste** mode runs the rules-only kernel on your own text in the browser.

Live Cloud Run demo (rules-only, full app + API): `https://claim-autopsy-503152003830.asia-southeast1.run.app/`

Offline Pages judge track: `https://guyuezheng33-ai.github.io/claim-autopsy/web/index.html`

**Local run (optional):** the runtime is Python standard library only. The 1.96 GiB (2.10 GB) local model is **optional** — without it the dossier still assembles from rules alone and says so on the page; you do not need to download anything to review the kernel, fixtures or UI.

```bash
# optional: download the local model once (1.96 GiB / 2.10 GB, Q4_K_M; 1.5B and 7B profiles also exist)
python tools/get_model.py --size 3b

# start the page; works rules-only if no model is present
python serve.py
# or: pip install -e .  then run the `claim-autopsy` console script
# http://127.0.0.1:8765
```

`serve.py` finds the model in `%LOCALAPPDATA%\claim-autopsy\models` or `models/`, starts `llama-server` on loopback, and waits for it. The model runs on CPU with `-ngl 0`; no API key and no outbound request are required. Recorded 3B latency on the build machine's CPU: 15.8–25.4 s per case on the 8 live uplift cases (`evidence/ai_uplift.json`, `latency_ms`); on the 6 recorded court cases the slower of the two parallel advocate calls took 1.2–16.7 s with 3B and 0.6–6.3 s with the 1.5B profile (`evidence/court_live.json`, `model_meta`). The live page streams real stage updates (`/api/trial_stream`) so the wait shows rules triage, evidence packaging, AI advocacy and judge verification instead of a blank spinner.

You can also open `web/index.html` directly. It works without a server and without a model, but the matching panels are **recordings**: the default dossier is frozen in `web/dossier_replay.js`, and the legacy matcher panel replays a real local Qwen run from `web/court_replay.js`, each labelled `RECORDED LIVE AI RUN`. The GitHub Pages page keeps an empty default API base, so its AI panels stay in recorded/offline mode; the separate Cloud Run service at `https://claim-autopsy-503152003830.asia-southeast1.run.app/` serves the same deterministic API live (rules-only, `model_live:false`, no hosted 3B). Only `/api/status` + a real model-live trial receipt can produce `HOSTED LIVE · 3B` and `LIVE AI · JUDGE VERIFIED`.

For the fastest zero-install review, open `https://guyuezheng33-ai.github.io/claim-autopsy/web/index.html`, check the preloaded dossier, or paste a conclusion and source into the legacy matcher panel. For a stable five-step read, use `web/index.html?judge=1`: matcher mode hides the free-form form, starts on step 1, and gives a five-step rail. Step 1 is an adversarial fabricated quotation struck as `quote_not_found`; step 2 is a real recorded 1.5B mistake (`side_mismatch`); the last step pulses the receipt actions. The shorter `web/index.html?demo=struck` link preloads only the proof.

If you have a cloud key, the same code path uses it:

```bash
LLM_API_KEY=... python serve.py
```

`/api/status` reports the actual mode. `/api/health` lists the ten endpoints.

## Background matcher walkthrough (legacy citation court)

The dossier's matching layer is preserved as a legacy citation court behind the **Citation audit (legacy)** toggle. It is the part of the product where the model runs. On the GitHub Pages page it replays recorded runs (the 3B endpoint is not hosted); the live rules-only Cloud Run service at `https://claim-autopsy-503152003830.asia-southeast1.run.app/` runs the deterministic court API, and `python serve.py` runs the full local model path:

`https://guyuezheng33-ai.github.io/claim-autopsy/web/index.html`

`?judge=1` is the stable five-step rail:

`https://guyuezheng33-ai.github.io/claim-autopsy/web/index.html?judge=1`

Public 105.5-second (1:45) 1080p visual walkthrough (embeds the captioned, narrated HD MP4 with real product shots): `https://guyuezheng33-ai.github.io/claim-autopsy/web/demo.html` — YouTube Unlisted: <https://www.youtube.com/watch?v=5gPsrlhwK4s>

The hosted trial is wired to call Qwen2.5-3B on CPU; the 3B model endpoint is not deployed,
so the GitHub Pages AI panel shows `HOSTED API OFFLINE` rather than falling back silently.
The permanent Cloud Run service at `https://claim-autopsy-503152003830.asia-southeast1.run.app/`
is the rules-only deterministic core (`model_live:false`), not the 3B model.
`evidence/hosted_live.json` is an earlier temporary-tunnel snapshot (18.9s), not a permanent
URL; `python tools/check_hosted_live.py` runs against a future model-live 3B endpoint (it
requires `model_live:true` and does not pass on the rules-only service).

On the `?judge=1` link, the page starts on step 1 and hides the free-form form. Use the rail, or **Next →**:

1. **1 · Trap** — the adversarial quotation is struck as `quote_not_found`; the verdict stays `refuted`.
2. **2 · Real mistake** — a recorded 1.5B run is struck as `side_mismatch`.
3. **3 · Accepted quote** — the flu case shows the accepted quotation, offsets `0-108`, and the source highlight.
4. **4 · Conflict** — one claim against four sources shows `cross-source conflict` without picking a winner.
5. **5 · Receipt** — returns to the struck trap case, then scrolls to and pulses the JSON/Markdown receipt actions, closing the loop with `quote_not_found`.

The full click-by-click script is in [`JUDGE_PATH.md`](JUDGE_PATH.md). The first case is an
adversarial fixture; the second is a real recorded model run. The page labels both.

## How the background matcher uses AI

The dossier rests on a preserved citation-matching layer. Its AI roles are limited to proposing material; the deterministic matcher settles each pairing:

| Role | Who | Allowed | Not allowed |
|---|---|---|---|
| Prosecution | Qwen2.5-3B-Instruct (local GGUF) | Propose arguments that the source contradicts the claim; each must carry `atom_id`, `evidence_id`, verbatim `quote`, relation, rationale and optional semantic `anchors` | Output a verdict, invent evidence ids, paraphrase the quote, use outside facts |
| Defence | Same model, separate call, run in parallel | Propose arguments that the source supports the claim | Same limits |
| Judge | `core/court.py`, deterministic Python | Check exact quotation, relation, subject, population, object, endpoint, quantity, strength, polarity; accept or strike; issue the verdict | Delegate the verdict to the model |
| Clerk | Not implemented | — | — |

The AI layer is not decoration. It runs in the court, and in the handoff pack it is spent only where rules lose: `/api/dossier` asks the model for a grounded bridge on at most two conclusions, one source each. The same claim and source are re-judged with the bridge; if the anchors do not land verbatim the finding stays `not_in_source`. Without a reachable model the pack is rules-only and says so. Either way the traceability case exists: **the model proposes, the evidence rejects**.

Strict protocol: one call per side, JSON only, at most 3 arguments per atom per side, at most 8 atoms. Unknown evidence ids, unknown atoms, malformed JSON, invented quotations and model errors are dropped before the judge sees them. The model never writes `verdict`.

### How to read a struck argument

Every argument the judge sets aside stays in the ledger with a reason code. The code labels why it was struck; the argument is never hidden. Labels below match the deterministic judge in `core/court.py`.

| Group | Strike code | What it means |
|---|---|---|
| Evidence / quotation | `unknown_evidence` | evidence id is not in the packet |
| Evidence / quotation | `quote_not_found` | quotation does not appear in the cited evidence |
| Evidence / quotation | `quote_too_short` | quotation is too short to establish a proposition |
| Evidence / quotation | `low_coverage` | quotation shares too little of the claim's content |
| Evidence / quotation | `empty_argument` | argument has no usable quotation |
| Structure | `relation_mismatch` | quotation asserts a different relation |
| Structure | `subject_mismatch` | quotation is about a different subject |
| Structure | `population_mismatch` | quotation is about a different population |
| Structure | `object_mismatch` | quotation is about a different condition |
| Structure | `endpoint_mismatch` | quotation answers a different endpoint |
| Structure | `quantity_mismatch` | quotation states a different quantity |
| Structure | `number_missing` | quotation does not state the claim's number |
| Structure | `strength_mismatch` | quotation states a different strength |
| Structure | `polarity_ambiguous` | quotation or claim has ambiguous double negation |
| Side | `side_mismatch` | quotation points the other way |
| Anchor bridge | `anchor_not_grounded` | an anchor term does not appear in the claim or the quotation |
| Anchor bridge | `anchor_forbidden` | an anchor tries to replace negation, a relation verb or a number |
| Anchor bridge | `anchor_no_effect` | the bridge does not make the quotation state the claim |

A struck argument does not flip the verdict: the deterministic judge still issues it. To revisit a struck line, supply the exact source sentence or a source that speaks to the same dimension; a paraphrase or a flipped side does not pass.

## Representative dossier pack

Input (inherited report + candidate sources):

```text
Conclusion: Getting a flu vaccine gives you the flu.
Conclusion: Hand washing with soap reduces diarrhoeal disease in children.
Source: CDC :: It is impossible to get influenza from the injected vaccine because the vaccine does not contain live virus.
Source: Hand hygiene :: Hand washing with soap reduces diarrhoeal disease in children.
```

The pack lists a source shortlist, one mapping row per conclusion with the matched passage and character offsets, an unsupported page, and a disagreement page. Each conclusion carries an alignment: `supported`, `refuted`, `unsupported`, or `disagreement`. The Markdown export closes with the run receipt (`run_id`, source SHA-256, model, engine) and the disclaimer that the pack maps supplied material and does not judge whether that material is true.

### Legacy matcher sample

The preserved citation court still returns a per-atom verdict for one claim against one source. Recorded local run (`evidence/court_live.json`):

```json
{
  "verdict": "refuted",
  "ai_mode": "ai",
  "model": "qwen2.5-1.5b-instruct-q4_k_m.gguf",
  "arguments": [
    {"side": "prosecution", "relation": "contradicts", "status": "accepted",
     "quote": "It is impossible to get influenza from the injected vaccine because the vaccine does not contain live virus.",
     "char_start": 0, "char_end": 108},
    {"side": "defense", "relation": "contradicts", "status": "struck",
     "strike_codes": ["side_mismatch"],
     "strike_reason": "quotation points the other way"}
  ],
  "summary": {"refuted": 1, "accepted_arguments": 1, "struck_arguments": 1}
}
```

The defence tried to use the same sentence on the wrong side. The judge struck it. The verdict remained the judge's. `court_live.json` now keeps both local models under `runs` (1.5B and 3B); this sample is the 1.5B recording the static page replays, not a claim that the two models behave identically.

## Architecture

```text
L0  Input             report conclusions + candidate sources (bounded, empty rejected)
L1  Triage            rule-based conclusion split; language/length/empty checks
L2  Evidence packet    sentence split, char offsets, quote hashes, source hash
L3  Advocates         AI prosecution + AI defence, one call each, parallel (background matcher)
L4  Matcher           deterministic quote/relation/subject/population/object/
                      endpoint/quantity/strength/polarity checks (background matcher)
L5  Dossier           per-conclusion alignment, accepted/struck ledger, unsupported
                      page, disagreement page, Markdown/JSON pack, receipt
L6  Audit             fixtures, live evidence, 48 gates, SHA-256 run receipt
```

Key files:

| File | Responsibility |
|---|---|
| `core/dossier.py` | handoff pack builder: conclusion ↔ material mapping, unsupported/disagreement pages, Markdown export, 4 fixtures |
| `data/dossier_cases.json` | 4 offline dossier fixtures: two mapped, one source disagreement, one unsupported, one empty-input rejection |
| `core/court.py` | background matcher: evidence packet, judge, rule arguments, 33 fixtures |
| `data/court_cases.json` | 12 verdict fixtures + 13 argument fixtures + 5 anchor fixtures + 3 input fixtures |
| `core/court_batch.py` | one claim × up to 8 sources; SHA-256 dedup, rules triage, capped AI, cross-source conflict |
| `data/court_batch_cases.json` | 6 batch fixtures: duplicate, conflict, all-not-in-source, eight sources, ninth refused, empty |
| `core/llm.py` | cloud/local provider, 3B/1.5B/7B profiles, llama-server lifecycle, strict advocate JSON, forced anchor completion and orientation repair |
| `core/court_live.py` | records real model runs to `evidence/court_live.json`; keeps each local model under `runs`; refuses to write without a model |
| `serve.py` | HTTP page, `/api/dossier`, `/api/trial`, `/api/trial_stream` (ordered NDJSON progress), `/api/trial_multi`, `/api/status`, `/api/health`, static JS; public-hosted limits and CORS preflight |
| `web/court.js` | renders the dossier; single and batch modes; hosted endpoint or local same-origin; recorded AI is labelled as recorded |
| `web/court_replay.js` | recorded dossiers, including real local-AI runs and one labelled adversarial fixture |
| `web/court_batch_replay.js` | one real recorded four-source batch for the static page |
| `tools/build_court_replay.py` | merges recorded AI runs into the static replay without relabelling them live |
| `tools/build_court_batch_replay.py` | freezes a real batch run into the static replay |
| `tools/run_ai_uplift.py` | the rules-lose / anchored-AI-wins baseline, honest live results to `evidence/ai_uplift.json` |
| `core/audit.py` | 48 gates, including A45 court floor, A46 firewall, A47 batch, A48 baseline |
| `tools/make_receipt.py` | binds the green run to its artefact hashes |

## Reproduce on a clean machine

- **Requirements:** Python 3.11 or newer. The application runtime is the Python standard library only; there is no web framework, database or vector store. Package metadata is in [pyproject.toml](pyproject.toml); `pytest` in [requirements.txt](requirements.txt) is a development-only convenience and is not needed to run the tests below.
- **One command, invariant tests:**

```bash
python -m unittest discover -s tests -t .
```

- **Court fixtures (33 cases, headless):**

```bash
python -m core.court --fixtures
```

- **Local UI (optional model):** `python serve.py`; without a downloaded model it serves the rules-only docket.
- **CI:** [`.github/workflows/tests.yml`](.github/workflows/tests.yml) runs the invariant tests and the court fixtures on every push and pull request against Python 3.11 and 3.13; a red run blocks merge the same way a local failure does.

## What is tested

Receipt-backed numbers (fixed evaluation sets, not open-domain accuracy):

| Evidence | Count | What it proves |
|---|---:|---|
| Corpus audit accuracy | 93/93 | `refuted` 41 · `supported` 37 · `undetermined` 15; 0 false refusals, 0 illegal citations |
| Held-out probes | 39 | Disjoint from the golden set; 7 clean controls still decide (12 supported / 12 refuted / 15 undetermined). Verdict, atoms, cited cards and near-miss reasons match kernel and page ([data/guard_set.json](data/guard_set.json)) |
| External dev slice | 840 claims | 11 answered, 10 correct, 1 wrong; low coverage published openly, precision-on-decided 0.909 only ([evidence/external_eval_v4.json](evidence/external_eval_v4.json)) |
| Decided-slice error accounting | 1 FP / 11 decided | The single wrong decision is ER-001 (`healthver-674`), category `contradictory_benchmark_label` (8 Supports / 3 Refutes / 1 Neutral across 12 rows); refused inputs are reported as low coverage, not dressed as recall misses ([data/error_review.json](data/error_review.json), [evidence/label_conflicts.json](evidence/label_conflicts.json)) |
| Court fixtures | 33/33 | 12 verdicts, 13 arguments, 5 anchor bridges, 3 inputs ([data/court_cases.json](data/court_cases.json)) |
| Batch fixtures | 6/6 | Dedup, cross-source conflict, 8-source cap, ninth refused, all-not-in-source, empty claim ([data/court_batch_cases.json](data/court_batch_cases.json)) |
| Dossier fixtures | 4/4 | Two mapped conclusions, one source disagreement, one unsupported conclusion, one empty-input rejection ([data/dossier_cases.json](data/dossier_cases.json)) |
| Citation fixtures | 12 | Per-atom quote/relation checks on held citation pairs ([data/citation_cases.json](data/citation_cases.json)) |
| Anchor uplift baseline | 8/8 | Rules lose; fixed reference anchors win; live 3B proposes the same bridge; removing anchors returns to `not_in_source` ([evidence/ai_uplift.json](evidence/ai_uplift.json)) |
| Recorded live model runs | 6 cases × 2 models | 1.5B: 2 accepted / 3 struck; 3B: 2 accepted / 7 struck; the deterministic verdict matched the expected fixture in 6/6 under each ([evidence/court_live.json](evidence/court_live.json)) |
| Acceptance gates | 48 | Fixtures, AI firewall, batch, API contract, citation audit, browser smoke, receipts ([core/audit.py](core/audit.py)) |
| Unit tests | 17 | Core invariant and dossier tests under [tests/](tests/) ([tests/test_core_invariants.py](tests/test_core_invariants.py), [tests/test_dossier.py](tests/test_dossier.py)) |
| Evidence cards / sources | 112 / 41 | Legacy corpus audit, bound by SHA-256 in the run receipt ([evidence/cards_evidence.jsonl](evidence/cards_evidence.jsonl), [evidence/run_receipt.json](evidence/run_receipt.json)) |

Recorded latency: an earlier temporary-tunnel 3B snapshot took 18.9 s (`evidence/hosted_live.json`); local CPU 3B took 15.8–25.4 s per case on the 8 live uplift cases (`evidence/ai_uplift.json`); on the 6 recorded court cases the slower advocate call took 1.2–16.7 s with 3B and 0.6–6.3 s with 1.5B (`evidence/court_live.json`). These numbers describe the fixed sets and one machine, not open-domain recall.

```bash
python -m core.court --fixtures      # 33/33 court fixtures
python -m core.court --live          # real local model, writes evidence/court_live.json
python tools/browser_check.py        # Edge: court, 10 legacy demos, 3 citation demos
python tools/browser_check_live.py   # Edge: live /api/trial_stream progress panel
python tools/check_hosted_live.py    # black-box check for a model-live 3B endpoint (status, CORS, real trial); requires model_live:true, not the rules-only Cloud Run service
python -m core.audit final           # 48 gates
python tools/make_receipt.py final --bootstrap
python tools/make_receipt.py final
python tools/check_manifest.py --write
```

The court floor test covers: refutation, verbatim support, not-in-source, quantity mismatch, population mismatch, relation mismatch, antibiotic synonymy, double negation, two atoms, conflict, prompt injection, fabricated quotation, unknown evidence id, side mismatch, too-short quote, empty quote, empty source, CJK input and an over-length claim. Every atom must have a finding; every accepted argument must carry a quote hash and offsets; two runs of the same input must produce the same judge output.

The AI firewall test (A46) proves six separate things: a valid quotation is accepted; a forged quotation is struck as `quote_not_found`; an unknown evidence id is struck as `unknown_evidence`; a model that says something else still cannot change the judge's verdict; a grounded anchor bridge wins a case the rules lose; and an ungrounded anchor is struck. A47 proves the multi-source batch boundaries and cross-source conflict; A48 proves the rules-lose / anchored-AI-wins baseline on 8 fixed cases.

## Failure cases and limits

These are real, not decorative.

1. **The model fabricated a quotation.** In the adversarial fixture, the prosecution invented “The flu vaccine contains live virus and causes influenza.” The judge struck it with `quote_not_found`; it never entered the verdict. The same path is enforced in A46.
2. **The local model produced garbage on the Vulkan backend.** With default GPU offload, Qwen emitted repeated garbled tokens (`GGGG…` / `UmbGGGG…`) instead of JSON. The fix is `-ngl 0` (pure CPU). `serve.py` sets it; a future build that removes it would break the demo.
3. **A 3B model is not a reliable legal opponent.** It sometimes labels its own relation incorrectly, returns `[]` on a genuinely unrelated source, or proposes only one anchor in the full court schema. The judge catches these, which is the product working; it also means the AI side is not a guarantee of eloquence or recall. Forced anchor completion plus one focused question per missing phrase reaches 8/8 on the fixed rule-loss set (recorded in `evidence/ai_uplift.json` with `model_live=true`, `model_uplift=8`, `anchor_causal=8`), not on arbitrary claims.
4. **No key and no model means a rules-only docket.** The page says `RULES-ONLY DOCKET`; it does not fake AI. Static `file://` always says `RECORDED LIVE AI RUN`, never `LIVE`.
5. **One claim at a time; batch is one claim × up to 8 sources; English-first.** Heavy paraphrase or a source in another language can return `not_in_source`. This is a finding about the supplied source, not a claim that the statement is false.
6. **Not an authoritative fact-check, and not a vulnerability or advisory tracker.** The judge checks whether the source states the claim, not whether the source itself is correct; it does not map CVEs, OSV records or security advisories.
7. **Throughput.** One docket at a time over a standard-library HTTP server; no queue, cache or concurrency pool. Recorded local CPU 3B latency is 15.8–25.4 s per case on the 8 uplift cases; an earlier temporary-tunnel snapshot recorded 18.9 s. This is a demo/research build, not a rated production service.
8. **Out-of-sample decisions are weak.** The legacy corpus kernel decided 10 of 360 hold-back claims on its one scoring (2026-11-20 kernel) and got 5 wrong; on the 840-claim dev slice it decides 11 and gets 1 wrong (`healthver-674`, reviewed in `data/error_review.json`).
9. **Small external-review sample.** 2 external sessions (both used the simple verdicts but would not pay; gate A40 `2 by an external operator`); see [`EXTERNAL_REVIEW.md`](EXTERNAL_REVIEW.md).

## Stack, data and provenance

- **Runtime:** Python 3.13 standard library; `llama.cpp` `llama-server`; HTML/CSS/vanilla JS. No web framework, no database, no vector store, no build step for the page.
- **Model:** `Qwen/Qwen2.5-3B-Instruct-GGUF`, `qwen2.5-3b-instruct-q4_k_m.gguf` (1.96 GiB / 2.10 GB), served locally on `127.0.0.1:8099`. Optional 1.5B fast profile and 7B profile; optional cloud OpenAI-compatible endpoint via `LLM_API_KEY`.
- **Data:** 112 evidence cards from 41 authoritative sources (legacy corpus audit), 33 court fixtures, 6 batch fixtures, 8 rule-loss/AI-win baseline cases, 6 recorded live cases, 12 citation fixtures. No private user data, no API keys in the repository.
- **Open source:** `llama.cpp` (MIT), Qwen2.5 model (Apache-2.0). The application code is original to this submission.
- **AI assistance:** AI coding assistants were used for code, refactoring, test scaffolding and documentation drafts; before 2026-12-05 the author used the Kiro IDE agent and WorkBuddy, and the 2026-12-05 consistency audit was done with the Kiro IDE agent. All claims about behaviour are backed by local commands and receipts; no evidence number, quotation or benchmark label was generated by a model. See `SUBMISSION.md` sections 16–17.
- **Pre-existing vs event work:** third-party, pre-existing: `llama.cpp`, the Qwen2.5 GGUF weights, the five public benchmark datasets, the public pages of the 41 cited sources, a MiniLM sentence-embedding model used once in the offline card-to-paragraph resolution, and Playwright/Edge for browser checks. Written during the event window (2026-11-05 to 2026-12-10): the application code, evidence cards, fixtures, gates and UI. The dated design log in `ARCHITECTURE.md` starts 2026-11-19 and the git history starts 2026-11-21; versions v1–v3 of the legacy corpus checker (gates A1–A15, the first 54–66 cards) predate that log and carry no in-repository date, but the author confirms they were written inside the event window (on/after 2026-11-05, before the 2026-11-19 log), so they are event work rather than pre-existing. No other team's project was copied.
- **Team:** one person. Product/architecture, backend and judge, frontend, evaluation. External reviewer sessions and the video are submission materials, not product claims.

## Honest limitations of the demo

The GitHub Pages page is the no-install offline path: it keeps an empty default API base, so it is
an offline replay and says so at the top of the page; it reaches `HOSTED API OFFLINE` within a few
seconds and never shows a recording as the result of new text (`python tools/check_offline_page.py`
checks this in a real browser). The permanent rules-only Cloud Run service at
`https://claim-autopsy-503152003830.asia-southeast1.run.app/` is the live no-install path for the
deterministic API and full UI (`model_live:false`, no hosted 3B model). The local path
(`python serve.py`) is the way to run your own text with the 3B model. The five-step rail is a
labelled recording, not a live model call. The gap between the free-form form and the recorded
rail is stated on the page, not hidden.

## License

Application code: MIT. Model and `llama.cpp` remain under their own licenses.

