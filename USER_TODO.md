# Claim Autopsy — user handoff checklist

The dated owner checklist is `OWNER-TODO.md`; this file is the detailed how-to behind it.

Freeze point: **2026-12-05**. This file lists only the steps that need your GitHub / hosting /
screen / reviewer access. The local product and the 58.5-second 1080p captioned video are built and
verified; the permanent hosted endpoint is the remaining deploy in Step 2.5.

**Current state**

- `python -m core.audit final` → **48/48, all_pass=True**
- run receipt → `evidence/run_receipt.json`, **69 artefacts**, exit 0 (id is inside the file)
- `FINAL_MANIFEST.md` → **0 problems**, **204 files** (the added row is `.github/workflows/pages.yml`; the count is rows the manifest verifies, not `git ls-files`)
- court fixtures → **33/33**; dossier fixtures → **4/4**; batch fixtures → **6/6**; browser checks → static **ok**, live **ok**
- judge path → `?judge=1`, five steps, 390px mobile assertion, **Test your own claim** exit
- hosted live → **not deployed yet**. The public page degrades to `HOSTED API OFFLINE`;
  `evidence/hosted_live.json` records the earlier temporary tunnel run (do not present it as a
  permanent URL). Step 2.5 turns this into a permanent endpoint.
- video → `evidence/demo_60s.mp4`, 58.5 s, 1920×1080, 30 fps, captioned with English TTS narration; public URL still needs your upload
- live 3B → recorded **15.8–25.4 s** per case on the 8 uplift cases (`evidence/ai_uplift.json`); the page shows four real stages instead of a blank spinner
- 7B → **explicitly out of scope for this build**

**Python interpreter on this machine (read before copying any `python` command).** A fresh
PowerShell's bare `python` is a 0-byte Microsoft Store stub (it opens the Store instead of running
the project). Use the interpreter that matches the committed receipt and has **no** Playwright:
Python 3.13.16 at
`C:\Users\Admin\AppData\Local\Doubao\User Data\sandbox_runtime\bases\ca52cca8393ceb2a8741a52854fa7fa0\python\python.exe`.
If that path is gone after a Doubao update, discover the current base with
`Get-ChildItem "$env:LOCALAPPDATA\Doubao\User Data\sandbox_runtime\bases\*\python\python.exe"`
and pick the one whose `python -c "import playwright"` fails (no Playwright) and whose version is
3.13.x. In every code block below, replace `python` with that absolute path (or set
`$py = '<that path>'` and call `& $py`). Do **not** re-mint with any virtualenv that has
Playwright installed (a separate local dev venv is Python 3.13.18 + Playwright): it would make
A38 run a real browser and drift the receipt interpreter. The authoritative interpreter above is
the only one the committed receipt matches. Recording and `verify_sessions.py` also run under the
no-Playwright interpreter.
After you record external sessions, the Doubao agent can run verify + the re-mint sequence +
tests + the local commit for you (no push); you only have to run the interactive recording.

Red lines:

- Never commit a key. `.gitignore` blocks `.env`; A8 asserts `keys=0`.
- Do not edit a bound file after publishing without re-minting the receipt and manifest. Use the
  no-Playwright Python 3.13 interpreter above (so gate A38 stays the honest skip the stdlib-only
  CI reproduces), and run the full sequence; only commit when the final verify is clean:
  1. `python tools/make_receipt.py final --bootstrap` — writes the bootstrap receipt (A37 is red until it exists).
  2. `python -m core.audit final` — A37 now green; expect `Result 48/48  all_pass=True` with A38 skipped.
  3. `python tools/make_receipt.py final` — writes the ordinary receipt (`bootstrap=false`, `exit_code=0`).
  4. `python -m core.audit final` — re-check A37 against the ordinary receipt; still 48/48.
  5. `python tools/check_manifest.py --write` — refresh `FINAL_MANIFEST.md`.
  6. `python tools/check_manifest.py` — must print `0 problems`.
- Say “recorded” for the five-step rail and `file://` copy; say “hosted live” only when `/api/status`
  confirms `ai_available=true` and the receipt names the 3B model. Do not blur them.

---

## Step 1. Repository — already created; only the push remains

