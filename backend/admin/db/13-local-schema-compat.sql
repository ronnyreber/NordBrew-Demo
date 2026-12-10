-- Compatibility migration for existing self-contained demo volumes.
--
-- The normalized local domain keeps customer_id as a business identifier.
-- Older volumes created customer_id foreign keys against the legacy
-- crm.customers table, which makes new leads fail before the local domain can
-- create their account and contact. The legacy table remains available for
-- compatibility reads, but it is no longer the owner of these relationships.

DO $$
DECLARE
    constraint_name TEXT;
BEGIN
    FOR constraint_name IN
        SELECT conname
          FROM pg_constraint
         WHERE conname IN (
             'accounts_customer_id_fkey',
             'contacts_customer_id_fkey',
             'opportunities_customer_id_fkey',
             'offers_customer_id_fkey',
             'contracts_customer_id_fkey',
             'orders_customer_id_fkey',
             'tickets_customer_id_fkey'
         )
    LOOP
        EXECUTE format(
            'ALTER TABLE %s DROP CONSTRAINT %I',
            (SELECT conrelid::regclass FROM pg_constraint WHERE conname = constraint_name LIMIT 1),
            constraint_name
        );
    END LOOP;
END
$$;

INSERT INTO governance.data_quality_migrations (migration_key)
VALUES ('2026-12-10-local-schema-compat-v1')
ON CONFLICT (migration_key) DO NOTHING;
