# Claim Lineage — user handoff checklist

The dated owner checklist is `OWNER-TODO.md`; this file is the detailed how-to behind it.

Freeze point: **2026-12-05**. This file lists only the steps that need your GitHub / hosting /
screen / reviewer access. The local product and the 57.4-second captioned video are built and
verified; the permanent hosted endpoint is the remaining deploy in Step 2.5.

**Current state**

- `python -m core.audit final` → **48/48, all_pass=True**
- run receipt → `evidence/run_receipt.json`, **69 artefacts**, exit 0 (id is inside the file)
- `FINAL_MANIFEST.md` → **0 problems**, **203 files**
- court fixtures → **33/33**; dossier fixtures → **4/4**; batch fixtures → **6/6**; browser checks → static **ok**, live **ok**
- judge path → `?judge=1`, five steps, 390px mobile assertion, **Test your own claim** exit
- hosted live → **not deployed yet**. The public page degrades to `HOSTED API OFFLINE`;
  `evidence/hosted_live.json` records the earlier temporary tunnel run (do not present it as a
  permanent URL). Step 2.5 turns this into a permanent endpoint.
- video → `evidence/demo_60s.mp4`, 57.4 s, 1280×720, captioned; public URL still needs your upload
- live 3B → recorded **15.8–25.4 s** per case on the 8 uplift cases (`evidence/ai_uplift.json`); the page shows four real stages instead of a blank spinner
- 7B → **explicitly out of scope for this build**

Red lines:

- Never commit a key. `.gitignore` blocks `.env`; A8 asserts `keys=0`.
- Do not edit a bound file after publishing without re-minting the receipt and manifest. The order is:
  `python tools/make_receipt.py final --bootstrap` → `python tools/make_receipt.py final` →
  `python -m core.audit final` → `python tools/check_manifest.py --write`.
- Say “recorded” for the five-step rail and `file://` copy; say “hosted live” only when `/api/status`
  confirms `ai_available=true` and the receipt names the 3B model. Do not blur them.

---

## Step 1. Publish a public GitHub repository (30–40 min)

1.1 Already done: `LICENSE` now reads `Copyright (c) 2026 HUCHAOZHENG`. If you later change the
holder or any tracked file, run `python tools/check_manifest.py --write` so the manifest matches
the file you will publish.

1.2 Git is already installed at `C:\Program Files\Git\cmd\git.exe` (2.56.0). The current agent shell
does not see it on `PATH`, so in a terminal either reopen the terminal or use the full path:

```powershell
& 'C:\Program Files\Git\cmd\git.exe' --version
```

1.3 The local repository is already initialized on `main` with an existing commit, author
`HUCHAOZHENG <guyuezheng33@gmail.com>`. Do **not** run `git init` again. Verify it is clean:

```powershell
& 'C:\Program Files\Git\cmd\git.exe' status --short
python -m core.audit final
```

`git status --short` should print nothing. Expect **48/48**, including `A8_no_secrets keys=0` and
`A37_run_receipt` reading the id and artefact hashes from `evidence/run_receipt.json`.

1.4 Create the empty public repo at `https://github.com/new` (name `claim-autopsy`, Public, no
README), then add the remote and push:

```powershell
& 'C:\Program Files\Git\cmd\git.exe' remote add origin https://github.com/<your-username>/claim-autopsy.git
& 'C:\Program Files\Git\cmd\git.exe' push -u origin main
```

The first push opens a browser for GitHub login / Git Credential Manager. Sign in as
`guyuezheng33-ai` if that is your account, approve the credential, and wait for
`branch 'main' set up to track 'origin/main'`.

1.5 Open the repository in a signed-out window. Confirm the README title and screenshots render,
and the repository is **Public** (Settings → General → Danger zone).

---

## Step 2. Publish the static demo (10 min)

2.1 GitHub Pages: Settings → Pages → Source “Deploy from a branch” → branch `main`, folder `/ (root)`.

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
Render/Koyeb/Railway free RAM is 512 MB–1 GB and cannot hold the 2.1 GB 3B weight. Chosen route is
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
   python tools/make_receipt.py final --bootstrap
   python tools/make_receipt.py final
   python -m core.audit final
   python tools/check_manifest.py --write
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

The captioned screen recording is already built: `evidence/demo_60s.mp4` — 57.4 s, 1280×720,
five judge-path steps, silent with burned-in captions. It ends on the struck-quote receipt.
It is also embedded in the public visual walkthrough: `web/demo.html` on Pages.

For a native Devpost embed, upload to **Vimeo (free)** or **YouTube (unlisted)**. Devpost normally
embeds video only from YouTube or Vimeo. The public `demo.html` URL is a visual-walkthrough fallback
and works without any platform account. Paste the platform link into `SUBMISSION.md` section 14 if
you upload one.

Upload kit:

```text
Title: Claim Autopsy — AI argues. Evidence decides. (57s)
Description: A citation court. The AI prosecutor and defence propose arguments; a deterministic
judge checks every quotation character by character and strikes anything that is not in the
source. Five steps: trap, real model mistake, accepted quote, four-source conflict, receipt.
Repo: https://github.com/guyuezheng33-ai/claim-autopsy
Demo: https://guyuezheng33-ai.github.io/claim-autopsy/web/demo.html
Tags: AI, fact-checking, citations, hackathon, local-first
Visibility: Unlisted (not private; Devpost reviewers need the link)
```

---

## Step 5. External reviewer sessions (12–15 min per person, 2–3 people)

Current A40 external-operator count is **0**. This is the remaining Testing & Communication gap:
the independent judge scored **16/20** partly because all six recorded sessions are `operator=self`.
It does not change the 96/100 internal product score, but it is visible to a reviewer.

Run one rehearsal first:

```powershell
python tools/run_external_session.py --rehearse
```

Then run 2–3 sessions with people who are not you. Each person gets the same three claims
(refuted, supported, refused) and then three recorded answers: an outcome (one of four: used / discarded / re_prompted / no_opinion), one sentence why, and whether they would pay. No training and no scripts. Full protocol: `EXTERNAL_REVIEW.md`.

```powershell
python tools/run_external_session.py --operator external-reviewer --channel screen-share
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
python tools/verify_sessions.py
python tools/make_receipt.py final --bootstrap
python tools/make_receipt.py final
python -m core.audit final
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
| Final manifest | 203 files |

Do not round these into larger claims. Do not describe the five-step rail as live; the free-form hosted trial is the live part only after the endpoint is deployed and answers.

---

## Step 7. Final pre-submit check (10 min)

```powershell
python -m core.audit final
python tools/check_manifest.py
```

Expect `Result 48/48 all_pass=True` and `manifest rows verified, 0 problems`.

Then, signed out:

- repository opens and is public;
- `/web/index.html` opens and all examples work;
- video plays;
- Devpost page shows the repository, demo and video links;
- no placeholder text remains in `SUBMISSION.md` section 14.

Submit by **2026-12-09** to keep a day before the **2026-12-10** deadline.
