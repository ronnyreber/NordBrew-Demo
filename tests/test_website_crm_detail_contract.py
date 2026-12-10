#!/usr/bin/env python3
"""Static contracts for the CRM detail/action block."""

from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
RECORD = (ROOT / "website/lib/record.ts").read_text()
VIEW = (ROOT / "website/components/RecordView.tsx").read_text()
ACTIONS = (ROOT / "website/components/OfferActions.tsx").read_text()
ACTION_ROUTE = (ROOT / "website/app/api/offers/action/route.ts").read_text()
PROVIDER = (ROOT / "backend/local-provider/app.py").read_text()


for path in (
    ROOT / "website/app/(crm)/contacts/[id]/page.tsx",
    ROOT / "website/app/(crm)/offers/[id]/page.tsx",
    ROOT / "website/app/(crm)/approvals/[id]/page.tsx",
):
    assert path.is_file(), path

for function_name in ("contactRecord", "offerRecord"):
    assert f"export async function {function_name}" in RECORD

assert 'entityKey: "contacts"' in RECORD
assert 'entityKey: "offers"' in RECORD
assert 'hrefBase: "/contacts"' in RECORD
assert 'hrefBase: "/offers"' in RECORD
assert "editable === false" in VIEW

for operation in ('"approve"', '"reject"', '"revise"'):
    assert operation in ACTIONS
assert 'fetch("/api/offers/action"' in ACTIONS
assert "currentAccount" in ACTION_ROUTE
assert "/v1/offers/action" in ACTION_ROUTE
assert "fixture_user: account.fixture_key" in ACTION_ROUTE
assert 'operation not in {"revise", "approve", "reject", "send", "resend"}' in PROVIDER
assert "approval_note" in PROVIDER
assert "emit_event_after_commit" in PROVIDER

print("website CRM detail contract: PASS")
