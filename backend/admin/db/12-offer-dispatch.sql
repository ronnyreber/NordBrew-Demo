-- Local offer dispatch state and idempotency.
--
-- A dispatch is a business action, not an approval action: the same request
-- may be retried after a network timeout without sending a second draft.
-- Existing demo volumes created before the normalized account hierarchy need
-- this additive column before the contract flow can resolve a main account.
-- Store the amount after any position-specific discount but before the
-- offer discount. Old local revision 1 rows already contain this amount.
ALTER TABLE crm.offer_positions ADD COLUMN IF NOT EXISTS base_net NUMERIC(12,2);
UPDATE crm.offer_positions SET base_net = net_total
 WHERE revision = 1 AND base_net IS NULL AND net_total IS NOT NULL;

ALTER TABLE crm.accounts
    ADD COLUMN IF NOT EXISTS parent_account_id TEXT;

UPDATE crm.accounts
   SET parent_account_id = account_id
 WHERE parent_account_id IS NULL OR btrim(parent_account_id) = '';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
         WHERE conname = 'accounts_parent_account_id_fkey'
           AND conrelid = 'crm.accounts'::regclass
    ) THEN
        ALTER TABLE crm.accounts
            ADD CONSTRAINT accounts_parent_account_id_fkey
            FOREIGN KEY (parent_account_id) REFERENCES crm.accounts(account_id);
    END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS accounts_parent_idx ON crm.accounts (parent_account_id);

ALTER TABLE crm.offers
    ADD COLUMN IF NOT EXISTS drafted_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS last_draft_id TEXT,
    ADD COLUMN IF NOT EXISTS dispatch_count INTEGER NOT NULL DEFAULT 0;

ALTER TABLE crm.contracts
    ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS drafted_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS last_draft_id TEXT,
    ADD COLUMN IF NOT EXISTS dispatch_count INTEGER NOT NULL DEFAULT 0;

ALTER TABLE governance.notifications
    DROP CONSTRAINT IF EXISTS notifications_kind_check;
ALTER TABLE governance.notifications
    ADD CONSTRAINT notifications_kind_check CHECK (kind IN (
        'lead_assigned', 'approval_requested', 'approval_granted',
        'approval_revised', 'approval_rejected', 'offer_sent',
        'offer_accepted', 'contract_created', 'contract_sent',
        'contract_signed', 'reminder', 'escalation'
    ));

ALTER TABLE crm.offers
    DROP CONSTRAINT IF EXISTS offers_dispatch_count_check;
ALTER TABLE crm.offers
    ADD CONSTRAINT offers_dispatch_count_check CHECK (dispatch_count >= 0);

CREATE INDEX IF NOT EXISTS offers_sent_at_idx ON crm.offers (sent_at DESC);
CREATE INDEX IF NOT EXISTS contracts_drafted_at_idx ON crm.contracts (drafted_at DESC);

CREATE TABLE IF NOT EXISTS governance.offer_dispatch_actions (
    action_key TEXT PRIMARY KEY,
    offer_id TEXT NOT NULL,
    revision INTEGER NOT NULL CHECK (revision > 0),
    operation TEXT NOT NULL CHECK (operation IN ('send', 'resend')),
    fixture_user TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('processing', 'completed')),
    result JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS governance.contract_dispatch_actions (
    action_key TEXT PRIMARY KEY,
    contract_id TEXT NOT NULL,
    revision INTEGER NOT NULL CHECK (revision > 0),
    operation TEXT NOT NULL CHECK (operation IN ('send', 'resend')),
    fixture_user TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('processing', 'completed')),
    result JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS contract_dispatch_actions_contract_idx
    ON governance.contract_dispatch_actions (contract_id, revision, created_at DESC);

CREATE INDEX IF NOT EXISTS offer_dispatch_actions_offer_idx
    ON governance.offer_dispatch_actions (offer_id, revision, created_at DESC);

COMMENT ON TABLE governance.offer_dispatch_actions IS
    'Idempotency ledger for local offer mail drafts; one key per client/workflow request.';
