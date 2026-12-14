-- Run log of the n8n workflows (operations, not business data).
--
-- Purpose: every workflow run is recorded with its status in the governance
-- database, failures additionally with a reason. The admin gets the message in
-- the Discord channel `ci` and looks up the details here by execution_id.
--
-- Boundary against governance.audit_events: that table holds access decisions
-- (allow or deny) on a resource. A crashed workflow is not an access decision,
-- hence a table of its own.
--
-- Two write paths, deliberately separate:
--   1. The workflow `NordBrew · Workflow-Fehler melden v1` writes a row with
--      node, message and log immediately on every failure.
--   2. The workflow `NordBrew · Ausführungen erfassen v1` adds every run on a
--      schedule, the successful ones included, and fills in times and final
--      status. It does not overwrite a reason that was already recorded.
-- That is why execution_id is unique: both paths meet on the same row.
--
-- What does not belong here: customer data. The run data of a failed request
-- contains names and addresses; only the error message and its node are
-- stored. The full data sits in n8n's own schema anyway and is deleted there
-- once its retention runs out.

CREATE SCHEMA IF NOT EXISTS governance;

CREATE TABLE IF NOT EXISTS governance.workflow_runs (
    run_id BIGSERIAL PRIMARY KEY,
    execution_id BIGINT NOT NULL UNIQUE,
    workflow_id TEXT NOT NULL,
    workflow_name TEXT NOT NULL,
    -- Unified status: successful, failed, canceled, running, waiting.
    status TEXT NOT NULL,
    -- Raw value from n8n (success, error, crashed, canceled, running, waiting,
    -- new), so the unification stays checkable.
    n8n_status TEXT,
    -- What triggered the run: webhook, trigger, manual, error, integrated.
    mode TEXT,
    started_at TIMESTAMPTZ,
    stopped_at TIMESTAMPTZ,
    duration_ms BIGINT,
    -- Only filled on failure.
    failed_node TEXT,
    error_message TEXT,
    error_log JSONB,
    -- Normalized diagnosis used to separate technical failures from expected
    -- business denials and connector/configuration problems.
    failure_kind TEXT NOT NULL DEFAULT 'unknown',
    severity TEXT NOT NULL DEFAULT 'warning',
    detail_source TEXT NOT NULL DEFAULT 'unknown',
    diagnosed_at TIMESTAMPTZ,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Keep the migration safe for the already-running local demo volume.
ALTER TABLE governance.workflow_runs
    ADD COLUMN IF NOT EXISTS failure_kind TEXT NOT NULL DEFAULT 'unknown',
    ADD COLUMN IF NOT EXISTS severity TEXT NOT NULL DEFAULT 'warning',
    ADD COLUMN IF NOT EXISTS detail_source TEXT NOT NULL DEFAULT 'unknown',
    ADD COLUMN IF NOT EXISTS diagnosed_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS workflow_runs_status_idx
    ON governance.workflow_runs (status, started_at DESC);
CREATE INDEX IF NOT EXISTS workflow_runs_workflow_idx
    ON governance.workflow_runs (workflow_id, started_at DESC);
CREATE INDEX IF NOT EXISTS workflow_runs_failure_kind_idx
    ON governance.workflow_runs (failure_kind, severity, started_at DESC);

COMMENT ON TABLE governance.workflow_runs IS
    'Run log of the n8n workflows; failures with a reason. No customer data, no secrets.';
COMMENT ON COLUMN governance.workflow_runs.status IS
    'successful, failed, canceled, running or waiting.';
COMMENT ON COLUMN governance.workflow_runs.error_log IS
    'Technical details of the failure: message, node, type, start of the stack trace. No payload.';
COMMENT ON COLUMN governance.workflow_runs.failure_kind IS
    'technical, business_denial, configuration, dependency, quota or unknown.';
COMMENT ON COLUMN governance.workflow_runs.severity IS
    'info, warning or critical; only critical and repeated failures notify admins.';
COMMENT ON COLUMN governance.workflow_runs.detail_source IS
    'error_trigger, execution_data, collector or unknown.';

-- A view for the admin's quick look: the failures of the last seven days,
-- newest first.
CREATE OR REPLACE VIEW governance.workflow_failures AS
SELECT execution_id,
       workflow_name,
       started_at,
       duration_ms,
       failed_node,
       error_message,
       failure_kind,
       severity,
       detail_source,
       diagnosed_at
FROM governance.workflow_runs
WHERE status = 'failed'
  AND started_at > now() - INTERVAL '7 days'
ORDER BY started_at DESC;

COMMENT ON VIEW governance.workflow_failures IS
    'Fehlgeschlagene Ausfuehrungen der letzten sieben Tage.';
