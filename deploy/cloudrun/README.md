# Cloud Run deployment

Claim Autopsy ships two container images. The **root `Dockerfile`** is the
recommended first deploy: a small, standard-library-only rules/evidence/
citation/court API plus the self-hosted web UI. `deploy/cloudrun/Dockerfile`
is an optional heavy image that bakes the Qwen2.5-3B GGUF and runs
llama-server next to `serve.py`.

## 1. Lightweight rules API (recommended)

No model weights, no `pip install`, a roughly 100 MB image and a sub-second
cold start. It exposes the same deterministic engine the static GitHub Pages
build runs in the browser, as a permanent `*.run.app` endpoint.

### Prerequisites

- A Google Cloud project with billing enabled. Cloud Run requires a billing
  account; the free tier covers a low-traffic demo.
- The `gcloud` CLI authenticated: `gcloud auth login`, then
  `gcloud config set project <PROJECT_ID>`.
- APIs enabled once for the project:

```sh
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
```

### Deploy

Run from the **repository root**; Cloud Build picks up the root `Dockerfile`
automatically:

```sh
gcloud run deploy claim-autopsy \
  --source . \
  --region asia-southeast1 \
  --allow-unauthenticated \
  --port 8080 \
  --memory 512Mi \
  --cpu 1 \
  --concurrency 40 \
  --min-instances 0 \
  --max-instances 3
```

Cloud Build uploads the source (`.dockerignore` keeps `.git`, `models/`,
`tools/`, `tests/`, screenshots and media out of the image), builds
`python:3.13-slim`, and prints a URL such as
`https://claim-autopsy-<hash>-asia-southeast1.run.app`.

### Verify

Open the service URL in a browser, or:

```sh
curl -s https://<SERVICE_URL>/api/health
```

Expected: `"status": "ok"`, `"hosted": true`, `"model_live": false`, and
`"gates": {"passed": 48, "total": 48, "all_pass": true}`. `model_live: false`
is intentional: this image ships no model, and the deterministic gate owns
every verdict.

- `/` serves the full web app with same-origin `/api/*`; try
  `Coffee causes liver disease.` for a fast rules verdict.
- The JSON endpoints are listed in `/api/health`: `/api/analyze`,
  `/api/batch`, `/api/citation`, `/api/trial`, `/api/trial_stream`,
  `/api/trial_multi` and `/api/dossier`.
- CORS is open (`Access-Control-Allow-Origin: *`) and the OPTIONS preflight is
  handled, so the GitHub Pages front end can call this service cross-origin.

### Connect the GitHub Pages front end (optional)

The public Pages site defaults to the offline kernel. To point it at this
service for one session, open:

```text
https://guyuezheng33-ai.github.io/claim-autopsy/web/index.html?api=https://<SERVICE_URL>
```

For a permanent default, set `HOSTED_API_BASE` in `web/app.js`, rebuild with
`python tools/build_frontend.py`, then re-mint the receipt and manifest:

```sh
python tools/make_receipt.py final --bootstrap
python -m core.audit final
python tools/make_receipt.py final
python -m core.audit final
python tools/check_manifest.py --write
python tools/check_manifest.py
```

## 2. Optional heavy image with the 3B model

`deploy/cloudrun/Dockerfile` plus `start.sh` bake
`qwen2.5-3b-instruct-q4_k_m.gguf` (~2 GB) into the image, start llama-server
on loopback (`127.0.0.1:8099`), wait for health, run a one-token warmup, then
exec `serve.py`. Its `COPY` paths are root-relative, so the build context must
be the repository root and this Dockerfile must be selected explicitly (for
example a Cloud Build `docker build` step with `-f deploy/cloudrun/Dockerfile .`,
or a local `docker build -f deploy/cloudrun/Dockerfile .`). Deploy the built
image with `gcloud run deploy claim-autopsy-3b --image <IMAGE_URI> ...`.

This heavy path is **not exercised end-to-end in this submission** and is not
the recommended first deploy: the root lightweight image already provides a
permanent hosted API and the full web UI. Requirements and caveats:

- Memory: 4 GiB minimum, 8 GiB comfortable for a 3B Q4 model plus the Python
  process; CPU 2.
- A cold start loads the model (roughly 1–3 minutes); the first build downloads
  the GGUF and produces a multi-GB image.
- `--concurrency 1` is recommended because a single CPU llama-server handles
  one generation at a time.
- The image assumes the `ghcr.io/ggml-org/llama.cpp:server` layout for
  `/app/llama-server` and its shared libraries; verify the actual layout of the
  pinned base image before relying on it.
- `tools/check_hosted_live.py --base https://<SERVICE_URL>` requires
  `model_live=true`, a named 3B model and a real trial, so it passes only for
  the heavy image. The lightweight image is intentionally not checked by it.

## Configuration and operations

- Environment: `HOST=0.0.0.0`, `PORT` (injected by Cloud Run, default 8080),
  `PUBLIC_HOSTED=1`, and `LLM_LOCAL_DISABLE=1` on the lightweight image.
- The server enforces 60 requests/minute per client IP, a 256 KiB request body
  and a 4000-character claim cap; no API key or secret is required for the
  rules-only image.
- Logs: `gcloud run services logs read claim-autopsy --region asia-southeast1`.
- The temporary Cloudflare quick tunnel recorded in
  `evidence/hosted_live.json` was a 2026-11-22 manual test and is not a
  permanent endpoint; this Cloud Run service is the durable replacement.
