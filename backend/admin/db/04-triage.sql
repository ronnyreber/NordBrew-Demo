-- Triageprotokoll fuer das gemeinsame Sales-Postfach (UC-01).
--
-- Zweck: Jede Nachricht, die der Triage-Workflow aus dem Postfach holt, wird
-- hier festgehalten, bevor etwas geschrieben wird. Scheitert ein spaeterer
-- Schritt, ist nachvollziehbar, welche Nachricht in Arbeit war.
--
-- Die eindeutige message_id macht den Lauf wiederholbar: Eine Nachricht, die
-- schon im Protokoll steht, wird beim naechsten Lauf nicht erneut triagiert.
-- Das Label `triagiert` im Postfach ist die sichtbare, dieses Protokoll die
-- belastbare Absicherung gegen Doppelbearbeitung.
--
-- Abgrenzung wie bei intake.lead_requests: Die Google Spreadsheets bleiben
-- Source of Truth fuer das Tagesgeschaeft. Diese Tabelle ist ein Eingangs- und
-- Fehlerprotokoll, kein Fachdatenspeicher. Der Nachrichtentext wird bewusst
-- nicht gespeichert, nur Absender, Betreff und das Ergebnis der Einordnung.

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
    -- Einordnung aus Regeln, kein Sprachmodell. Siehe docs/sales-triage.md.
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
    -- Aufbewahrungsfrist wie beim Lead-Eingangsprotokoll: 90 Tage.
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
