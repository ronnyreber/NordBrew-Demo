#!/usr/bin/env python3
"""Dependency-free smoke checks for the shared governance contract."""

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
schema_path = ROOT / "backend/n8n/contracts/governance-check.v1.schema.json"
examples_path = ROOT / "backend/n8n/contracts/governance-check.v1.examples.json"
workflow_path = ROOT / "backend/n8n/workflows/governance-check.json"

schema = json.loads(schema_path.read_text())
examples = json.loads(examples_path.read_text())
workflow = json.loads(workflow_path.read_text())

assert schema["properties"]["version"]["const"] == "1"
assert set(schema["required"]) == {"version", "fixture_user", "resource", "action"}
for name, example in examples.items():
    assert example["version"] == "1", name
    assert example["fixture_user"], name
    assert example["resource"], name
    assert example["action"] in {"read", "create", "update", "approve", "execute"}, name

node_names = {node["name"] for node in workflow["nodes"]}
assert {"Governance Check Webhook", "Load Policy", "Write Audit Event", "Return Decision"}.issubset(node_names)
assert workflow["active"] is False
assert workflow["id"] == "nordbrew-governance-v1"
for node in workflow["nodes"]:
    if node["type"] == "n8n-nodes-base.postgres":
        assert node["credentials"]["postgres"]["name"] == "NordBrew PostgreSQL"

print("governance contract: PASS")
