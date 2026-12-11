#!/usr/bin/env python3
"""Static checks for server-side role-scoped CRM reads."""

from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ACCESS = (ROOT / "website/lib/access.ts").read_text()
CRM = (ROOT / "website/lib/crm.ts").read_text()
RECORD = (ROOT / "website/lib/record.ts").read_text()
WRITE_ROUTE = (ROOT / "website/app/api/crm/[entity]/route.ts").read_text()
ENTITIES = (ROOT / "website/lib/entities.ts").read_text()

assert "fixture_user_owner_map" in ACCESS
assert "owner_key" in ACCESS
assert 'account.role_key !== "sales"' in ACCESS
assert '"teamlead_sales", "ceo", "admin_ai_ops"' in ACCESS
assert 'entity === "products"' in CRM
assert "ownerReadScope" in CRM
assert "request.account" in CRM
assert "account" in CRM.split("listAccounts", 1)[1]
assert "ownerReadScope" in RECORD
assert "genericWriteScope" in ACCESS
assert "canCreateGenericRow" in WRITE_ROUTE
assert "rejectGenericWrite" in WRITE_ROUTE
assert "owner = (SELECT owner_key" in ACCESS
# Products and contacts are now writable (central catalogue / contact book);
# offers and approvals stay read-only, driven by their own business process.
assert 'readOnly: true' not in ENTITIES[ENTITIES.index('products:'):ENTITIES.index('contacts:')]
assert 'readOnly: true' not in ENTITIES[ENTITIES.index('contacts:'):ENTITIES.index('offers:')]
assert 'readOnly: true' in ENTITIES[ENTITIES.index('offers:'):ENTITIES.index('approvals:')]
assert "isWritableEntity" in ACCESS
for function_name in ("accountRecord", "opportunityRecord", "contactRecord", "offerRecord", "contractRecord"):
    assert f"{function_name}(id: string, account" in RECORD

print("website role scope contract: PASS")
