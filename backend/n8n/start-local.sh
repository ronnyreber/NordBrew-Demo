#!/bin/sh
set -eu

ensure_workflow() {
  workflow_id="$1"
  workflow_file="$2"

  # n8n's import is idempotent for exported workflow IDs: it replaces the
  # current draft instead of creating a second workflow. Always importing here
  # keeps the self-contained demo in sync after a normal compose restart.
  n8n import:workflow --input="$workflow_file"
  n8n publish:workflow --id="$workflow_id"
}

# Import and publish before the server starts so webhook routes are registered
# during the first normal n8n startup. This keeps the local demo self-contained
# without a separate bootstrap container or a manual import step.
ensure_workflow nordbrew-company-chat-local-v1 /workflows/company-chat-local.json
ensure_workflow nordbrew-contract-create-local-v1 /workflows/contract-create-local.json
ensure_workflow nordbrew-offer-actions-local-v1 /workflows/offer-actions-local.json
ensure_workflow nordbrew-due-items-process-local-v1 /workflows/due-items-process-local.json
ensure_workflow BoQ0fZWYvmbyz0Pb /workflows/workflow-fehler.json
ensure_workflow o5DOPMtZRpYvZpCF /workflows/ausfuehrungen-erfassen.json
ensure_workflow nordbrew-workflow-runs-cleanup-v1 /workflows/workflow-runs-cleanup.json

# The self-contained demo must not execute connector workflows left in an
# existing n8n volume. They remain available for a later integration profile,
# but are unpublished here so missing Google/Discord credentials cannot create
# misleading operational failures.
disable_connector_workflow() {
  n8n unpublish:workflow --id="$1" >/dev/null 2>&1 || true
}

disable_connector_workflow nordbrew-knowledge-query-v1
disable_connector_workflow nordbrew-sales-process-v1
disable_connector_workflow FjZv2RL8T2iS9sTm
disable_connector_workflow nordbrew-offer-approval-required-v1
disable_connector_workflow nordbrew-offer-approval-v1
disable_connector_workflow nordbrew-offer-revise-v1
disable_connector_workflow nordbrew-governance-v1
disable_connector_workflow nyeeuYDmeJNFGyJY

exec /docker-entrypoint.sh start
