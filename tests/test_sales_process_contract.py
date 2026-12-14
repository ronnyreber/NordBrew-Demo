#!/usr/bin/env python3
"""Static checks for revision, approval, audit and connector fail-closed behavior."""

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
schema = json.loads((ROOT / "backend/n8n/contracts/sales-process.v1.schema.json").read_text())
examples = json.loads((ROOT / "backend/n8n/contracts/sales-process.v1.examples.json").read_text())
workflow = json.loads((ROOT / "backend/n8n/workflows/sales-process.json").read_text())
sql = (ROOT / "backend/admin/db/05-knowledge-sales.sql").read_text()

assert schema["properties"]["operation"]["properties"]["intent"]["enum"] == ["revise", "approve"]
assert schema["properties"]["operation"]["properties"]["kind"]["enum"] == ["offer", "contract"]
assert schema["properties"]["operation"]["properties"]["reference"]["pattern"] == "^(AN|VT)-[0-9]{4,}$"
assert workflow["active"] is False
for name, example in examples.items():
    assert example["principal"]["role_key"], name
    assert example["operation"]["reference"].startswith(("AN-", "VT-")), name

node_names = {node["name"] for node in workflow["nodes"]}
assert {
    "Sales Process Webhook",
    "Validate Sales Request",
    "Load Sales Policy",
    "Build Sales Action",
    "Audit Sales Action",
    "Return Sales Action",
}.issubset(node_names)
assert {
    "Prepare Draft Request",
    "Load Approved Offers",
    "Resolve Approved Offer",
    "Check Existing Draft",
    "Load Offer Contacts",
    "Download Approved PDF",
    "Create Gmail Draft",
    "Record Gmail Draft",
    "Finalize Sales Result",
}.issubset(node_names)
return_node = next(node for node in workflow["nodes"] if node["name"] == "Return Sales Action")
assert "Finalize Sales Result" in return_node["parameters"]["responseBody"]
for source, outputs in workflow["connections"].items():
    assert source in node_names, source
    for output in outputs.get("main", []):
        for connection in output:
            assert connection["node"] in node_names, connection["node"]
code = "\n".join(
    node.get("parameters", {}).get("jsCode", "") for node in workflow["nodes"]
)
queries = "\n".join(
    node.get("parameters", {}).get("query", "")
    for node in workflow["nodes"]
    if node["type"] == "n8n-nodes-base.postgres"
)
assert "connector_required" in code
assert "body.source === 'discord'" in code
assert "principal.provider === 'discord'" in code
assert "governance.policies" in queries
assert "governance.audit_events" in queries
assert "workflow_draft_runs" in queries
assert any(
    node["type"] == "n8n-nodes-base.gmail"
    and node["parameters"].get("resource") == "draft"
    and node["parameters"].get("operation") == "create"
    for node in workflow["nodes"]
)
assert not any(
    node["type"] == "n8n-nodes-base.gmail"
    and node["parameters"].get("operation") == "send"
    for node in workflow["nodes"]
)
assert "knowledge.mailbox_routes" in sql
assert "knowledge.workflow_draft_runs" in sql
assert "sales-draft" in sql
assert "sales-contract-draft" in sql
assert "approvals" in sql
assert "teamlead_sales', 'contracts', 'approve'" in sql
assert "ceo', 'contracts', 'approve'" in sql

print("sales process contract: PASS")
