# OWNER-TODO — only what a person has to do

Hard deadline: **2026-12-10 Eastern Time = 2026-12-11 13:00 Singapore time (SGT)**. Every item
below has an earlier target so there is a day of slack. Times are SGT. Nothing here was done by
the agent: it did not push, deploy, upload or submit. Detailed how-to for each step is in
`USER_TODO.md`; facts are in `AUDIT.md`.

## 1. Push the local commits — by Sun 2026-12-06 12:00 SGT

The public page still serves the old copy ("Hosted live demo · click Open the trial"). The
offline note, the honest badges and the reproducibility fixes reach reviewers only after a push.

```powershell
git status --short          # must print nothing
git log --oneline origin/main..HEAD
git push origin main
```

Then open `https://guyuezheng33-ai.github.io/claim-autopsy/web/index.html` in a signed-out
window after Pages rebuilds (a few minutes): the first thing on the page must be
"Offline replay, not a fault" with the `git clone … && python serve.py` line.

## 2. Deploy Cloud Run and backfill the URL — by Tue 2026-12-08 20:00 SGT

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
5. `python tools/normalize_eol.py`, then re-mint:
   `python tools/make_receipt.py final --bootstrap` → `python tools/make_receipt.py final` →
   `python -m core.audit final` → `python tools/check_manifest.py --write`.
6. Commit, push, and check in a signed-out window that the court badge reaches
   `HOSTED LIVE · 3B` and a pasted claim returns `LIVE AI · JUDGE VERIFIED`.

If the deploy is not live by this time, **skip it**. The offline page is now honest and
self-explaining; do not describe anything as live.

## 3. Upload the video and fill SUBMISSION §14 — by Tue 2026-12-08 20:00 SGT

- Upload `evidence/demo_60s.mp4` (57.4 s, 1280×720) to YouTube, visibility **Unlisted**.
- Title: `Claim Autopsy citation court — AI argues, evidence decides (57 s)`.
- Description: the upload kit in `USER_TODO.md` Step 4 (repo and `web/demo.html` links).
- Open the link in a signed-out window; it must play without a login.
- In `SUBMISSION.md` §14 replace the bullet that starts with **Devpost "Video" field — not
  filled yet** with `- Video: https://www.youtube.com/watch?v=<id>`, and tick the video line
  in §18. Re-mint (step 2.5 order) and commit.

## 4. Run 2–3 external reviewer sessions — by Wed 2026-12-09 20:00 SGT

- Protocol: `EXTERNAL_REVIEW.md` (three claims, three recorded answers, type their words).
- People who did not build the tool. Do not coach them. Keep `discarded` outcomes.
- `python tools/run_external_session.py --operator external-reviewer --channel screen-share`
- Then `python tools/verify_sessions.py` (the count must go from 0 to the number you ran),
  re-mint in the fixed order, and update the "0 external" sentences in `README.md`,
  `SUBMISSION.md` §8 and `EXTERNAL_REVIEW.md` with the count and outcomes A40 prints.
- If nobody is available, leave the count at 0. Do not record a session for someone else.

## 5. Confirm two facts only you know — by Tue 2026-12-08 20:00 SGT

- **When v1–v3 of the legacy corpus checker were written.** `SUBMISSION.md` §16 says they
  are undated in the repository. If any of it was written before 2026-11-05, move it to the
  "Pre-existing" column of the §16 table.
- **Which AI coding assistants you used** before 2026-12-05. `SUBMISSION.md` §17 names only
  the Kiro IDE agent for the 2026-12-05 audit; add the others by name.

## 6. Submit on Devpost — target Wed 2026-12-09 22:00 SGT, hard stop 2026-12-11 13:00 SGT

1. Final check on a clean tree:
   `python tools/normalize_eol.py --check` (0 files) · `python -m core.audit final`
   (48/48, and the A38 line says "the built page ran in edge") ·
   `python tools/check_manifest.py` (0 problems) · `git status --short` (empty) · push.
2. Paste `SUBMISSION.md` section by section. Repository URL, Pages URL ending in
   `/web/index.html`, and the YouTube URL from step 3 (or leave the video field empty; do not
   paste a non-video link there).
3. Team: HUCHAOZHENG, sole member, roles as in §15; complete the eligibility fields.
4. Open the Devpost page signed out: repository, demo page and video open without a request
   for access.
