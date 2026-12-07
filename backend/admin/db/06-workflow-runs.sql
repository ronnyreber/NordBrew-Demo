-- Ausfuehrungsprotokoll der n8n-Workflows (Betrieb, nicht Fachdaten).
--
-- Zweck: Jede Ausfuehrung eines Workflows steht mit Status in der
-- Governance-Datenbank, Fehlschlaege zusaetzlich mit Begruendung. Der Admin
-- bekommt die Meldung im Discord-Kanal `ci` und holt sich die Einzelheiten
-- hier ueber die execution_id.
--
-- Abgrenzung zu governance.audit_events: Dort stehen Zugriffsentscheidungen
-- (allow oder deny) zu einer Ressource. Ein abgestuerzter Workflow ist keine
-- Zugriffsentscheidung, deshalb eine eigene Tabelle.
--
-- Zwei Schreibwege, bewusst getrennt:
--   1. Der Workflow `NordBrew · Workflow-Fehler melden v1` schreibt bei jedem
--      Fehlschlag sofort eine Zeile mit Knoten, Meldung und Protokoll.
--   2. Der Workflow `NordBrew · Ausführungen erfassen v1` traegt im Zeitplan
--      alle Ausfuehrungen nach, auch die erfolgreichen, und ergaenzt Zeiten
--      und Endstatus. Er ueberschreibt eine bereits erfasste Begruendung
--      nicht.
-- Die execution_id ist deshalb eindeutig: beide Wege treffen sich auf
-- derselben Zeile.
--
-- Was hier nicht hineingehoert: Kundendaten. Die Ausfuehrungsdaten einer
-- gescheiterten Anfrage enthalten Namen und Anschriften; gespeichert wird nur
-- die Fehlermeldung samt Knoten. Die vollen Daten liegen ohnehin in n8ns
-- eigenem Schema und werden dort nach Aufbewahrungsfrist geloescht.

CREATE SCHEMA IF NOT EXISTS governance;

CREATE TABLE IF NOT EXISTS governance.workflow_runs (
    run_id BIGSERIAL PRIMARY KEY,
    execution_id BIGINT NOT NULL UNIQUE,
    workflow_id TEXT NOT NULL,
    workflow_name TEXT NOT NULL,
    -- Vereinheitlichter Status: successful, failed, canceled, running, waiting.
    status TEXT NOT NULL,
    -- Rohwert von n8n (success, error, crashed, canceled, running, waiting, new),
    -- damit die Vereinheitlichung nachpruefbar bleibt.
    n8n_status TEXT,
    -- Auslöser der Ausfuehrung: webhook, trigger, manual, error, integrated.
    mode TEXT,
    started_at TIMESTAMPTZ,
    stopped_at TIMESTAMPTZ,
    duration_ms BIGINT,
    -- Nur bei Fehlschlag belegt.
    failed_node TEXT,
    error_message TEXT,
    error_log JSONB,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS workflow_runs_status_idx
    ON governance.workflow_runs (status, started_at DESC);
CREATE INDEX IF NOT EXISTS workflow_runs_workflow_idx
    ON governance.workflow_runs (workflow_id, started_at DESC);

COMMENT ON TABLE governance.workflow_runs IS
    'Ausfuehrungsprotokoll der n8n-Workflows; Fehlschlaege mit Begruendung. Keine Kundendaten, keine Secrets.';
COMMENT ON COLUMN governance.workflow_runs.status IS
    'successful, failed, canceled, running oder waiting.';
COMMENT ON COLUMN governance.workflow_runs.error_log IS
    'Technische Einzelheiten des Fehlschlags: Meldung, Knoten, Typ, Stacktrace-Anfang. Keine Nutzdaten.';

-- Sicht fuer den schnellen Blick des Admins: die Fehlschlaege der letzten
-- sieben Tage, neueste zuerst.
CREATE OR REPLACE VIEW governance.workflow_failures AS
SELECT execution_id,
       workflow_name,
       started_at,
       duration_ms,
       failed_node,
       error_message
FROM governance.workflow_runs
WHERE status = 'failed'
  AND started_at > now() - INTERVAL '7 days'
ORDER BY started_at DESC;

COMMENT ON VIEW governance.workflow_failures IS
    'Fehlgeschlagene Ausfuehrungen der letzten sieben Tage.';
