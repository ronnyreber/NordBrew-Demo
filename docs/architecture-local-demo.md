# Architektur: lokale NordBrew-Demo

Stand: 15. Dezember 2026
Geltungsbereich: `main`, Release `v1.1.0`

Dieses Dokument beschreibt die tatsächlich startbare lokale Portfolio-Demo.
Es ist die technische Ergänzung zu [`local-demo.md`](local-demo.md). Das
ursprüngliche Google-/Discord-Zielbild bleibt in [`specs.md`](specs.md) und
den Connector-Dokumenten als fachliche Referenz erhalten, ist aber nicht der
Day-One-Betriebsweg.

## 1. Zielbild und Grenzen

Die Demo zeigt eine fiktive Firma und synthetische Daten. Ein frischer Clone
startet ohne Google-, Gmail- oder Discord-Secrets. Die Website ist die primäre
Oberfläche; der optionale Discord-Adapter bleibt als separater Integrationspfad
im Repository. Der Department-Gruppenchat ist bewusst zurückgestellt.

Nicht behauptet werden Produktionsauthentifizierung, öffentliche
Internet-Härtung, echte externe Zustellung oder eine produktive CRM-Migration.

## 2. Komponenten

```text
Browser / Website
  ├─ Demo-Accountauswahl und Session-Rolle
  ├─ CRM, Freigaben, Vorlagen und persönliches Wissenschat-Widget
  │
  └─ serverseitige Website-Routen
       ├─ n8n: kanalneutraler Workflow-/Webhook-Vertrag
       │    └─ lokale Workflows: Chat, Angebot/Vertrag, Due Items, Audit
       └─ local-provider: Rollenfilter, Fachaktionen, Dokumente, Drafts

PostgreSQL
  ├─ crm.*         strukturierte lokale Fachdaten
  ├─ governance.*  Rollen, Audit, Notifications, Due Items, Workflow-Runs
  └─ intake.*      Lead-/Triage-Eingang

Mailpit
  └─ lokaler SMTP-Sink und read-only Draft-Ansicht
```

| Komponente | Zuständigkeit | Standardzugriff |
| --- | --- | --- |
| Website | sichtbare Demo-Oberfläche, Rollenmenü, CRM und Chat | `127.0.0.1:3100` |
| n8n | Webhooks, Routing, Workflowstatus und Wiederholungen | `127.0.0.1:4269` |
| Local Provider | serverseitige Rechteprüfung, Wissensantworten, Fachaktionen, Dokument-/Draft-Erzeugung | `127.0.0.1:8090` |
| PostgreSQL | lokale strukturierte Daten und Governance-/Auditstatus | `127.0.0.1:5433` |
| Mailpit | Draft-Mails und PDF-Anhänge sichtbar machen, nichts versenden | `127.0.0.1:8025` |
| Discord-Adapter | optionaler externer Command-/Notification-Adapter | nur Profil `discord` |

## 3. Datenbesitz und Persistenz

- `crm.*` ist im lokalen Demo-Profil die führende strukturierte Datenquelle
  für Accounts, Kontakte, Opportunities, Positionen, Angebote, Verträge und
  Produkte.
- `governance.*` enthält Rollen-/Policy-Zuordnung, Audit Events,
  Notifications, Due Items, Approval-/Dispatch-Aktionen und Workflow-Runs.
- `intake.*` enthält den lokalen Lead-/Triage-Eingang.
- Die versionierten Snapshots unter `backend/local-provider/data/` sind
  Seed-/Fallback-Daten für den Local Provider, kein zweiter manueller
  Spreadsheet-Datenstand.
- Der Local-Provider-Volume enthält die erzeugten lokalen Dokumente und
  `.eml`-Drafts. Mailpit hält die SMTP-/UI-Sicht.
- Google Sheets/Drive/Gmail sind im lokalen Standardprofil weder erforderlich
  noch führend. Die früheren Connector-Workflows sind in der bestehenden Demo archiviert und dienen
  nur als späterer Integrationspfad.

## 4. Laufzeit- und Datenflüsse

### Start

`start-local-demo.sh` erzeugt einmalig lokale Secrets, prüft `.env`, startet
den Compose-Stack und baut Website/Local Provider. `n8n/start-local.sh`
importiert und veröffentlicht die sieben lokalen Workflows. Das funktioniert
auch ohne n8n-Owner-Account; der Account ist nur für die Editoroberfläche
relevant. Bei der ersten Einrichtung legt das Startskript die
PostgreSQL-Verbindung für n8n an.
Bestehende Zugangsdaten bleiben erhalten. Alte
Connector-Workflows werden beim lokalen Start unpubliziert, damit fehlende
Credentials keine falschen Fehler erzeugen.

