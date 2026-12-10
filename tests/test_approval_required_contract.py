import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
workflow = json.loads((ROOT / "backend/n8n/workflows/offer-approval-required.json").read_text())
policy_sql = (ROOT / "backend/admin/db/07-offer-approval-notifications.sql").read_text()

node_names = {node["name"] for node in workflow["nodes"]}
assert {
    "Offer Approval Required Webhook",
    "Validate Approval Requirement",
    "Load Discount Rules",
    "Load Offer Accounts",
    "Evaluate Approval Requirement",
    "Approval Required?",
    "Reserve Approval Notification",
    "Notification Reserved?",
    "Send Approval Required Notification",
    "Respond Approval Requirement",
}.issubset(node_names)

evaluator = next(node for node in workflow["nodes"] if node["name"] == "Evaluate Approval Requirement")["parameters"]["jsCode"]
assert "needs_approval" in evaluator
assert "customer_name" in evaluator
assert "valid_until" in evaluator
assert "roleIds" in evaluator
assert "channelIds" in evaluator
# Konfiguration darf nicht aus Umgebungsvariablen kommen: n8n blockiert den
# Zugriff, und ein try/catch darum macht aus dem Fehler stillschweigend
# eine leere Map.
assert "$env" not in json.dumps(workflow)

reserve = next(node for node in workflow["nodes"] if node["name"] == "Reserve Approval Notification")
assert "ON CONFLICT (offer_id, revision_id) DO NOTHING" in reserve["parameters"]["query"]
assert "governance.approval_notifications" in reserve["parameters"]["query"]
assert "PRIMARY KEY (offer_id, revision_id)" in policy_sql

assert workflow["connections"]["Approval Required?"]["main"][0][0]["node"] == "Reserve Approval Notification"
assert workflow["connections"]["Approval Required?"]["main"][1][0]["node"] == "Respond Approval Requirement"

print("approval required contract: PASS")
