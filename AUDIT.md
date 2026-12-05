# AUDIT — claim-autopsy, 2026-12-05

Facts only: what was run, its exit code, what it printed, and what changed. Fixes and their
priority are in `FIX-PLAN.md`; steps that need a person are in `OWNER-TODO.md`. Raw logs of
every run below were kept outside the repository (`../_audit_logs/`), so they do not enter the
manifest.

## 0. Environment

| Item | Value |
|---|---|
| OS / console | Windows, PowerShell; console code page gb2312 (GBK) |
| Python | 3.13.14 (`C:\Users\Admin\.workbuddy\binaries\python\envs\default`); `python` on PATH is the Microsoft Store stub and does not run |
| Node.js | v22.22.0 |
| Browser for A38 | Microsoft Edge 158 via Playwright (Playwright was installed into that Python during this audit; it was missing at the start) |
| Receipt minted before this audit | Python 3.13.18, Node v22.23.2 (A37 notes `interpreter_patch`, not a failure) |
| Repository | `claim-autopsy/`, branch `main`; nothing pushed during this audit |

## 1. Working-tree convergence

### 1.1 Starting state

- `git status`: **133** entries (the brief said 131): 125 staged deletions (`D `) and 8 unstaged
  modifications (` M`). `main` was 2 commits ahead of `origin/main` (`e3f2bc9`, `907cc38`).
- The 8 modified files were one coherent edit: `README.md`, `SUBMISSION.md`, `JUDGE_PATH.md`,
  `USER_TODO.md` and `ARCHITECTURE.md` stopped calling the undeployed hosted endpoint "live" and
  described the deleted files as cleaned up; `FINAL_MANIFEST.md`, `evidence/run_receipt.json` and
  `evidence/acceptance_final.json` were re-minted for that state (receipt `d87b68ed…`, manifest
  "182 files").

### 1.2 Decision per file

Rule: a deleted file is restored if a deliverable still cites it as present evidence or quotes
a number that only it records; otherwise the deletion is committed.

| Group | Files | Cited by | Decision |
|---|---:|---|---|
| `evidence/history/**` (old acceptance runs, v5/v6 screenshots, README) | 104 | nothing outside history | deletion committed |
| `evidence/acceptance_--help.json`, `acceptance_final2.json`, `acceptance_probe1.json` | 3 | nothing | deletion committed |
| `data/_claims_backup.json`, `evidence/_cards_evidence_backup.jsonl` | 2 | nothing | deletion committed |
| `evidence/corpus_v10_expansion.json` | 1 | nothing | deletion committed |
| `data/external/samples2/*` (sealed second hold-out slice, 434 claims) | 7 | `evidence/DATA_STATUS.md` ("still sealed"), `ARCHITECTURE.md` v22 | **restored** |
| `data/external/synthetic/*` | 4 | `data/external/README.md`, `evidence/DATA_STATUS.md` §7 | **restored** |
| `evidence/withdrawn_demo.json` | 1 | `DATA_PLAN.md` row 3, `evidence/DATA_STATUS.md` row 6 ("pass") | **restored** |
| `evidence/oracle_eval.json` | 1 | `ARCHITECTURE.md` quotes its 0.224–0.594 range | **restored** |
| `evidence/external_eval_v2.json`, `external_eval_v3.json` | 2 | `evidence/DATA_STATUS.md` §5 table columns v2/v3 | **restored** |
| 8 modified docs and evidence files | 8 | — | kept; two `ARCHITECTURE.md` sentences that called the restored files removed were reverted |

Result: commit `fb5359c` (110 deletions, 15 files kept, docs kept). `git status` empty.

### 1.3 Re-minting

Fixed order used for every commit: `python tools/make_receipt.py final --bootstrap` →
`python tools/make_receipt.py final` → `python -m core.audit final` →
`python tools/check_manifest.py --write` → `python tools/check_manifest.py`.

