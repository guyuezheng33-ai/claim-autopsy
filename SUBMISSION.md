# Claim Autopsy — Devpost submission copy

Paste-ready English copy for the Devpost fields. Numbers match the current repository; do not replace them with rounder numbers.

> **Reviewer shortcut:** open `https://guyuezheng33-ai.github.io/claim-autopsy/web/index.html?judge=1` and click **See the verdict flip →** first: rules say `not_in_source`, a grounded AI bridge flips the same claim to `supported`, and removing the bridge flips it back. Then click **Next →** five times: a fabricated quotation is struck, a real recorded model mistake is struck, an exact quote is accepted, four sources disagree without a winner, and the receipt closes the loop. The shipped demo is a 105.5 s 1080p HD walkthrough (large-text cards plus real screenshots of the live Cloud Run app and labelled recorded judge-path runs), at `evidence/demo_60s.mp4` and on YouTube Unlisted at `https://www.youtube.com/watch?v=5gPsrlhwK4s`.
>
> **Status, stated first (updated 2026-12-10):** a permanent **rules-only hosted service is live on Cloud Run** at `https://claim-autopsy-503152003830.asia-southeast1.run.app/` — the full UI plus the same deterministic evidence / citation / court / dossier API over the public internet. Public verification on 2026-12-10: `/api/health` returns `hosted:true`, `model_live:false`, `gates 48/48 all_pass:true`; the root page returns HTTP 200; a live `POST /api/analyze` returns the correct `refuted` (WHO flu-vaccine claim) and `undetermined` (scope-guarded coffee claim) verdicts. The image intentionally ships **no model weights**, so the hosted AI panel is not a live 3B call — `model_live:false` is the honest rules-only state, not a fault. The **Qwen2.5-3B hosted endpoint is still not deployed**; the GitHub Pages judge track (`.../web/index.html?judge=1`) remains an offline replay with labelled recordings and never shows `LIVE`. Live 3B AI on your own text runs locally: `git clone https://github.com/guyuezheng33-ai/claim-autopsy && cd claim-autopsy && python serve.py` (rules-only until the 1.96 GiB (2.10 GB) model and llama.cpp are present). `evidence/hosted_live.json` is an earlier temporary-tunnel snapshot (18.9 s), not a current endpoint.
>
> **Re-run it yourself (no model, no key):** `python -m unittest discover -s tests -t .` (19 tests) · `python -m core.court --fixtures` (33/33) · `python -m core.audit final` (48/48).
>
> **One failure case:** without the AI bridge the matcher is wrong on synonyms. On 8 fixed cases where the source backs the claim in other words, the rules-only matcher answers `not_in_source` 8 of 8 times (`python tools/run_ai_uplift.py --out uplift_check.json` prints `"rule_loss": 8`); the recorded live 3B run fixed them only through grounded anchors. Out of sample the legacy corpus kernel decided 10 of 360 hold-back claims and got 5 wrong. Two external reviewers ran the fixed three-claim protocol (2 external sessions, both outcome `used`, both `would_pay=no`; gate A40 prints `2 by an external operator`); the other 6 recorded sessions are builder self-tests. More in section 8.

---

## 1. Project title

**Claim Autopsy — conclusions mapped to the material behind them.**

## 2. Elevator pitch

Took over an inherited report? Open it with the candidate sources. A local model argues prosecution and defence for each conclusion; a deterministic judge strikes every quotation the source does not contain, and keeps what survives with its exact character offset and quote hash. The result is a line-by-line dossier: each conclusion next to the passage that backs it, the unsupported lines listed separately, and source disagreements flagged side by side. Export the pack as Markdown.

## 3. Who it is for and what problem it solves

For researchers and analysts who inherit reports they did not write: the first job is finding out what each conclusion actually rests on, without hand-checking every quotation alone. AI writing tools make this worse: a model can produce a confident sentence with a plausible but nonexistent citation. Existing chatbot answers give a label and a paragraph of explanation; they rarely show which supplied source actually contains the quoted proposition.

Claim Autopsy narrows the handoff to one definite question on the supplied text:

> Does the material back this conclusion — back it, pull against it, or never say it?

That question has a definite answer on the supplied text. The dossier returns a per-atom pairing, the exact sentence and character range, the arguments kept or set aside, and a citation pack. It does not say whether the material itself is correct, and it does not pretend to browse the open web.

**Why this is not another chatbot answer:**

- It does not end at a label. The dossier keeps the quote, character range, set-aside reason and source hash, so each line can be traced back.
- The model is allowed to lose. The visible product moment is a plausible AI argument being set aside because the source does not contain it.
- The same quotation, the same matching layer, only the bridge changes: the 8-case uplift baseline is a controlled test of whether AI contributed anything, not a demo of a confident answer.

| Question | Generic chatbot / label checker | Claim Autopsy |
|---|---|---|
| Who owns the verdict | The model answers | A deterministic Python judge issues the verdict; the model never writes one |
| What backs a claim | A paraphrase or a label | A verbatim quotation, character offsets, an evidence id and a quote hash |
| A bad argument | Hidden or smoothed over | Kept in the struck ledger with a reason code |
| The AI's job | Generate the answer | Propose prosecution / defence arguments under a strict schema, one call per side |
| Proof the AI contributed | "The model said so" | Controlled uplift baseline: rules lose, grounded bridge wins, without the bridge it loses again |
| Reproducibility | A conversation | A content-addressed receipt: same input, same `run_id`, source hash, argument ledger |

### Where this sits relative to existing verification approaches

This build does not claim a new natural-language-inference model or an open-domain fact-checker. Its position relative to adjacent approaches:

| Existing approach | What it typically does | Where Claim Autopsy differs |
|---|---|---|
| Open-domain claim verification (e.g. FEVER-style systems) | Retrieves from a broad knowledge base, then labels the claim `supported` / `refuted` and cites an evidence sentence | No open-web or corpus retrieval here. The kernel judges only the material the user supplies, and reports when that material is silent; it does not browse outside it. |
| Citation / provenance checking (e.g. scholarly manuscript review) | Checks whether an existing quotation actually supports the claim it is attached to, usually one citation at a time | The shipped product is a handoff pack: conclusions mapped to passages, an unsupported page and a disagreement page, each with character offsets, a quote hash and a struck-argument ledger — built for inheriting a report someone else wrote. |
| Chatbot answer with a label | Returns a verdict paragraph; the model owns the judgment | A deterministic Python judge issues the verdict; the model only proposes prosecution/defence arguments that the matcher can strike. |

