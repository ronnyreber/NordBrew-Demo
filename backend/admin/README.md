# Gemeinsame Governance-Basis

Diese Schicht bildet die gemeinsame NordBrew-Basis für Mitarbeiterrollen,
Sichtbarkeit und technische Nachvollziehbarkeit.

## Zuständigkeit der Komponenten

- PostgreSQL speichert Rollen, synthetische Fixture-Nutzer, Policies und Audit-Ereignisse.
- n8n führt den Governance-Check aus und ist die gemeinsame Brücke für spätere Website- und Workflow-Aufrufe.
- Google Sheets bleiben die fachliche Arbeitsoberfläche für Geschäftsdaten.
- Ollama ist in dieser Prüfung nicht beteiligt. Berechtigungen werden deterministisch geprüft.
- `knowledge.source_registry` und `knowledge.mailbox_routes` enthalten ausschließlich
  technische Quellen-/Routingmetadaten; Dokumentinhalte und fachliche Vorgänge bleiben
  in Google Drive/Sheets.

## Lokaler Start

```bash
cp .env.example .env
docker compose up -d postgres n8n
```

Die PostgreSQL-Datenbank ist lokal unter `127.0.0.1:5433` erreichbar. Die n8n-Oberfläche
läuft unter `http://localhost:4269`. Der Host-Port ist über `N8N_HOST_PORT` änderbar,
weil Port 5678 auf vielen lokalen Installationen bereits belegt ist.

Die SQL-Dateien werden nur beim ersten Initialisieren eines leeren PostgreSQL-Volumes
ausgeführt. Für einen erneuten Demo-Ausgangszustand muss das Volume bewusst ersetzt werden;
produktive Daten dürfen dabei nicht entfernt werden.

## n8n-Workflow

Für den reproduzierbaren Phase-1-Start stehen zwei Scripts bereit:

```bash
./scripts/bootstrap-phase1.sh
./scripts/smoke-phase1.sh
```

`bootstrap-phase1.sh` legt die lokale n8n-Credential aus den Compose-Umgebungsvariablen
an, falls sie noch fehlt, und importiert den Workflow bei jedem Bootstrap reproduzierbar
aktualisiert. Die Credential wird nicht ins Repository geschrieben.

Zusätzlich wird die idempotente Migration `backend/admin/db/05-knowledge-sales.sql`
angewendet und die derzeit bewusst inaktive `knowledge-query.json`- sowie
`sales-process.json`-Definition importiert. Ohne `KNOWLEDGE_GATEWAY_URL` bzw.
`SALES_CONNECTOR_URL` liefern diese Workflows nur einen sicheren
`connector_required`-Status und führen keine fachliche Datei- oder Mailaktion aus.

Der Workflow liegt als Export unter `backend/n8n/workflows/governance-check.json` und verwendet
die Credential `NordBrew PostgreSQL` für die Datenbank `nordbrew`.

Der Webhook akzeptiert den Vertrag aus
`backend/n8n/contracts/governance-check.v1.schema.json`. Die Rolle wird über die synthetische
Fixture-Identität aus PostgreSQL ermittelt; ein frei gesetztes Rollenfeld des Clients wird
nicht als Autorisierung akzeptiert.
