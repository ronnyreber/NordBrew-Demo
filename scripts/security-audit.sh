#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

NPM_AUDIT_ARGS=(--omit=dev --audit-level=moderate)
if [[ "${NORDBREW_SECURITY_OFFLINE:-0}" == "1" ]]; then
  NPM_AUDIT_ARGS+=(--offline)
  echo "== npm: offline mode =="
fi

echo "== npm: website =="
(cd website && npm audit "${NPM_AUDIT_ARGS[@]}")

echo "== npm: Discord adapter =="
(cd backend/discord && npm audit "${NPM_AUDIT_ARGS[@]}")

missing_scanners=0

if command -v pip-audit >/dev/null 2>&1; then
  echo "== Python =="
  pip-audit -r backend/local-provider/requirements.txt
elif [[ "${NORDBREW_PIP_AUDIT_UVX:-0}" == "1" ]] && command -v uvx >/dev/null 2>&1; then
  echo "== Python (uvx) =="
  uvx --from pip-audit pip-audit -r backend/local-provider/requirements.txt
else
  echo "WARN: pip-audit is not installed; Python dependencies were not audited."
  missing_scanners=1
fi

if command -v trivy >/dev/null 2>&1; then
  echo "== Trivy filesystem scan =="
  trivy fs --scanners vuln,secret,misconfig --exit-code 1 .
elif [[ "${NORDBREW_TRIVY_DOCKER:-0}" == "1" ]] && command -v docker >/dev/null 2>&1; then
  trivy_image="${NORDBREW_TRIVY_IMAGE:-aquasec/trivy:0.58.1}"
  echo "== Trivy filesystem scan (${trivy_image}) =="
  docker run --rm \
    -v "$ROOT_DIR:/repo:ro" \
    -v nordbrew-trivy-cache:/root/.cache/ \
    "$trivy_image" fs --scanners vuln,secret,misconfig --exit-code 1 /repo
else
  echo "WARN: trivy is not installed; repository and image scanning remains open."
  missing_scanners=1
fi

if (( missing_scanners != 0 )); then
  echo "Security audit incomplete: install all optional scanners before release." >&2
  exit 2
fi

echo "Security audit completed for all available scanners."