The concrete increment in this build is the traceability artefact (the dossier pack) and the argument firewall around it, not a better standalone classifier. No third-party user study or cross-benchmark survey number is claimed — the only outside-user evidence is the two recorded protocol sessions in section 8 — and the measured evidence is the fixed-set fixtures, gates and external slice reported above.

## 4. What it does

1. You paste the inherited report as one conclusion per line, and the candidate sources as `Name :: text` lines — or load a `.txt`/`.md` source, with a character count and a pre-run limit check.
2. Each conclusion is split into independently checkable atoms.
3. Each source is split into sentences with character offsets and hashes.
4. The background matcher pairs conclusions with source passages. In the citation court (`/api/trial`, `/api/trial_stream`, `/api/trial_multi`) a local AI prosecutor and defence each propose arguments; every argument must name an atom, an evidence id, a verbatim quotation and a relation. The handoff pack endpoint (`/api/dossier`) uses the same grounded bridge when a model is reachable, bounded to one source per conclusion and two conclusions per pack; otherwise it stays rules-only and says so.
5. A deterministic matcher checks the quotation exists, then checks relation, subject, population, object, endpoint, quantity, strength and polarity. Any doubt means `struck`.
6. Each atom gets one of `supported`, `refuted` or `not_in_source`; the dossier turns those into `supported`, `refuted`, `unsupported` or `disagreement` per conclusion. `not_in_source` is a finding, not a refusal: the nearest sentence and its coverage are shown.
7. You get the handoff dossier: a source shortlist, per-conclusion mappings with offsets, an unsupported page and a disagreement page, with a content-addressed run id. The pack can be copied as JSON or downloaded as Markdown.
8. **Multi-source mode:** one conclusion against up to 8 candidate sources. Rules triage every source first; AI is spent only on sources the rules cannot settle. Duplicate sources collapse by SHA-256. If one source supports and another refutes, the dossier reports `cross-source disagreement` and does not pick a winner.
9. **Semantic bridge:** when the source uses a true synonym, the model proposes anchor pairs such as `Aspirin → acetylsalicylic acid`. The matcher rewrites the conclusion with those pairs and reruns every check. This is how the AI can change a pairing the rules lose, without letting it rewrite negation or direction.

The visible product moment is a clean handoff map: every conclusion rests on a named passage, and what nothing backs is set aside on its own page.

## 5. Why the AI is meaningful (not decorative)

| Role | Who | What it does | What it may never do |
|---|---|---|---|
| Prosecution | Qwen2.5-3B-Instruct, local GGUF, llama.cpp CPU | Propose arguments that the source contradicts the conclusion, with a verbatim quote and optional semantic anchors | Write a verdict, invent a quote, invent evidence |
| Defence | Same model, separate call, parallel | Propose arguments that the source supports the conclusion | Same limits |
| Matcher | `core/court.py`, deterministic Python | Verify every quotation and structural check; apply a grounded term bridge; accept or strike; issue the verdict | Delegate the verdict to the model |

Without the model, the product still runs a rules-only pack. It can still reach a verdict, but it cannot show two adversarial cases, cannot surface a plausible fabricated quotation, and cannot show what a model would have claimed. With the model, the traceability case exists: the court cross-examines its arguments, and the handoff pack re-judges up to two otherwise-unsupported conclusions through a grounded bridge. The AI is not a wrapper around a classifier: it produces the arguments the matcher cross-examines.

**The honest increment test:** `evidence/ai_uplift.json` holds 8 pairs where the rules docket returns `not_in_source`. With fixed reference anchors, the same judge verifies the same quotation in 8/8. The live local 3B run is recorded separately and is never substituted for the fixed-anchor proof: `summary.model_live=true`, `model_uplift=8`, `anchor_causal=8`, `without_anchors_still_not_in_source=8`, model `qwen2.5-3b-instruct-q4_k_m.gguf`; each case keeps its own latency, accepted/struck ledger and bridge. The control removes anchors from the model's own arguments and the verdict returns to `not_in_source`, so the change is caused by the bridge, not by a looser judge.

Method: one call per side, strict JSON, at most 3 arguments per atom per side, at most 8 atoms, 240-second timeout, parallel execution, no cloud dependency when the local model is installed. Unknown evidence ids, unknown atoms, bad JSON and invented quotes are discarded before the judge sees them. When the source uses a true synonym, the model may return `anchors`; the judge rewrites the claim with those terms and reruns every check. The live path also forces an anchor-only pass and asks one focused question per missing content phrase; a reversed pair is orientation-corrected but still verified. Anchors may not touch negation, relation verbs or numbers, and an ungrounded anchor is struck.

## 6. Representative input and output

Input:

```text
Claim:  Getting a flu vaccine gives you the flu.
Source: It is impossible to get influenza from the injected vaccine because the vaccine does not contain live virus.
```

Output from a recorded local run (`evidence/court_live.json`, model `qwen2.5-1.5b-instruct-q4_k_m.gguf`):

```json
{
  "verdict": "refuted",
  "ai_mode": "ai",
  "summary": {"refuted": 1, "accepted_arguments": 1, "struck_arguments": 1},
  "arguments": [
    {
      "side": "prosecution",
      "relation": "contradicts",
      "status": "accepted",
      "quote": "It is impossible to get influenza from the injected vaccine because the vaccine does not contain live virus.",
      "char_start": 0,
      "char_end": 108
    },
    {
      "side": "defense",
      "relation": "contradicts",
      "status": "struck",
      "strike_codes": ["side_mismatch"],
      "strike_reason": "quotation points the other way"
    }
  ]
}
```

The defence used the same sentence on the wrong side. The judge struck it; the verdict stayed the judge's. `evidence/court_live.json` now stores both local models under `runs` (1.5B and 3B); this example is the 1.5B recording used by the static page, not a claim that 1.5B and 3B behave identically.