The public repository exists at `https://github.com/guyuezheng33-ai/claim-autopsy`; `origin` is
configured and the working tree is clean. The license reads `Copyright (c) 2026 HUCHAOZHENG`,
the repo is on `main`, author `HUCHAOZHENG <guyuezheng33@gmail.com>` — do **not** run `git init`
again. Git is at `C:\Program Files\Git\cmd\git.exe` (2.56.0); if the shell does not see it on
`PATH`, use the full path below.

What is left is the push (the local branch is ahead of `origin/main`):

```powershell
& 'C:\Program Files\Git\cmd\git.exe' status --short   # must print nothing
& 'C:\Program Files\Git\cmd\git.exe' log --oneline origin/main..HEAD
& 'C:\Program Files\Git\cmd\git.exe' push origin main
```

The first push opens a browser for GitHub login / Git Credential Manager; sign in as
`guyuezheng33-ai`. After it lands, open the repo in a signed-out window and confirm the README
title and screenshots render and the repository is **Public** (Settings → General → Danger zone).

---

## Step 2. Publish the static demo (10 min)

2.1 The repo now ships `.github/workflows/pages.yml` (a zero-build Actions deploy). Pick ONE Pages
    Source in **Settings → Pages**:
    - **GitHub Actions (recommended):** Source = **GitHub Actions**. After `git push origin main`, the
      `deploy-pages` workflow publishes the repo root (entry `web/index.html`); watch the Actions tab
      until it is green. If the workflow was pushed before you switched Source, re-run it once.
    - **Deploy from a branch (legacy):** Source = **Deploy from a branch** → branch `main`, folder
      `/ (root)`. GitHub then serves the root directly; the `deploy-pages` deploy step fails because
      Source is not Actions (the branch site still updates). Use the GitHub Actions option above to
      keep the Actions tab green.

2.2 The URL is:

```text
https://<your-username>.github.io/claim-autopsy/web/index.html
```

Keep the `/web/` segment. Do not move or delete `web/index.html`.

2.3 Once the Step 2.5 endpoint is live, open the URL in a signed-out/incognito window and check:

- the court badge reads **`HOSTED LIVE · 3B`**, and the status says **Hosted Qwen2.5-3B ready**;
- paste a new claim/source and click **Open the trial**; the result must say `LIVE AI · JUDGE VERIFIED`
  and the receipt must name `qwen2.5-3b-instruct-q4_k_m.gguf`;
- the legacy panel reads **`RECORDED CONTRAST · NOT A LIVE RUN`**;
- the four court examples run (Eiffel, flu, guard, coffee);
- the corpus browser shows **112 cards**;
- a Chinese claim shows the “English only” notice, not a bare `Claims: 0`;
- `A common cold can resolve on its own.` still shows the archived paragraph and its hash;
- a 4-source batch shows one cross-source conflict without picking a winner.

Once the endpoint answers, the public page calls the hosted 3B endpoint for the free-form trial. The `?judge=1` five-step rail
is the labelled recording; its top-right link says **Test your own claim** and returns to the live
form. Do not call the rail a live model call.

---

## Step 2.5. Deploy a permanent hosted endpoint (owner: you, ~30 min)

Why this is parked here: the HF free tier cannot create a Docker Space (402, PRO $9/mo);
Render/Koyeb/Railway free RAM is 512 MB–1 GB and cannot hold the 2.10 GB 3B weight. Chosen route is
**Google Cloud Run Always Free**: scale-to-zero, up to 32 GiB memory allowance, no charge inside
free quota; a billing card is required but quota usage does not bill.

Prerequisites in the Console (browser): finish 2SV on `guyuezheng33@gmail.com`, create a project,
link a billing account with free-tier alerts on. No API key leaves this repo; the container bakes the
GGUF from Hugging Face at build time.

Option A — gcloud (SDK already installed; `gcloud.cmd` under `AppData\Local\Google\Cloud SDK`):

```powershell
gcloud auth login
gcloud config set project <PROJECT_ID>
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
gcloud run deploy claim-autopsy `
  --source . `
  --region asia-southeast1 `
  --dockerfile deploy/cloudrun/Dockerfile `
  --port 8080 --cpu 1 --memory 2Gi --timeout 300 `
  --min-instances 0 --max-instances 1 --concurrency 80 `
  --allow-unauthenticated
```