Finding: when the receipt is already current, step 1 runs a green audit and writes a bootstrap
receipt with exit code 0, which A37 rejects (`bootstrap_receipt_claims_green_run`); step 2 then
stops with "re-run with --bootstrap". The order only worked because each commit here changed a
receipt-bound file first. Since `0e243e8`, `--bootstrap` on a green run writes an ordinary receipt.

## 2. Health check (read-only commands)

### 2.1 At session start (tree as found, before any change)

| Command | Exit | Result |
|---|---:|---|
| `python -m core.audit final` (default GBK console) | 1 | **33/48**, all_pass=False. 15 failures, all page-parity gates: A20, A21, A24, A25, A27, A28, A29, A30, A31, A32, A33, A34, A36, A42, A44. Cause in the log: `UnicodeDecodeError: 'gbk' codec can't decode …` in the thread reading `node tools/js_ui_verify.js` output, so every gate that compares the page with the kernel read an empty result (for example A20 "browser lists 0/112 cards"). |
| same, with `PYTHONUTF8=1` | 0 | 48/48, but A38 read "no browser available (playwright_not_installed), so the rendered page was not exercised in this run" — a skip counted as PASS |
| same, with `PYTHONUTF8=1` and Playwright installed | 0 | 48/48; A38 "the built page ran in edge … 0 JS exceptions; 0 external requests" |
| `python tools/check_manifest.py` | 1 | 1 problem: `drift:evidence/acceptance_final.json` — caused by the audit runs above rewriting that file, not by the tree as found |
| `python tools/verify_sessions.py` | 0 | "6 session(s), 0 by an external operator; reviewer outcomes: none recorded"; 5 `historical:kernel_changed ok`, 1 `replay_match ok` |
| `python tools/run_external_session.py --rehearse` | 0 | "rehearsal: no file written" |
| `python -m pytest` | 0 | 17 passed |

Failure lines, verbatim (GBK console, session start):

```
[FAIL] A20_coverage_transparency        browser lists 0/112 cards, 0 replay chips, 0 refusal renders; 2 violations; tampered counterexample rejected=True
[FAIL] A21_unreadable_input_gate        3 unreadable inputs refused with a full notice (kind/title/body/action), 0 verdicts leaked; front-end renders the same notice; English control still decides; 1 violations; tampered counterexample rejected=True
[FAIL] A24_precision_traps              7 traps (contradiction / kept object list / reversed causation / adjacent product / adjacent outcome / quantifier / anti-refuse control); front-end parity on all 7; 1 violations
[FAIL] A25_population_scope             5 scope probes (5 narrowed claims refused, 3 matched-population controls decided); front-end parity on all 8; 1 violations
[FAIL] A27_citation_receipts            3 probes: every citation names shared vocabulary; rendered 'Matched on' in the page; front-end parity; 2 violations
[FAIL] A28_refusal_diagnosis            5 probes: closest card named with the guard that stopped it (4 with a near-miss, 1 with none); front-end parity; 2 violations
[FAIL] A29_dose_and_efficacy_scope      6 probes (2 dose mismatches and 1 relation mismatch refused, 3 controls decided); front-end parity; 1 violations
[FAIL] A30_cross_atom_consistency       5 submissions: 3 contradictions labelled with their basis, 2 controls left unlabelled; front-end parity; 1 violations
[FAIL] A31_stance_and_separator_parity  4 probes: a thousands separator stays in the number, an object word does not create a relation match, a prohibition is not a negation, and a control still decides; front-end parity; 1 violations
[FAIL] A32_guard_benchmark              39 held-out probes (disjoint from the golden set), 7 controls that still decide; every verdict, atom count, cited card and near-miss reason matches; front-end parity; 1 violations
[FAIL] A33_chain_reasoning              5 probes: a two-step chain is derived and labelled, an agreeing third atom is not called a conflict, a pair with no shared link produces no chain, and the three-atom conflict is flagged; front-end parity; 1 violations
[FAIL] A34_snapshot_verification        97/112 cards carry an archived paragraph: 97 verified, 13 unresolved, 1 page_changed, 1 source_changed; excerpts located at their offsets, hashes recomputed; citation, paragraph and badge parity; 1 violations
[FAIL] A36_endpoint_compatibility       risk/cure classified and kept apart, risk/prevention kept together, harm/harm still decided; susceptibility claim refused with a stated endpoint, cure claim still refuted by E021, research-report sentence gated as not-a-claim; 0 browser cases match the engine; 1 violations
[FAIL] A42_batch_and_refusal_plan       0 texts compared between the page and the kernel (verdict, scope, plan); a 0-row batch matches the single-claim path row by row and its counts sum; a refusal carries a search plan and a decided claim does not; a tampered batch is rejected; 3 violations
[FAIL] A44_citation_audit               12 citation fixtures, every atom receives supported/refuted/not_in_source, the totals sum to the atom count, the source hash is stable, an empty source is rejected, the page and the API agree with the kernel, and a tampered finding is rejected; 2 violations
```

