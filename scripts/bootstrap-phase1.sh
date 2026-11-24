#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

POSTGRES_DB="${POSTGRES_DB:-nordbrew}"
POSTGRES_USER="${POSTGRES_USER:-nordbrew}"
POSTGRES_PASSWORD="${POSTGRES_PASSWORD:-REDACTED_LOCAL_PASSWORD}"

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

credential_count="$(docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "SELECT count(*) FROM n8n.credentials_entity WHERE name = 'NordBrew PostgreSQL';")"
if [ "${credential_count//[[:space:]]/}" = "0" ]; then
  credential_file="$(mktemp)"
  cleanup() {
    rm -f "$credential_file"
  }
  trap cleanup EXIT

  python3 - "$POSTGRES_DB" "$POSTGRES_USER" "$POSTGRES_PASSWORD" >"$credential_file" <<'PY'
import json
import sys

database, user, password = sys.argv[1:]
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
  docker compose exec -T n8n n8n import:credentials \
    --input=/tmp/nordbrew-credentials.json \
    --include=id,name,type,data
else
  echo "[phase1] PostgreSQL-Credential bereits vorhanden."
fi

workflow_count="$(docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "SELECT count(*) FROM n8n.workflow_entity WHERE name = 'NordBrew · Governance Check v1';")"
if [ "${workflow_count//[[:space:]]/}" = "0" ]; then
  echo "[phase1] Governance-Workflow wird importiert."
else
  echo "[phase1] Governance-Workflow wird aktualisiert."
fi

docker compose exec -T n8n n8n import:workflow \
  --input=/workflows/governance-check.json

workflow_id="$(docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "SELECT id FROM n8n.workflow_entity WHERE name = 'NordBrew · Governance Check v1' ORDER BY \"updatedAt\" DESC LIMIT 1;")"
workflow_id="${workflow_id//[[:space:]]/}"
if [ -z "$workflow_id" ]; then
  echo "[phase1] Workflow wurde nicht importiert." >&2
  exit 1
fi
docker compose exec -T n8n n8n publish:workflow --id="$workflow_id"

echo "[phase1] Starte n8n nach dem Import neu ..."
docker compose restart n8n >/dev/null
echo "[phase1] Bootstrap abgeschlossen."
