# Ausführungsprotokoll und Fehlermeldung

Ziel: Jede Ausführung eines n8n-Workflows steht mit Status in der Governance-Datenbank. Schwere oder wiederholte Fehler erzeugen zusätzlich eine interne Admin-Notification; die Einzelheiten holt sich der Admin über die `execution_id` aus der Tabelle. Discord bleibt ein späterer Connector.

Stand vom 14. Dezember 2026: Tabelle, Fehlerdiagnose, Cleanup und die lokale Admin-Eskalation sind im self-contained Stack nachgewiesen. Der externe Discord-Ping ist bewusst nicht Teil dieser Abnahme.

## Aufbau

```
Fachworkflow scheitert
  → NordBrew · Workflow-Fehler melden v1 (Error Trigger)
      → governance.workflow_runs (Zeile mit status = failed und Begründung)
      → governance.notifications (Admin bei schwerem oder wiederholtem Fehler)
Zeitplan, alle 15 Minuten
  → NordBrew · Ausführungen erfassen v1
      → governance.workflow_runs (alle Ausführungen, auch die erfolgreichen)
```

Zwei Wege, weil ein Weg allein es nicht leisten kann: Der Error Trigger feuert **nur** bei einem Fehlschlag, und zwar sofort — er ist die Quelle für Begründung und die lokale Eskalation. Erfolgreiche Ausführungen melden sich nirgends, die müssen nachgetragen werden. Beide Wege treffen sich über die eindeutige `execution_id` auf derselben Zeile; der Nachtrag überschreibt eine schon erfasste Begründung nicht.

## Warum eine eigene Tabelle

`governance.audit_events` ist ein Protokoll von Zugriffsentscheidungen: die Spalte `decision` kennt genau `allow` und `deny`, dazu gehören `resource_key`, `visible_fields` und eine Begründung. Ein abgestürzter Workflow ist keine Zugriffsentscheidung. Deshalb `governance.workflow_runs` mit eigenen Spalten (`backend/admin/db/06-workflow-runs.sql`).

Die Tabelle ist ein Betriebsprotokoll, kein Fachdatenspeicher — dieselbe Abgrenzung wie bei `intake.lead_requests` und `intake.email_triage`.

Die Migration ist idempotent und in `docker-compose.yml` eingehängt, greift dort aber nur bei einer frisch angelegten Datenbank. In eine laufende Instanz wird sie von Hand eingespielt:

```
docker compose exec -T postgres psql -U nordbrew -d nordbrew -v ON_ERROR_STOP=1 -f - < backend/admin/db/06-workflow-runs.sql
```

### Spalten

| Spalte | Bedeutung |
| --- | --- |
| `execution_id` | Ausführungsnummer von n8n, eindeutig. Verbindet beide Schreibwege. |
| `workflow_id`, `workflow_name` | Welcher Workflow. Der Name wird mitgeschrieben, damit das Protokoll lesbar bleibt, wenn der Workflow gelöscht wird. |
| `status` | Vereinheitlicht: `successful`, `failed`, `canceled`, `running`, `waiting`. |
| `n8n_status` | Rohwert von n8n (`success`, `error`, `crashed`, …), damit die Vereinheitlichung nachprüfbar bleibt. |
| `mode` | Auslöser: `webhook`, `trigger`, `manual`, `error`, `integrated`. |
| `started_at`, `stopped_at`, `duration_ms` | Zeiten, nachgetragen vom Erfassungslauf. |
| `failed_node`, `error_message`, `error_log` | Nur bei Fehlschlag. `error_log` hält Meldung, Typ, Knoten, Ausführungsadresse und den Anfang des Stacktrace. |
| `recorded_at`, `updated_at` | Wann die Zeile entstand und wann sie zuletzt angefasst wurde. |

Die Sicht `governance.workflow_failures` zeigt die Fehlschläge der letzten sieben Tage, neueste zuerst:

```sql
SELECT * FROM governance.workflow_failures;
SELECT * FROM governance.workflow_runs WHERE execution_id = 75;
```

## Der Fehler-Workflow

`NordBrew · Workflow-Fehler melden v1`, vier Knoten: `Fehler empfangen` (Error Trigger) → `Lauf protokollieren` (Postgres) → `Dauerfehler prüfen` (Postgres) → `Lokale Fehlerbenachrichtigung` (Admin-Notification).

Er wird nicht verdrahtet, sondern **eingetragen**: bei jedem Fachworkflow unter *Settings → Error Workflow*. Damit steht die Fehlerbehandlung an einer Stelle, statt als Fehlerzweig in jedem Workflow zu liegen, und sie greift auch bei harten Abbrüchen, bei denen ein `onError` am Knoten nicht mehr zum Zug kommt.

Die lokale Demo hat dafür fünf Festlegungen:

- **Erst schreiben, dann benachrichtigen.** Der Fehlerlauf schreibt Diagnose und lokale Admin-Notification getrennt; die Fehlerdiagnose bleibt auch bei einem Benachrichtigungsfehler erhalten.
- **Schwere und Dauerfehler eskalieren.** Ein einzelner normaler Fachfehler bleibt im Workflow-Log. Ab drei gleichen Fehlern im Zeitfenster oder bei einem schweren Betriebsfehler wird `admin-01` als `escalation` benachrichtigt.
- **Der Fehlertext wird begrenzt.** Bis zu 1000 Zeichen landen in `error_message`; der Anfang des Stacktrace bleibt in `error_log`. Die lokale Demo arbeitet mit synthetischen Daten.
- **Jeder Fehlschlag zählt einzeln.** Keine Bündelung und keine Dämpfung: Scheitert ein Workflow hundertmal, stehen hundert Zeilen in der Tabelle. Eine Admin-Notification wird dagegen nur über den eindeutigen `event_key` je Workflowfehler aktualisiert, damit Retries nicht die Inbox fluten. Ein Wiederholungsversuch derselben Ausführung bekommt in n8n eine neue Nummer und damit ebenfalls eine eigene Zeile.
- **Ohne Ausführungsnummer wird nichts geschrieben.** Bei manchen Abbrüchen liefert der Error Trigger keine `execution.id`. Dann schreibt die Abfrage keine Zeile (`WHERE $1::bigint IS NOT NULL`), statt eine Kennung zu erfinden.

