# OWNER-TODO — only what a person has to do

Hard deadline: **2026-12-10 Eastern Time = 2026-12-11 13:00 Singapore time (SGT)**. Every item
below has an earlier target so there is a day of slack. Times are SGT. Nothing here was done by
the agent: it did not push, deploy, upload or submit. Detailed how-to for each step is in
`USER_TODO.md`; facts are in `AUDIT.md`.

**Interpreter for every `python ...` command below:** on this machine a fresh PowerShell's bare
`python` is a 0-byte Microsoft Store stub (it opens the Store instead of running the project).
Use the no-Playwright Python 3.13.16 at
`C:\Users\Admin\AppData\Local\Doubao\User Data\sandbox_runtime\bases\ca52cca8393ceb2a8741a52854fa7fa0\python\python.exe`
— replace `python` with that path (discovery fallback and the venv warning are at the top of
`USER_TODO.md`). The agent can run verify / re-mint / tests / the local commit for you after you
record sessions; you only have to run the interactive recording yourself.

## 1. Push the local commits — P0, do it now (the 2026-12-06 target passed; the live Pages copy is still the old build)

The public page still serves the old copy ("Hosted live demo · click Open the trial"). The
offline note, the honest badges and the reproducibility fixes reach reviewers only after a push.

```powershell
git status --short          # must print nothing
git log --oneline origin/main..HEAD
git push origin main
```

The push also adds `.github/workflows/pages.yml`, a zero-build Actions workflow that
publishes the repo root (entry `web/index.html`). After pushing, open **Settings → Pages**
and set **Source = GitHub Actions** (not "Deploy from a branch") so `deploy-pages` is the
publisher; if the first run is already green, nothing else is needed. Watch the **Actions**
tab until `deploy-pages` succeeds (re-run it from the workflow page after switching Source).
The live site is still the older copy without the offline note, so this push is what makes
the honest first screen go live.

Then open `https://guyuezheng33-ai.github.io/claim-autopsy/web/index.html` in a signed-out
window after the Actions deploy finishes (a few minutes): the first thing on the page must be
"Offline replay, not a fault" with the `git clone … && python serve.py` line, and the court
badge must settle on `HOSTED API OFFLINE`. The dead temporary tunnel fails fast with
`ERR_NAME_NOT_RESOLVED` and is caught by the page; it must not hang or raise a JS error.

## 2. Deploy Cloud Run and backfill the URL — window passed 2026-12-08 20:00 SGT: SKIP BY DEFAULT

> **Conservative default (2026-12-08 late SGT):** the 20:00 SGT window passed and the GCP
> 2SV / billing step still needs you in the console. Skip this unless you can finish the
> deploy and backfill now. The offline page is already honest and self-explaining; do not
> describe anything as live. The steps below stay here if you choose to do it.

Follow `USER_TODO.md` Step 2.5 (`gcloud run deploy … --dockerfile deploy/cloudrun/Dockerfile`,
region `asia-southeast1`, 2 GiB, min-instances 0). Then, in this order:

1. `python tools/check_hosted_live.py --base https://<service>.run.app --write` → must print
   `"pass": true` and model `qwen2.5-3b-instruct-q4_k_m.gguf`.
2. Replace the dead tunnel URL in `web/app.js` (`HOSTED_API_BASE`, line 11) and
   `tools/check_hosted_live.py` (`DEFAULT_BASE`) with the service URL.
3. `python tools/build_frontend.py`, then `git diff --stat web/index.html` (only the URL line).
4. Update the status sentences that say "not deployed": `README.md` "Read this first",
   `SUBMISSION.md` top block, §14 and §18, `JUDGE_PATH.md` first section, `USER_TODO.md`
   "Current state". Do not edit the page's offline note: it hides itself once `/api/status`
   confirms a model.
5. `python tools/normalize_eol.py`, then re-mint with the no-Playwright interpreter at the top
   of this file so A38 stays the reproducible skip:
   `python tools/make_receipt.py final --bootstrap` → `python -m core.audit final` →
   `python tools/make_receipt.py final` → `python -m core.audit final` →
   `python tools/check_manifest.py --write` → `python tools/check_manifest.py`
   (the last command must print `0 problems`). Do not commit an A38 browser PASS produced on a machine
   that has Playwright unless you intentionally re-mint the receipt in that same environment.
