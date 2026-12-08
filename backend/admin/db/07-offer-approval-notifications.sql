-- Idempotency store for pending-offer approval notifications.
-- One management notification is allowed per offer revision.

CREATE TABLE IF NOT EXISTS governance.approval_notifications (
    offer_id TEXT NOT NULL,
    revision_id INTEGER NOT NULL,
    required_role TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (offer_id, revision_id)
);

COMMENT ON TABLE governance.approval_notifications IS
    'Synthetic NordBrew approval-request notification deduplication; one row per offer revision.';
