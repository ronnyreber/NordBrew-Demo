\set ON_ERROR_STOP on

DO $$
DECLARE
    role_count INTEGER;
    fixture_count INTEGER;
    allow_count INTEGER;
    deny_count INTEGER;
BEGIN
    SELECT count(*) INTO role_count FROM governance.roles;
    SELECT count(*) INTO fixture_count FROM governance.fixture_users WHERE active;
    SELECT count(*) INTO allow_count FROM governance.policies WHERE decision = 'allow';
    SELECT count(*) INTO deny_count FROM governance.policies WHERE decision = 'deny';

    IF role_count <> 8 THEN
        RAISE EXCEPTION 'expected 8 roles, got %', role_count;
    END IF;
    IF fixture_count <> 8 THEN
        RAISE EXCEPTION 'expected 8 active fixture users, got %', fixture_count;
    END IF;
    IF allow_count < 8 OR deny_count < 8 THEN
        RAISE EXCEPTION 'expected at least 8 allow and deny policies, got % and %', allow_count, deny_count;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM governance.policies
        WHERE role_key = 'admin_ai_ops' AND resource_key = 'accounts'
          AND action = 'read' AND decision = 'deny'
    ) THEN
        RAISE EXCEPTION 'admin customer-data denial is missing';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM governance.policies
        WHERE role_key = 'sales' AND resource_key = 'product_catalog'
          AND action = 'read' AND decision = 'allow'
    ) THEN
        RAISE EXCEPTION 'sales product-catalog access is missing';
    END IF;
END
$$;

SELECT 'policy matrix: PASS' AS result;
