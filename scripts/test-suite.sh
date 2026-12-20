#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

python_files=(
  tests/test_approval_required_contract.py
  tests/test_company_chat_contract.py
  tests/test_contract.py
  tests/test_discord_contract.py
  tests/test_knowledge_contract.py
  tests/test_lead_contract.py
  tests/test_offer_approval_contract.py
  tests/test_offer_revise_contract.py
  tests/test_sales_process_contract.py
  tests/test_workflow_runs_contract.py
  tests/test_session06_contract.py
  tests/test_self_contained_stack.py
  tests/test_demo_fixes.py
  tests/test_repository_hygiene.py
  tests/test_local_domain_model.py
  tests/test_session_02_data_quality.py
  tests/test_google_snapshot_contract.py
  tests/test_website_chat_widget_contract.py
  tests/test_website_locale_contract.py
  tests/test_website_crm_detail_contract.py
  tests/test_website_dashboard_admin_contract.py
  tests/test_website_opportunity_actions_contract.py
  tests/test_offer_dispatch_contract.py
  tests/test_contract_dispatch_contract.py
  tests/test_website_mailpit_contract.py
  tests/test_website_role_scope_contract.py
  tests/test_session07c_template_contract.py
  tests/test_local_chat_contract.py
  tests/test_rag.py
  tests/test_website_pipeline_contract.py
  tests/test_website_department_chat_contract.py
  tests/test_ux_runtime_contract.py
)

for test_file in "${python_files[@]}"; do
  python3 "$test_file"
done

node tests/test_approval_required_logic.js
node tests/test_offer_approval_logic.js

if [[ "${RUN_LIVE:-0}" == "1" ]]; then
  python3 tests/test_role_matrix.py
fi

python3 - <<'PY'
import json
from pathlib import Path

for path in Path("backend/n8n/workflows").glob("*.json"):
    json.loads(path.read_text())
print("workflow JSON parse: PASS")
PY

git diff --check
echo "NordBrew test suite: PASS"