### 2.2 Final state (default GBK console, no `PYTHONUTF8`)

| Command | Exit | Result |
|---|---:|---|
| `python -m core.audit final` | 0 | **48/48 all_pass=True**; A38 ran in Edge |
| `python tools/check_manifest.py` | 0 | 0 problems, 203 files (see §5) |
| `python tools/verify_sessions.py` | 0 | 6 sessions, **0 by an external operator** |
| `python tools/run_external_session.py --rehearse` | 0 | no file written |
| `python -m pytest -q` | 0 | 17 passed |
| `python -m core.court --fixtures` | 0 | `"passed": 33, "total": 33` |
| `python tools/run_ai_uplift.py --out <tmp>` (no model) | 0 | `"cases": 8, "rule_loss": 8, "reference_pass": 8, "model_live": false` |
| `python tools/check_offline_page.py` | 0 | 13/13 checks; a refused endpoint reaches `HOSTED API OFFLINE` in 1.8 s |
| `python tools/normalize_eol.py --check` | 0 | 0 files need normalising |

### 2.3 Fresh clone (the check a judge can repeat)

| Clone of | Console | `check_manifest` | `core.audit final` | Other |
|---|---|---|---|---|
| `fb5359c` (converged, before fixes) | UTF-8 | exit 1, **18 problems** (drift on 18 LF-saved files) | exit 1, **47/48**: A37 "12 violations" (`artefact_changed`) | — |
| `0e243e8` (after fixes) | GBK | exit 0, 0 problems | exit 0, **48/48** | unittest 17 OK, court 33/33, offline check pass, uplift `rule_loss: 8`, `git status` clean after the audit |

Cause of the first row: `.gitattributes` checks text out as CRLF, but 21 tracked files had been
saved with LF; the receipt and manifest hashed the LF bytes. Fixed by `tools/normalize_eol.py`
plus `*.sh text eol=lf` (a CRLF `start.sh` would also have broken the Cloud Run container).

## 3. Number reconciliation (SUBMISSION.md and USER_TODO.md against measured files)

Status: **match** = equals the measured file; **stale** = was wrong and the copy was changed;
**unverifiable** = no committed file records it. No evidence file was edited to match copy.

