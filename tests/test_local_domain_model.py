import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SQL = (ROOT / "backend/admin/db/09-local-domain.sql").read_text()
PROVIDER = (ROOT / "backend/local-provider/app.py").read_text()


def test_normalized_domain_tables_and_relationships_exist() -> None:
    for table in (
        "crm.accounts",
        "crm.contacts",
        "crm.products",
        "crm.discount_rules",
        "crm.opportunities",
        "crm.opportunity_positions",
        "crm.offers",
        "crm.offer_positions",
        "crm.contracts",
        "crm.contract_positions",
        "crm.suppliers",
        "crm.purchase_prices",
        "crm.inventory",
        "crm.orders",
        "crm.order_positions",
        "crm.tickets",
        "crm.templates",
        "crm.import_runs",
    ):
        assert f"CREATE TABLE IF NOT EXISTS {table}" in SQL, table

    for relation in (
        # crm.customers ist aufgeloest: der Hauptstandort ist der Kunde.
        "parent_account_id TEXT REFERENCES crm.accounts(account_id)",
        "REFERENCES crm.accounts(account_id)",
        "REFERENCES crm.opportunities(opportunity_id)",
        "REFERENCES crm.products(product_id)",
        "REFERENCES crm.contracts(contract_id)",
        "REFERENCES crm.offers(offer_id, revision)",
    ):
        assert relation in SQL, relation


def test_provider_reads_normalized_tables_before_legacy_kv_snapshot() -> None:
    assert '"product_catalog": """' in PROVIDER
    assert "FROM crm.products" in PROVIDER
    assert "FROM crm.opportunities" in PROVIDER
    assert "FROM crm.offers" in PROVIDER
    assert "SELECT payload FROM local_knowledge_records" in PROVIDER
    assert "seed_normalized(connection, catalog, records)" in PROVIDER
    assert 'self.path == "/v1/contracts/create"' in PROVIDER
    assert 'self.path == "/v1/offers/action"' in PROVIDER
    assert 'self.path == "/v1/opportunities/action"' in PROVIDER
    assert 'self.path.startswith("/v1/documents/")' in PROVIDER
    assert "Der Vertrag darf erst aus einem freigegebenen Angebot entstehen" in PROVIDER
    assert "Rabattfreigaben dürfen nur Teamleitung Sales oder Geschäftsführung entscheiden" in PROVIDER
    assert '"idempotent": True' in PROVIDER


def test_fixture_shape_matches_seeded_domain_categories() -> None:
    records = json.loads((ROOT / "backend/local-provider/data/records.json").read_text())
    for kind in ("opportunities", "offers", "customers", "purchasing", "inventory", "orders", "tickets", "contracts", "templates"):
        assert kind in records
        assert isinstance(records[kind], list)


test_normalized_domain_tables_and_relationships_exist()
test_provider_reads_normalized_tables_before_legacy_kv_snapshot()
test_fixture_shape_matches_seeded_domain_categories()
print("local domain model contract: PASS")
