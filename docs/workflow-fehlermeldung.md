# Ausführungsprotokoll und Fehlermeldung

Ziel: Jede Ausführung eines n8n-Workflows steht mit Status in der Governance-Datenbank, und jeder Fehlschlag erscheint zusätzlich im internen Discord-Kanal `ci`. Die Meldung ist kurz; die Einzelheiten holt sich der Admin über die `execution_id` aus der Tabelle.

Stand vom 7. Dezember 2026: Tabelle, beide Workflows und die Discord-Meldung sind in Betrieb und mit einem erzwungenen Fehlschlag nachgewiesen.

## Aufbau

```
Fachworkflow scheitert
  → NordBrew · Workflow-Fehler melden v1 (Error Trigger)
      → governance.workflow_runs (Zeile mit status = failed und Begründung)
      → Discord-Kanal ci
Zeitplan, alle 15 Minuten
  → NordBrew · Ausführungen erfassen v1
      → governance.workflow_runs (alle Ausführungen, auch die erfolgreichen)
```

Zwei Wege, weil ein Weg allein es nicht leisten kann: Der Error Trigger feuert **nur** bei einem Fehlschlag, und zwar sofort — er ist die Quelle für Begründung und Discord-Meldung. Erfolgreiche Ausführungen melden sich nirgends, die müssen nachgetragen werden. Beide Wege treffen sich über die eindeutige `execution_id` auf derselben Zeile; der Nachtrag überschreibt eine schon erfasste Begründung nicht.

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

`NordBrew · Workflow-Fehler melden v1`, drei Knoten: `Fehler empfangen` (Error Trigger) → `Lauf protokollieren` (Postgres) → `Fehler nach ci melden` (Discord).

Er wird nicht verdrahtet, sondern **eingetragen**: bei jedem Fachworkflow unter *Settings → Error Workflow*. Damit steht die Fehlerbehandlung an einer Stelle, statt als Fehlerzweig in jedem Workflow zu liegen, und sie greift auch bei harten Abbrüchen, bei denen ein `onError` am Knoten nicht mehr zum Zug kommt.

Fünf Festlegungen:

- **Erst schreiben, dann melden.** Scheitert das Schreiben in die Tabelle, geht die Discord-Meldung trotzdem heraus (`onError: continueRegularOutput`). Die Meldung ist wichtiger als ihre Ablage.
- **Der Absender ist der Lead-Bot.** Entscheidung von Ronny am 7. Dezember 2026: Die Meldungen gehen über die bestehende Credential `NordBrew Lead Bot`, statt für den Governance-Bot eine zweite Discord-Credential in n8n anzulegen. Ein Bot, der in beide Kanäle schreibt, genügt für die Demo; der Token des Governance-Bots steht als `DISCORD_GOVERNANCE_BOT_TOKEN` in der lokalen `.env` und bleibt unbenutzt. Soll der Absender später trennen, genügt ein Wechsel am Discord-Knoten.
- **Der Fehlertext wird nicht gefiltert.** Entscheidung von Ronny am 7. Dezember 2026: Die Meldung darf Einzelheiten nennen, Kundendaten eingeschlossen — gerade der verletzte Wert macht den Grund des Fehlers erkennbar. Gepostet werden bis zu 1000 Zeichen des Fehlertexts (Discord lässt 2000 je Nachricht zu), dieselben 1000 landen in `error_message`, der Anfang des Stacktrace im `error_log`. Preis dafür: Discord ist ein externer Dienst, und eine Meldung kann eine E-Mail-Adresse oder einen Firmennamen enthalten. Für die Demo mit synthetischen Daten unkritisch; vor einem echten Einsatz wäre das wie bei der Lead-Meldung zu klären (siehe [discord-lead-benachrichtigung.md](discord-lead-benachrichtigung.md), Abschnitt Datenschutz).
- **Jeder Fehlschlag zählt einzeln.** Entscheidung von Ronny am 7. Dezember 2026: keine Bündelung und keine Dämpfung. Scheitert ein Workflow hundertmal, stehen hundert Zeilen in der Tabelle und hundert Meldungen im Kanal. Begründung: Ein zusammengefasster Eintrag verdeckt, wie oft und wie lange etwas schiefgeht. Ein Wiederholungsversuch derselben Ausführung bekommt in n8n eine neue Nummer und damit ebenfalls eine eigene Zeile.
- **Ohne Ausführungsnummer wird nichts geschrieben.** Bei manchen Abbrüchen liefert der Error Trigger keine `execution.id`. Dann schreibt die Abfrage keine Zeile (`WHERE $1::bigint IS NOT NULL`), statt eine Kennung zu erfinden. Die Discord-Meldung geht gleichwohl heraus, mit dem Hinweis „ohne Kennung".

### Eingetragen bei

Eingetragen ist er seit dem 7. Dezember 2026 bei allen Fachworkflows:

| Workflow | Aktiv |
| --- | --- |
| NordBrew · Lead Intake v1 | ja |
| NordBrew · Ausführungen erfassen v1 | ja |
| NordBrew · Governance Check v1/v2 | ja |
| NordBrew · Knowledge Query v1 | ja |
| NordBrew · Sales Draft and Approval v1 | ja |
| NordBrew · E-Mail-Triage Sales-Postfach | noch nicht |

Die drei älteren Workflows waren zunächst nicht erreichbar, weil ihnen der Schalter `availableInMCP` fehlte — sie entstanden, bevor es die MCP-Freigabe je Workflow gab. Ronny hat sie am 7. Dezember 2026 in n8n freigegeben, danach war der Eintrag eine Sache von drei Aufrufen. Die E-Mail-Triage hat den Eintrag ebenfalls, er greift, sobald der Workflow aktiv ist.

Der Eintrag steht auch in den exportierten Workflow-Dateien unter `backend/n8n/workflows/` (`settings.errorWorkflow`). Das ist nicht Zierde: `bootstrap-phase1.sh` importiert `knowledge-query.json` und `sales-process.json` bei jedem Bootstrap, und ohne den Eintrag in der Datei wäre die Einstellung nach einem Neuaufsetzen wieder weg.

Ohne Eintrag bleiben: `NordBrew · Workflow-Fehler melden v1` selbst, damit er sich nicht selbst aufruft, und die archivierten Test- und Hilfsworkflows. Der Error Trigger feuert ohnehin nur bei Produktionsausführungen, nicht bei einem manuellen Testlauf im Editor.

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
| Discord | Meldung im Kanal `ci`, mit Workflow, Ausführungsnummer, Knoten, Fehlertext, Adresse der Ausführung und dem Verweis auf die Tabelle |
| Nachtrag | Der Erfassungslauf ergänzte `n8n_status` `error` und `duration_ms` 65, ohne Knoten und Meldung zu überschreiben |
| Erfolgreiche Läufe | Ausführung 74 (Lead-Eingang) als `successful` mit 24.805 ms erfasst |

## Eskalation und Aufräumen

- Ein einzelner normaler Fachfehler wird in `#ci` gemeldet.
- Ab drei gleichen Fehlern im letzten Zeitfenster oder bei einem schweren Betriebsfehler (Credential-/Berechtigungsfehler, Timeout/Verbindungsabbruch, Quota-/Rate-Limit, Aktivierungs- oder Ressourcenfehler) wird zusätzlich `ESKALATION` markiert und die in `NORDBREW_FAILURE_ESCALATION_ROLE_ID` konfigurierte Discord-Rolle erwähnt.
- `workflow-runs-cleanup.json` löscht täglich Läufe älter als `NORDBREW_WORKFLOW_RUN_RETENTION_DAYS` (Default 90 Tage).
