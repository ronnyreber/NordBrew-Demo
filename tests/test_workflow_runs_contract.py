#!/usr/bin/env python3
"""Static checks for T-23 workflow-run logging, escalation and cleanup."""

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
migration = (ROOT / "backend/admin/db/06-workflow-runs.sql").read_text()
error_workflow = json.loads((ROOT / "backend/n8n/workflows/workflow-fehler.json").read_text())
collector = json.loads((ROOT / "backend/n8n/workflows/ausfuehrungen-erfassen.json").read_text())
cleanup = json.loads((ROOT / "backend/n8n/workflows/workflow-runs-cleanup.json").read_text())
compose = (ROOT / "docker-compose.yml").read_text()
env_example = (ROOT / ".env.example").read_text()

assert "governance.workflow_runs" in migration
assert "workflow_failures" in migration
assert "failure_kind" in migration
assert "detail_source" in migration
assert "diagnosed_at" in migration
error_names = {node["name"] for node in error_workflow["nodes"]}
assert {"Fehler empfangen", "Lauf protokollieren", "Dauerfehler prüfen", "Lokale Fehlerbenachrichtigung"} <= error_names
assert "failure_count" in json.dumps(error_workflow)
assert "ESKALATION: " in json.dumps(error_workflow)
assert "Dauerfehler erkannt" in json.dumps(error_workflow)
assert "schwerer Betriebsfehler" in json.dumps(error_workflow)
assert "severePattern" in json.dumps(error_workflow)
assert "ETIMEDOUT" in json.dumps(error_workflow)
assert "business_denial" in json.dumps(error_workflow)
assert "failure_kind" in json.dumps(error_workflow)
assert error_workflow["connections"]["Lauf protokollieren"]["main"][0][0]["node"] == "Dauerfehler prüfen"
assert "governance.workflow_runs" in json.dumps(collector)
assert "Fehlerdetails" in json.dumps(collector, ensure_ascii=False)
assert "execution_data" in json.dumps(collector)
assert "parsed?.[2]" in json.dumps(collector)
assert "executeWorkflowTrigger" in json.dumps(collector)
assert all(
    node.get("typeVersion") == 2.6
    for node in collector["nodes"]
    if node["type"] == "n8n-nodes-base.postgres"
)

cleanup_names = {node["name"] for node in cleanup["nodes"]}
assert {"Täglich um 03:15", "Alte Läufe löschen"} <= cleanup_names
cleanup_query = next(node for node in cleanup["nodes"] if node["name"] == "Alte Läufe löschen")["parameters"]["query"]
assert "DELETE FROM governance.workflow_runs" in cleanup_query
# Die Aufbewahrungsfrist steht fest im Workflow statt in einer Variablen.
assert "Math.max(1, 90)" in json.dumps(cleanup)
assert "$env" not in json.dumps(cleanup)

angebot = json.loads((ROOT / "backend/n8n/workflows/angebot-erstellen.json").read_text())
trigger = next(node for node in angebot["nodes"] if node["type"] == "n8n-nodes-base.googleSheetsTrigger")
assert trigger["parameters"]["authentication"] == "triggerOAuth2"
assert "googleSheetsTriggerOAuth2Api" in trigger["credentials"]

print("workflow runs contract: PASS")

