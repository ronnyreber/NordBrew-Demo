-- Intake log for requests from the website form.
--
-- Purpose: every incoming request is recorded here before the workflow
-- processes it. If a later step fails, the complete request is still in the
-- database and can be processed again.
--
-- Boundary, see constitutions.md section 7: this table is an intake and error
-- log, not a store of business data. Workflows do not read business data from
-- it, and entries are kept only for a limited time after successful
-- processing (see delete_after). The customer database itself lives in crm.*,
-- written by the local provider.

CREATE SCHEMA IF NOT EXISTS intake;

CREATE TABLE IF NOT EXISTS intake.lead_requests (
    request_id BIGSERIAL PRIMARY KEY,
    received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    source TEXT NOT NULL,
    contract TEXT NOT NULL,
    -- The request id the website sends along. Not the primary key above:
    -- that one is ours, this one belongs to the sender.
    external_request_id UUID,
    valid BOOLEAN NOT NULL,
    validation_errors TEXT[] NOT NULL DEFAULT '{}',
    payload JSONB NOT NULL,
    status TEXT NOT NULL DEFAULT 'received'
        CHECK (status IN ('received', 'rejected', 'processed', 'failed')),
    account_id TEXT,
    contact_id TEXT,
    opportunity_id TEXT,
    processed_at TIMESTAMPTZ,
    note TEXT,
    -- Retention: 90 days after intake. A later cleanup run deletes everything
    -- that is processed and past this date.
    delete_after TIMESTAMPTZ NOT NULL DEFAULT now() + INTERVAL '90 days'
);

CREATE INDEX IF NOT EXISTS lead_requests_status_idx ON intake.lead_requests (status, received_at DESC);
CREATE INDEX IF NOT EXISTS lead_requests_external_idx ON intake.lead_requests (external_request_id) WHERE external_request_id IS NOT NULL;

COMMENT ON TABLE intake.lead_requests IS
    'Intake log of the website requests. Not a store of business data; the customer database is crm.*.';
COMMENT ON COLUMN intake.lead_requests.payload IS
    'Complete payload per lead-intake.v3, including the personal details from the form.';
COMMENT ON COLUMN intake.lead_requests.delete_after IS
    'Earliest point in time for deletion after successful processing.';
