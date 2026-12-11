#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

docker compose exec -T n8n n8n import:workflow --input=/workflows/company-chat-local.json
docker compose exec -T n8n n8n import:workflow --input=/workflows/contract-create-local.json
docker compose exec -T n8n n8n import:workflow --input=/workflows/offer-actions-local.json
docker compose exec -T n8n n8n import:workflow --input=/workflows/workflow-fehler.json
docker compose exec -T n8n n8n import:workflow --input=/workflows/ausfuehrungen-erfassen.json
for workflow_id in \
  nordbrew-company-chat-local-v1 \
  nordbrew-contract-create-local-v1 \
  nordbrew-offer-actions-local-v1 \
  BoQ0fZWYvmbyz0Pb \
  o5DOPMtZRpYvZpCF; do
  docker compose exec -T n8n n8n publish:workflow --id="$workflow_id"
done
echo "Local Company Chat, Offer Actions and Contract workflows imported and activated."
