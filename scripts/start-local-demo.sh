#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

./scripts/bootstrap-local-demo.sh
./scripts/check-local-demo-env.sh
docker compose --profile self-contained up -d --build

echo "NordBrew local demo is starting. Website: http://localhost:${WEBSITE_PORT:-3000}/chat"
echo "Create the local n8n owner account once at http://localhost:${N8N_HOST_PORT:-4269}/setup"
