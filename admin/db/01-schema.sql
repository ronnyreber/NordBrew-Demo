CREATE SCHEMA IF NOT EXISTS governance;
CREATE SCHEMA IF NOT EXISTS n8n;

CREATE TYPE governance.access_decision AS ENUM ('allow', 'deny');

CREATE TABLE governance.roles (
    role_key TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    description TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE governance.fixture_users (
    fixture_key TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    role_key TEXT NOT NULL REFERENCES governance.roles(role_key),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE governance.resources (
    resource_key TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    data_classification TEXT NOT NULL CHECK (data_classification IN ('technical', 'business', 'personal')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE governance.policies (
    policy_id BIGSERIAL PRIMARY KEY,
    role_key TEXT NOT NULL REFERENCES governance.roles(role_key),
    resource_key TEXT NOT NULL REFERENCES governance.resources(resource_key),
    action TEXT NOT NULL,
    decision governance.access_decision NOT NULL,
    scope TEXT NOT NULL CHECK (scope IN ('none', 'all', 'own', 'team', 'assigned')),
    visible_fields TEXT[] NOT NULL DEFAULT '{}',
    reason TEXT NOT NULL,
    policy_version TEXT NOT NULL DEFAULT '2026-11-24',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (role_key, resource_key, action)
);

CREATE TABLE governance.audit_events (
    audit_id BIGSERIAL PRIMARY KEY,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    correlation_id UUID NOT NULL,
    source TEXT NOT NULL,
    fixture_user TEXT,
    role_key TEXT,
    resource_key TEXT NOT NULL,
    action TEXT NOT NULL,
    decision governance.access_decision NOT NULL,
    visible_fields TEXT[] NOT NULL DEFAULT '{}',
    reason TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX audit_events_correlation_idx ON governance.audit_events (correlation_id);
CREATE INDEX audit_events_occurred_at_idx ON governance.audit_events (occurred_at DESC);
CREATE INDEX policies_lookup_idx ON governance.policies (role_key, resource_key, action);

COMMENT ON TABLE governance.audit_events IS 'Minimised technical audit trail; do not store raw customer messages or secrets.';
COMMENT ON TABLE governance.policies IS 'Deterministic access decisions consumed by n8n and shared demo clients.';