Option B — Console: Cloud Run → Create service → deploy from source (repo zip), Dockerfile path
`deploy/cloudrun/Dockerfile`, same region / CPU / memory / port / concurrency, allow public access.

Expected URL: `https://claim-autopsy-<hash>-asia-southeast1.run.app`. A cold scale-to-zero start can
take 30–60 s; the page shows `HOSTED · WAKING 3B` and retries instead of faking live.

Then backfill the permanent URL, in this order:

1. Black-box check and rewrite the receipt:
   ```powershell
   python tools/check_hosted_live.py --base https://<service>.run.app --write
   ```
   It must print `"pass": true`, `failures: []`, and model `qwen2.5-3b-instruct-q4_k_m.gguf`.
2. Replace the old tunnel in `web/app.js` (`HOSTED_API_BASE`, ~line 11) and in
   `tools/check_hosted_live.py` (`DEFAULT_BASE`) with the new URL.
3. Rebuild the page: `python tools/build_frontend.py`. Since 2026-12-05 `web/app.js` holds every inline function, so a rebuild changes only what you edited; check with `git diff --stat web/index.html`.
4. Re-mint receipt and manifest:
   ```powershell
   python tools/make_receipt.py final --bootstrap   # bootstrap receipt; A37 is red until it exists
   python -m core.audit final                        # expect 48/48, A38 skipped (no Playwright)
   python tools/make_receipt.py final                # ordinary receipt: bootstrap=false, exit=0
   python -m core.audit final                        # re-check A37 against the ordinary receipt
   python tools/check_manifest.py --write
   python tools/check_manifest.py                    # must print 0 problems
   ```
5. Commit and push; reopen Pages in incognito and confirm the 2.3 checks above.

Note: `deploy/cloudrun/start.sh` assumes the llama.cpp base image binary is `/app/llama-server`. If
that layout differs, inspect the base image first and fix the path before deploying.

---

## Step 3. Clean-machine reproduction (15 min, strong evidence)

Do this on a different machine, or at least a fresh folder with no existing cache:

```powershell
git clone https://github.com/<your-username>/claim-autopsy.git
cd claim-autopsy
python -m core.audit final
```

Expect **48/48**. Then, if the 3B model is not present:

```powershell
python tools/get_model.py
```

Start the live court:

```powershell
python serve.py
```

Open `http://127.0.0.1:8765`. Wait about 15–25 seconds (recorded range on the uplift cases). You should see, in order:

1. `Rules triage`
2. `Evidence packet`
3. `AI advocates`
4. `Judge verifies`

The panel should finish at `Judge verified`, with elapsed time and accepted / struck counts. If
`llama-server` is missing, install the CPU build (`winget install --id ggml.llamacpp -e`), then
restart `serve.py`. Do not use a GPU backend; this build is pinned to `-ngl 0`.

---

## Step 4. Share the encoded 60-second video (10–15 min, optional platform upload)

The captioned screen recording is already built: `evidence/demo_60s.mp4` — 58.5 s, 1920×1080,
30 fps, five judge-path steps, English TTS narration with burned-in captions. It runs trap → real mistake →
accepted quote → four-source conflict → receipt, closing on a real receipt JSON card and a CTA.
It is also embedded in the public visual walkthrough: `web/demo.html` on Pages.

For a native Devpost embed, upload to **Vimeo (free)** or **YouTube (unlisted)**. Devpost normally
embeds video only from YouTube or Vimeo. The public `demo.html` URL is a visual-walkthrough fallback
and works without any platform account. Paste the platform link into `SUBMISSION.md` section 14 if
you upload one.

Upload kit:

