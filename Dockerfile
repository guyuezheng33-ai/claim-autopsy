# Lightweight hosted image for Claim Autopsy.
#
# It serves the deterministic rule / evidence / citation / court API together
# with the same self-hosted web UI. Runtime is the Python 3.13 standard library
# only (no pip packages), so the image is small and a cold start is under a
# second. The image intentionally ships no model weights: /api/health reports
# model_live=false, which is the honest "rules-only hosted API" state. The
# deterministic gate owns every verdict; the hosted engine is the same code the
# static GitHub Pages build runs in the browser.
#
# Deploy from the repository root with gcloud (Cloud Build uses this Dockerfile):
#   gcloud run deploy claim-autopsy --source . --region asia-southeast1 \
#     --allow-unauthenticated --port 8080 --memory 512Mi --cpu 1 \
#     --concurrency 40 --min-instances 0 --max-instances 3
# Then open the printed https://<service>.run.app URL. The optional 3B AI image
# (bakes a ~2 GB GGUF, needs >=4 GiB and a 1-3 min cold start) is at
# deploy/cloudrun/Dockerfile; see deploy/cloudrun/README.md.
FROM python:3.13-slim

WORKDIR /app
# .dockerignore excludes .git, models/, tools/, tests/, screenshots and media.
COPY . /app

# Bind outside loopback so the Cloud Run proxy can reach the process. PORT is
# injected by the platform (8080 by default) and wins over this ENV.
# PUBLIC_HOSTED=1 makes /api/health self-report a public hosted instance.
# LLM_LOCAL_DISABLE=1 is a guard: this lightweight image never launches a local
# llama-server even if a model file is present in the build context.
ENV HOST=0.0.0.0 \
    PORT=8080 \
    PYTHONUNBUFFERED=1 \
    PUBLIC_HOSTED=1 \
    LLM_LOCAL_DISABLE=1

EXPOSE 8080
CMD ["python", "serve.py"]
