#!/usr/bin/env python3
import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend" / "local-provider"))
import app  # noqa: E402


def main() -> None:
    compose = (ROOT / "docker-compose.yml").read_text()
    for service in ("local-provider:", "mailpit:", "website:", "discord-adapter:"):
        assert service in compose, service
    assert "mattermost" not in compose.lower()
    assert not (ROOT / "backend/mattermost").exists()
    assert not (ROOT / "tests/test_mattermost_contract.py").exists()
    assert "n8nio/n8n:latest" not in compose
    assert "axllent/mailpit:latest" not in compose
    assert "/repo-n8n/start-local.sh" in compose
    assert "healthz" in compose
    assert "condition: service_healthy" in compose
    assert "NORDBREW_LEAD_WEBHOOK_URL" in compose
    assert "http://local-provider:8090/v1/leads/intake" in compose
    start_script = ROOT / "backend/n8n/start-local.sh"
    if os.name == "nt":
        mode = subprocess.check_output(["git", "ls-files", "-s", "backend/n8n/start-local.sh"], cwd=ROOT)
        assert mode.startswith(b"100755 ")
    else:
        assert start_script.stat().st_mode & 0o111
    assert "n8n publish:workflow" in start_script.read_text()
    assert "workflow-fehler.json" in start_script.read_text()
    assert "ausfuehrungen-erfassen.json" in start_script.read_text()
    assert "workflow-runs-cleanup.json" in start_script.read_text()
    assert "disable_connector_workflow" in start_script.read_text()
    assert "nyeeuYDmeJNFGyJY" in start_script.read_text()
    snapshot_total = 0
    snapshot_keys = {
        "google-snapshot-sales.json": {"accounts", "contacts", "pipeline", "offers"},
        "google-snapshot-contracts.json": {"contracts", "contract_positions"},
        "google-snapshot-operations.json": {"products", "orders", "tickets"},
    }
    for filename, required_keys in snapshot_keys.items():
        snapshot = json.loads((ROOT / "backend/local-provider/data" / filename).read_text())
        assert required_keys <= snapshot.keys(), filename
        snapshot_total += sum(len(value) for value in snapshot.values() if isinstance(value, list))
    assert snapshot_total == 1295
    domain_sql = (ROOT / "backend/admin/db/09-local-domain.sql").read_text()
    assert "CREATE SCHEMA IF NOT EXISTS crm" in domain_sql
    assert "crm.offers" in domain_sql and "crm.contracts" in domain_sql
    assert "CREATE TABLE IF NOT EXISTS crm.source_rows" in domain_sql
    workflow = json.loads((ROOT / "backend/n8n/workflows/company-chat-local.json").read_text())
    assert any(node["type"] == "n8n-nodes-base.webhook" and node["parameters"]["path"] == "nordbrew/company-chat-local" for node in workflow["nodes"])
    contract_workflow = json.loads((ROOT / "backend/n8n/workflows/contract-create-local.json").read_text())
    assert any(node["type"] == "n8n-nodes-base.webhook" and node["parameters"]["path"] == "nordbrew/contracts-local" for node in contract_workflow["nodes"])
    offer_workflow = json.loads((ROOT / "backend/n8n/workflows/offer-actions-local.json").read_text())
    assert any(node["type"] == "n8n-nodes-base.webhook" and node["parameters"]["path"] == "nordbrew/offers-local" for node in offer_workflow["nodes"])
    assert "POSTGRES_PASSWORD:?Run ./scripts/bootstrap-local-demo.sh first" in compose
    assert "N8N_ENCRYPTION_KEY:?Run ./scripts/bootstrap-local-demo.sh first" in compose
    assert 'N8N_BLOCK_ENV_ACCESS_IN_NODE: "true"' in compose
    env_example = (ROOT / ".env.example").read_text()
    assert "MATTERMOST" not in env_example
    assert "N8N_MCP_ACCESS_ENABLED=false" in env_example
    for local_workflow in (workflow, contract_workflow, offer_workflow):
        http_nodes = [node for node in local_workflow["nodes"] if node["type"] == "n8n-nodes-base.httpRequest"]
        assert http_nodes and http_nodes[0]["parameters"]["options"]["response"]["response"]["neverError"] is True
        assert local_workflow["settings"]["errorWorkflow"] == "BoQ0fZWYvmbyz0Pb"
        assert "$env" not in json.dumps(local_workflow)
    assert "http://local-provider:8090/v1/knowledge/query" == next(
        node for node in workflow["nodes"] if node["type"] == "n8n-nodes-base.httpRequest"
    )["parameters"]["url"]
    importer = (ROOT / "scripts/import-google-snapshot.py").read_text()
    assert "crm.source_rows" in importer
    assert "connector_export" in importer
    bootstrap = (ROOT / "scripts/import-local-workflow.sh").read_text()
    assert "n8n publish:workflow" in bootstrap
    assert "workflow-fehler.json" in bootstrap
    assert "ausfuehrungen-erfassen.json" in bootstrap
    answer = app.query({"question": "Welche Maschine passt für 25 bis 60 Personen?", "principal": {"role_key": "sales"}, "source_ids": ["product_catalog"]})
    assert answer["status"] == "answered"
    assert "NB Office 50" in answer["answer"]
    identity = app.query({
        "question": "wer bin ich und was ist meine rolle?",
        "principal": {"fixture_user": "sales-01", "external_user_id": "sales-01", "role_key": "sales"},
    })
    assert identity["status"] == "answered"
    assert "Demo Sales" in identity["answer"]
    assert "Sales (sales)" in identity["answer"]
    assert identity["source_evidence"]["source_id"] == "local_identity"
    scoped = app.query({
        "question": "Welche Opportunities sind offen?",
        "principal": {"fixture_user": "sales-01", "role_key": "sales"},
        "source_ids": ["customer_database_sales"],
    })
    assert scoped["status"] == "answered" and len(scoped["records"]) == 2
    assert {row["owner"] for row in scoped["records"]} == {"sales-01"}
    inferred = app.query({
        "question": "Welche Opportunities sind offen?",
        "principal": {"fixture_user": "sales-01", "role_key": "sales"},
    })
    assert inferred["status"] == "answered" and inferred["source_evidence"]["source_id"] == "customer_database_sales"
    assert inferred["source_evidence"]["version"] == "snapshot-2026-12-09"
    fixture = app.query({"question": "Welche Verträge sind aktiv?", "principal": {"fixture_user": "sales-01", "external_user_id": "sales-01", "role_key": "sales"}})
    assert fixture["status"] == "answered" and fixture["source_evidence"]["source_id"] == "contracts_and_documents"
    mismatch = app.query({"question": "Welche Verträge sind aktiv?", "principal": {"fixture_user": "sales-01", "role_key": "ceo"}})
    assert mismatch["status"] == "denied"
    website_route = (ROOT / "website/app/api/chat/route.ts").read_text()
    gateway_schema = json.loads((ROOT / "backend/n8n/contracts/website-chat-gateway.v1.schema.json").read_text())
    assert "legacyRoleKey" not in website_route
    assert "typeof data.role_key" not in website_route
    assert "external_user_id: user.fixture_key, role_key: user.role_key" in website_route
    assert gateway_schema["properties"]["source"]["const"] == "website"
    assert set(gateway_schema["properties"]["principal"]["required"]) == {"provider", "external_user_id", "role_key"}
    assert gateway_schema["properties"]["principal"]["additionalProperties"] is False
    public = app.query({"source": "website-public", "question": "Welche Angebote sind offen?", "source_ids": ["product_catalog"]})
    assert public["status"] == "denied"
    print("self-contained stack contract: PASS")


if __name__ == "__main__":
    main()
