# FIX-PLAN — claim-autopsy, 2026-12-05

Deadline: 2026-12-10 Eastern Time (2026-12-11 13:00 Singapore time). Five days are left.
Order is by what a reviewer hits first and what blocks everything else. "Done" means the change
is committed locally (commits `fb5359c`, `0e243e8` and the commit that adds this file) and its
acceptance command passes; nothing is pushed. Facts behind every item are in `AUDIT.md`.

Dimension keys: **AI** = AI Integration & Technical Execution (30%), **ORIG** = Originality &
Problem Framing (25%), **UX** = Usefulness & UX (25%), **TEST** = Testing & Communication (20%).

## P0 — blocks a fair review

| # | Problem | Evidence | Fix | Acceptance command / file | Dim | Status |
|---|---|---|---|---|---|---|
| P0-1 | Working tree had 133 uncommitted entries (110 staged deletions, 15 more staged deletions of still-cited evidence, 8 edited docs) and the receipt/manifest did not describe a commit | `AUDIT.md` §1 | Committed the 110 superseded files as deleted, restored the 15 still-cited files, kept the honest doc edits, re-minted in the fixed order | `git status --porcelain` (empty) · `python tools/check_manifest.py` (0 problems) · `python -m core.audit final` (48/48) | TEST | Done (`fb5359c`) |
| P0-2 | A fresh clone failed: 21 tracked files were saved with LF while `.gitattributes` checks them out as CRLF, so the clone failed A37 (12 artefacts) and the manifest (18 rows) | `AUDIT.md` §2.3, clone of `fb5359c`: 47/48, 18 problems | `tools/normalize_eol.py` rewrites working-tree files to checkout line endings; `*.sh text eol=lf` keeps container entrypoints runnable | `git clone <repo> clone-check && cd clone-check && python tools/check_manifest.py && python -m core.audit final`; before re-minting: `python tools/normalize_eol.py --check` (0 files) | TEST | Done (`0e243e8`, clone 48/48, 0 problems) |
| P0-3 | On a GBK (Chinese-locale) Windows console the audit failed 33/48: Node output was decoded as GBK and 15 page-parity gates read nothing | `AUDIT.md` §2.1 baseline log | Child output decoded as UTF-8 in `core/audit.py` and `tools/make_receipt.py` | `python -m core.audit final` in a default `cmd`/PowerShell console | TEST | Done (48/48 in a gb2312 console) |
| P0-4 | The documented re-mint order dead-ends when the receipt is already current: `--bootstrap` on a green run writes a receipt A37 rejects, and the next step refuses | `tools/make_receipt.py` logic, `AUDIT.md` §1.3 | `--bootstrap` on an exit-0 run now writes the ordinary receipt and says so | The four-step order in `USER_TODO.md` completes on a clean tree | TEST | Done |
| P0-5 | Public page did not explain the offline state: about a minute of a green `HOSTED · CONNECTING` badge, then "Check the network", while static copy said "Hosted live demo" and "This page calls a hosted Qwen2.5-3B Space" | `AUDIT.md` §4.3; the live Pages copy fetched on 2026-12-05 still says "Hosted live demo · click Open the trial" | Static note at the top of the page ("Offline replay, not a fault" + one-line local command); badge never green before `/api/status` confirms a model; refused endpoint reaches `HOSTED API OFFLINE` in about 2 s; all "hosted live" copy rewritten | `python tools/check_offline_page.py` (13 checks, Edge) · screenshot via `--shots DIR` | UX | Done locally; **reaches reviewers only after the owner pushes** (`OWNER-TODO.md` #1) |
| P0-6 | "Build dossier" on edited text silently rendered the recorded example pack as if it were the result | `web/index.html` `runDossier` before `0e243e8` | Pack is labelled `RECORDED EXAMPLE PACK`, `YOUR TEXT WAS NOT RUN` or `COMPUTED NOW`; the court never shows another case's recording for new text | `python tools/check_offline_page.py` (`dossier_edited_says_not_run`, `court_new_text_not_faked`) | UX | Done |
| P0-7 | `python tools/build_frontend.py` (step 3 of the owner's deploy backfill) would have deleted the dossier UI: its functions existed only in the built page, not in `web/app.js` | inline-vs-source diff: 110 lines only in `web/index.html` | Back-ported into `web/app.js`; a rebuild is byte-identical | `python tools/build_frontend.py && git diff --exit-code web/index.html` | UX | Done |
| P0-8 | `SUBMISSION.md` §14 video slot told the owner to paste the walkthrough URL into the Devpost video field (Devpost embeds YouTube/Vimeo) | §14 before this pass | Slot states "not filled yet", the exact upload settings, and the replacement line | `SUBMISSION.md` §14 | TEST | Copy done; upload is `OWNER-TODO.md` #3 |
| P0-9 | The required failure case sat at line 236 of 269 in README and in §8 of SUBMISSION | heading positions in `AUDIT.md` §4.4 | "Read this first" block in README and a status/commands/failure block at the top of SUBMISSION | `README.md` lines 11–21, `SUBMISSION.md` lines 5–11 | TEST | Done |
| P0-10 | Quoted numbers with no committed source or a wrong value: 20–35 s and 8–12 s latency, 17.5 ms median, "2 accepted and 2 struck" | `AUDIT.md` §3 | Copy now quotes recorded values (15.8–25.4 s, 1.2–16.7 s, 0.6–6.3 s, 2 accepted / 3 struck); the untraceable 17.5 ms row is removed; no evidence file was edited | `AUDIT.md` §3 table | TEST | Done |

## P1 — changes a score, fits in five days

| # | Problem | Evidence | Fix | Acceptance command / file | Dim | Status |
|---|---|---|---|---|---|---|
| P1-1 | Checklist asks to separate pre-existing components from event work; the old text said only "written earlier in this same build" | old `SUBMISSION.md` §16 | §16 is a table (third-party vs built in the window 2026-11-05 to 2026-12-10) with the dated record; §17 separates AI in the product, AI used to build it, and AI-generated assets | `SUBMISSION.md` §16–17 | AI, TEST | Done; owner confirms two facts (`OWNER-TODO.md` #5) |
| P1-2 | 0 external sessions; the method was spread across `USER_TODO.md` with "four questions" that the tool does not ask | `tools/run_external_session.py` asks 3 things; A40 prints 0 | `EXTERNAL_REVIEW.md`: three claims per scenario, three recorded answers, "record what they actually did", commands; count stated as 0 | `python tools/run_external_session.py --rehearse` · `python tools/verify_sessions.py` | TEST | Method done; sessions are `OWNER-TODO.md` #4 |
| P1-3 | First screen (handoff dossier) never said what the AI does; a reviewer could not say "AI argues, evidence decides" in 10 s | screenshot of the page before this pass | Tagline: "AI argues, evidence decides" + where the model runs + link to the 3-minute judge path | `python tools/check_offline_page.py --shots DIR` → `offline-first-screen.png` | ORIG, UX | Done |
| P1-4 | The handoff pack never calls the model: `/api/dossier` uses `live=False`, so the headline product is rules-only and the AI lives in the "legacy" court | `serve.py` `_handle_dossier`; no caller passes `live=True` | Copy now says so everywhere. Product decision for the owner: (a) keep, and lead the page with the court; or (b) pass `live=llm.available()` for ≤2 conclusions and measure latency first | `grep -n "live=False" serve.py` | AI, ORIG | Disclosed; decision open |
| P1-5 | Gate A38 passes when Playwright is missing ("no browser available") — a skip that prints PASS | baseline run on this machine before Playwright was installed | `--strict` flag fails A38 on skip; plain `final` still reports the skip in its detail line | `python -m core.audit final --strict` | TEST | Done |
| P1-6 | `web/app.js` `HOSTED_API_BASE` and `tools/check_hosted_live.py` still point at the dead temporary tunnel | `evidence/hosted_live.json` endpoint; page reaches OFFLINE | Replace with the Cloud Run URL after deploy | `python tools/check_hosted_live.py --base <url>` | UX, AI | `OWNER-TODO.md` #2 |
| P1-7 | `COMPETITION_SCORECARD_CN.md` said the hosted endpoint had closed the "no live test" gap | its line 8 | Dated correction at the top pointing to `AUDIT.md` §4 | the file | TEST | Done |

## P2 — wording, legends, error messages

| # | Problem | Fix | File | Dim |
|---|---|---|---|---|
| P2-1 | Two product names (Claim Lineage on the page and README, Claim Autopsy in the video, repo and court header) | Unified to **Claim Autopsy** across README, SUBMISSION, JUDGE_PATH, USER_TODO, pyproject and the page; Lineage retired | `SUBMISSION.md` §1, page title | ORIG | Done |
| P2-2 | "2.0 GB" model vs the 2.1 GB decimal file size (1.96 GiB) | Unified to the measured 2,104,932,768 B = 1.96 GiB / 2.10 GB | README, SUBMISSION, JUDGE_PATH, page note | TEST | Done |
| P2-3 | `FINAL_MANIFEST.md` header still says "Freeze point: 2026-11-22" | Date read from the run receipt `generated_at`, UTC fallback to today; no hard-coded date | `tools/check_manifest.py` `HEAD` | TEST | Done |
| P2-4 | `evidence/DATA_STATUS.md` cites `evidence/external_eval.json` (v1), which is not in the repository (already absent before this pass) | Mark v1 as not retained; `data/external/README.md` lists the retained v4 file | `evidence/DATA_STATUS.md` §5, `data/external/README.md` | TEST | Done |
| P2-5 | `tools/run_ai_uplift.py` defaults `--out` to the recorded evidence file, so a casual re-run overwrites live evidence | Default to a temp dir file; `--out evidence/ai_uplift.json` required explicitly to update the recorded result | `tools/run_ai_uplift.py` | TEST | Done |
| P2-6 | `tools/make_eval_receipt.py` still decodes child output with the console code page | Same UTF-8 decode as `make_receipt.py`: `encoding="utf-8", errors="replace"`, `PYTHONIOENCODING=utf-8` | that file | TEST | Done |
| P2-7 | `USER_TODO.md` Step 1 (create repo, first push) is already done and reads as pending | Collapse into "done" | `USER_TODO.md` | TEST |
| P2-8 | README is 285 lines and ARCHITECTURE about 100 KB; the reviewer path is buried | Keep "Read this first" as the only thing above the fold; link the rest | `README.md` | TEST |
