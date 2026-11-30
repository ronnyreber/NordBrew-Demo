#!/usr/bin/env python3
"""Static checks for role-filtered knowledge metadata and public separation."""

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
schema = json.loads((ROOT / "backend/n8n/contracts/knowledge-query.v1.schema.json").read_text())
examples = json.loads((ROOT / "backend/n8n/contracts/knowledge-query.v1.examples.json").read_text())
workflow = json.loads((ROOT / "backend/n8n/workflows/knowledge-query.json").read_text())
sql = (ROOT / "backend/admin/db/05-knowledge-sales.sql").read_text()
public_route = (ROOT / "website/app/api/knowledge/route.ts").read_text()

assert schema["properties"]["version"]["const"] == "1"
assert set(schema["required"]) == {"version", "principal", "query"}
assert schema["properties"]["principal"]["properties"]["role_key"]["pattern"]
assert workflow["active"] is True
for name, example in examples.items():
    assert example["version"] == "1", name
    assert example["principal"]["role_key"], name
    assert example["query"]["text"], name

node_names = {node["name"] for node in workflow["nodes"]}
assert {
    "Company Chat Webhook",
    "Validate Company Chat",
    "Load Authorized Knowledge Sources",
    "Build Knowledge Retrieval Plan",
    "Audit Knowledge Query",
    "Return Knowledge Plan",
}.issubset(node_names)
workflow_queries = "\n".join(
    node.get("parameters", {}).get("query", "")
    for node in workflow["nodes"]
    if node["type"] == "n8n-nodes-base.postgres"
)
assert "knowledge.source_registry" in workflow_queries
assert "external_role_mappings" in workflow_queries
assert "governance.audit_events" in workflow_queries
assert "current_data_required" in "\n".join(
    node.get("parameters", {}).get("jsCode", "") for node in workflow["nodes"]
)
assert "CREATE TABLE IF NOT EXISTS knowledge.source_registry" in sql
assert "document body" in sql or "raw" in sql
assert "NORDBREW_PUBLIC_KNOWLEDGE_URL" in public_route
assert "role" not in public_route.split("body: JSON.stringify", 1)[1]
assert "Drive" in public_route

print("knowledge contract: PASS")