A second real case: `The Eiffel Tower is located in Paris.` against `The Eiffel Tower is located in Paris, France.` produces `supported`, with one accepted defence quotation and one struck prosecution argument. Six recorded live cases are in `evidence/court_live.json`: the 1.5B run has 2 accepted and 3 struck arguments, the 3B run 2 accepted and 7 struck; in both runs the deterministic verdict matched the expected fixture in 6/6 cases.

### A handoff dossier in practice

Input (an inherited report plus the candidate sources someone left with it):

```text
Conclusion: Getting a flu vaccine gives you the flu.
Conclusion: Hand washing with soap reduces diarrhoeal disease in children.
Source: CDC :: It is impossible to get influenza from the injected vaccine because the vaccine does not contain live virus.
Source: Hand hygiene :: Hand washing with soap reduces diarrhoeal disease in children.
```

The pack returns one alignment row per conclusion: the vaccine conclusion is `refuted` against the CDC passage with its character range; the hand-washing conclusion is `supported` against the hand-hygiene passage. A third fixture (`data/dossier_cases.json`, case 03) pairs `Coffee stunts growth in children.` with two unrelated passages; neither backs it, so the line lands on the unsupported page with the nearest shown passage, instead of being forced into a verdict. When one source supports and another refutes the same conclusion, case 02 reports a cross-source disagreement and does not pick a winner. The Markdown export closes with the content-addressed receipt (`run_id`, source SHA-256, model, engine) and the disclaimer that the pack maps the supplied material; it does not judge whether that material is true.

### End-to-end walkthrough (an analyst inheriting an unsigned report)

1. **Paste the report and its sources.** One conclusion per line; sources as `Name :: text` lines, or a `.txt`/`.md` file with a pre-run character count. The 20,000-character source cap and the 8-source cap are checked before any call.
2. **Atoms and passages.** Each conclusion is split into independently checkable atoms; each source is split into sentences with character offsets and hashes.
3. **Rules triage first.** The deterministic matcher tries every source; AI advocate calls are spent only where the rules cannot settle.
4. **Adversarial pass (citation court).** A local 3B prosecutor and defence each propose arguments under the strict schema; unknown ids, bad JSON and invented quotes are discarded before the judge sees them. The handoff pack asks only for a grounded bridge, on at most two conclusions the rules could not settle.
5. **Deterministic verdict.** The matcher verifies quotation existence and relation, subject, population, object, endpoint, quantity, strength and polarity; any doubt means `struck`. Each atom lands `supported`, `refuted` or `not_in_source`.
6. **Dossier pack.** Source shortlist, per-conclusion mappings with offsets, an unsupported page, a disagreement page, the struck-argument ledger, and a content-addressed receipt (`run_id`, source SHA-256, model, engine). Copy the pack as JSON or download it as Markdown.

Fit and non-fit, stated plainly:

- **Fits:** an inherited report whose sources you actually hold; you need a line-by-line trace of which conclusion rests on which passage, and a separate page for what nothing backs.
- **Does not fit:** open-web fact-checking, judging whether the source itself is true, heavy paraphrase or non-English sources, or production-scale concurrent serving.

This build has not run a third-party user study. The usefulness evidence here is the recorded fixtures, the front-end harness checks and the offline/live timings above; no user-satisfaction or adoption score is claimed.

## 7. How it was built

- **Backend:** Python 3.13 standard library. `core/dossier.py` assembles the handoff pack (source shortlist, per-conclusion mappings, unsupported and disagreement pages, Markdown export). `core/court.py` is the background matcher and dossier builder for one-claim trials. `core/llm.py` owns the model provider, local server lifecycle and strict advocate protocol. `serve.py` is a stdlib HTTP server with ten endpoints; `/api/dossier` builds the pack, and `/api/trial_stream` returns ordered NDJSON phase events (rules → evidence → AI advocates, with heartbeats → matcher) so a slow CPU run is observable rather than a blank wait.
- **Local AI:** `llama.cpp` `llama-server` with `Qwen/Qwen2.5-3B-Instruct-GGUF` Q4_K_M, 1.96 GiB (2.10 GB), CPU-only `-ngl 0`, loopback port 8099. No API key and no outbound request are needed. A 1.5B fast profile and a 7B profile are configured; 3B is the measured default.
- **Front end:** static HTML, CSS and vanilla JS. `web/court.js` renders the dossier and consumes the live phase stream. `web/court_replay.js` holds recorded dossiers. The page keeps the full hosted-client path plus an explicit `?api=<base>` override, but the shipped default base is empty: on GitHub Pages (no backend) it runs the in-browser deterministic kernel and labelled recorded/offline replay; on localhost it calls same-origin `serve.py`; a `file://` copy stays in labelled recorded mode. The live panel shows four real phases, elapsed time and the final accepted/struck/bridge count.
- **Data:** 4 dossier fixtures, 33 court fixtures (12 verdict + 13 argument + 5 anchor + 3 input), 6 batch fixtures, 12 citation fixtures, 112 evidence cards from 41 authoritative sources for the legacy corpus audit.
- **Testing:** 48 acceptance gates (not 48 unit tests), 19 unit tests, SHA-256 run receipts binding every code/data/UI artefact, Edge click-through checks of single-source and batch matcher modes (`tools/browser_check.py`, requires Playwright with Edge; in the recorded final run Playwright was not installed, so gate A38 logged the skip, and on a clean machine where Playwright is present but no browser binary can launch it the gate logs the same honest skip as browser_launch_failed; the Node harness A20 exercises the front-end functions), 33/33 court fixtures, 4/4 dossier fixtures and 6/6 batch fixtures, 39 held-out probes disjoint from the golden set, a corpus audit of 93 items (41 refuted / 37 supported / 15 undetermined, 0 false refusals, 0 illegal citations), and an 8-case rules-lose / live-3B / anchor-causal baseline. On the 840-claim external dev slice the kernel answers 11 and gets 10 right (1 wrong); coverage stays low by design, and the reported number is precision-on-decided, not open-domain accuracy. These are fixed-set results, not open-domain accuracy claims.
- **Continuous integration:** [`.github/workflows/tests.yml`](.github/workflows/tests.yml) runs the 19 invariant unit tests and the 33 court fixtures on every push and pull request against Python 3.11 and 3.13; a red run blocks the merge the same way a local failure does. The workflow is standard-library only — no third-party install is required for either CI step.

