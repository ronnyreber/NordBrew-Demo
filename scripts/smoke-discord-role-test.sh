#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

ROLE_MAP_FILE="${ROLE_MAP_FILE:-tests/fixtures/discord-role-map.test.json}"
export ROLE_MAP_FILE

echo "[discord] Starte PostgreSQL und n8n ..."
docker compose up -d postgres n8n >/dev/null
./scripts/bootstrap-phase1.sh
./scripts/configure-discord-roles.sh
python3 tests/test_discord_contract.py
python3 tests/test_role_matrix.py
echo "[discord] Lokale Discord-Rollenmatrix: PASS"
