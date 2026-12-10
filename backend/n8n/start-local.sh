#!/bin/sh
set -eu

workflow_exists() {
  workflow_id="$1"
  n8n list:workflow 2>/dev/null \
    | awk -F '|' '{print $1}' \
    | grep -Fx "$workflow_id" >/dev/null 2>&1
}

ensure_workflow() {
  workflow_id="$1"
  workflow_file="$2"

  if workflow_exists "$workflow_id"; then
    n8n publish:workflow --id="$workflow_id"
  else
    n8n import:workflow --input="$workflow_file"
    n8n publish:workflow --id="$workflow_id"
  fi
}

# Import and publish before the server starts so webhook routes are registered
# during the first normal n8n startup. This keeps the local demo self-contained
# without a separate bootstrap container or a manual import step.
ensure_workflow nordbrew-company-chat-local-v1 /workflows/company-chat-local.json
ensure_workflow nordbrew-contract-create-local-v1 /workflows/contract-create-local.json
ensure_workflow nordbrew-offer-actions-local-v1 /workflows/offer-actions-local.json
ensure_workflow nordbrew-due-items-process-local-v1 /workflows/due-items-process-local.json

exec /docker-entrypoint.sh start
