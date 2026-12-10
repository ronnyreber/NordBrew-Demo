#!/usr/bin/env python3
"""Static checks for server-side role-scoped CRM reads."""

from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
ACCESS = (ROOT / "website/lib/access.ts").read_text()
CRM = (ROOT / "website/lib/crm.ts").read_text()
RECORD = (ROOT / "website/lib/record.ts").read_text()

assert "fixture_user_owner_map" in ACCESS
assert "owner_key" in ACCESS
assert 'account.role_key !== "sales"' in ACCESS
assert '"teamlead_sales", "ceo", "admin_ai_ops"' in ACCESS
assert 'entity === "products"' in CRM
assert "ownerReadScope" in CRM
assert "request.account" in CRM
assert "account" in CRM.split("listAccounts", 1)[1]
assert "ownerReadScope" in RECORD
for function_name in ("accountRecord", "opportunityRecord", "contactRecord", "offerRecord", "contractRecord"):
    assert f"{function_name}(id: string, account" in RECORD

print("website role scope contract: PASS")
