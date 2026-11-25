#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

ROLE_MAP_FILE="${ROLE_MAP_FILE:-secrets/discord-role-map.json}"
POSTGRES_DB="${POSTGRES_DB:-nordbrew}"
POSTGRES_USER="${POSTGRES_USER:-nordbrew}"

if [ ! -f "$ROLE_MAP_FILE" ]; then
  echo "[discord] Rollen-Mapping fehlt: $ROLE_MAP_FILE" >&2
  echo "[discord] Lege die lokale Datei anhand von backend/discord/discord-role-map.example.json an." >&2
  exit 1
fi

python3 - "$ROLE_MAP_FILE" <<'PY' | docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -v ON_ERROR_STOP=1
import json
import sys

path = sys.argv[1]
data = json.loads(open(path, encoding="utf-8").read())
provider = data.get("provider")
guild_id = data.get("guild_id")
roles = data.get("roles")
allowed = {
    "ceo",
    "admin_ai_ops",
    "teamlead_sales",
    "teamlead_customer_service",
    "sales",
    "purchasing",
    "customer_service",
    "service_tech",
}
if provider != "discord" or not isinstance(guild_id, str) or not guild_id:
    raise SystemExit("provider muss discord sein und guild_id darf nicht leer sein")
if not isinstance(roles, dict) or set(roles.values()) != allowed:
    raise SystemExit("Das Mapping muss genau die acht NordBrew-Rollen enthalten")

def sql(value):
    return "'" + str(value).replace("'", "''") + "'"

print("BEGIN;")
for external_role_id, role_key in sorted(roles.items()):
    if not external_role_id or not isinstance(external_role_id, str):
        raise SystemExit("Discord role IDs dürfen nicht leer sein")
    print(
        "INSERT INTO governance.external_role_mappings "
        "(provider, guild_id, external_role_id, role_key, active) VALUES "
        f"({sql(provider)}, {sql(guild_id)}, {sql(external_role_id)}, {sql(role_key)}, TRUE) "
        "ON CONFLICT (provider, guild_id, external_role_id) DO UPDATE SET "
        "role_key = EXCLUDED.role_key, active = TRUE, updated_at = now();"
    )
print("COMMIT;")
PY

echo "[discord] Acht Discord-Rollen-Mappings für $ROLE_MAP_FILE importiert."
