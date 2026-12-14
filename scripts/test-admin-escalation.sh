#!/usr/bin/env bash
set -euo pipefail

# Disposable local proof that an unresolvable due recipient produces an
# internal admin notification and leaves the due item retryable. This is the
# local equivalent of the later external escalation connector.
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

PROVIDER_URL="${NORDBREW_TEST_PROVIDER_URL:-http://127.0.0.1:8090}"
ENTITY_ID="OP-ADMIN-ESCALATION-$(date +%Y%m%d%H%M%S)"
CORRELATION_ID="$(python3 -c 'import uuid; print(uuid.uuid4())')"

cleanup() {
  docker compose exec -T postgres psql -U nordbrew -d nordbrew -v ON_ERROR_STOP=1 \
    -v entity_id="$ENTITY_ID" <<'SQL' >/dev/null
BEGIN;
DELETE FROM governance.notifications
 WHERE entity = 'pipeline' AND entity_id = :'entity_id';
DELETE FROM governance.department_chat_messages
 WHERE metadata->>'due_id' IN (
     SELECT due_id::text FROM governance.due_items
      WHERE entity = 'pipeline' AND entity_id = :'entity_id'
 );
DELETE FROM governance.due_items
 WHERE entity = 'pipeline' AND entity_id = :'entity_id';
COMMIT;
SQL
}
trap cleanup EXIT

docker compose exec -T postgres psql -U nordbrew -d nordbrew -v ON_ERROR_STOP=1 \
  -v entity_id="$ENTITY_ID" -v correlation_id="$CORRELATION_ID" <<'SQL' >/dev/null
INSERT INTO governance.due_items
    (due_at, entity, entity_id, kind, stage, recipient_kind, recipient_key,
     correlation_id, metadata)
VALUES
    (now() - interval '1 minute', 'pipeline', :'entity_id', 'offer_no_reply', 1,
     'fixture_user', 'missing-demo-recipient', :'correlation_id'::uuid,
     '{"title":"Admin-Eskalationstest","body":"Absichtlich nicht auflösbarer Empfänger"}'::jsonb);
SQL

response="$(curl --silent --show-error --fail --max-time 15 \
  -H 'content-type: application/json' -d '{"limit":10}' \
  "$PROVIDER_URL/v1/due-items/process")"

python3 -c 'import json,sys; body=json.loads(sys.argv[1]); error=body["errors"][0]; assert body["status"] == "processed", body; assert len(body["errors"]) == 1, body; assert len(error["admin_notification_ids"]) == 1, body; print("admin escalation response: PASS")' "$response"

admin_count="$(docker compose exec -T postgres psql -U nordbrew -d nordbrew -Atc \
  "SELECT count(*) FROM governance.notifications WHERE fixture_user = 'admin-01' AND entity = 'pipeline' AND entity_id = '$ENTITY_ID' AND kind = 'escalation';")"
[[ "$admin_count" == "1" ]]

retryable="$(docker compose exec -T postgres psql -U nordbrew -d nordbrew -Atc \
  "SELECT count(*) FROM governance.due_items WHERE entity = 'pipeline' AND entity_id = '$ENTITY_ID' AND fired_at IS NULL AND resolved_at IS NULL;")"
[[ "$retryable" == "1" ]]

echo "admin escalation persistence: PASS"