### Wissenschat

```text
Website-Session
  → /api/chat
  → n8n company-chat-local
  → Local Provider /v1/knowledge/query
  → serverseitige Rollen-/Scope-/Quellenprüfung
  → strukturierte crm-/Knowledge-Daten
  → Regelantwort oder lokal installiertes Ollama-Chatmodell
  → Quelle und read_at zurück an Website
```

Das Modell formuliert nur aus dem bereits gefilterten Kontext. Es entscheidet
nicht über Rolle, Quelle, Preis, Freigabe oder Aktion. Ohne Ollama bleibt der
deterministische Fallback aktiv. Zur vollständigen KI-Demo gehört der Nachweis
einer Modellantwort im Wissenschat. Die öffentliche Website erhält nur den
Produktkatalog und nutzt für diesen Zugriff keine interne Rolle.

### Angebot, Freigabe und Vertrag

```text
Opportunity/Website-Aktion
  → n8n bzw. Local Provider
  → Angebot/Revision und PDF lokal erzeugen
  → Policy- und Rollenprüfung
  → Freigabe/Reject/Revise
  → freigegebenes Angebot
  → Vertragsentwurf VT-xxxx
  → Draft-Mail mit PDF in Mailpit
```

Die Geschäftslogik und Idempotenz liegen serverseitig. Die UI darf keinen
Status oder eine Rolle allein durch Browserdaten erzwingen. Bei einer
Revision ersetzt der neue Angebotsrabatt den bisherigen Rabatt. Als Basis
dient der gespeicherte Positionswert nach einem etwaigen Positionsrabatt.
Die Vertragspositionen beziehen sich genau auf diese Angebotsrevision.
Erst die Unterschrift schließt die Angebots- und Vertragsfristen und setzt
die Opportunity auf gewonnen.

### Reminder und Fehler

Due Items werden über den lokalen n8n-Zeitplan verarbeitet. Notifications
werden je Empfänger erzeugt; offene bzw. schwere Fehler werden als
`admin-01`-Notification sichtbar. Die technische Adminsicht liest Audit Events,
Workflow-Runs, Due Items und Fehlerstatus aus `governance.*`.

## 5. Identität und Rechte

Die Website nutzt im Demo-Modus auswählbare Fixture-Accounts. Das ist eine
Testidentität, keine Produktionsauthentifizierung. Der Server löst daraus
Rolle, Owner-Scope und erlaubte Quellen auf. Für Produktion wird derselbe
Vertrag später an Session/SSO/Directory angebunden.

Rollenprüfung passiert vor Retrieval und vor Aktionen. `sales` sieht nur den
eigenen Scope; Teamleitung Sales und Geschäftsführung erhalten den jeweils
definierten Sales-Scope; `admin_ai_ops` sieht die technische Betriebsansicht.
Der Produktkatalog bleibt als generische Wissensquelle lesbar. Sensible
Accounts, Angebote, Verträge, Drafts und Logs bleiben rollen- und scope-
gefiltert.

## 6. Sicherheits- und Wahrheitsgrenzen

- Ports sind standardmäßig an `127.0.0.1` gebunden.
- `.env` ist ungetrackt und wird mit zufälligen lokalen Secrets erzeugt.
- Compose-Images sind digest-gepinnt; die lokalen Container laufen mit
  eingeschränkten Benutzern und Healthchecks.
- `N8N_BLOCK_ENV_ACCESS_IN_NODE=true`; lokale Workflows erhalten keine
  Secrets über `$env`.
- Keine echten Kunden-, Google-, Gmail- oder Discord-Daten im Repository.
- Der lokale Mailpit-Pfad sendet nichts ins Internet.
- Produktionsbetrieb erfordert zusätzlich echte Authentifizierung, HTTPS,
  Secret-Management, Netzwerksegmentierung, Rate Limits, Backups, CI-Scans
  und ein abgenommenes Threat Model.

## 7. Kanonische Dokumente

| Frage | Dokument |
| --- | --- |
| Start, Ports, Reset, Troubleshooting | [`local-demo.md`](local-demo.md) |
| Aktuelle Architektur | dieses Dokument |
| Aktuelle Arbeitsregeln für Agents | [`agent-instructions.md`](agent-instructions.md) |
| Aktuelle Entscheidungen und Abweichungen | [`decision-log-local-demo.md`](decision-log-local-demo.md) |
| Sessions und Umsetzungsstatus | [`roadmap-sessions.md`](roadmap-sessions.md), [`tasks.md`](tasks.md) |
| Release-Nachweis | [`demo-release-checklist.md`](demo-release-checklist.md) |
| Ursprünglicher fachlicher Zielrahmen | [`specs.md`](specs.md), mit aktuellem Profilhinweis |
