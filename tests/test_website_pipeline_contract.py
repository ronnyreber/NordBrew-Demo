#!/usr/bin/env python3
"""Contract checks for live contract status visibility in the pipeline."""

from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
CRM = (ROOT / "website/lib/crm.ts").read_text()
PIPELINE = (ROOT / "website/app/(crm)/pipeline/page.tsx").read_text()
I18N = (ROOT / "website/lib/i18n.ts").read_text()

assert "contract.contract_id" in CRM
assert "contract.contract_status" in CRM
assert "contract.contract_draft_age_hours" in CRM
assert "offer_no_reply" in CRM
assert "contract_no_reply" in CRM
assert "responseFilters" in CRM
assert "statusFilters" in CRM
assert "o.status = 'offen'" in CRM
assert "COALESCE(c.drafted_at, c.created_at)" in CRM
assert '"column.contractStatus"' in I18N
assert '"column.contractDraftAge"' in I18N
assert 'key: "contract_id"' in PIPELINE
assert 'key: "contract_draft_age_hours"' in PIPELINE
assert 'key: "response_state"' in PIPELINE
assert 'responseFilter={response}' in PIPELINE
assert 'statusFilter={status}' in PIPELINE
assert 'key: "status"' in PIPELINE
assert 'list.filterResponseOpen' in PIPELINE
assert '"list.filterResponse"' in I18N
assert '"list.filterStatus"' in I18N
assert '"list.filterAllStatuses"' in I18N
assert '"column.responseState"' in I18N

print("website pipeline contract: PASS")
