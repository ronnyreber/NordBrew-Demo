#!/usr/bin/env python3
"""Static checks for Session 06 operational visibility and escalation."""

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
PROVIDER = (ROOT / "backend/local-provider/app.py").read_text()
ERROR_WORKFLOW_PATH = ROOT / "backend/n8n/workflows/workflow-fehler.json"
ERROR_WORKFLOW = json.loads(ERROR_WORKFLOW_PATH.read_text())
ADMIN_ROUTE = (ROOT / "website/app/api/admin/overview/route.ts").read_text()


assert "notify_due_processing_error" in PROVIDER
assert "admin_ai_ops" in PROVIDER
assert "due:{due_id}:processing-error" in PROVIDER
assert "admin_notification_ids" in PROVIDER
assert "fired_at IS NULL" in PROVIDER

names = {node["name"] for node in ERROR_WORKFLOW["nodes"]}
assert "Admin-Rolle für Eskalation laden" in names
assert "Fehler nach ci melden" in names
assert "external_role_mappings" in json.dumps(ERROR_WORKFLOW, ensure_ascii=False)
assert "Admin-Rolle für Eskalation laden" in json.dumps(ERROR_WORKFLOW, ensure_ascii=False)
assert "<@&' + role + '>" in json.dumps(ERROR_WORKFLOW, ensure_ascii=False)

assert "currentAccount" in ADMIN_ROUTE
assert 'account.role_key !== "admin_ai_ops"' in ADMIN_ROUTE
assert "governance.audit_events" in ADMIN_ROUTE
assert "governance.workflow_runs" in ADMIN_ROUTE
assert "governance.due_items" in ADMIN_ROUTE
assert "mailpit_url" in ADMIN_ROUTE

print("session 06 contract: PASS")
