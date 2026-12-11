#!/usr/bin/env python3
"""Static regression contract for the UX/runtime audit fixes."""

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
CHAT_ROUTE = (ROOT / "website/app/api/chat/route.ts").read_text()
CHAT_WIDGET = (ROOT / "website/components/ChatWidget.tsx").read_text()
HEADER = (ROOT / "website/components/Header.tsx").read_text()
CSS = (ROOT / "website/app/globals.css").read_text()
ACCESS = (ROOT / "website/lib/access.ts").read_text()
LIST_SHELL = (ROOT / "website/components/ListShell.tsx").read_text()
LIST_TABLE = (ROOT / "website/components/ListTable.tsx").read_text()
OFFER_ACTIONS = (ROOT / "website/components/OfferActions.tsx").read_text()
ADMIN = (ROOT / "website/components/AdminConsole.tsx").read_text()
ADMIN_ROUTE = (ROOT / "website/app/api/admin/overview/route.ts").read_text()
WORKFLOW = json.loads((ROOT / "backend/n8n/workflows/company-chat-local.json").read_text())
N8N_START = (ROOT / "backend/n8n/start-local.sh").read_text()

assert 'import { currentAccount, findAccount, type Account } from "@/lib/session";' in CHAT_ROUTE
assert 'from "@/data/demo-users.json"' not in CHAT_ROUTE
assert 'data.preview === true' in CHAT_ROUTE
assert 'const previewAccount = data.preview === true' in CHAT_ROUTE
assert 'const user = data.preview === true' in CHAT_ROUTE
assert 'await response.text()' in CHAT_ROUTE
assert 'connector_invalid_response' in CHAT_ROUTE
assert 'fixture_user: user.fixture_key' in CHAT_ROUTE
assert 'preview?: boolean' in CHAT_WIDGET

assert 'navigation--offen' in HEADER
assert 'kopf__menue' in HEADER
assert 'navigation__mobile-aktionen' in CSS
assert '@media (max-width: 960px)' in CSS
assert 'navigation.navigation--offen' in CSS

assert 'genericWritePermissions' in ACCESS
assert 'approvalRoleKey' in ACCESS
assert 'canDecideApproval' in ACCESS
assert 'currentAccount' in LIST_SHELL
assert 'permissions={permissions}' in LIST_SHELL
assert 'permissions.canCreate' in LIST_TABLE
assert 'permissions.canEdit' in LIST_TABLE
assert 'permissions.canDelete' in LIST_TABLE
assert 'const targetUrl = params.toString() ? `${pathname}?${params}` : pathname;' in LIST_TABLE
assert 'setTerm(search)' in LIST_TABLE
assert 'canDecideApproval' in OFFER_ACTIONS
assert 'approvalRole' in OFFER_ACTIONS

assert 'error_log' in ADMIN_ROUTE
assert "n8n: Detail nicht erfasst" in ADMIN_ROUTE
assert "Execution-ID" in ADMIN_ROUTE
assert 'workflowError' in ADMIN
assert any(node["name"] == "Normalize Local Chat Response" for node in WORKFLOW["nodes"])
assert WORKFLOW["nodes"][-1]["parameters"]["responseBody"] == "={{ $json }}"
assert "Normalize Local Chat Response" in WORKFLOW["connections"]["Call Local Knowledge Provider"]["main"][0][0]["node"]
assert 'n8n import:workflow --input="$workflow_file"' in N8N_START
assert 'n8n publish:workflow --id="$workflow_id"' in N8N_START

print("UX/runtime audit contract: PASS")
