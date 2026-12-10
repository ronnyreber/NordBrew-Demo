#!/usr/bin/env python3
"""Static contract checks for the local contract dispatch/signing flow."""

from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
MIGRATION = (ROOT / "backend/admin/db/12-offer-dispatch.sql").read_text()
PROVIDER = (ROOT / "backend/local-provider/app.py").read_text()
ROUTE = (ROOT / "website/app/api/contracts/action/route.ts").read_text()
COMPONENT = (ROOT / "website/components/ContractActions.tsx").read_text()
PAGE = (ROOT / "website/app/(crm)/contracts/[id]/page.tsx").read_text()

assert "crm.contracts" in MIGRATION
assert "contract_dispatch_actions" in MIGRATION
assert "contract_sent" in MIGRATION and "contract_signed" in MIGRATION
assert "def handle_contract_action" in PROVIDER
assert "contract_no_reply" in PROVIDER
assert 'self.path == "/v1/contracts/action"' in PROVIDER
assert '"X-NordBrew-Contract"' in PROVIDER
assert '"contact_id"' in PROVIDER
assert 'fetch(`${target.replace(/\\/$/, "")}/v1/contracts/action`' in ROUTE
assert 'crypto.randomUUID()' in ROUTE
assert 'type Operation = "send" | "resend" | "sign"' in COMPONENT
assert "Als unterzeichnet markieren" in COMPONENT
assert "ContractActions" in PAGE

print("contract dispatch contract: PASS")
