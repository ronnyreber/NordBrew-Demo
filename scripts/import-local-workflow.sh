#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

docker compose exec -T n8n n8n import:workflow --input=/workflows/company-chat-local.json
docker compose exec -T n8n n8n import:workflow --input=/workflows/contract-create-local.json
docker compose exec -T n8n n8n import:workflow --input=/workflows/offer-actions-local.json
docker compose exec -T n8n n8n import:workflow --input=/workflows/workflow-fehler.json
docker compose exec -T n8n n8n import:workflow --input=/workflows/ausfuehrungen-erfassen.json
docker compose exec -T n8n n8n import:workflow --input=/workflows/workflow-runs-cleanup.json
for workflow_id in \
  nordbrew-company-chat-local-v1 \
  nordbrew-contract-create-local-v1 \
  nordbrew-offer-actions-local-v1 \
  BoQ0fZWYvmbyz0Pb \
  o5DOPMtZRpYvZpCF \
  nordbrew-workflow-runs-cleanup-v1; do
  docker compose exec -T n8n n8n publish:workflow --id="$workflow_id"
done
for workflow_id in \
  nordbrew-knowledge-query-v1 \
  nordbrew-sales-process-v1 \
  FjZv2RL8T2iS9sTm \
  nordbrew-offer-approval-required-v1 \
  nordbrew-offer-approval-v1 \
  nordbrew-offer-revise-v1 \
  nordbrew-governance-v1 \
  nyeeuYDmeJNFGyJY; do
  docker compose exec -T n8n n8n unpublish:workflow --id="$workflow_id" >/dev/null 2>&1 || true
done
echo "Local Company Chat, Offer Actions, Contract, Error, Collector and Cleanup workflows imported and activated. Connector workflows remain unpublished."
