"""Static contracts for Session 02 data quality and owner assignment."""

from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SQL = (ROOT / "backend/admin/db/11-data-quality-owner.sql").read_text()
PROVIDER = (ROOT / "backend/local-provider/app.py").read_text()
IMPORTER = (ROOT / "scripts/import-google-snapshot.py").read_text()
ENTITIES = (ROOT / "website/lib/entities.ts").read_text()
COMPOSE = (ROOT / "docker-compose.yml").read_text()
DOCKERFILE = (ROOT / "backend/local-provider/Dockerfile").read_text()


def test_expected_value_is_database_derived() -> None:
    assert "crm.recalculate_opportunity_expected_value" in SQL
    assert "opportunities_expected_value_guard" in SQL
    assert "opportunity_positions_expected_value_sync" in SQL
    assert "SUM(position.net_total)" in SQL
    assert "COALESCE" in SQL
    assert "rental_months" in SQL
    assert "data_quality_migrations" in SQL
    assert "expected_value" not in IMPORTER


def test_owner_assignment_is_deterministic_and_capacity_bounded() -> None:
    assert '"NORDBREW_OWNER_MAX_ACCOUNTS", "50"' in PROVIDER
    assert "pg_advisory_xact_lock" in PROVIDER
    assert "governance.fixture_user_owner_map" in PROVIDER
    assert "ORDER BY account_count ASC, mapping.owner_key ASC" in PROVIDER
    assert '"/v1/accounts/assign-owners"' in PROVIDER
    assert "local-provider-owner-assignment" in PROVIDER
    assert "decision,\n             visible_fields" in PROVIDER
    assert "LEAD_OWNER_FALLBACK" not in PROVIDER


def test_expected_value_is_not_a_website_write_field() -> None:
    pipeline = ENTITIES[ENTITIES.index("pipeline:"):ENTITIES.index("contracts:")]
    assert pipeline.count('name: "expected_value"') == 0
    assert "expected_value" not in pipeline


def test_fresh_and_existing_volumes_receive_the_migration() -> None:
    assert "11-data-quality-owner.sql:/docker-entrypoint-initdb.d/11-data-quality-owner.sql:ro" in COMPOSE
    assert "NORDBREW_OWNER_MAX_ACCOUNTS: ${NORDBREW_OWNER_MAX_ACCOUNTS:-50}" in COMPOSE
    assert "COPY backend/admin/db/11-data-quality-owner.sql /app/11-data-quality-owner.sql" in (
        ROOT / "backend/local-provider/Dockerfile"
    ).read_text()
    assert "ensure_data_quality_schema(connection)" in PROVIDER


def test_existing_volumes_receive_the_local_schema_compatibility_migration() -> None:
    migration = (ROOT / "backend/admin/db/13-local-schema-compat.sql").read_text()
    for constraint in (
        "accounts_customer_id_fkey",
        "contacts_customer_id_fkey",
        "opportunities_customer_id_fkey",
        "offers_customer_id_fkey",
        "contracts_customer_id_fkey",
        "orders_customer_id_fkey",
        "tickets_customer_id_fkey",
    ):
        assert constraint in migration
    assert "ALTER TABLE %s DROP CONSTRAINT %I" in migration
    assert "ensure_local_schema_compat(connection)" in PROVIDER
    assert "COPY backend/admin/db/13-local-schema-compat.sql /app/13-local-schema-compat.sql" in DOCKERFILE


if __name__ == "__main__":
    for test in (
        test_expected_value_is_database_derived,
        test_owner_assignment_is_deterministic_and_capacity_bounded,
        test_expected_value_is_not_a_website_write_field,
        test_fresh_and_existing_volumes_receive_the_migration,
    ):
        test()
    print("session 02 data quality contract: PASS")
