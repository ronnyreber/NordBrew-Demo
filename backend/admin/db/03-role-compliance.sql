-- Idempotent migration for the Discord role/compliance test layer.
-- This file is run on fresh volumes and explicitly by bootstrap on existing demo volumes.

ALTER TABLE governance.roles
    ADD COLUMN IF NOT EXISTS team_key TEXT;

UPDATE governance.roles
SET team_key = CASE role_key
    WHEN 'teamlead_sales' THEN 'sales'
    WHEN 'sales' THEN 'sales'
    WHEN 'purchasing' THEN 'sales'
    WHEN 'teamlead_customer_service' THEN 'customer_service'
    WHEN 'customer_service' THEN 'customer_service'
    WHEN 'service_tech' THEN 'service'
    ELSE NULL
END
WHERE team_key IS NULL;

CREATE TABLE IF NOT EXISTS governance.external_role_mappings (
    mapping_id BIGSERIAL PRIMARY KEY,
    provider TEXT NOT NULL,
    guild_id TEXT NOT NULL,
    external_role_id TEXT NOT NULL,
    role_key TEXT NOT NULL REFERENCES governance.roles(role_key),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (provider, guild_id, external_role_id)
);

CREATE INDEX IF NOT EXISTS external_role_mappings_lookup_idx
    ON governance.external_role_mappings (provider, guild_id, external_role_id, active);

CREATE TABLE IF NOT EXISTS governance.access_test_records (
    fixture_key TEXT PRIMARY KEY,
    resource_key TEXT NOT NULL REFERENCES governance.resources(resource_key),
    owner_fixture TEXT,
    team_key TEXT,
    assignee_fixture TEXT,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb
);

INSERT INTO governance.access_test_records
    (fixture_key, resource_key, owner_fixture, team_key, assignee_fixture, payload)
VALUES
    ('lead-own', 'leads', 'sales-01', 'sales', NULL,
        '{"lead_id":"lead-own","account_name":"Demo Coworking","contact_name":"Demo Kontakt","need":"Kaffeeversorgung","status":"new","owner":"sales-01","internal_note":"nicht sichtbar"}'::jsonb),
    ('lead-other', 'leads', 'sales-02', 'sales', NULL,
        '{"lead_id":"lead-other","account_name":"Andere Demo GmbH","contact_name":"Andere Person","need":"Mietautomat","status":"qualified","owner":"sales-02"}'::jsonb),
    ('ticket-own', 'tickets', 'support-01', 'customer_service', 'support-01',
        '{"ticket_id":"ticket-own","account_id":"account-001","status":"open","priority":"high","summary":"Demo-Ticket","internal_note":"nicht sichtbar"}'::jsonb),
    ('ticket-other', 'tickets', 'support-02', 'customer_service', 'support-02',
        '{"ticket_id":"ticket-other","account_id":"account-002","status":"pending","priority":"normal","summary":"Anderes Demo-Ticket"}'::jsonb),
    ('service-order-own', 'service_orders', 'service-01', 'service', 'service-01',
        '{"order_id":"service-order-own","appointment":"2026-12-01T10:00:00Z","location":"Demo Standort","device_id":"device-001","work_scope":"Wartung","internal_note":"nicht sichtbar"}'::jsonb),
    ('service-order-other', 'service_orders', 'service-02', 'service', 'service-02',
        '{"order_id":"service-order-other","appointment":"2026-12-02T10:00:00Z","location":"Anderer Demo Standort","device_id":"device-002","work_scope":"Reparatur"}'::jsonb),
    ('catalog-01', 'product_catalog', NULL, NULL, NULL,
        '{"product_id":"catalog-01","name":"NB Compact 20","category":"Kaffeemaschine","purchase_price":1200,"rental_price":89,"availability":4,"supplier_cost":"nicht sichtbar"}'::jsonb),
    ('team-report-sales', 'team_reports', NULL, 'sales', NULL,
        '{"team":"sales","volume":12,"status":"active","approval_state":"ok","internal_note":"nicht sichtbar"}'::jsonb),
    ('account-001', 'accounts', 'sales-01', 'sales', NULL,
        '{"account_id":"account-001","name":"Demo Coworking","status":"active","internal_credit_note":"nicht sichtbar"}'::jsonb)
ON CONFLICT (fixture_key) DO UPDATE SET
    resource_key = EXCLUDED.resource_key,
    owner_fixture = EXCLUDED.owner_fixture,
    team_key = EXCLUDED.team_key,
    assignee_fixture = EXCLUDED.assignee_fixture,
    payload = EXCLUDED.payload;

ALTER TABLE governance.audit_events
    ADD COLUMN IF NOT EXISTS provider TEXT NOT NULL DEFAULT 'internal',
    ADD COLUMN IF NOT EXISTS external_user_id TEXT,
    ADD COLUMN IF NOT EXISTS guild_id TEXT,
    ADD COLUMN IF NOT EXISTS external_role_ids TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS policy_version TEXT,
    ADD COLUMN IF NOT EXISTS workflow_version TEXT;
