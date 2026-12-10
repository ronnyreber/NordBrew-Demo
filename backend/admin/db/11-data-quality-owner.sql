-- Derived opportunity values and deterministic owner assignment support.
-- This migration is safe for fresh and existing local demo volumes.

CREATE SCHEMA IF NOT EXISTS crm;
CREATE SCHEMA IF NOT EXISTS governance;

INSERT INTO governance.fixture_users (fixture_key, display_name, role_key)
VALUES
    ('sales-02', 'Demo Sales 02', 'sales'),
    ('sales-03', 'Demo Sales 03', 'sales'),
    ('sales-04', 'Demo Sales 04', 'sales'),
    ('sales-05', 'Demo Sales 05', 'sales')
ON CONFLICT (fixture_key) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    role_key = EXCLUDED.role_key,
    active = TRUE;

CREATE TABLE IF NOT EXISTS governance.fixture_user_owner_map (
    owner_key TEXT PRIMARY KEY,
    fixture_key TEXT NOT NULL REFERENCES governance.fixture_users(fixture_key),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (owner_key, fixture_key)
);

INSERT INTO governance.fixture_user_owner_map (owner_key, fixture_key)
VALUES
    ('s.mertens', 'sales-01'),
    ('k.dohm', 'sales-02'),
    ('t.ebner', 'sales-03'),
    ('n.steiner', 'sales-04'),
    ('r.pawlak', 'sales-05')
ON CONFLICT (owner_key) DO UPDATE SET
    fixture_key = EXCLUDED.fixture_key,
    active = TRUE;

CREATE TABLE IF NOT EXISTS governance.data_quality_migrations (
    migration_key TEXT PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION crm.recalculate_opportunity_expected_value(p_opportunity_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE crm.opportunities
       SET expected_value = COALESCE(
               (SELECT SUM(position.net_total)
                  FROM crm.opportunity_positions position
                 WHERE position.opportunity_id = p_opportunity_id),
               0
           ),
           updated_at = now()
     WHERE opportunity_id = p_opportunity_id;
END;
$$;

CREATE OR REPLACE FUNCTION crm.guard_opportunity_expected_value()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.expected_value := COALESCE(
        (SELECT SUM(position.net_total)
           FROM crm.opportunity_positions position
          WHERE position.opportunity_id = NEW.opportunity_id),
        0
    );
    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION crm.sync_opportunity_expected_value_from_position()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'DELETE' OR TG_OP = 'UPDATE' THEN
        PERFORM crm.recalculate_opportunity_expected_value(OLD.opportunity_id);
    END IF;
    IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
        PERFORM crm.recalculate_opportunity_expected_value(NEW.opportunity_id);
    END IF;
    RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS opportunities_expected_value_guard ON crm.opportunities;
CREATE TRIGGER opportunities_expected_value_guard
BEFORE INSERT OR UPDATE OF expected_value ON crm.opportunities
FOR EACH ROW
EXECUTE FUNCTION crm.guard_opportunity_expected_value();

DROP TRIGGER IF EXISTS opportunity_positions_expected_value_sync ON crm.opportunity_positions;
CREATE TRIGGER opportunity_positions_expected_value_sync
AFTER INSERT OR UPDATE OR DELETE ON crm.opportunity_positions
FOR EACH ROW
EXECUTE FUNCTION crm.sync_opportunity_expected_value_from_position();

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM governance.data_quality_migrations
        WHERE migration_key = '2026-12-10-opportunity-values-v1'
    ) THEN
        -- Existing source rows stored a monthly price in net_total. Convert it
        -- once to a complete line value before calculating the opportunity sum.
        UPDATE crm.opportunity_positions
           SET net_total = net_total * rental_months
         WHERE rental_months IS NOT NULL
           AND rental_months > 1
           AND net_total IS NOT NULL;

        UPDATE crm.opportunities opportunity
           SET expected_value = COALESCE(
                   (SELECT SUM(position.net_total)
                      FROM crm.opportunity_positions position
                     WHERE position.opportunity_id = opportunity.opportunity_id),
                   0
               ),
               updated_at = now();

        INSERT INTO governance.data_quality_migrations (migration_key)
        VALUES ('2026-12-10-opportunity-values-v1');
    END IF;
END;
$$;

COMMENT ON FUNCTION crm.recalculate_opportunity_expected_value(TEXT) IS
    'Keeps crm.opportunities.expected_value equal to the sum of its position totals.';
COMMENT ON TABLE governance.fixture_user_owner_map IS
    'Maps deterministic CRM owner keys to active fixture users.';