```text
Title (64 chars; paste exactly):
Claim Autopsy citation court — AI argues, evidence decides (59 s)

Description (paste into YouTube. Chapter times match the rendered 30 fps cut; nudge only if you re-cut):
A citation court for AI answers. The local Qwen model proposes prosecution and defence arguments;
a deterministic judge checks every quotation character by character and strikes anything the source
does not contain. Five steps in 58.5 seconds:
0:00 Hook — "Your AI cites a source. Did it actually quote it?"
0:09 Step 1 Trap — a fabricated quotation is struck as quote_not_found
0:20 Step 2 Real mistake — a recorded 1.5B run is struck as side_mismatch
0:27 Step 3 Accepted quote — a real quotation accepted with character offsets
0:32 Step 4 Conflict — four sources, cross-source disagreement, no winner picked
0:39 Step 5 Receipt — run id, source hash, span and strike reason, exportable
0:49 Try it — no install, no API key; repo, Pages and reproduce command

Reproduce it (Python 3.11+, standard library; the rules path needs no model or key):
git clone https://github.com/guyuezheng33-ai/claim-autopsy
cd claim-autopsy
python -m unittest discover -s tests -t .
python -m core.court --fixtures
python -m core.audit final

No-install demo (offline replay): https://guyuezheng33-ai.github.io/claim-autopsy/web/index.html
Visual walkthrough: https://guyuezheng33-ai.github.io/claim-autopsy/web/demo.html
Repository: https://github.com/guyuezheng33-ai/claim-autopsy

AI disclosure: the on-screen AI advocate is a local Qwen2.5 model on recorded runs; the verdict is
issued by a deterministic Python judge, never by the model. This is a genuine screen recording with
burned-in captions and a synthesized English narration (text-to-speech, not a human voiceover); all evidence numbers, quotations, run ids, source hashes and verdicts come from real local runs or the deterministic judge, and no evidence number, quotation or verdict
was generated by a model.

Tags: claim autopsy, fact checking, citation verification, AI hallucination, LLM evaluation, hackathon, local-first, open source
Visibility: Unlisted (not Private; Devpost reviewers need the link). This is a real product capture with a synthesized TTS narration. YouTube's altered/synthetic-content label is aimed at realistic synthetic footage or audio that could mislead viewers about real events; a product demo with clearly labelled TTS narration normally does not require it, but answer any platform prompt truthfully. Then open the link in a signed-out window and paste it into SUBMISSION.md section 14 and the Devpost Video field.
```

---

## Step 5. External reviewer sessions (12–15 min per person, 2–3 people)

Current A40 external-operator count is **0**. This is the remaining Testing & Communication gap:
the independent judge scored **16/20** partly because all six recorded sessions are `operator=self`.
It does not change the 96/100 internal product score, but it is visible to a reviewer.

Run one rehearsal first with the absolute interpreter from the top of this file (it walks the
three claims with canned answers, prints the verdicts and writes no file):

```powershell
& 'C:\Users\Admin\AppData\Local\Doubao\User Data\sandbox_runtime\bases\ca52cca8393ceb2a8741a52854fa7fa0\python\python.exe' tools/run_external_session.py --rehearse
```

Then run 2–3 sessions with people who are not you. Each person gets the same three claims
(refuted, supported, refused) and then three recorded answers: an outcome (one of four: used / discarded / re_prompted / no_opinion), one sentence why, and whether they would pay. No training and no scripts. Full protocol: `EXTERNAL_REVIEW.md`. Run this in the same PowerShell window; it is interactive, so the reviewer talks and you type:

```powershell
& 'C:\Users\Admin\AppData\Local\Doubao\User Data\sandbox_runtime\bases\ca52cca8393ceb2a8741a52854fa7fa0\python\python.exe' tools/run_external_session.py --operator external-reviewer --channel screen-share --scenario paper
```

What the reviewer does (12–15 min):

1. Open the live page or the recorded judge path; paste the three claims when asked.
2. Say whether they would keep, drop, rephrase or have no opinion on each verdict.
3. Answer the two questions at the end: one sentence why, and would they pay.
4. You type their words; do not clean them up or answer for them.

Copy-paste invite:

> Can you spare 12 minutes to try a citation-checking demo? I need one external reviewer for a
> student hackathon. You will check three short claims, say whether you would use or discard the
> result, and answer two questions. No install and no personal data; the demo runs locally.

Record what they actually did, including “discarded” or “re_prompted”. Then:

