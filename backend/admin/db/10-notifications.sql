-- Notifications, due items and business-action idempotency for the local demo.
--
-- Notifications are one row per resolved fixture user. Due items retain the
-- selector instead of a resolved user so a later role change is respected.
CREATE SCHEMA IF NOT EXISTS governance;

CREATE TABLE IF NOT EXISTS governance.fixture_user_owner_map (
    owner_key TEXT PRIMARY KEY,
    fixture_key TEXT NOT NULL REFERENCES governance.fixture_users(fixture_key),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (owner_key, fixture_key)
);

INSERT INTO governance.fixture_users (fixture_key, display_name, role_key) VALUES
    ('sales-02', 'Demo Sales 02', 'sales'),
    ('sales-03', 'Demo Sales 03', 'sales'),
    ('sales-04', 'Demo Sales 04', 'sales'),
    ('sales-05', 'Demo Sales 05', 'sales')
ON CONFLICT (fixture_key) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    role_key = EXCLUDED.role_key,
    active = TRUE;

INSERT INTO governance.fixture_user_owner_map (owner_key, fixture_key) VALUES
    ('s.mertens', 'sales-01'),
    ('k.dohm', 'sales-02'),
    ('t.ebner', 'sales-03'),
    ('n.steiner', 'sales-04'),
    ('r.pawlak', 'sales-05')
ON CONFLICT (owner_key) DO UPDATE SET
    fixture_key = EXCLUDED.fixture_key,
    active = TRUE;

CREATE TABLE IF NOT EXISTS governance.notifications (
    notification_id BIGSERIAL PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    correlation_id UUID NOT NULL,
    event_key TEXT NOT NULL,
    fixture_user TEXT NOT NULL REFERENCES governance.fixture_users(fixture_key),
    role_key TEXT NOT NULL REFERENCES governance.roles(role_key),
    kind TEXT NOT NULL CHECK (kind IN (
        'lead_assigned', 'approval_requested', 'approval_granted',
        'approval_revised', 'approval_rejected', 'offer_sent',
        'offer_accepted', 'contract_created', 'contract_sent', 'contract_signed',
        'reminder', 'escalation'
    )),
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    entity TEXT NOT NULL CHECK (entity IN ('accounts', 'pipeline', 'offers', 'contracts')),
    entity_id TEXT NOT NULL,
    read_at TIMESTAMPTZ,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    UNIQUE (event_key, fixture_user)
);

CREATE INDEX IF NOT EXISTS notifications_user_unread_idx
    ON governance.notifications (fixture_user, read_at, created_at DESC);
CREATE INDEX IF NOT EXISTS notifications_entity_idx
    ON governance.notifications (entity, entity_id, created_at DESC);

CREATE TABLE IF NOT EXISTS governance.due_items (
    due_id BIGSERIAL PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    due_at TIMESTAMPTZ NOT NULL,
    entity TEXT NOT NULL CHECK (entity IN ('accounts', 'pipeline', 'offers', 'contracts')),
    entity_id TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN (
        'approval_pending', 'offer_no_reply', 'contract_no_reply', 'contract_stale'
    )),
    stage SMALLINT NOT NULL CHECK (stage > 0),
    recipient_kind TEXT NOT NULL CHECK (recipient_kind IN ('role', 'fixture_user', 'account_owner')),
    recipient_key TEXT NOT NULL,
    fired_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    resolved_reason TEXT,
    correlation_id UUID NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE UNIQUE INDEX IF NOT EXISTS due_items_open_idx
    ON governance.due_items (entity, entity_id, kind, stage)
    WHERE resolved_at IS NULL;
CREATE INDEX IF NOT EXISTS due_items_ready_idx
    ON governance.due_items (due_at, fired_at, resolved_at);

CREATE TABLE IF NOT EXISTS governance.approval_actions (
    action_key TEXT PRIMARY KEY,
    entity TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    revision INTEGER NOT NULL CHECK (revision > 0),
    resource TEXT NOT NULL CHECK (resource IN ('discounts', 'offer_dispatch')),
    decision TEXT NOT NULL CHECK (decision IN ('approve', 'reject')),
    fixture_user TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('processing', 'completed')),
    result JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS approval_actions_entity_idx
    ON governance.approval_actions (entity, entity_id, revision);

COMMENT ON TABLE governance.notifications IS
    'Local company-chat notifications; one immutable role snapshot per recipient.';
COMMENT ON TABLE governance.due_items IS
    'Scheduled reminders and escalations. fired_at prevents repeated delivery.';
COMMENT ON TABLE governance.approval_actions IS
    'Business-action idempotency for offer decisions; distinct from workflow run logs.';