### Evidence map (every behavioural claim links to a checkable artifact)

| Claim in this submission | Where it is recorded | How to re-run |
|---|---|---|
| Dossier assembles mappings, an unsupported page and a disagreement page | [data/dossier_cases.json](data/dossier_cases.json), [tests/test_dossier.py](tests/test_dossier.py) | `python -m unittest discover -s tests -t .` |
| A forged quotation cannot enter the verdict | Gate A46, [core/audit.py](core/audit.py), adversarial fixture | `python -m core.audit final` |
| Each struck reason code is pinned to a fixed argument fixture | [data/court_cases.json](data/court_cases.json) `argument_cases` (`expected_code`: `quote_not_found`, `unknown_evidence`, `side_mismatch`, `population_mismatch`, `number_missing`, `relation_mismatch`, `quote_too_short`, `anchor_not_grounded`, `anchor_no_effect`); gate A46 re-checks the forged-quote and unknown-evidence paths | `python -m core.court --fixtures`; `python -m core.audit final` |
| Multi-source dedup, conflict and the 8-source cap hold | [data/court_batch_cases.json](data/court_batch_cases.json), gate A47 | `python -m core.audit final` (gate A47; `core.court --fixtures` runs the 33 court cases only) |
| AI contributed only through the grounded bridge | [evidence/ai_uplift.json](evidence/ai_uplift.json), gate A48 | `python tools/run_ai_uplift.py --out uplift_check.json` (add `--live` with the local model; the default `--out` writes the gitignored scratch file evidence/ai_uplift.scratch.json, and only an explicit `--out evidence/ai_uplift.json` overwrites the recorded run) |
| The public page explains itself when no AI endpoint answers | [tools/check_offline_page.py](tools/check_offline_page.py), Edge | `python tools/check_offline_page.py` |
| External slice coverage and on-decision precision | [evidence/external_eval_v4.json](evidence/external_eval_v4.json), gates A35/A39 | `python tools/eval_external.py --split dev` |
| The shipped page works in single and batch modes | [tools/browser_check.py](tools/browser_check.py), Edge click-through (requires Playwright + Edge; not exercised in the recorded final run — gate A38 logs the skip (including browser_launch_failed when a browser cannot start), Node harness A20 covers the front-end functions) | `python tools/browser_check.py` |
| A recorded temporary-tunnel 3B trial (historical snapshot; the permanent **rules-only** Cloud Run endpoint is live, the 3B endpoint is not) | [evidence/hosted_live.json](evidence/hosted_live.json) | `python tools/check_hosted_live.py` against a future **model-live** endpoint — it requires `model_live:true` + the named 3B, so it does not pass on the rules-only Cloud Run service |
| Every shipped artifact is bound by hash | [evidence/run_receipt.json](evidence/run_receipt.json), 68 artefacts | `python tools/make_receipt.py final` |
| External reviewer replay cannot be edited silently | [evidence/sessions/](evidence/sessions/), [tools/verify_sessions.py](tools/verify_sessions.py), gate A40 | `python tools/verify_sessions.py` |

### Measured precision on the decided external slice

This slice scores five fixed external dev samples against the shipped kernel; it does not tune on them. The reported headline is **precision-on-decided**, defined as `correct / answers` over only the inputs the kernel actually ruled on. It is **not** open-domain accuracy: the kernel refuses what its supplied material does not licence, so coverage (`answers / n`) stays low by design, and a refusal is recorded as `not_in_source` or `undetermined`, not as a miss.

| Dataset | Slice `n` | Decided (`answers`) | Correct | Wrong | Precision-on-decided | Refusal rate |
|---|---:|---:|---:|---:|---:|---:|
| Averitec | 149 | 3 | 3 | 0 | 1.000 | 0.980 |
| FEVER | 203 | 0 | 0 | 0 | — (no decided) | 1.000 |
| HealthVer | 214 | 8 | 7 | 1 | 0.875 | 0.963 |
| PUBHealth | 143 | 0 | 0 | 0 | — (no decided) | 1.000 |
| VitaminC | 131 | 0 | 0 | 0 | — (no decided) | 1.000 |
| **Total** | **840** | **11** | **10** | **1** | **0.909** | — |

Error and miss accounting, stated plainly:

- **False positive (a decided verdict the gold disagrees with): 1 of 11 decided.** The single wrong case is `healthver-674` (`ER-001` in `data/error_review.json`). Its category is `contradictory_benchmark_label`: the benchmark itself splits that claim 8 Supports / 3 Refutes / 1 Neutral across 12 rows, so the verdict is checked against a label the file contradicts elsewhere. The kernel's verdict follows its own corpus card (`E117`, the WHO myth card); the conflict is pinned to `evidence/label_conflicts.json`.
- **Missed / refused decisions:** inputs the kernel refused that the gold would have ruled on are not dressed up as errors. They show up here as low coverage and high refusal, not as a hidden recall number.
- **Refusal hygiene:** the separate 93-item shipped corpus audit reports 0 false refusals and 0 illegal citations; that audit is on the shipped corpus, not on the external slice.

Re-run: `python tools/eval_external.py --split dev` (`evidence/external_eval_v4.json`, gates A35/A39). The wrong-case review must match the wrong set in both directions (`data/error_review.json`, gate A41).

## 8. Testing, failure cases and limits

