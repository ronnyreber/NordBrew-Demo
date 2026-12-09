#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

[[ -f .env ]] || {
  echo "Missing .env. Run ./scripts/bootstrap-local-demo.sh first." >&2
  exit 1
}

if git ls-files --error-unmatch .env >/dev/null 2>&1; then
  echo ".env is tracked; remove it from version control before continuing." >&2
  exit 1
fi

mode="$(stat -c '%a' .env 2>/dev/null || stat -f '%Lp' .env)"
[[ "$mode" == "600" ]] || {
  echo ".env must have mode 600; run chmod 600 .env." >&2
  exit 1
}

for key in POSTGRES_PASSWORD N8N_ENCRYPTION_KEY N8N_ADAPTER_SHARED_SECRET; do
  value="$(sed -n "s/^${key}=//p" .env | tail -n 1)"
  if [[ ${#value} -lt 32 || "$value" == change_me* || "$value" == __* ]]; then
    echo "$key is missing or still a placeholder in .env." >&2
    exit 1
  fi
done

echo "Local demo environment: PASS"