| Number in copy | Where | Measured in | Measured value | Status |
|---|---|---|---|---|
| 112 evidence cards / 41 sources | SUB §7, §8 table, §14; UT | `data/claims.json`; A10 | 112 / 41 | match |
| 1,812 archived paragraphs | SUB §8 | `evidence/paragraphs.jsonl` rows | 1,812 | match |
| 93/93 (41 refuted · 37 supported · 15 undetermined), 0 false refusals, 0 illegal citations | SUB, UT | A11 | 93/93, {41, 37, 15}, 0, 0 | match |
| 93 golden cases (10 negation), 12 paraphrase pairs | SUB §8 | `data/golden_set.json` meta; A12 | 93, `negation_cases: 10`, 12 | match |
| 39 held-out probes, 7 controls | SUB, UT | `data/guard_set.json`; A32 | 39, 7 | match |
| +0.9286 deep-recall lift | SUB §14, UT | `evidence/ai_lift.json` `delta.deep_recall` | 0.9286 (14/14 − 1/14) | match (single run) |
| 48/48 gates | SUB, UT | `python -m core.audit final` | 48/48 (GBK console only after the `0e243e8` fix; A38 needs Playwright to be a real check) | match, with the two conditions stated |
| 33/33 court fixtures (12 + 13 + 5 + 3) | SUB, UT | `python -m core.court --fixtures`; `data/court_cases.json` | 33/33; 12, 13, 5, 3 | match |
| 6/6 batch fixtures | SUB, UT | A47; `data/court_batch_cases.json` | 6 | match |
| 4/4 dossier fixtures | SUB, UT | `data/dossier_cases.json`; `tests/test_dossier.py` | 4 | match |
| 12 citation fixtures | SUB §7 | `data/citation_cases.json`; A44 | 12 | match |
| 6 recorded live cases, verdict 6/6 | SUB §6 | `evidence/court_live.json` `summary_by_model` | 6, live_accuracy 1.0 (both models) | match |
| "2 accepted and 2 struck arguments" | SUB §6 | same | 1.5B: 2 accepted / **3** struck; 3B: 2 / 7 | **stale** → now "2 / 3 (1.5B), 2 / 7 (3B)" |
| 8/8 uplift: rule_loss 8, model_uplift 8, anchor_causal 8, without anchors 8 | SUB §5, §10 | `evidence/ai_uplift.json` `summary` | 8, 8, 8, 8, `model_live: true` | match |
| 17 unit tests | SUB §7 | `python -m pytest` | 17 passed | match |
| 840 dev claims; 11 decided, 10 correct, 1 wrong; 0.909 | SUB §7–8 | `evidence/external_eval_v4.json` (sum of 5 datasets) | 840, 11, 10, 1, 0.909 | match |
| Per-dataset table (Averitec 149/3/3/0/1.000/0.980 … VitaminC 131/0) | SUB §7 | same | identical (refusal 0.9799 → 0.980, 0.9626 → 0.963) | match |
| healthver-674: 8 Supports / 3 Refutes / 1 Neutral, 12 rows | SUB §7 | `data/error_review.json` `label_evidence` | 8 / 3 / 1, 12 | match |
| 10 of 360 hold-back decided, 5 wrong (new copy) | SUB top, §8 | `evidence/external_eval_holdback.json` | 360; averitec 1 decided (1.0), healthver 9 decided (0.4444) → 10 decided, 5 correct | match |
| 69 artefacts in the receipt | SUB, UT | `evidence/run_receipt.json` | 69 | match |
| Final manifest files | SUB §14, UT | `python tools/check_manifest.py --write` | was "200" at `d57db6b`, "182" in the uncommitted edit; now 203 | **stale** → updated each commit (197 → 200 → 203) |
| 57.4 s video, 1280×720 | SUB §14, UT | `evidence/demo_60s.mp4` `mvhd`/`tkhd` boxes | 57.44 s, 1280×720 | match |
| 18.9 s hosted trial, 204 preflight, run `8b65d66160855ed5` | SUB, UT | `evidence/hosted_live.json` | 18.859 s, 204, same run id | match (a dead temporary tunnel; labelled as a snapshot) |
| 20–35 s per 3B docket | SUB §8 (×2), README, UT | no committed file; nearest: `evidence/ai_uplift.json` `latency_ms` 15,814–25,428; `court_live.json` 3B slower call 1,161–16,695 ms | — | **unverifiable** → copy now quotes 15.8–25.4 s and 1.2–16.7 s |
| 8–12 s for the 1.5B profile | SUB §8, README | `court_live.json` 1.5B slower call 567–6,254 ms | — | **unverifiable** → copy now quotes 0.6–6.3 s |
| Median 17.5 ms per offline docket, 53.5 ms cold | SUB §8 table | no committed file | — | **unverifiable** → row removed |
| 2.0 GB model | SUB, README | local file `qwen2.5-3b-instruct-q4_k_m.gguf` | 2.10 GB = 1.96 GiB | match if read as GiB (P2-2) |
| Seven 1440×900 screenshots | SUB §14 | PNG headers `01-…` to `07-…` | 7 × 1440×900 | match |
| 3 args per side, 8 atoms, 240 s timeout | SUB §5 | `core/court.py` `MAX_ARGS_PER_SIDE = 3`, `MAX_ATOMS = 8`; `core/llm.py` `TIMEOUT` 240 | same | match |
| 20,000-character source cap, 8 sources, ninth refused | SUB §4, §8 | `serve.py` `MAX_SOURCE = 20000`, `MAX_BATCH_SOURCES = 8`; A47 | same | match |
| ten endpoints; port 8099; 8765 | SUB §7 | A43 "10 endpoints"; `core/llm.py` `LOCAL_PORT` | 10, 8099, 8765 | match |
| CI on Python 3.11 and 3.13 | SUB §7 | `.github/workflows/tests.yml` | 3.11, 3.13 | match |
| 6 sessions, 0 external | UT Step 5 | A40; `verify_sessions.py` | 6, 0 | match |
| Independent judge 16/20 Testing; 77/100; internal 96/100 | UT Step 5 | `COMPETITION_SCORECARD_CN.md` (a document, not a run) | 16/20, 77, 96 | unverifiable against a run; quoted from that file |
| 390 px mobile assertion | UT | `tools/browser_check.py` viewport 390×844 | 390 | match |
| git 2.56.0 | UT 1.2 | `git --version` | 2.56.0.windows.4 | match |
| HF 402 / $9 per month, 512 MB–1 GB free tiers, 32 GiB Cloud Run | UT 2.5 | external vendor pages | — | unverifiable here (not product numbers) |
| 30–40 min, 10–15 min, 12–15 min, 30–60 s cold start | UT | — | — | estimates, not measurements |
| Deadline 2026-12-10, submit by 2026-12-09 | UT Step 7 | event brief: "Build and submit: November 5–December 10, 2026" | same | match |

