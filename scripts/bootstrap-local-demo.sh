#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if [[ -f .env ]]; then
  echo ".env exists; leaving it unchanged. Run scripts/check-local-demo-env.sh to validate it."
  exit 0
fi

command -v openssl >/dev/null 2>&1 || {
  echo "openssl is required to generate local demo secrets." >&2
  exit 1
}

cp .env.example .env

set_env_value() {
  local key="$1"
  local value="$2"
  sed -i "s|^${key}=.*$|${key}=${value}|" .env
}

set_env_value POSTGRES_PASSWORD "$(openssl rand -hex 32)"
set_env_value N8N_ENCRYPTION_KEY "$(openssl rand -hex 32)"
set_env_value N8N_ADAPTER_SHARED_SECRET "$(openssl rand -hex 32)"
chmod 600 .env

echo "Created .env with fresh local-only secrets (values were not printed)."
echo "Next: ./scripts/start-local-demo.sh"
