#!/usr/bin/env python3
"""Static contract for the local versioned template editor."""

from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
MIGRATION = (ROOT / "backend/admin/db/14-template-editor.sql").read_text()
ALIGNMENT = (ROOT / "backend/admin/db/16-contract-template-drive.sql").read_text()
PROVIDER = (ROOT / "backend/local-provider/app.py").read_text()
DOCKERFILE = (ROOT / "backend/local-provider/Dockerfile").read_text()
API = (ROOT / "website/app/api/templates/[templateId]/route.ts").read_text()
EDITOR = (ROOT / "website/components/TemplateEditor.tsx").read_text()
NAV = (ROOT / "website/components/CrmNav.tsx").read_text()

assert "content_html" in MIGRATION
assert "crm.template_versions" in MIGRATION
assert "source_version" in MIGRATION
assert "change_reason" in MIGRATION
assert "Google-Drive-Vertragsvorlage" in ALIGNMENT
assert "pos_einzelpreis_netto" in ALIGNMENT
assert "ensure_contract_template_alignment(connection)" in PROVIDER
assert "ensure_template_schema(connection)" in PROVIDER
assert "ensure_template_seed(connection, records)" in PROVIDER
assert "render_template_text" in PROVIDER
assert "account_company" in PROVIDER
assert '"company": offer.get("account_company")' in PROVIDER
assert '"opportunity_id": offer.get("opportunity_id")' in PROVIDER
assert '"positions": ", ".join(' in PROVIDER
assert "14-template-editor.sql" in DOCKERFILE
assert "16-contract-template-drive.sql" in DOCKERFILE
assert "canWriteTemplates" in API
assert "template_rollback" in API
assert "governance.audit_events" in API
assert "readOnly={!canWrite}" in EDITOR
assert "Als neue Version zurückholen" in EDITOR
assert 'href: "/templates"' in NAV

print("session 07C template contract: PASS")
