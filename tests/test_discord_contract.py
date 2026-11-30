#!/usr/bin/env python3
"""Dependency-free checks for the Discord governance contract and adapter boundary."""

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
schema = json.loads((ROOT / "backend/n8n/contracts/governance-check.v2.schema.json").read_text())
examples = json.loads((ROOT / "backend/n8n/contracts/governance-check.v2.examples.json").read_text())
workflow = json.loads((ROOT / "backend/n8n/workflows/governance-check.json").read_text())

assert schema["properties"]["version"]["const"] == "2"
assert schema["properties"]["source"]["const"] == "discord"
assert set(schema["required"]) == {"version", "source", "principal", "request"}
for name, example in examples.items():
    assert example["version"] == "2", name
    assert example["source"] == "discord", name
    assert example["principal"]["provider"] == "discord", name
    assert example["principal"]["role_ids"], name
    assert example["request"]["action"] in {"read", "create", "update", "approve", "execute"}, name

webhook = next(node for node in workflow["nodes"] if node["name"] == "Governance Check Webhook")
assert webhook["parameters"]["authentication"] == "headerAuth"
assert webhook["credentials"]["httpHeaderAuth"]["name"] == "NordBrew Discord Adapter"
workflow_queries = "\n".join(
    node.get("parameters", {}).get("query", "")
    for node in workflow["nodes"]
    if node["type"] == "n8n-nodes-base.postgres"
)
assert "external_role_mappings" in workflow_queries
assert "external_role_ids" in workflow_queries

print("discord contract: PASS")
