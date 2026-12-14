#!/usr/bin/env python3
"""Contract checks for the local offer dispatch/draft flow."""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MIGRATION = (ROOT / "backend/admin/db/12-offer-dispatch.sql").read_text()
PROVIDER = (ROOT / "backend/local-provider/app.py").read_text()
ROUTE = (ROOT / "website/app/api/offers/action/route.ts").read_text()
COMPONENT = (ROOT / "website/components/OfferActions.tsx").read_text()

assert "sent_at" in MIGRATION
assert "last_draft_id" in MIGRATION
assert "dispatch_count" in MIGRATION
assert "governance.offer_dispatch_actions" in MIGRATION
assert "claim_dispatch_action" in PROVIDER
assert "complete_dispatch_action" in PROVIDER
assert "attachment_paths" in PROVIDER
assert "offer_no_reply" in PROVIDER
assert "ensure_offer_documents" in PROVIDER
assert "repaired offer documents" in PROVIDER
assert "offer.get(\"contact_id\")" in PROVIDER
assert 'operation not in {"revise", "approve", "reject", "send", "resend"}' in PROVIDER
assert 'self.path == "/v1/offers/action"' in PROVIDER
assert '"send", "resend"' in ROUTE
assert "crypto.randomUUID" in ROUTE
assert '"send" | "resend"' in COMPONENT
assert "Erneut als Draft vorbereiten" in COMPONENT
assert "lokale E-Mail kann direkt als Draft vorbereitet werden" in COMPONENT

print("offer dispatch contract: PASS")