### 3.1 A37 "green at 47/47" versus 48/48

Live number, not a leftover. `tools/make_receipt.py` counts every gate except A37 in
`gates.passed/total` (A37 is the gate that checks the receipt, so it cannot be inside it) and
stores the whole run separately as `run_passed/run_total` = 48/48. The text was ambiguous. Fix in
`core/audit.py` (wording only, no assertion changed); A37 now reads:
"… is green on 47/47 attested gates (A37 checks the receipt, so it is not counted in it; the
receipted run was 48/48) …".

## 4. Scoring against the four official dimensions (estimate, 0–10 each)

This is my reading of the submitted material on 2026-12-05 after the fixes above. It is not a
prediction of the judges' scores.

### 4.1 AI Integration & Technical Execution (30%) — 7/10

- **Why:** a real local model (Qwen2.5-3B, CPU) with a narrow role — it proposes quoted arguments
  and anchors, never a verdict — behind a deterministic judge with named strike codes. The
  contribution is measured with a causal control: on 8 fixed cases rules lose 8/8, the recorded
  live 3B run wins 8/8 through grounded anchors, and removing the anchors loses all 8 again.
  48 gates, SHA-256 receipts, and now a fresh clone that reproduces 48/48.
- **The judge's question:** "Where does the model change an outcome for a user, on the page I
  can open?"
- **Not answerable yet:** the first-screen product, the handoff pack, never calls the model
  (`/api/dossier` uses `live=False`); the public page cannot run the model at all; the uplift
  evidence is 8 hand-picked cases; in the recorded court runs the 3B model had 2 arguments
  accepted and 7 struck. The split between the author's work and AI coding assistance is not
  documented beyond §17.