1. **Fabricated quotation.** The adversarial fixture invents “The flu vaccine contains live virus and causes influenza.” The judge strikes it with `quote_not_found`; it never enters the verdict. Gate A46 enforces the same path.
2. **Vulkan backend produced garbage.** Qwen emitted repeated garbled tokens (`GGGG…` / `UmbGGGG…`) instead of JSON when layer 0 went to Vulkan. The fix is `-ngl 0` on CPU; `serve.py` sets it. This is a real environment bug, not a hypothetical.
3. **A 3B model is not a reliable opponent.** It sometimes labels its relation incorrectly, returns an empty list on an unrelated source, or proposes only one anchor in the full argument schema. The judge catches these; that is the product working. Forced anchor completion raises the fixed 8-case live set to 8/8 (`evidence/ai_uplift.json`, `model_live=true`), but that is not a guarantee of open-domain recall or eloquence.
4. **No key and no model means rules-only.** The page says `RULES-ONLY DOCKET`; it does not fake AI. When a hosted endpoint is configured the GitHub Pages page calls it; until that endpoint is deployed it degrades to labelled recorded/offline mode. A `file://` copy has no API and shows `RECORDED LIVE AI RUN`, never `LIVE`.
5. **One source, English-first.** Heavy paraphrase or a source in another language can return `not_in_source`. This is a finding about the supplied source, not a claim that the statement is false.
6. **Not an authoritative fact-check.** The judge checks whether the source states the claim, not whether the source is correct.
7. **Scope and throughput — a deliberate trade-off, not an accidental limit.** This build optimizes for verifiability, zero-dependency reproduction and a CPU-runnable 3B model, not for production throughput. Each boundary below is a chosen point on that trade-off:
   - **One docket at a time.** The HTTP server is Python standard library; there is no request queue, response cache or concurrency pool. The reason is that every receipt must stay content-addressed and replayable under a single recorded run; shared concurrent state would make receipts non-deterministic.
   - **Up to 8 candidate sources per conclusion.** Rules triage every source first and AI spend is reserved for sources the rules cannot settle; the 8-source cap keeps one docket's advocate calls bounded and reviewable. Duplicate sources collapse by SHA-256.
   - **20,000-character source cap.** Enforced with a pre-run character count and a plain rejection; it keeps the packet readable and the per-source quotation offsets auditable.
   - **Recorded latency.** Local CPU 3B took 15.8–25.4 s per case on the 8 live uplift cases (`evidence/ai_uplift.json`); on the 6 recorded court cases the slower advocate call took 1.2–16.7 s with 3B and 0.6–6.3 s with 1.5B (`evidence/court_live.json`); an earlier temporary-tunnel snapshot recorded 18.9 s. The four-phase stream makes the wait observable rather than a blank spinner.
   These are demo/research-build limits, not a claimed production SLA. The path to scale — N claims × N sources, a concurrency pool, and a larger model — is listed under What's next; none is implied to be shipped.
8. **Rules alone lose on synonyms.** On the 8 fixed uplift cases the source does back the claim in other words, and the rules-only matcher answers `not_in_source` in 8 of 8 (`"rule_loss": 8`). Only grounded anchor bridges fix them; removing the anchors from the live 3B arguments returns all 8 to `not_in_source`.
9. **Out-of-sample decisions are weak.** The legacy corpus kernel was scored once on a 360-claim hold-back slice (2026-11-20 kernel, `evidence/external_eval_holdback.json`): it decided 10 and got 5 wrong. On the 840-claim dev slice it decides 11 and gets 1 wrong.
10. **AI in the handoff pack is deliberately bounded.** `/api/dossier` asks the model only for a grounded bridge, on at most two conclusions and one source each; the adversarial prosecution/defence pass remains in the citation court. A pack with no reachable model is rules-only and says so.
11. **Two external reviewers (a small protocol sample, not a user study).** Eight sessions are recorded in `evidence/sessions/`: six builder self-tests and two `external-reviewer` sessions run over screen share on the fixed `paper` scenario (`EXTERNAL_REVIEW.md`). Gate A40 prints `2 by an external operator` with reviewer outcomes `{'used': 2}`; both reviewers answered `would_pay=no`. Both accepted the simple common-sense verdicts (the flu-vaccine refutation and the cold-support claim) as confirmation of what they already believed, but did not find the tool differentiated from a general chatbot and would not pay for it. Their verbatim notes name three concrete limits: (a) one reviewer read the deliberate `undetermined` refusal on "coffee causes cancer in children" as a missing evidence card / an unanswered question rather than a fail-closed scope guard; (b) both found the dense, small-type evidence UI hard to read and wanted a simple input-to-result flow; (c) both saw the source/evidence layer as more useful to experts than to everyday users and questioned the trust and accountability of an individual-built product with no company backing. The sessions are content-hashed and replay-verified (`replay_match`); they are honest qualified evidence, not a satisfaction claim.

### Reproducibility baseline (offline kernel; fixed-set, not open-domain)

| Evidence layer | Count / measured | Recorded in | Re-run |
|---|---:|---|---|
| Shipped corpus | 112 evidence cards · 41 sources · 1,812 archived paragraphs | `evidence/cards_evidence.jsonl`, `evidence/paragraphs.jsonl` | gate A10, `python -m core.audit final` |
| Corpus audit | 93 items: 41 refuted / 37 supported / 15 undetermined; 0 false refusals, 0 illegal citations | gate A11 | `python -m core.audit final` |
| Golden set | 93 cases (10 negation cases), 12 paraphrase pairs | `data/golden_set.json` | gate A14 |
| Behavioural fixtures | 33 court · 4 dossier · 6 batch · 12 citation | `data/court_cases.json`, `data/dossier_cases.json`, `data/court_batch_cases.json`, `data/citation_cases.json` | `python -m core.court --fixtures` (33 court); `python -m core.audit final` (dossier, batch and citation gates) |
| Held-out probes | 39, disjoint from the golden set | `data/guard_set.json` (`probes`) | gate A32 |
| External dev slice | 840 claims; 11 decided, 10 correct, 1 wrong; precision-on-decided 0.909 | `evidence/external_eval_v4.json` | `python tools/eval_external.py --split dev` |
| Live local 3B CPU | 15.8–25.4 s per case on the 8 uplift cases; slower advocate call 1.2–16.7 s (3B) and 0.6–6.3 s (1.5B) on the 6 court cases | `evidence/ai_uplift.json` (`latency_ms`), `evidence/court_live.json` (`model_meta`) | `python tools/run_ai_uplift.py --live --out <file>` with the local model |

The 18.9s hosted black-box trial in `evidence/hosted_live.json` is a recorded snapshot only (2026-11-22 temporary tunnel) and must not be quoted as a live current endpoint. A permanent **rules-only** Cloud Run service has been live since 2026-12-10 at `https://claim-autopsy-503152003830.asia-southeast1.run.app/` (verified `/api/health` 48/48 and `/api/analyze`); the **3B model endpoint remains undeployed**, so `check_hosted_live.py` (which requires `model_live:true`) does not apply to the rules-only service.

Testing commands:

