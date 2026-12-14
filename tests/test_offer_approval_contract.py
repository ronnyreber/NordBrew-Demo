#!/usr/bin/env python3
"""Static contract checks for the Discord offer-approval gate."""

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
workflow = json.loads((ROOT / "backend/n8n/workflows/offer-approval.json").read_text())
schema = json.loads((ROOT / "backend/n8n/contracts/company-chat.v1.schema.json").read_text())
adapter = (ROOT / "backend/discord/src/index.js").read_text()
policy_sql = (ROOT / "backend/admin/db/06-offer-approval-policy.sql").read_text()

assert workflow["active"] is False
webhook = next(node for node in workflow["nodes"] if node["name"] == "Offer Approval Webhook")
assert webhook["parameters"]["path"] == "nordbrew/offer-approval"

node_names = {node["name"] for node in workflow["nodes"]}
assert {
    "Validate Approval Request",
    "Load Discord Roles",
    "Load Approval Policies",
    "Load Offers",
    "Load Discount Rules",
    "Load Offer Accounts",
    "Evaluate Offer Approval",
    "Audit Offer Decision",
    "Update Offer Approval",
    "Send Approval Notification",
    "Sales Notification Configured?",
    "Send Sales Approval Notification",
}.issubset(node_names)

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
for required in (
    "roleIds",
    "channelIds",
    "allowed_role_ids",
    "freigabe_ausstehend",
    "notification_role_keys",
    "sales_notification",
    "customer_name",
    "freigabe_rolle",
    "revision",
    "discounts",
    "offer_dispatch",
):
    assert required in code, required
assert "external_role_mappings" in queries
assert "governance.policies" in queries
assert "governance.audit_events" in queries
assert "$7::jsonb" in queries
assert "reason, metadata" in queries
assert "$env" not in json.dumps(workflow)
assert "@everyone" not in code
assert "@here" not in code

assert schema["properties"]["request"]["properties"]["intent"]["enum"] == [
    "ask",
    "revise",
    "approve",
    "reject",
]
assert '"nb-reject"' in adapter
assert "N8N_OFFER_APPROVAL_URL" in adapter
assert "guild.commands.create(rejectCommand.toJSON())" in adapter
assert "interaction.commandName === \"nb-approve\" && kind === \"offer\"" in adapter
assert "discounts" in policy_sql
assert "offer_dispatch" in policy_sql
assert "sales', 'discounts', 'approve', 'deny'" in policy_sql

print("offer approval contract: PASS")
