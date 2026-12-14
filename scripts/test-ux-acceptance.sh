#!/usr/bin/env bash
set -euo pipefail

# Disposable local acceptance run for UC-04/UC-05. It never uses an external
# connector and removes the marked opportunity, generated documents, CRM rows,
# notifications, due items and (when Mailpit was empty beforehand) drafts.
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

PROVIDER_URL="${NORDBREW_TEST_PROVIDER_URL:-http://localhost:8090}"
OPPORTUNITY_ID="OP-TEST-AUDIT-$(date +%Y%m%d%H%M%S)"
OFFER_ID=""
CONTRACT_ID=""
MAILPIT_URL="${NORDBREW_TEST_MAILPIT_URL:-http://localhost:8025}"
MAILPIT_BEFORE="$(curl --silent --show-error --fail --max-time 10 "$MAILPIT_URL/api/v1/messages" | python3 -c 'import json,sys; print(json.load(sys.stdin)["count"])')"

cleanup() {
  docker compose exec -T postgres psql -U nordbrew -d nordbrew -v ON_ERROR_STOP=1 \
    -v opportunity_id="$OPPORTUNITY_ID" -v offer_id="$OFFER_ID" -v contract_id="$CONTRACT_ID" <<'SQL' >/dev/null
BEGIN;
DELETE FROM governance.due_items WHERE entity_id IN (:'offer_id', :'contract_id');
DELETE FROM governance.notifications WHERE entity_id IN (:'offer_id', :'contract_id');
DELETE FROM governance.approval_actions WHERE entity_id = :'offer_id';
DELETE FROM governance.offer_dispatch_actions WHERE offer_id = :'offer_id';
DELETE FROM governance.contract_dispatch_actions WHERE contract_id = :'contract_id';
DELETE FROM crm.contract_positions WHERE contract_id = :'contract_id';
DELETE FROM crm.contracts WHERE contract_id = :'contract_id';
DELETE FROM crm.offer_positions WHERE offer_id = :'offer_id';
DELETE FROM crm.offers WHERE offer_id = :'offer_id';
DELETE FROM crm.opportunity_positions WHERE opportunity_id = :'opportunity_id';
DELETE FROM crm.opportunities WHERE opportunity_id = :'opportunity_id';
COMMIT;
SQL
  if [[ -n "$OFFER_ID" || -n "$CONTRACT_ID" ]]; then
    docker compose exec -T local-provider sh -c \
      "rm -f /app/data/documents/${OFFER_ID}* /app/data/documents/${CONTRACT_ID}*"
  fi
  if [[ "$MAILPIT_BEFORE" == "0" ]]; then
    curl --silent --show-error --fail --max-time 10 -X DELETE "$MAILPIT_URL/api/v1/messages" >/dev/null || true
  fi
}
trap cleanup EXIT

json_field() {
  python3 -c 'import json,sys; value=json.load(sys.stdin); print(value[sys.argv[1]])' "$1"
}

assert_status() {
  local expected="$1"
  python3 -c 'import json,sys; b=json.load(sys.stdin); assert b.get("status")==sys.argv[1], b; print(b.get("status"))' "$expected"
}

docker compose exec -T postgres psql -U nordbrew -d nordbrew -v ON_ERROR_STOP=1 \
  -v opportunity_id="$OPPORTUNITY_ID" <<'SQL' >/dev/null
INSERT INTO crm.opportunities
  (opportunity_id, customer_id, account_id, title, phase, status, owner, notes, discount_percent, source)
VALUES
  (:'opportunity_id', 'KD-0001', 'AC-0001', 'Audit UC04 UC05',
   'Bedarfsanalyse', 'offen', 's.mertens', 'Disposable audit fixture', 5,
   'audit-2026-12-10');
SQL

sales='{"fixture_user":"sales-01","role_key":"sales"}'
lead='{"fixture_user":"sales-lead-01","role_key":"teamlead_sales"}'

curl --silent --show-error --fail --max-time 15 \
  -H 'content-type: application/json' \
  -d "{\"operation\":\"add_position\",\"opportunity_id\":\"$OPPORTUNITY_ID\",\"product_id\":\"PR-002\",\"pricing_type\":\"purchase\",\"quantity\":1,\"discount_percent\":5,\"principal\":$sales}" \
  "$PROVIDER_URL/v1/opportunities/action" | assert_status position_added >/dev/null

