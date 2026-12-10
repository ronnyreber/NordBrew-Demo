#!/usr/bin/env python3
"""Contract checks for the role-filtered local Mailpit viewer."""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PROVIDER = (ROOT / "backend/local-provider/app.py").read_text()
MAIL_LIB = (ROOT / "website/lib/mailpit.ts").read_text()
MAIL_ROUTE = (ROOT / "website/app/api/mail/route.ts").read_text()
MAIL_DETAIL = (ROOT / "website/app/api/mail/[id]/route.ts").read_text()
VIEWER = (ROOT / "website/components/MailpitViewer.tsx").read_text()
NAV = (ROOT / "website/components/CrmNav.tsx").read_text()

for header in (
    "X-NordBrew-Fixture-User",
    "X-NordBrew-Role",
    "X-NordBrew-Department",
    "X-NordBrew-Offer",
):
    assert header in PROVIDER
assert "canReadMail" in MAIL_LIB
assert 'account.role_key === "admin_ai_ops"' in MAIL_LIB
assert 'account.role_key === "teamlead_sales"' in MAIL_LIB
assert 'account.role_key === "sales"' in MAIL_LIB
assert 'account.role_key === "ceo"' in MAIL_LIB
assert "visibleMailMessage" in MAIL_DETAIL
assert "read-only" in VIEWER
assert 'entry.href !== "/mail"' in NAV

print("website mailpit contract: PASS")
