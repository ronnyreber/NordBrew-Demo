#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

# MSYS_NO_PATHCONV stops Git Bash on Windows from rewriting arguments such as
# --input=/tmp/... into Windows paths. It is deliberately absent in front of
# "docker compose cp": there the source path must be rewritten, and Git Bash
# leaves the target after "n8n:" alone anyway. No effect on Linux and macOS.

POSTGRES_DB="${POSTGRES_DB:-nordbrew}"
POSTGRES_USER="${POSTGRES_USER:-nordbrew}"
export POSTGRES_PASSWORD="${POSTGRES_PASSWORD:?Set POSTGRES_PASSWORD in the environment first}"
export N8N_ADAPTER_SHARED_SECRET="${N8N_ADAPTER_SHARED_SECRET:?Set N8N_ADAPTER_SHARED_SECRET in the environment first}"

echo "[phase1] Starte PostgreSQL und n8n ..."
docker compose up -d postgres n8n

echo "[phase1] Warte auf PostgreSQL ..."
for _ in $(seq 1 30); do
  if docker compose exec -T postgres pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done
docker compose exec -T postgres pg_isready -U "$POSTGRES_USER" -d "$POSTGRES_DB" >/dev/null

echo "[phase1] Wende idempotente Governance-Migration an ..."
docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -v ON_ERROR_STOP=1 -f - < backend/admin/db/03-role-compliance.sql

echo "[phase1] Wende Knowledge-/Sales-Migration an ..."
docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -v ON_ERROR_STOP=1 -f - < backend/admin/db/05-knowledge-sales.sql

echo "[phase1] Wende Workflow-Run-Migration an ..."
docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -v ON_ERROR_STOP=1 -f - < backend/admin/db/06-workflow-runs.sql

echo "[phase1] Wende Angebotsfreigabe-Policy und Benachrichtigungs-Migration an ..."
docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -v ON_ERROR_STOP=1 -f - < backend/admin/db/06-offer-approval-policy.sql
docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -v ON_ERROR_STOP=1 -f - < backend/admin/db/07-offer-approval-notifications.sql

echo "[phase1] Wende normalisiertes lokales Datenmodell an ..."
docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" \
  -v ON_ERROR_STOP=1 -f - < backend/admin/db/09-local-domain.sql

credential_count="$(docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "SELECT count(*) FROM n8n.credentials_entity WHERE name = 'NordBrew PostgreSQL';")"
if [ "${credential_count//[[:space:]]/}" = "0" ]; then
  credential_file="$(mktemp)"
  cleanup() {
    rm -f "$credential_file"
  }
  trap cleanup EXIT

  python3 - "$POSTGRES_DB" "$POSTGRES_USER" >"$credential_file" <<'PY'
import json
import sys

import os
database, user = sys.argv[1:]
password = os.environ["POSTGRES_PASSWORD"]
print(json.dumps([{
    "id": "nordbrew-postgres",
    "name": "NordBrew PostgreSQL",
    "type": "postgres",
    "data": {
        "host": "postgres",
        "port": 5432,
        "database": database,
        "user": user,
        "password": password,
        "ssl": "disable",
        "allowUnauthorizedCerts": False,
        "connectionTimeout": 10000
    }
}]))
PY

  docker compose cp "$credential_file" n8n:/tmp/nordbrew-credentials.json
  MSYS_NO_PATHCONV=1 docker compose exec -T n8n n8n import:credentials \
    --input=/tmp/nordbrew-credentials.json \
    --include=id,name,type,data
else
  echo "[phase1] PostgreSQL-Credential bereits vorhanden."
fi

adapter_credential_count="$(docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "SELECT count(*) FROM n8n.credentials_entity WHERE name = 'NordBrew Discord Adapter';")"
if [ "${adapter_credential_count//[[:space:]]/}" = "0" ]; then
  adapter_credential_file="$(mktemp)"
  cleanup_adapter_credential() {
    rm -f "$adapter_credential_file"
  }
  trap cleanup_adapter_credential EXIT

  python3 - >"$adapter_credential_file" <<'PY'
import json
import os

secret = os.environ["N8N_ADAPTER_SHARED_SECRET"]
print(json.dumps([{
    "id": "nordbrew-discord-adapter",
    "name": "NordBrew Discord Adapter",
    "type": "httpHeaderAuth",
    "data": {
        "name": "x-nordbrew-adapter-secret",
        "value": secret,
    },
}]))
PY

  docker compose cp "$adapter_credential_file" n8n:/tmp/nordbrew-adapter-credential.json
  MSYS_NO_PATHCONV=1 docker compose exec -T n8n n8n import:credentials \
    --input=/tmp/nordbrew-adapter-credential.json \
    --include=id,name,type,data
else
  echo "[phase1] Discord-Adapter-Credential bereits vorhanden."
fi

echo "[phase1] Starte n8n nach dem Credential-Import neu ..."
docker compose restart n8n >/dev/null

workflow_count="$(docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "SELECT count(*) FROM n8n.workflow_entity WHERE name = 'NordBrew · Governance Check v1/v2';")"
if [ "${workflow_count//[[:space:]]/}" = "0" ]; then
  echo "[phase1] Governance-Workflow wird importiert."
else
  echo "[phase1] Governance-Workflow wird aktualisiert."
fi

