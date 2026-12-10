#!/usr/bin/env python3
"""Static contracts for role dashboards and the admin-only Mailpit view."""

from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DASHBOARD = (ROOT / "website/lib/dashboard.ts").read_text()
VIEW = (ROOT / "website/components/DashboardView.tsx").read_text()
ADMIN = (ROOT / "website/components/AdminConsole.tsx").read_text()
ADMIN_ROUTE = (ROOT / "website/app/api/admin/overview/route.ts").read_text()
MAIL_ROUTE = (ROOT / "website/app/api/admin/mail/route.ts").read_text()
MAIL_DETAIL_ROUTE = (ROOT / "website/app/api/admin/mail/[id]/route.ts").read_text()
NAV = (ROOT / "website/components/CrmNav.tsx").read_text()

assert 'account.role_key === "sales"' in DASHBOARD
assert 'account.role_key === "teamlead_sales"' in DASHBOARD
assert 'account.role_key === "ceo"' in DASHBOARD
assert 'account.role_key !== "admin_ai_ops"' in DASHBOARD
assert "audit_events" in DASHBOARD
assert "open_due_items" in ADMIN
assert "selected.Attachments" in ADMIN
assert 'account.role_key !== "admin_ai_ops"' in ADMIN_ROUTE
assert 'account?.role_key === "admin_ai_ops"' in MAIL_ROUTE
assert 'account?.role_key !== "admin_ai_ops"' in MAIL_DETAIL_ROUTE
assert 'href: "/admin"' in NAV
assert 'NORDBREW_MAILPIT_API_URL' in (ROOT / "docker-compose.yml").read_text()

print("website dashboard/admin contract: PASS")