6. Commit, push, and check in a signed-out window that the court badge reaches
   `HOSTED LIVE · 3B` and a pasted claim returns `LIVE AI · JUDGE VERIFIED`.

If the deploy is not live by this time, **skip it**. The offline page is now honest and
self-explaining; do not describe anything as live.

## 3. Upload the video and fill SUBMISSION §14 — P1, target Wed 2026-12-09 (the 2026-12-08 20:00 target passed)

- Upload `evidence/demo_60s.mp4` (58.5 s, 1920×1080, 30 fps, ~2.3 MB, TTS narration + burned-in captions) to YouTube, visibility **Unlisted**.
- Title: `Claim Autopsy citation court — AI argues, evidence decides (59 s)`.
- Description: the upload kit in `USER_TODO.md` Step 4 (repo and `web/demo.html` links).
- Open the link in a signed-out window; it must play without a login.
- In `SUBMISSION.md` §14 replace the bullet that starts with **Devpost "Video" field — not
  filled yet** with `- Video: https://www.youtube.com/watch?v=<id>`, and tick the video line
  in §18. Re-mint (step 2.5 order) and commit.

## 4. Run 2–3 external reviewer sessions — P2, target Wed 2026-12-09 20:00 SGT

- Protocol: `EXTERNAL_REVIEW.md` (three claims, three recorded answers, type their words).
- People who did not build the tool. Do not coach them. Keep `discarded` outcomes.
- Run the interactive recorder with the interpreter at the top of this file:
  `& '<ca52…>\python\python.exe' tools/run_external_session.py --operator external-reviewer --channel screen-share --scenario paper`
- Then the same interpreter runs `tools/verify_sessions.py` (the count must go from 0 to the
  number you ran), re-mint in the fixed six-step order, and update the "0 external" sentences
  in `README.md`, `SUBMISSION.md` §8 and `EXTERNAL_REVIEW.md` with the count and outcomes A40
  prints. The agent can do verify / re-mint / commit for you after the sessions are recorded.
- If nobody is available, leave the count at 0. Do not record a session for someone else.

## 5. Confirm two facts only you know — P4, answer before Devpost (the 2026-12-08 20:00 target passed)

- **When v1–v3 of the legacy corpus checker were written.** `SUBMISSION.md` §16 says they
  are undated in the repository. If any of it was written before 2026-11-05, move it to the
  "Pre-existing" column of the §16 table.
- **Which AI coding assistants you used** before 2026-12-05. `SUBMISSION.md` §17 names only
  the Kiro IDE agent for the 2026-12-05 audit; add the others by name.

## 6. Submit on Devpost — target Wed 2026-12-09 22:00 SGT, hard stop 2026-12-11 13:00 SGT

1. Final check on a clean tree, using the no-Playwright interpreter at the top of this file so the
   committed receipt keeps the reproducible A38 skip:
   `python tools/normalize_eol.py --check` (0 files) · `python -m core.audit final`
   (48/48; the A38 line reads "no browser available (playwright_not_installed)" — the honest,
   CI-reproducible skip, with the Node harness A20 covering the front end) ·
   `python tools/check_manifest.py` (0 problems) · `git status --short` (empty) · push.
   Optional extra confidence on a machine that has Playwright + Edge: `python tools/browser_check.py`
   prints `"ok": true` / "the built page ran in edge" and writes no files. Do not commit a browser PASS
   into `evidence/acceptance_final.json` or the receipt; the shipped receipt must match stdlib-only CI,
   so re-mint with the no-Playwright interpreter after any local browser run.
2. Paste `SUBMISSION.md` section by section. Repository URL, Pages URL ending in
   `/web/index.html`, and the YouTube URL from step 3 (or leave the video field empty; do not
   paste a non-video link there).
3. Team: HUCHAOZHENG, sole member, roles as in §15; complete the eligibility fields.
4. Open the Devpost page signed out: repository, demo page and video open without a request
   for access.