```bash
python -m core.court --fixtures      # 33/33
python -m core.audit final           # 48 gates
python tools/run_ai_uplift.py --live # 3B live baseline (requires llama-server on 8099)
python tools/browser_check.py        # Edge, court + legacy modes
python tools/browser_check_live.py   # Edge, live progress over /api/trial_stream
python tools/make_receipt.py final --bootstrap
python tools/make_receipt.py final
```

## 9. Challenges

- **Separating argument from judgment.** The first temptation is to let the model produce a verdict. That makes the product indistinguishable from a chatbot and removes the only thing a skeptical reader can verify. The judge had to own every decision, and the AI had to be reduced to a witness whose claims can be struck.
- **Making the judge fair without making it lenient.** The synonym floor for `cure` / `treat` was initially too broad and let `green` / `blue` through. It is now predicate-scoped: synonyms may pass only when every structural check passes and the predicates are in the same class. The 33 fixtures pin both directions.
- **Running AI without a key.** The environment had no API key. A local model was found, but the Vulkan path produced garbage. Pure CPU fixed it. This is why the demo can show live AI without an external account.
- **Honest recorded vs live.** The page separates a form wired to call a configured Qwen2.5-3B endpoint (the online path and a `?api=` override are present), and a five-step rail that replays a labelled real run; until that endpoint is deployed the form shows recorded/offline mode. A `file://` copy never claims live. The badge is driven by `/api/status` and the receipt model name, not by page copy.

## 10. Accomplishments

- The judge is genuinely independent: a model that says `supported` cannot make the verdict `supported` unless the quotation passes every check.
- The product has a zero-model fallback that is still useful and still honest.
- A real local model runs the citation court on CPU, with no key and no network.
- The page keeps the full hosted-client path (`/api/analyze`, `/api/trial_stream`, CORS and a `?api=` override). A permanent **rules-only** Cloud Run endpoint is live (`https://claim-autopsy-503152003830.asia-southeast1.run.app/`, 2026-12-10) and serves the same deterministic API plus the full UI; the GitHub Pages static build keeps an empty default base, so it runs the in-browser kernel and labelled recorded mode. The five-step rail stays a labelled recording. A `file://` copy is recorded and says so. The 3B model endpoint is not hosted.
- 33/33 court fixtures, 4/4 dossier fixtures, 6/6 batch fixtures, 8/8 fixed-anchor uplift cases, 8/8 live 3B uplift cases, 8/8 anchor-causal control, 48 gates, full-artefact SHA-256 receipt.

## 11. What we learned

The interesting part of an inherited-report handoff is not generating an answer; it is making each conclusion **traceable**. A small model is enough to propose useful adversarial material, but only if the product is designed so the model cannot own the pairing. The deterministic matcher and the dossier ledger are the product.

## 12. What's next

- Multi-source dossiers and cross-source conflicts shipped; the next step is N claims × N sources rather than one claim × N sources.
- A concurrency queue and response cache, so multiple dossiers can be served without weakening the content-addressed, replayable receipt.
- Better paraphrase recall on the measured 3B path. 7B is explicitly out of scope for this build; a larger model is not assumed to improve the product score.
- The permanent **rules-only** endpoint is now live on Cloud Run (scale-to-zero, `min-instances 0`); the remaining hosted step is the heavier 3B CPU image (`deploy/cloudrun/Dockerfile`, ~2 GB GGUF, 8 GiB, 1–3 min cold start) behind the same scale-to-zero pattern, with a measured cold-start budget on free CPU.

## 13. Built with

Python, `llama.cpp`, Qwen2.5-3B-Instruct-GGUF, HTML, CSS, JavaScript, SHA-256 content addressing, Edge/Playwright for browser tests.

## 14. Try it

- Repository: `https://github.com/guyuezheng33-ai/claim-autopsy`
- Public page (GitHub Pages, static judge track): `https://guyuezheng33-ai.github.io/claim-autopsy/web/index.html?judge=1` — labelled offline replay / in-browser deterministic kernel; the note at the top of the page says so and gives the local command.
- **Live hosted demo (Cloud Run, rules-only):** `https://claim-autopsy-503152003830.asia-southeast1.run.app/` — full UI plus the same deterministic API over the public internet (`/api/health` 48/48, `model_live:false`; no hosted 3B model). This is the Devpost Demo URL.
- Deployment: `.github/workflows/pages.yml` is a zero-build GitHub Actions workflow that publishes the repository root (entry `web/index.html`) to GitHub Pages on push to `main`; the Pages build remains the labelled offline replay. The permanent Cloud Run service is deployed separately from the repository-root `Dockerfile` (`gcloud run deploy claim-autopsy --source . --region asia-southeast1 --allow-unauthenticated --port 8080 --memory 512Mi --cpu 1 --concurrency 40 --min-instances 0 --max-instances 3`), a rules-only image with no model weights.
- Five-step judge mode: `https://guyuezheng33-ai.github.io/claim-autopsy/web/index.html?judge=1`
- Shorter proof-only link: `https://guyuezheng33-ai.github.io/claim-autopsy/web/index.html?demo=struck`
- Public visual walkthrough: `https://guyuezheng33-ai.github.io/claim-autopsy/web/demo.html` — embeds the 105.5s 1080p captioned HD MP4 (cards plus real product screenshots) and the five steps.
- Video file: [`evidence/demo_60s.mp4`](evidence/demo_60s.mp4) — 105.5s (1:45), 1920×1080, 30 fps, burned-in captions with a synthesized English TTS narration (not a human voiceover). The cut runs ten large-text explanation cards (hook, trap, character-by-character, real mistake, accepted quote, four sources, not-in-source, receipt, honesty, try-it) followed by four real-product evidence shots — the live Cloud Run corpus result, the recorded judge-path trap, a recorded 1.5B model mistake, and the four-source conflict with its hashable receipt — then the honesty and try-it close. LIVE (live hosted app) and RECORDED (labelled judge-path / model runs) badges stay separate; the closing CTA shows the live demo, repository, 48/48 gates, 33/33 fixtures and 19 unit tests.
- **Devpost "Video" field — YouTube uploaded 2026-12-10 (the owner pastes the URL into the Devpost field at submission).** The 105.5s HD cut is on YouTube as **Unlisted** (not Private): `https://www.youtube.com/watch?v=5gPsrlhwK4s` (short link `https://youtu.be/5gPsrlhwK4s`), title `Claim Autopsy citation court — AI argues, evidence decides (1:45)`, with the prepared description, 14 auto-detected chapters and tags; the AI-disclosure wording is the one in section 17. The URL opens in a signed-out window (verified 2026-12-10: Unlisted, 14 chapters, 1080p). The owner pastes this same URL into the Devpost Video field; the MP4 embedded in `web/demo.html` is the in-repo copy and is not what Devpost embeds.
- Recorded temporary-tunnel receipt (snapshot, not a live permanent URL): [`evidence/hosted_live.json`](evidence/hosted_live.json) — 204 CORS preflight, 18.9s trial, run `8b65d66160855ed5`, model `qwen2.5-3b-instruct-q4_k_m.gguf`.
- The hard-coded temporary-tunnel host was removed from the page default and this tool on 2026-12-09: that quick-tunnel domain died after the 2026-11-22 snapshot above, so the shipped Pages page defaults to the offline kernel with no dead request; the online path stays available through `?api=` or the live Cloud Run endpoint above. `python tools/check_hosted_live.py --base https://<model-live-service>.run.app --write` (or `CLAIM_HOSTED_API`) is reserved for a future **model-live 3B** deployment: it requires `model_live:true` and the named 3B model, so it intentionally does not pass against the current rules-only Cloud Run service — verify that one with `/api/health` plus `/api/analyze` instead.

