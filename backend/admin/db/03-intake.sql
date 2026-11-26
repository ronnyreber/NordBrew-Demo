-- Eingangsprotokoll fuer Anfragen aus dem Website-Formular.
--
-- Zweck: Jede eingehende Anfrage wird hier festgehalten, bevor der Workflow sie
-- verarbeitet. Scheitert ein spaeterer Schritt, steht die vollstaendige Anfrage
-- trotzdem in der Datenbank und kann erneut verarbeitet werden.
--
-- Abgrenzung zu constitutions.md Abschnitt 7: Die Google Spreadsheets bleiben
-- Source of Truth fuer das Tagesgeschaeft. Diese Tabelle ist ein Eingangs- und
-- Fehlerprotokoll, kein Fachdatenspeicher: Workflows lesen fachliche Daten nicht
-- aus ihr, und Eintraege werden nach erfolgreicher Verarbeitung begrenzt
-- aufbewahrt (siehe delete_after).

CREATE SCHEMA IF NOT EXISTS intake;

CREATE TABLE IF NOT EXISTS intake.lead_requests (
    request_id BIGSERIAL PRIMARY KEY,
    received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    source TEXT NOT NULL,
    contract TEXT NOT NULL,
    anfrage_id UUID,
    valid BOOLEAN NOT NULL,
    validation_errors TEXT[] NOT NULL DEFAULT '{}',
    payload JSONB NOT NULL,
    status TEXT NOT NULL DEFAULT 'empfangen'
        CHECK (status IN ('empfangen', 'abgewiesen', 'verarbeitet', 'fehlgeschlagen')),
    account_id TEXT,
    kontakt_id TEXT,
    opportunity_id TEXT,
    processed_at TIMESTAMPTZ,
    note TEXT,
    -- Aufbewahrungsfrist: 90 Tage nach Eingang. Ein spaeterer Aufraeumlauf
    -- loescht alles, was verarbeitet ist und dieses Datum ueberschritten hat.
    delete_after TIMESTAMPTZ NOT NULL DEFAULT now() + INTERVAL '90 days'
);

CREATE INDEX IF NOT EXISTS lead_requests_status_idx ON intake.lead_requests (status, received_at DESC);
CREATE INDEX IF NOT EXISTS lead_requests_anfrage_idx ON intake.lead_requests (anfrage_id) WHERE anfrage_id IS NOT NULL;

COMMENT ON TABLE intake.lead_requests IS
    'Eingangsprotokoll der Website-Anfragen. Kein Fachdatenspeicher; fuehrende Quelle bleibt die Kundendatenbank in Google Sheets.';
COMMENT ON COLUMN intake.lead_requests.payload IS
    'Vollstaendige Nutzlast nach lead-intake.v1, einschliesslich personenbezogener Angaben des Formulars.';
COMMENT ON COLUMN intake.lead_requests.delete_after IS
    'Fruehester Zeitpunkt fuer die Loeschung nach erfolgreicher Verarbeitung.';
