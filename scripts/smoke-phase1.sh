#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

N8N_HOST_PORT="${N8N_HOST_PORT:-4269}"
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
  -d '{"version":"1","fixture_user":"admin-01","resource":"accounts","action":"read","context":{}}' \
  -o "$DENY_FILE" -w '%{http_code}')"
if [ "$status" != "200" ]; then
  echo "[phase1] Verweigerter Test-Request lieferte HTTP $status." >&2
  cat "$DENY_FILE" >&2 || true
  exit 1
fi

read -r ALLOW_ID DENY_ID < <(node - "$ALLOW_FILE" "$DENY_FILE" <<'JS'
const fs = require('fs');
const [allowPfad, denyPfad] = process.argv.slice(2);
const allow = JSON.parse(fs.readFileSync(allowPfad, 'utf8'));
const deny = JSON.parse(fs.readFileSync(denyPfad, 'utf8'));

const pruefe = (bedingung, meldung, nutzlast) => {
  if (!bedingung) {
    console.error(meldung, JSON.stringify(nutzlast));
    process.exit(1);
  }
};

pruefe(allow.decision === 'allow', 'Erwartet: decision allow.', allow);
pruefe(allow.role === 'sales', 'Erwartet: role sales.', allow);
pruefe(allow.visible_fields.includes('availability'), 'Erwartet: availability in visible_fields.', allow);
pruefe(deny.decision === 'deny', 'Erwartet: decision deny.', deny);
pruefe(deny.role === 'admin_ai_ops', 'Erwartet: role admin_ai_ops.', deny);
pruefe(deny.visible_fields.length === 0, 'Erwartet: leere visible_fields.', deny);
pruefe(Boolean(allow.correlation_id && deny.correlation_id), 'Erwartet: correlation_id in beiden Antworten.', [allow, deny]);

console.log(allow.correlation_id, deny.correlation_id);
JS
)

audit_count="$(docker compose exec -T postgres psql -U "${POSTGRES_USER:-nordbrew}" -d "${POSTGRES_DB:-nordbrew}" -tAc "SELECT count(*) FROM governance.audit_events WHERE correlation_id IN ('$ALLOW_ID'::uuid, '$DENY_ID'::uuid);")"
if [ "${audit_count//[[:space:]]/}" != "2" ]; then
  echo "[phase1] Erwartete 2 Audit-Ereignisse, gefunden: $audit_count" >&2
  exit 1
fi

echo "[phase1] PASS: allow, deny und 2 Audit-Ereignisse verifiziert."