created="$(curl --silent --show-error --fail --max-time 15 \
  -H 'content-type: application/json' \
  -d "{\"operation\":\"create_offer\",\"opportunity_id\":\"$OPPORTUNITY_ID\",\"principal\":$sales}" \
  "$PROVIDER_URL/v1/opportunities/action")"
assert_status offer_created <<<"$created" >/dev/null
OFFER_ID="$(printf '%s' "$created" | json_field offer_id)"

wrong="$(curl --silent --show-error --max-time 15 \
  -H 'content-type: application/json' \
  -d "{\"operation\":\"approve\",\"offer_id\":\"$OFFER_ID\",\"revision\":1,\"action_key\":\"audit-wrong-$OFFER_ID\",\"principal\":$sales}" \
  "$PROVIDER_URL/v1/offers/action")"
[[ "$(printf '%s' "$wrong" | json_field status)" == "denied" ]]

approve_payload="{\"operation\":\"approve\",\"offer_id\":\"$OFFER_ID\",\"revision\":1,\"action_key\":\"audit-approve-$OFFER_ID\",\"principal\":$lead}"
curl --silent --show-error --fail --max-time 15 -H 'content-type: application/json' -d "$approve_payload" "$PROVIDER_URL/v1/offers/action" | assert_status approved >/dev/null
curl --silent --show-error --fail --max-time 15 -H 'content-type: application/json' -d "$approve_payload" "$PROVIDER_URL/v1/offers/action" | python3 -c 'import json,sys; assert json.load(sys.stdin).get("idempotent") is True' 

send_payload="{\"operation\":\"send\",\"offer_id\":\"$OFFER_ID\",\"revision\":1,\"action_key\":\"audit-send-$OFFER_ID\",\"principal\":$sales}"
curl --silent --show-error --fail --max-time 15 -H 'content-type: application/json' -d "$send_payload" "$PROVIDER_URL/v1/offers/action" | python3 -c 'import json,sys; b=json.load(sys.stdin); assert b["status"] in {"drafted", "redrafted"} and b["attachments"]'
curl --silent --show-error --fail --max-time 15 -H 'content-type: application/json' -d "$send_payload" "$PROVIDER_URL/v1/offers/action" | python3 -c 'import json,sys; assert json.load(sys.stdin).get("idempotent") is True'

curl --silent --show-error --fail --max-time 15 -H 'content-type: application/json' \
  -d "{\"operation\":\"revise\",\"offer_id\":\"$OFFER_ID\",\"revision\":1,\"discount\":6,\"reason\":\"Audit-Revision\",\"principal\":$sales}" \
  "$PROVIDER_URL/v1/offers/action" | python3 -c 'import json,sys; b=json.load(sys.stdin); assert b["status"]=="revised" and b["revision"]==2 and b["approval_status"]=="ausstehend"'
curl --silent --show-error --fail --max-time 15 -H 'content-type: application/json' \
  -d "{\"operation\":\"reject\",\"offer_id\":\"$OFFER_ID\",\"revision\":2,\"reason\":\"Audit-Reject\",\"action_key\":\"audit-reject-$OFFER_ID\",\"principal\":$lead}" \
  "$PROVIDER_URL/v1/offers/action" | assert_status rejected >/dev/null

contract="$(curl --silent --show-error --fail --max-time 15 -H 'content-type: application/json' \
  -d "{\"offer_id\":\"$OFFER_ID\",\"revision\":1,\"principal\":$lead}" \
  "$PROVIDER_URL/v1/contracts/create")"
assert_status created <<<"$contract" >/dev/null
CONTRACT_ID="$(printf '%s' "$contract" | json_field contract_id)"
contract_send="{\"operation\":\"send\",\"contract_id\":\"$CONTRACT_ID\",\"revision\":1,\"action_key\":\"audit-contract-send-$CONTRACT_ID\",\"principal\":$lead}"
curl --silent --show-error --fail --max-time 15 -H 'content-type: application/json' -d "$contract_send" "$PROVIDER_URL/v1/contracts/action" | python3 -c 'import json,sys; b=json.load(sys.stdin); assert b["status"] in {"drafted", "redrafted"} and b["attachments"]'
curl --silent --show-error --fail --max-time 15 -H 'content-type: application/json' -d "$contract_send" "$PROVIDER_URL/v1/contracts/action" | python3 -c 'import json,sys; assert json.load(sys.stdin).get("idempotent") is True'

printf '%s\n' "UX/UC-04/UC-05 acceptance: PASS ($OFFER_ID, $CONTRACT_ID)"
