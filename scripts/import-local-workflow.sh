#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

docker compose exec -T n8n n8n import:workflow --input=/workflows/company-chat-local.json
docker compose exec -T n8n n8n import:workflow --input=/workflows/contract-create-local.json
echo "Local Company Chat and Local Contract workflows imported. Activate them once in n8n."
