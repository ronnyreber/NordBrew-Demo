#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "== npm: website =="
(cd website && npm audit --omit=dev --audit-level=moderate)

echo "== npm: Discord adapter =="
(cd backend/discord && npm audit --omit=dev --audit-level=moderate)

if command -v pip-audit >/dev/null 2>&1; then
  echo "== Python =="
  pip-audit -r backend/local-provider/requirements.txt
else
  echo "WARN: pip-audit is not installed; Python dependencies were not audited."
fi

if command -v trivy >/dev/null 2>&1; then
  echo "== Trivy filesystem scan =="
  trivy fs --scanners vuln,secret,misconfig --exit-code 1 .
else
  echo "WARN: trivy is not installed; repository and image scanning remains open."
fi

echo "Security audit completed for all available scanners."
