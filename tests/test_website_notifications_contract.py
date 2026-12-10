#!/usr/bin/env python3
"""Static contract checks for the website notification boundary."""

from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
GET_ROUTE = (ROOT / "website/app/api/notifications/route.ts").read_text()
READ_ROUTE = (ROOT / "website/app/api/notifications/[id]/read/route.ts").read_text()
ENTITIES = (ROOT / "website/lib/entities.ts").read_text()
CRM = (ROOT / "website/lib/crm.ts").read_text()
CRM_ROUTE = (ROOT / "website/app/api/crm/[entity]/route.ts").read_text()


assert "currentAccount" in GET_ROUTE and "currentAccount" in READ_ROUTE
assert "WHERE fixture_user = $1" in GET_ROUTE
assert "unread_count" in GET_ROUTE
assert "ORDER BY read_at NULLS FIRST" in GET_ROUTE
assert "entityPaths" in GET_ROUTE
assert '"/offers"' in GET_ROUTE and '"/contracts"' in GET_ROUTE

# The update is scoped by the server-resolved fixture key and remains
# idempotent through COALESCE(read_at, now()).
assert "COALESCE(read_at, now())" in READ_ROUTE
assert "AND fixture_user = $2" in READ_ROUTE
assert "notificationId" in READ_ROUTE

for entity in ("contacts", "offers", "approvals"):
    assert f"  {entity}: {{" in ENTITIES
assert "readOnly?: boolean" in ENTITIES
assert "listContacts" in CRM and "listOffers" in CRM and "listApprovals" in CRM
assert "Diese Liste wird über einen eigenen Fachprozess geändert." in CRM_ROUTE

print("website notifications contract: PASS")
