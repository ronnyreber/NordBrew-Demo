#!/usr/bin/env python3
"""Static contract for the role-filtered shared department chat."""

from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
MIGRATION = (ROOT / "backend/admin/db/15-department-chat.sql").read_text()
PROVIDER = (ROOT / "backend/local-provider/app.py").read_text()
DOCKERFILE = (ROOT / "backend/local-provider/Dockerfile").read_text()
COMPOSE = (ROOT / "docker-compose.yml").read_text()
ACCESS = (ROOT / "website/lib/department-chat.ts").read_text()
API = (ROOT / "website/app/api/department-chat/route.ts").read_text()
COMPONENT = (ROOT / "website/components/DepartmentChat.tsx").read_text()
PAGE = (ROOT / "website/app/(crm)/teamchat/page.tsx").read_text()
NAV = (ROOT / "website/components/CrmNav.tsx").read_text()

assert "governance.department_chat_messages" in MIGRATION
assert "department_chat_event_channel_key" in MIGRATION
assert "15-department-chat.sql" in DOCKERFILE
assert "15-department-chat.sql" in COMPOSE
assert "ensure_department_chat_schema(connection)" in PROVIDER
assert "insert_department_chat_event" in PROVIDER
assert "ON CONFLICT (event_key, channel_key) DO NOTHING" in PROVIDER
assert "DEPARTMENT_CHAT_ROLE_CHANNELS" in PROVIDER
assert 'sales: ["sales", "teamlead_sales"]' in ACCESS
assert 'management: ["ceo", "admin_ai_ops"]' in ACCESS
assert "currentAccount" in API
assert "canAccessDepartmentChannel" in API
assert "governance.department_chat_messages" in API
assert "source_kind" in COMPONENT
assert "setInterval" in COMPONENT
assert "DepartmentChat" in PAGE
# The shared department chat remains implemented for the later phase, but is
# intentionally hidden from the current CRM navigation.
assert 'href: "/teamchat"' not in NAV

print("website department chat contract: PASS")