MSYS_NO_PATHCONV=1 docker compose exec -T n8n n8n import:workflow \
  --input=/workflows/governance-check.json

echo "[phase1] Importiere Companychat-, Knowledge-, Sales- und Angebotsworkflows ..."
MSYS_NO_PATHCONV=1 docker compose exec -T n8n n8n import:workflow \
  --input=/workflows/knowledge-query.json
MSYS_NO_PATHCONV=1 docker compose exec -T n8n n8n import:workflow \
  --input=/workflows/sales-process.json
MSYS_NO_PATHCONV=1 docker compose exec -T n8n n8n import:workflow \
  --input=/workflows/angebot-erstellen.json
MSYS_NO_PATHCONV=1 docker compose exec -T n8n n8n import:workflow \
  --input=/workflows/offer-approval-required.json
MSYS_NO_PATHCONV=1 docker compose exec -T n8n n8n import:workflow \
  --input=/workflows/offer-approval.json
MSYS_NO_PATHCONV=1 docker compose exec -T n8n n8n import:workflow \
  --input=/workflows/offer-revise.json
MSYS_NO_PATHCONV=1 docker compose exec -T n8n n8n import:workflow \
  --input=/workflows/workflow-fehler.json
MSYS_NO_PATHCONV=1 docker compose exec -T n8n n8n import:workflow \
  --input=/workflows/ausfuehrungen-erfassen.json
MSYS_NO_PATHCONV=1 docker compose exec -T n8n n8n import:workflow \
  --input=/workflows/workflow-runs-cleanup.json

sheets_trigger_credential_count="$(docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "SELECT count(*) FROM n8n.credentials_entity WHERE type = 'googleSheetsTriggerOAuth2Api';")"
if [ "${sheets_trigger_credential_count//[[:space:]]/}" = "0" ]; then
  echo "[phase1] Google-Sheets-Trigger-Credential fehlt; Angebotserstellung bleibt deaktiviert, bis Google Vertrieb Drive Account angelegt ist."
else
  echo "[phase1] Google-Sheets-Trigger-Credential vorhanden; Angebotserstellung wird veröffentlicht."
fi

for workflow_name in \
  "NordBrew · Knowledge Query v1" \
  "NordBrew · Sales Draft and Approval v1" \
  "NordBrew · Offer Approval Required Notification v1" \
  "NordBrew · Offer Approval Gate v1" \
  "NordBrew · Offer Revision v1" \
  "NordBrew · Workflow-Fehler melden v1" \
  "NordBrew · Ausführungen erfassen v1" \
  "NordBrew · Workflow-Läufe aufräumen v1"; do
  workflow_id="$(docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "SELECT id FROM n8n.workflow_entity WHERE name = '$workflow_name' ORDER BY \"updatedAt\" DESC LIMIT 1;")"
  workflow_id="${workflow_id//[[:space:]]/}"
  if [ -z "$workflow_id" ]; then
    echo "[phase1] Workflow nicht gefunden: $workflow_name" >&2
    exit 1
  fi
  MSYS_NO_PATHCONV=1 docker compose exec -T n8n n8n publish:workflow --id="$workflow_id"
done

angebot_workflow_id="$(docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "SELECT id FROM n8n.workflow_entity WHERE name = 'NordBrew · Angebot erstellen v1' ORDER BY \"updatedAt\" DESC LIMIT 1;")"
angebot_workflow_id="${angebot_workflow_id//[[:space:]]/}"
if [ -n "$angebot_workflow_id" ]; then
  if [ "${sheets_trigger_credential_count//[[:space:]]/}" = "0" ]; then
    MSYS_NO_PATHCONV=1 docker compose exec -T n8n n8n unpublish:workflow --id="$angebot_workflow_id"
  else
    MSYS_NO_PATHCONV=1 docker compose exec -T n8n n8n publish:workflow --id="$angebot_workflow_id"
  fi
fi

echo "[phase1] Archiviere veraltete doppelte Angebotsworkflows ..."
# Keep old execution history for the demo audit, but remove duplicate entries
# from the active n8n view. The canonical IDs are the repo-owned exports.
docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1 -c "
  UPDATE n8n.workflow_entity
     SET active = false, \"isArchived\" = true, \"updatedAt\" = CURRENT_TIMESTAMP
   WHERE (name = 'NordBrew · Angebot erstellen v1' AND id <> 'FjZv2RL8T2iS9sTm')
      OR (name = 'NordBrew · Offer Approval Gate v1' AND id <> 'nordbrew-offer-approval-v1')
      OR (name = 'NordBrew · Offer Approval Required Notification v1' AND id <> 'nordbrew-offer-approval-required-v1');"

workflow_id="$(docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "SELECT id FROM n8n.workflow_entity WHERE name = 'NordBrew · Governance Check v1/v2' ORDER BY \"updatedAt\" DESC LIMIT 1;")"
workflow_id="${workflow_id//[[:space:]]/}"
if [ -z "$workflow_id" ]; then
  echo "[phase1] Workflow wurde nicht importiert." >&2
  exit 1
fi
MSYS_NO_PATHCONV=1 docker compose exec -T n8n n8n publish:workflow --id="$workflow_id"

echo "[phase1] Starte n8n nach dem Import neu ..."
docker compose restart n8n >/dev/null
echo "[phase1] Bootstrap abgeschlossen."
