# Gemeinsame Governance-Basis

Diese Schicht bildet die gemeinsame NordBrew-Basis für Mitarbeiterrollen,
Sichtbarkeit und technische Nachvollziehbarkeit.

## Zuständigkeit der Komponenten

- PostgreSQL speichert Rollen, synthetische Fixture-Nutzer, Policies und Audit-Ereignisse.
- n8n führt den Governance-Check aus und ist die gemeinsame Brücke für spätere Website- und Workflow-Aufrufe.
- Google Sheets bleiben die fachliche Arbeitsoberfläche für Geschäftsdaten.
- Ollama ist in dieser Prüfung nicht beteiligt. Berechtigungen werden deterministisch geprüft.

## Lokaler Start

```bash
cp .env.example .env
docker compose up -d postgres n8n
```

Die PostgreSQL-Datenbank ist lokal unter `127.0.0.1:5433` erreichbar. Die n8n-Oberfläche
läuft unter `http://localhost:5679`. Der Host-Port ist über `N8N_HOST_PORT` änderbar,
weil Port 5678 auf vielen lokalen Installationen bereits belegt ist.

Die SQL-Dateien werden nur beim ersten Initialisieren eines leeren PostgreSQL-Volumes
ausgeführt. Für einen erneuten Demo-Ausgangszustand muss das Volume bewusst ersetzt werden;
produktive Daten dürfen dabei nicht entfernt werden.

## n8n-Workflow

`n8n/workflows/governance-check.json` wird in n8n importiert. Danach benötigt der
Postgres-Node eine lokale n8n-Credential für die Datenbank `nordbrew`.

Der Webhook akzeptiert den Vertrag aus
`n8n/contracts/governance-check.v1.schema.json`. Die Rolle wird über die synthetische
Fixture-Identität aus PostgreSQL ermittelt; ein frei gesetztes Rollenfeld des Clients wird
nicht als Autorisierung akzeptiert.
