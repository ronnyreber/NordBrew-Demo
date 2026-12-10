#!/usr/bin/env python3
"""Static contracts for opportunity positions and local offer creation."""

from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
PROVIDER = (ROOT / "backend/local-provider/app.py").read_text()
ROUTE = (ROOT / "website/app/api/opportunities/action/route.ts").read_text()
COMPONENT = (ROOT / "website/components/OpportunityActions.tsx").read_text()
PAGE = (ROOT / "website/app/(crm)/pipeline/[id]/page.tsx").read_text()
RECORD = (ROOT / "website/lib/record.ts").read_text()

assert 'self.path == "/v1/opportunities/action"' in PROVIDER
assert "handle_opportunity_action" in PROVIDER
assert "fixture_owns_owner" in PROVIDER
assert "opportunity_positions" in PROVIDER
assert "expected_value" in PROVIDER
assert "create_offer" in PROVIDER
assert "/v1/opportunities/action" in ROUTE
assert 'fetch("/api/opportunities/action"' in COMPONENT
assert 'operation: "add_position"' not in COMPONENT  # operation is sent through the shared helper
assert "remove_position" in COMPONENT
assert "create_offer" in COMPONENT
assert "activeOpportunityProducts" in RECORD
assert "OpportunityActions" in PAGE

print("website opportunity actions contract: PASS")
