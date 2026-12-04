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
assert set(schema["properties"]["query"]["properties"]["query_type"]["enum"]) >= {
    "auto", "catalog_lookup", "open_opportunities", "opportunity_status",
    "offer_status", "offer_document", "service_entitlement", "ticket_status",
}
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
    "Produktkatalog angefordert?",
    "Produktkatalog aus Google Sheets lesen",
    "Produktkatalog-Spalten normalisieren",
    "Produktkatalog-Zielgruppenbereiche extrahieren",
    "Produktkatalog-Felder auflösen",
    "Produktkatalog-Daten bereinigen",
    "Produktkatalog-Antwort erstellen",
    "Produktkatalog-Antwort finalisieren",
    "Produktkatalog-Quellenspalten dokumentieren",
    "Audit Product Catalog Query",
    "Audit Knowledge Status",
    "Return Product Catalog Answer",
    "Return Knowledge Plan",
    "Strukturierte Wissensabfrage angefordert?",
    "Strukturierte Wissensquelle aus Google Sheets lesen",
    "Strukturierte Wissensantwort erstellen",
    "Audit Structured Knowledge Query",
    "Return Structured Knowledge Answer",
}.issubset(node_names)
sheet_nodes = [node for node in workflow["nodes"] if node["name"] == "Produktkatalog aus Google Sheets lesen"]
assert len(sheet_nodes) == 1
sheet = sheet_nodes[0]
assert sheet["type"] == "n8n-nodes-base.googleSheets"
assert sheet["parameters"]["documentId"]["value"] == "1z0JVw4XCQ3pHmGwXxihLTwf1lkQg3e7V6tOeTn79MP0"
assert sheet["parameters"]["sheetName"]["value"] == "Produkte"
assert sheet["credentials"]["googleApi"]["name"] == "Google Service Account NordBrew Vertrieb"
workflow_queries = "\n".join(
    node.get("parameters", {}).get("query", "")
    for node in workflow["nodes"]
    if node["type"] == "n8n-nodes-base.postgres"
)
assert "knowledge.source_registry" in workflow_queries
assert "external_role_mappings" in workflow_queries
assert "governance.audit_events" in workflow_queries
assert "read_product_catalog" in "\n".join(
    node.get("parameters", {}).get("jsCode", "") for node in workflow["nodes"]
)
assert "zielgruppe" in "\n".join(
    node.get("parameters", {}).get("jsCode", "") for node in workflow["nodes"]
)
assert "miete_monat_netto" in "\n".join(
    node.get("parameters", {}).get("jsCode", "") for node in workflow["nodes"]
)
assert "source_evidence" in "\n".join(
    node.get("parameters", {}).get("jsCode", "") for node in workflow["nodes"]
)
workflow_code = "\n".join(
    node.get("parameters", {}).get("jsCode", "") for node in workflow["nodes"]
)
assert "open_opportunities" in workflow_code
assert "customer_database_sales" in workflow_code
assert "pdf_url" in workflow_code
assert "scope_mapping_required" in workflow_code
assert "KNOWLEDGE_GATEWAY_URL" not in json.dumps(workflow)
assert "CREATE TABLE IF NOT EXISTS knowledge.source_registry" in sql
assert "customer_database_sales" in sql
assert "customer_database_support" in sql
assert "customer_database_service" in sql
assert "document body" in sql or "raw" in sql
assert "NORDBREW_PUBLIC_KNOWLEDGE_URL" in public_route
assert "role" not in public_route.split("body: JSON.stringify", 1)[1]
assert "Drive" in public_route

print("knowledge contract: PASS")