The hosted page does not hide the free-form form. The judge-mode link hides it for a stable five-step rail: trap, real model mistake, accepted quote, four-source conflict, receipt. In judge mode the top-right link becomes **Test your own claim** and returns to the free-form form. The page labels the fixture, the recorded 1.5B run and the recorded 3B snapshot separately.

The video URL and a deployed endpoint URL are the only fields that require the author's accounts. No URL is fabricated.

### Screenshots

Cover image for the Devpost thumbnail: [`00-devpost-cover.jpg`](evidence/screenshots/00-devpost-cover.jpg) — designed cover art (AI-generated design asset, not a product screenshot; contains no evidence claims).

Seven 1440×900 product screenshots are committed under `evidence/screenshots/`:

- [`01-judge-path.png`](evidence/screenshots/01-judge-path.png) — the 5-step rail plus the struck quotation
- [`02-real-model-mistake.png`](evidence/screenshots/02-real-model-mistake.png) — recorded 1.5B `side_mismatch`
- [`03-accepted-quote.png`](evidence/screenshots/03-accepted-quote.png) — accepted quote `chars 0-108` and source highlight
- [`04-four-source-conflict.png`](evidence/screenshots/04-four-source-conflict.png) — 4-source conflict, no winner
- [`05-receipt.png`](evidence/screenshots/05-receipt.png) — receipt actions and run id
- [`06-supported.png`](evidence/screenshots/06-supported.png) — supported verdict
- [`07-not-in-source.png`](evidence/screenshots/07-not-in-source.png) — `not_in_source` with nearest sentence

Local:

```bash
python tools/get_model.py
python serve.py
# http://127.0.0.1:8765
```

No API key is required for the local path. `python tools/get_model.py` downloads the 1.96 GiB (2.10 GB)
model once; without it `python serve.py` runs rules-only and the page says so. If the judge
prefers not to run Python, the GitHub Pages page shows the labelled rail and recorded fixtures; the
permanent rules-only Cloud Run endpoint is live at `https://claim-autopsy-503152003830.asia-southeast1.run.app/` (no hosted 3B model), and the note at the top of the Pages page says so.
A `file://` copy stays in labelled recorded mode. `?judge=1` is the five-step rail.

Numbers used in the Devpost form:

| Field | Value |
|---|---:|
| Evidence cards | 112 |
| Authoritative sources | 41 |
| Corpus audit | 93/93 (41 refuted · 37 supported · 15 undetermined; 0 false refusals, 0 illegal citations) |
| Held-out probes | 39 |
| Deep-recall lift | +0.9286 (single-run snapshot, not an average) |
| Acceptance gates | 48/48 |
| Court fixtures | 33/33 |
| Dossier fixtures | 4/4 |
| Batch fixtures | 6/6 |
| Run receipt | 68 artefacts |
| Final manifest | 0 problems; 199 files |

The GitHub Pages free-form page keeps the hosted-client code path but ships with an empty default
base, so it runs the deterministic kernel in the browser and shows recorded/offline mode; the
separate Cloud Run service at `https://claim-autopsy-503152003830.asia-southeast1.run.app/` serves
the same deterministic API and full UI live (rules-only, `model_live:false`). The five-step rail is
a labelled recording. Do not describe the five-step rail as a live model call, and do not describe
the rules-only Cloud Run service as a hosted 3B model.

## 15. Team

One person: **HUCHAOZHENG** (GitHub `guyuezheng33-ai`) — product and architecture, court kernel and judge, local model integration, frontend, fixtures and acceptance tests. External reviewer sessions and the video are submission materials, not product claims.

## 16. Pre-existing vs work done during the event

Event window: 2026-11-05 to 2026-12-10 (Eastern Time). No other team's project or code was copied.

| Layer | Pre-existing (not ours, used under its licence) | Built during the event |
|---|---|---|
| Model and inference | Qwen2.5-3B/1.5B-Instruct GGUF weights (Apache-2.0), `llama.cpp` `llama-server` (MIT) | The advocate protocol in `core/llm.py` (strict JSON, one call per side, forced anchor completion, orientation repair), the local server lifecycle, the `-ngl 0` CPU pinning |
| Judgment | — | The deterministic judge and strike codes (`core/court.py`), the anchor bridge and its grounding checks, multi-source triage (`core/court_batch.py`), the handoff pack (`core/dossier.py`) |
| Data | Five public benchmark datasets (FEVER, HealthVer, AVeriTeC, PUBHEALTH, VitaminC); the public pages of the 41 cited sources; a MiniLM sentence-embedding model used once in the offline card-to-paragraph resolution | The 112 evidence cards, all fixtures (33 court, 6 batch, 4 dossier, 12 citation, 93 golden, 39 held-out probes, 8 uplift cases), the frozen samples, the label-conflict review |
| Verification | Python standard library, Node.js, Playwright with Edge (optional, for the browser checks) | The 48 acceptance gates, the SHA-256 run receipt and manifest, the browser checks, the session recorder, and the legacy corpus checker v1–v3 (gates A1–A15, first 54–66 cards; author-confirmed event-window, see the dated record below) |
| Interface | — | `web/` (dossier view, citation court, judge path, offline note), `serve.py` |