### Eingetragen bei

Im lokalen self-contained Profil wird er gemeinsam mit den lokalen Workflows
importiert und veröffentlicht:

| Workflow | Aktiv |
| --- | --- |
| NordBrew · Company Chat Local Provider v1 | ja |
| NordBrew · Contract Create Local v1 | ja |
| NordBrew · Local Offer Actions v1 | ja |
| NordBrew · Due Items Process Local v1 | ja |
| NordBrew · Workflow-Fehler melden v1 | ja |
| NordBrew · Ausführungen erfassen v1 | ja |
| NordBrew · Workflow-Läufe aufräumen v1 | ja |

Die lokalen Dateien liegen in `backend/n8n/workflows/`; ihr Error-Workflow-
Eintrag wird beim Import aus `settings.errorWorkflow` übernommen. Die
connector-gebundenen Workflows werden im lokalen Startscript absichtlich
unpublished, damit fehlende Google-/Discord-Credentials keine Scheinfails
erzeugen. Sie bleiben für eine spätere Integrationsabnahme im Repository.

Ohne Eintrag bleibt nur der Fehler-Workflow selbst, damit er sich nicht
rekursiv aufruft. Der Error Trigger feuert ohnehin nur bei
Produktionsausführungen, nicht bei einem manuellen Testlauf im Editor.

## Der Erfassungslauf

`NordBrew · Ausführungen erfassen v1`, zwei Knoten: Zeitplan alle 15 Minuten → eine einzige SQL-Anweisung.

n8n führt seine Ausführungen in derselben PostgreSQL-Instanz im Schema `n8n` (`docker-compose.yml`). Der Lauf überträgt sie von dort, statt sie über die n8n-API einzusammeln: keine zusätzliche API-Kennung, keine Blätterlogik, ein Satz SQL. Preis dafür ist eine Abhängigkeit vom internen Schema von n8n — ändert n8n die Tabelle `execution_entity`, muss die Abfrage nachziehen.

Weitere Festlegungen:

- **Fenster von zwei Tagen.** Übertragen wird, was in den letzten zwei Tagen endete oder noch läuft. Ältere Ausführungen stehen schon in der Tabelle.
- **Der Lauf lässt sich selbst aus.** Sonst bestünde das Protokoll überwiegend aus seinen eigenen Läufen (96 am Tag). Scheitert er, steht das trotzdem in der Tabelle — über den Fehler-Workflow, der auch für ihn eingetragen ist.
- **Nur Status und Zeiten.** Begründung und Knoten bleiben unberührt, die kommen aus dem Fehler-Workflow und sind genauer.

Beim Aufsetzen wurde der Bestand einmalig nachgetragen: 52 Ausführungen, davon 47 erfolgreich und 5 fehlgeschlagen. Dafür lief dieselbe Anweisung ohne das Zeitfenster.

## Nachgewiesen

Am 7. Dezember 2026 mit einem Wegwerf-Workflow `NordBrew · Fehlertest` (Webhook → Code-Knoten, der wirft) geprüft. Er ist nach dem Test archiviert und lässt sich für eine Wiederholung reaktivieren.

| Geprüft | Ergebnis |
| --- | --- |
| Zeile bei Fehlschlag | `execution_id` 75, `status` `failed`, `failed_node` `Absichtlich scheitern`, Meldung und Stacktrace im `error_log` |
| Lokale Admin-Notification | Bei schwerem oder wiederholtem Fehler mit Workflow, Ausführungsnummer, Knoten, Fehlertext, Fehlerart und Fehleranzahl; Empfänger ist `admin-01` |
| Nachtrag | Der Erfassungslauf ergänzte `n8n_status` `error` und `duration_ms` 65, ohne Knoten und Meldung zu überschreiben |
| Erfolgreiche Läufe | Ausführung 74 (Lead-Eingang) als `successful` mit 24.805 ms erfasst |

## Eskalation und Aufräumen

- Ein einzelner normaler Fachfehler bleibt im Workflow-Log.
- Ab drei gleichen Fehlern im letzten Zeitfenster oder bei einem schweren Betriebsfehler (Credential-/Berechtigungsfehler, Timeout/Verbindungsabbruch, Quota-/Rate-Limit, Aktivierungs- oder Ressourcenfehler) wird zusätzlich eine `escalation`-Notification für `admin-01` geschrieben.
- Kontrollierte Geschäftsablehnungen (zum Beispiel eine nicht erlaubte Freigabe) werden protokolliert, aber nicht als Betriebsfehler an Admin eskaliert.
- `workflow-runs-cleanup.json` löscht täglich Läufe älter als `NORDBREW_WORKFLOW_RUN_RETENTION_DAYS` (Default 90 Tage).

Discord, Gmail und Drive sind dafür keine Voraussetzung. Ihre späteren Meldungs-, Mail- und Dokumentkopien werden als Connector-Schicht ergänzt; der lokale Admin-Empfänger und Mailpit bilden den Day-One-Nachweis.
