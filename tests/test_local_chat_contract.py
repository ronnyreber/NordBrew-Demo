#!/usr/bin/env python3
"""Static contract for the self-contained local chat and LLM fallback."""

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
PROVIDER = (ROOT / "backend/local-provider/app.py").read_text()
WORKFLOW = json.loads((ROOT / "backend/n8n/workflows/company-chat-local.json").read_text())
ERROR_WORKFLOW = json.loads((ROOT / "backend/n8n/workflows/workflow-fehler.json").read_text())
START = (ROOT / "backend/n8n/start-local.sh").read_text()
CHAT_ROUTE = (ROOT / "website/app/api/chat/route.ts").read_text()
COMPOSE = (ROOT / "docker-compose.yml").read_text()

assert "OLLAMA_URL" in PROVIDER
assert "OLLAMA_MODEL" in PROVIDER
assert "def call_local_llm" in PROVIDER
assert "def greeting_response" in PROVIDER
assert "def identity_response" in PROVIDER
assert "def contract_draft_response" in PROVIDER
assert "draft_age_hours" in PROVIDER
assert "live-crm" in PROVIDER
assert "Versand vorbereitet" in PROVIDER
assert "ROLE_GREETINGS" in PROVIDER
assert "Teamleitung Sales" in PROVIDER
assert "Geschäftsführung" in PROVIDER
assert "deterministic_fallback" in PROVIDER
assert "OLLAMA_MODEL: ${OLLAMA_MODEL:-}" in COMPOSE
assert "discover_local_model()" in PROVIDER
assert "host.docker.internal:host-gateway" in COMPOSE
assert 'AbortSignal.timeout(170000)' in CHAT_ROUTE

assert WORKFLOW["nodes"]
assert all(
    not node["type"].startswith("n8n-nodes-base.google")
    and node["type"] not in {"n8n-nodes-base.discord", "n8n-nodes-base.gmail"}
    for node in WORKFLOW["nodes"]
)
http_nodes = [node for node in WORKFLOW["nodes"] if node["name"] == "Call Local Knowledge Provider"]
assert len(http_nodes) == 1
assert http_nodes[0]["parameters"]["options"]["timeout"] == 160000

assert all(node["type"] != "n8n-nodes-base.discord" for node in ERROR_WORKFLOW["nodes"])
assert "governance.notifications" in "".join(
    node.get("parameters", {}).get("query", "") for node in ERROR_WORKFLOW["nodes"]
)
assert "company-chat-local-v1" in START
assert "import:workflow --input=/workflows/knowledge-query.json" not in START
assert "disable_connector_workflow nordbrew-knowledge-query-v1" in START

print("local chat contract: PASS")