### 4.2 Originality & Problem Framing (25%) — 7/10

- **Why:** "the model argues, the evidence decides" with a struck-argument ledger is a clear and
  uncommon framing; refusals and cross-source disagreements are first-class outputs, not errors.
- **The judge's question:** "Is this a report-handoff tool or a citation court, and who is the
  one user?"
- **Resolved:** product name unified to **Claim Autopsy** (Claim Lineage retired). Still open: the page leads with
  the rules-only handoff pack while the original idea lives behind a "legacy" toggle; the
  inherited-report user is asserted, not observed.

### 4.3 Usefulness & UX (25%) — 6/10 once pushed (4/10 for the page currently on Pages)

- **3-second test, before:** not met. The page on Pages today (fetched 2026-12-05) says "Hosted
  live demo · click Open the trial" and "This page calls a hosted Qwen2.5-3B Space for any claim
  you paste"; the local version showed a green `HOSTED · CONNECTING` badge for about a minute and
  then "Could not reach the hosted 3B service. Check the network" — that reads as a fault on
  the reviewer's side. "Build dossier" on edited text silently showed the recorded example pack.
- **3-second test, after (`0e243e8`, not pushed):** met. The first line of the page is
  "Offline replay, not a fault. No AI endpoint is reachable from this page." with the one-line
  local command; the court reaches `HOSTED API OFFLINE` in 1.8 s with the same explanation;
  edited dossier text is labelled "YOUR TEXT WAS NOT RUN". Verified by
  `python tools/check_offline_page.py` (13/13) and its screenshots.
- **The judge's question:** "Can I try it on my own report without installing anything?"
- **Not answerable yet:** only the rules-only in-browser citation mode runs on your own text;
  live AI needs a clone, a 2 GB model and llama.cpp; 0 outside users.

### 4.4 Testing & Communication (20%) — 7/10

- **Why:** fixtures, gates and receipts are unusually thorough, failure cases are real
  (fabricated quote, Vulkan garbage, synonym losses, weak out-of-sample decisions), and the
  status, three re-runnable commands and a failure case are now the first block of README
  (lines 11–21, previously the failure section started at line 236 of 269) and of SUBMISSION.
- **The judge's question:** "Who other than you has used it, and what did they do?"
- **Not answerable yet:** A40 records 0 external sessions, and that cannot be fixed without
  real people. What can be checked without trust is now three commands that pass on a fresh
  clone in a non-UTF-8 console, plus `python tools/run_ai_uplift.py --out <file>` reproducing the
  failure case. The video is on no platform. A38 passes as a skip when Playwright is missing.

### 4.5 Weighted

0.30 × 7 + 0.25 × 7 + 0.25 × 6 + 0.20 × 7 = **6.75 / 10** after the push; about 6.25 for the page
as it is on Pages today. The largest remaining levers are the hosted endpoint (UX, AI), the
handoff pack using the model or the page leading with the court (AI, ORIG), and 2–3 real
external sessions (TEST).

## 5. Three-piece consistency (final commit)

| Check | Command | Result |
|---|---|---|
| Acceptance | `python -m core.audit final` | Result 48/48 all_pass=True (exit 0) |
| Receipt | `evidence/run_receipt.json` | id `e2014a29f591e38c1b7d9266f3e247e3`, 69 artefacts, exit 0, bootstrap false, 47/47 attested, run 48/48 |
| Manifest | `python tools/check_manifest.py` | 0 problems, 203 files (exit 0) |
| Tree | `git status --porcelain` | empty after the final commit |
| Line endings | `python tools/normalize_eol.py --check` | 0 files |

Commits made in this audit, none pushed: `fb5359c` (convergence), `0e243e8` (fixes), and the
commit that adds `AUDIT.md`, `FIX-PLAN.md` and `OWNER-TODO.md`.
