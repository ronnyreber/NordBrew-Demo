#!/usr/bin/env python3
"""Static and deterministic contract checks for local notifications."""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend" / "local-provider"))
import app  # noqa: E402


MIGRATION = (ROOT / "backend/admin/db/10-notifications.sql").read_text()
PROVIDER = (ROOT / "backend/local-provider/app.py").read_text()

assert "governance.notifications" in MIGRATION
assert "governance.due_items" in MIGRATION
assert "governance.approval_actions" in MIGRATION
assert "governance.fixture_user_owner_map" in MIGRATION
assert "UNIQUE (event_key, fixture_user)" in MIGRATION
assert "fired_at" in MIGRATION
assert "recipient_kind" in MIGRATION and "recipient_key" in MIGRATION
assert "approval_rejected" in MIGRATION

assert 'self.path == "/v1/notifications"' in PROVIDER
assert 'self.path == "/v1/due-items/process"' in PROVIDER
assert 'self.path == "/v1/due-items/resolve"' in PROVIDER
assert "event_key" in PROVIDER
assert "ON CONFLICT (event_key, fixture_user) DO NOTHING" in PROVIDER
assert "approval_role_key" in PROVIDER
assert "fired_at IS NULL" in PROVIDER
assert "action_key" in PROVIDER
assert "already_processing" in PROVIDER

assert app.APPROVAL_CHAIN == ("sales", "teamlead_sales", "ceo")
assert {f"sales-0{index}" for index in range(1, 6)} <= set(app.DEMO_USERS)

seed = (ROOT / "backend/admin/db/02-seed.sql").read_text()
for fixture_key in ("sales-01", "sales-02", "sales-03", "sales-04", "sales-05"):
    assert f"('{fixture_key}'" in seed

workflow = json.loads((ROOT / "backend/n8n/workflows/due-items-process-local.json").read_text())
assert workflow["active"] is True
assert any(node["type"] == "n8n-nodes-base.scheduleTrigger" for node in workflow["nodes"])
request = next(node for node in workflow["nodes"] if node["name"] == "Process Due Items")
assert request["parameters"]["url"] == "http://local-provider:8090/v1/due-items/process"

print("notifications contract: PASS")
