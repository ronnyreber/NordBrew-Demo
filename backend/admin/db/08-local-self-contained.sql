-- Local self-contained branch: structured snapshot owned by Postgres.
-- The provider also creates this table idempotently so an existing named
-- volume can be upgraded without destructive resets.
CREATE TABLE IF NOT EXISTS local_knowledge_records (
  kind TEXT NOT NULL,
  record_key TEXT NOT NULL,
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (kind, record_key)
);
CREATE INDEX IF NOT EXISTS local_knowledge_records_kind_idx ON local_knowledge_records(kind);
