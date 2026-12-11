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

exec /docker-entrypoint.sh start