```powershell
# 1) verify the recorded sessions (the A40 external count must rise from 0)
& 'C:\Users\Admin\AppData\Local\Doubao\User Data\sandbox_runtime\bases\ca52cca8393ceb2a8741a52854fa7fa0\python\python.exe' tools/verify_sessions.py
# 2) stage the new evidence/sessions/*.json files so the manifest tracks them
& 'C:\Program Files\Git\cmd\git.exe' add evidence/sessions/
# 3) re-mint on the no-Playwright interpreter so A38 stays the reproducible skip
& 'C:\Users\Admin\AppData\Local\Doubao\User Data\sandbox_runtime\bases\ca52cca8393ceb2a8741a52854fa7fa0\python\python.exe' tools/make_receipt.py final --bootstrap
& 'C:\Users\Admin\AppData\Local\Doubao\User Data\sandbox_runtime\bases\ca52cca8393ceb2a8741a52854fa7fa0\python\python.exe' -m core.audit final
& 'C:\Users\Admin\AppData\Local\Doubao\User Data\sandbox_runtime\bases\ca52cca8393ceb2a8741a52854fa7fa0\python\python.exe' tools/make_receipt.py final
& 'C:\Users\Admin\AppData\Local\Doubao\User Data\sandbox_runtime\bases\ca52cca8393ceb2a8741a52854fa7fa0\python\python.exe' -m core.audit final
& 'C:\Users\Admin\AppData\Local\Doubao\User Data\sandbox_runtime\bases\ca52cca8393ceb2a8741a52854fa7fa0\python\python.exe' tools/check_manifest.py --write
& 'C:\Users\Admin\AppData\Local\Doubao\User Data\sandbox_runtime\bases\ca52cca8393ceb2a8741a52854fa7fa0\python\python.exe' tools/check_manifest.py
```

If you skip this, do not claim external user testing. The submission currently says the sessions
are by the builder.

---

## Step 6. Fill Devpost (20 min)

Use `SUBMISSION.md` section by section. The three fields that need your accounts are:

| Devpost field | Value |
|---|---|
| Repository URL | your public GitHub URL |
| Demo / “Try it out” URL | your Pages URL ending in `/web/index.html` |
| Video URL | your unlisted YouTube URL |

Numbers to paste, exactly:

| Field | Value |
|---|---:|
| Evidence cards | 112 |
| Authoritative sources | 41 |
| Corpus audit | 93/93 (41 refuted · 37 supported · 15 undetermined) |
| Held-out probes | 39 |
| Deep-recall lift | +0.9286 (single-run snapshot) |
| Acceptance gates | 48/48 |
| Court fixtures | 33/33 |
| Batch fixtures | 6/6 |
| Run receipt | 69 artefacts |
| Final manifest | 204 files |

Do not round these into larger claims. Do not describe the five-step rail as live; the free-form hosted trial is the live part only after the endpoint is deployed and answers.

---

## Step 7. Final pre-submit check (10 min)

Run with the no-Playwright system Python so the committed receipt keeps the reproducible A38 skip:

```powershell
python tools/normalize_eol.py --check
python -m core.audit final
python tools/check_manifest.py
git status --short
```

Expect `Result 48/48 all_pass=True` with A38 reading "no browser available (playwright_not_installed)", `manifest rows verified, 0 problems`, and an empty `git status --short` (commit any re-minted receipt/manifest/acceptance files first). Then push and, after the `deploy-pages` Actions run is green, open the page signed out:

- repository opens and is public;
- `/web/index.html` opens with the "Offline replay, not a fault" note first and the badge settling on `HOSTED API OFFLINE` (no JS error, no hang on the dead tunnel);
- `?judge=1` five-step rail works and the 390px mobile view has no horizontal overflow;
- `web/demo.html` plays the 58.5 s 1080p video and its poster loads;
- the YouTube video plays (after the Step 4 upload);
- Devpost page shows the repository, demo and video links;
- no placeholder text remains in `SUBMISSION.md` section 14.

Target submit **Wed 2026-12-09 22:00 SGT** for a day of slack before the hard stop
**2026-12-11 13:00 SGT** (**2026-12-10 US Eastern**; read the exact deadline Devpost shows in
your own time zone on the submission page).
