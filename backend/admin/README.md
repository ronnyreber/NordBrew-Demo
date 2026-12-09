# Gemeinsame Governance-Basis

Diese Schicht bildet die gemeinsame NordBrew-Basis für Mitarbeiterrollen,
Sichtbarkeit und technische Nachvollziehbarkeit.

## Zuständigkeit der Komponenten

- PostgreSQL speichert Rollen, synthetische Fixture-Nutzer, Policies und Audit-Ereignisse.
- Im Branch `feature/self-contained-local-stack` liegt zusätzlich das normalisierte lokale Geschäftsdatenmodell unter `crm.*`. Beim lokalen Demo-Start werden die drei versionierten synthetischen Snapshots automatisch importiert; `crm.source_rows` bewahrt die Originalzeilen, `local_knowledge_records` bleibt nur als Übergangs-Fallback für ältere Volumes.
- n8n führt den Governance-Check aus und ist die gemeinsame Brücke für spätere Website- und Workflow-Aufrufe.
- Google Sheets bleiben als optionaler Connector-/Historienpfad dokumentiert; im lokalen Demo-Pfad ist PostgreSQL die führende strukturierte Quelle.
- Ollama ist in dieser Prüfung nicht beteiligt. Berechtigungen werden deterministisch geprüft.
- `knowledge.source_registry` und `knowledge.mailbox_routes` enthalten ausschließlich
  technische Quellen-/Routingmetadaten; Dokumentinhalte und fachliche Vorgänge bleiben
  in Google Drive/Sheets.

## Lokaler Start

```bash
./scripts/start-local-demo.sh
```

Die vollständige Anleitung steht in [`docs/local-demo.md`](../../docs/local-demo.md).
Google-Credentials werden für diesen Start nicht benötigt.

Die PostgreSQL-Datenbank ist lokal unter `127.0.0.1:5433` erreichbar. Die n8n-Oberfläche
läuft unter `http://localhost:4269`. Der Host-Port ist über `N8N_HOST_PORT` änderbar,
weil Port 5678 auf vielen lokalen Installationen bereits belegt ist.

Die SQL-Dateien werden nur beim ersten Initialisieren eines leeren PostgreSQL-Volumes
ausgeführt. Für einen erneuten Demo-Ausgangszustand muss das Volume bewusst ersetzt werden;
produktive Daten dürfen dabei nicht entfernt werden.

## n8n-Workflow

Für den historischen Connector-/Phase-1-Pfad stehen zwei Scripts bereit:

```bash
./scripts/bootstrap-phase1.sh
./scripts/smoke-phase1.sh
```

`bootstrap-phase1.sh` legt die lokale n8n-Credential aus den Compose-Umgebungsvariablen
an, falls sie noch fehlt, und importiert den Workflow bei jedem Bootstrap reproduzierbar
aktualisiert. Die Credential wird nicht ins Repository geschrieben.

Zusätzlich wird die idempotente Migration `backend/admin/db/05-knowledge-sales.sql`
angewendet und die `knowledge-query.json`- sowie `sales-process.json`-Definition
importiert und veröffentlicht. Der Produktkatalog wird im Knowledge-Workflow direkt
aus dem Google Sheet `NordBrew – Produktkatalog`, Tabellenblatt `Produkte`, gelesen.
Dafür muss die n8n-Credential `Google Service Account NordBrew Vertrieb` vorhanden sein und das
Dienstkonto mindestens Leserechte auf dem Sheet haben. Andere Quellen, für die noch
kein direkter Connector angeschlossen ist, bleiben bei `connector_required`; es gibt
keinen Fallback auf eine veraltete Website-Kopie.

Für einen freigegebenen Angebotsentwurf liest sales-process.json die Zeile aus
"Angebote", ermittelt den Ansprechpartner aus "Kontakte", lädt die referenzierte PDF
aus Google Drive und legt mit der Gmail-Credential einen Draft mit PDF-Anhang an.
Der Workflow verwendet dafür "Gmail account" sowie "NORDBREW_SALES_MAILBOX" als
konfiguriertes Zielpostfach. Er besitzt bewusst keinen Gmail-Sende-Knoten. Die
Kombination aus Angebotsnummer und Revision wird in
"knowledge.workflow_draft_runs" gespeichert, damit ein erneuter /nb-approve-Aufruf
keinen zweiten Draft erzeugt.

Der Workflow liegt als Export unter `backend/n8n/workflows/governance-check.json` und verwendet
die Credential `NordBrew PostgreSQL` für die Datenbank `nordbrew`.

Der Webhook akzeptiert den Vertrag aus
`backend/n8n/contracts/governance-check.v1.schema.json`. Die Rolle wird über die synthetische
Fixture-Identität aus PostgreSQL ermittelt; ein frei gesetztes Rollenfeld des Clients wird
nicht als Autorisierung akzeptiert.
