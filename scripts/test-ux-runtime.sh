#!/usr/bin/env bash
set -euo pipefail

# Read-only live smoke test for the fixed local demo. Browser screenshots and
# responsive assertions belong to the Chrome-MCP testcase pack; this script
# checks the same backend contract without creating CRM records.
BASE_URL="${NORDBREW_TEST_URL:-http://localhost:3100}"
N8N_URL="${NORDBREW_TEST_N8N_URL:-http://localhost:4269}"
PROVIDER_URL="${NORDBREW_TEST_PROVIDER_URL:-http://localhost:8090}"
COOKIE_JAR="$(mktemp)"
trap 'rm -f "$COOKIE_JAR"' EXIT

for dependency in "$N8N_URL/healthz" "$PROVIDER_URL/health" "$BASE_URL/chat"; do
  ready=""
  for attempt in $(seq 1 30); do
    if ready="$(curl --silent --show-error --fail --max-time 5 "$dependency")"; then
      break
    fi
    ready=""
    sleep 1
  done
  if [[ -z "$ready" ]]; then
    echo "Local dependency did not become ready: $dependency" >&2
    exit 1
  fi
done

json='{"fixture_key":"sales-01"}'
session_ready=""
for attempt in $(seq 1 15); do
  if session_ready="$(curl --silent --show-error --fail --max-time 10 \
    -c "$COOKIE_JAR" -H 'content-type: application/json' \
    -d "$json" "$BASE_URL/api/session")"; then
    break
  fi
  session_ready=""
  sleep 1
done

if [[ -z "$session_ready" ]]; then
  echo "Local website session endpoint did not become ready after 15 attempts." >&2
  exit 1
fi

response=""
for attempt in $(seq 1 15); do
  if response="$(curl --silent --show-error --fail --max-time 15 \
    -b "$COOKIE_JAR" -H 'content-type: application/json' \
    -d '{"question":"Welche Maschine passt für 25 bis 60 Personen?","account_key":"sales-01"}' \
    "$BASE_URL/api/chat")"; then
    break
  fi
  response=""
  sleep 1
done

if [[ -z "$response" ]]; then
  echo "Live chat gateway did not become ready after 15 attempts." >&2
  exit 1
fi

python3 -c 'import json,sys; body=json.loads(sys.argv[1]); assert body.get("ok") is True, body; assert body.get("status") == "answered", body; assert body.get("answer"), body; assert body.get("source_evidence"), body' "$response"
printf '%s\n' "UX/runtime live smoke: PASS ($BASE_URL)"
