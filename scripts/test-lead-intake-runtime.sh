#!/usr/bin/env bash
set -euo pipefail

# Disposable local proof for the website lead contract. It checks the complete
# provider path and the audit metadata, then removes all CRM/governance rows.
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

PROVIDER_URL="${NORDBREW_TEST_PROVIDER_URL:-http://127.0.0.1:8090}"
COMPANY="Audit Intake $(date +%Y%m%d%H%M%S)"
EMAIL="audit-$(date +%s)@example.invalid"
ACCOUNT_ID=""
CONTACT_ID=""
OPPORTUNITY_ID=""

cleanup() {
  if [[ -z "$ACCOUNT_ID" && -z "$OPPORTUNITY_ID" ]]; then
    return
  fi
  docker compose exec -T postgres psql -U nordbrew -d nordbrew -v ON_ERROR_STOP=1 \
    -v account_id="$ACCOUNT_ID" -v contact_id="$CONTACT_ID" -v opportunity_id="$OPPORTUNITY_ID" <<'SQL' >/dev/null
BEGIN;
DELETE FROM governance.due_items WHERE entity = 'pipeline' AND entity_id = :'opportunity_id';
DELETE FROM governance.notifications WHERE entity = 'pipeline' AND entity_id = :'opportunity_id';
DELETE FROM governance.department_chat_messages
 WHERE metadata->>'opportunity_id' = :'opportunity_id'
    OR metadata->>'entity_id' = :'opportunity_id';
DELETE FROM governance.audit_events
 WHERE metadata->>'opportunity_id' = :'opportunity_id';
DELETE FROM crm.opportunity_positions WHERE opportunity_id = :'opportunity_id';
DELETE FROM crm.opportunities WHERE opportunity_id = :'opportunity_id';
DELETE FROM crm.contacts WHERE contact_id = :'contact_id';
DELETE FROM crm.accounts WHERE account_id = :'account_id';
COMMIT;
SQL
}
trap cleanup EXIT

payload="$(python3 -c 'import json,sys; print(json.dumps({"version":"3","source":"website-form","receivedAt":"2026-12-14T00:00:00Z","request":{"company":sys.argv[1],"street":"Auditstraße","houseNumber":"1","postalCode":"10115","city":"Berlin","salutation":"Frau","firstName":"Audit","lastName":"Runner","email":sys.argv[2],"phone":"","website":"audit.example","employees":50,"interests":["purchase","service"],"message":"Runtime audit","consent":True,"recommendation":"NB Office 50"}},ensure_ascii=False))' "$COMPANY" "$EMAIL")"
response="$(curl --silent --show-error --fail --max-time 15 \
  -H 'content-type: application/json' -d "$payload" \
  "$PROVIDER_URL/v1/leads/intake")"

readarray -t ids < <(python3 -c 'import json,sys; b=json.loads(sys.argv[1]); assert b["status"] == "created", b; print(b["account_id"]); print(b["contact_id"]); print(b["opportunity_id"]); assert len(b["positions"]) == 2, b; print("lead response: PASS")' "$response")
ACCOUNT_ID="${ids[0]}"
CONTACT_ID="${ids[1]}"
OPPORTUNITY_ID="${ids[2]}"
printf '%s\n' "${ids[3]}"

audit_count="$(docker compose exec -T postgres psql -U nordbrew -d nordbrew -Atc \
  "SELECT count(*) FROM governance.audit_events WHERE source = 'local-provider-lead-intake' AND metadata->>'opportunity_id' = '$OPPORTUNITY_ID' AND metadata->'positions' IS NOT NULL;")"
[[ "$audit_count" == "1" ]]
echo "lead audit persistence: PASS"
