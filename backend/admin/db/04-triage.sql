-- Triage log for the shared sales mailbox (UC-01).
--
-- Purpose: every message the triage workflow pulls from the mailbox is
-- recorded here before anything is written. If a later step fails, it stays
-- traceable which message was being worked on.
--
-- The unique message_id makes a run repeatable: a message already in the log
-- is not triaged again on the next run. The `triagiert` label in the mailbox
-- is the visible safeguard against double handling, this log the reliable one.
--
-- Same boundary as intake.lead_requests: this table is an intake and error
-- log, not a store of business data. The message body is deliberately not
-- stored, only sender, subject and the result of the classification.
--
-- The column names and values of this table are still German, together with
-- the sales-triage workflow that writes them. They follow when that workflow
-- moves off Google.

CREATE SCHEMA IF NOT EXISTS intake;

CREATE TABLE IF NOT EXISTS intake.email_triage (
    triage_id BIGSERIAL PRIMARY KEY,
    received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    mailbox TEXT NOT NULL,
    message_id TEXT NOT NULL UNIQUE,
    thread_id TEXT NOT NULL,
    sent_at TIMESTAMPTZ,
    sender_email TEXT NOT NULL,
    sender_name TEXT,
    subject TEXT,
    -- Classified by rules, not by a language model. See docs/sales-triage.md.
    category TEXT NOT NULL
        CHECK (category IN ('vertrieb', 'stoerung', 'werbung', 'newsletter', 'unbekannt')),
    confidence TEXT NOT NULL
        CHECK (confidence IN ('hoch', 'mittel', 'niedrig')),
    matched_rules TEXT[] NOT NULL DEFAULT '{}',
    account_id TEXT,
    kontakt_id TEXT,
    owner TEXT,
    ticket_id TEXT,
    draft_id TEXT,
    labels TEXT[] NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'empfangen'
        CHECK (status IN ('empfangen', 'triagiert', 'uebersprungen', 'fehlgeschlagen')),
    processed_at TIMESTAMPTZ,
    note TEXT,
    -- Same retention as the lead intake log: 90 days.
    delete_after TIMESTAMPTZ NOT NULL DEFAULT now() + INTERVAL '90 days'
);

CREATE INDEX IF NOT EXISTS email_triage_status_idx ON intake.email_triage (status, received_at DESC);
CREATE INDEX IF NOT EXISTS email_triage_thread_idx ON intake.email_triage (thread_id);

COMMENT ON TABLE intake.email_triage IS
    'Triageprotokoll des Sales-Postfachs. Kein Fachdatenspeicher; fuehrende Quelle bleibt die Kundendatenbank in Google Sheets.';
COMMENT ON COLUMN intake.email_triage.message_id IS
    'Gmail-Kennung der Nachricht. Eindeutig, damit ein wiederholter Lauf dieselbe Nachricht nicht zweimal triagiert.';
COMMENT ON COLUMN intake.email_triage.category IS
    'Ergebnis der regelbasierten Einordnung: vertrieb, stoerung, werbung, newsletter oder unbekannt.';
COMMENT ON COLUMN intake.email_triage.confidence IS
    'Sicherheit der Einordnung. Bei niedriger Sicherheit wird die Kategorie unbekannt und ein Mensch entscheidet.';
COMMENT ON COLUMN intake.email_triage.draft_id IS
    'Kennung des erzeugten Gmail-Entwurfs. Der Workflow versendet nie selbst.';