The dated record: the design log in `ARCHITECTURE.md` starts 2026-11-19 and the git history starts 2026-11-21. Versions v1–v3 of the legacy corpus checker (gates A1–A15, the first 54–66 cards) predate that log and carry no in-repository date; the author confirms they were written inside the event window (on or after 2026-11-05 and before the 2026-11-19 design log), so they are event-window work rather than pre-existing.

## 17. AI assistance disclosure

- **AI inside the product:** Qwen2.5-3B-Instruct (local GGUF via `llama.cpp`) proposes prosecution and defence arguments in the citation court and a bounded grounded bridge in the handoff pack; it never writes a verdict.
- **AI used to build the product:** AI coding assistants were used for code, refactoring, test scaffolding and documentation drafts. Before 2026-12-05 the author used the **Kiro IDE agent** and **WorkBuddy**; the 2026-12-05 consistency audit was also carried out with the Kiro IDE agent.
- **Pre-submission wrap-up (2026-12-08; final consistency pass 2026-12-09):** a Doubao coding assistant helped with final packaging — the zero-build GitHub Pages workflow, documentation consistency fixes, the SHA-256 receipt/manifest re-mint, a clean-machine reproduction that found and fixed a cross-platform browser-launch failure in `tools/browser_check.py` (gate A38 now skips honestly as `browser_launch_failed` instead of reporting false mismatches), and draft upload/review/submission materials. Every claim was re-verified by local commands on the author's machine and on a clean Linux/Python 3.12/Node 22 clone (48/48 acceptance gates, 19 unit tests, 33/33 court fixtures, 0 manifest problems). Under the author's explicit authorization the assistant ran local `git commit`/`git push` to the author's own public repository. On 2026-12-10, after the author personally completed the Google account sign-in and linked the project to the author's own billing account, the assistant ran the `gcloud` commands that created the `claim-autopsy-2026` project, enabled the APIs and deployed the **rules-only** Cloud Run service (`https://claim-autopsy-503152003830.asia-southeast1.run.app/`); the Google account login and billing relationship are the author's own account-bound actions, and the assistant did not upload the video, submit the Devpost form, send mail, or record an external reviewer session. The 3B model endpoint was not deployed. The product design, judge, kernel, fixtures and data remain the author's work described in section 15.
- **AI-generated assets:** the Devpost cover image (`evidence/screenshots/00-devpost-cover.jpg`) is an AI-generated design asset and is labelled as such; it is not a product screenshot.
- **AI-generated audio (added 2026-12-09; updated 2026-12-10 for the 105.5s HD cut):** the demo video (`evidence/demo_60s.mp4`) combines large-text summary cards with real screenshots of the live hosted Cloud Run app and labelled recorded judge-path / model runs, assembled and cut with automated tooling; its English narration is synthesized text-to-speech (a Microsoft neural voice via the open-source `edge-tts` tool), not a human voiceover. The on-screen AI advocate is a local Qwen model on recorded runs; the verdict is issued by the deterministic Python judge, never by the model. Every evidence number, quotation, run id, source hash and verdict shown comes from a real run or the deterministic judge; the narration only describes them.
- **Not generated by a model:** no evidence number, quotation, benchmark label or fixture expectation. Every behavioural claim in this submission is backed by a local command, a fixture, a browser run or a SHA-256 receipt.

## 18. Submission checklist

- [x] Idea, users, problem and main features (sections 2–4)
- [x] The AI shown: model, role, representative input and output (sections 5–6)
- [x] Public repository and license visible; public page opens without permission (offline replay, stated on the page)
- [x] Explicit "run locally" instruction (top of this file, README, and the note on the page)
- [x] Hosted demo URL: `https://claim-autopsy-503152003830.asia-southeast1.run.app/` — permanent **rules-only** Cloud Run service (verified `/api/health` 48/48 + `/api/analyze` on 2026-12-10; no hosted 3B model); the static offline replay at `/web/index.html?judge=1` remains the judge rail. The 3B model endpoint is still not deployed.
- [x] Captioned HD walkthrough: `evidence/demo_60s.mp4` (105.5 s / 1:45, 1080p; cards plus real product screenshots), embedded in `web/demo.html` and published on YouTube Unlisted
- [x] Video on YouTube (Unlisted): `https://www.youtube.com/watch?v=5gPsrlhwK4s` (uploaded 2026-12-10; 14 chapters; URL backfilled in section 14)
- [x] Devpost project submitted 2026-12-10 (SGT, ahead of the 2026-12-11 12:45 SGT hard deadline): public page `https://devpost.com/software/claim-autopsy-verify-report-claims-against-their-sources`. The YouTube URL `https://www.youtube.com/watch?v=5gPsrlhwK4s` is embedded in the Devpost Video field; a signed-out check of the public page confirms the YouTube embed, the AI cover thumbnail, the four gallery screenshots, the Cloud Run + GitHub Try-it-out buttons, the eight built-with tags, the solo author `chaozhen001`, and English-only rendered content (0 CJK characters).
- [x] Screenshots: judge path, struck, real model mistake, supported, not-in-source, conflict, receipt
- [x] Stack, models, datasets, open-source components and AI assistance; pre-existing vs event work (sections 13, 16, 17)
- [x] At least one failure case and how the main feature was tested (top of this file, section 8)
- [x] Team and roles (section 15)
- [x] External reviewer sessions: 2 recorded (gate A40 `2 by an external operator`, outcomes `{'used': 2}`, both `would_pay=no`; `EXTERNAL_REVIEW.md`, `evidence/sessions/`)
- [x] Devpost team fields (one member: HUCHAOZHENG / `chaozhen001`, solo) and student eligibility (NTU master's student) — owner completed and submitted the form on 2026-12-10; the public page JSON-LD author list contains only `chaozhen001`.
- [x] No API keys, private data or reviewer-only links
