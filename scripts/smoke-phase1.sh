#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

N8N_HOST_PORT="${N8N_HOST_PORT:-4269}"
N8N_ADAPTER_SHARED_SECRET="${N8N_ADAPTER_SHARED_SECRET:?Set N8N_ADAPTER_SHARED_SECRET in the environment first}"
ENDPOINT="http://127.0.0.1:${N8N_HOST_PORT}/webhook/nordbrew/governance/check"
ALLOW_FILE="$(mktemp)"
DENY_FILE="$(mktemp)"
cleanup() {
  rm -f "$ALLOW_FILE" "$DENY_FILE"
}
trap cleanup EXIT

echo "[phase1] Warte auf den aktiven n8n-Webhook ..."
ready=0
for _ in $(seq 1 30); do
  status="$(curl --silent --show-error --max-time 5 \
    -X POST "$ENDPOINT" \
    -H 'Content-Type: application/json' \
    -H "x-nordbrew-adapter-secret: ${N8N_ADAPTER_SHARED_SECRET}" \
    -d '{"version":"1","fixture_user":"sales-01","resource":"product_catalog","action":"read","context":{}}' \
    -o "$ALLOW_FILE" -w '%{http_code}' || true)"
  if [ "$status" = "200" ]; then
    ready=1
    break
  fi
  sleep 1
done
if [ "$ready" != "1" ]; then
  echo "[phase1] n8n-Webhook wurde nicht rechtzeitig aktiv." >&2
  cat "$ALLOW_FILE" >&2 || true
  exit 1
fi

echo "[phase1] Verweigerten Zugriff prüfen ..."
status="$(curl --silent --show-error --max-time 15 \
  -X POST "$ENDPOINT" \
  -H 'Content-Type: application/json' \
  -H "x-nordbrew-adapter-secret: ${N8N_ADAPTER_SHARED_SECRET}" \
  -d '{"version":"1","fixture_user":"admin-01","resource":"accounts","action":"read","context":{}}' \
  -o "$DENY_FILE" -w '%{http_code}')"
if [ "$status" != "200" ]; then
  echo "[phase1] Verweigerter Test-Request lieferte HTTP $status." >&2
  cat "$DENY_FILE" >&2 || true
  exit 1
fi

# tr strips the CR that Python appends to the line on Windows.
read -r ALLOW_ID DENY_ID < <(python3 - "$ALLOW_FILE" "$DENY_FILE" <<'PY' | tr -d '\r'
import json
import sys

allow = json.loads(open(sys.argv[1], encoding="utf-8").read())
deny = json.loads(open(sys.argv[2], encoding="utf-8").read())

assert allow["decision"] == "allow", allow
assert allow["role"] == "sales", allow
assert "availability" in allow["visible_fields"], allow
assert deny["decision"] == "deny", deny
assert deny["role"] == "admin_ai_ops", deny
assert deny["visible_fields"] == [], deny
assert allow["correlation_id"] and deny["correlation_id"], (allow, deny)
print(allow["correlation_id"], deny["correlation_id"])
PY
)

audit_count="$(docker compose exec -T postgres psql -U "${POSTGRES_USER:-nordbrew}" -d "${POSTGRES_DB:-nordbrew}" -tAc "SELECT count(*) FROM governance.audit_events WHERE correlation_id IN ('$ALLOW_ID'::uuid, '$DENY_ID'::uuid);")"
if [ "${audit_count//[[:space:]]/}" != "2" ]; then
  echo "[phase1] Erwartete 2 Audit-Ereignisse, gefunden: $audit_count" >&2
  exit 1
fi

echo "[phase1] PASS: allow, deny und 2 Audit-Ereignisse verifiziert."
