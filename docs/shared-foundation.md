# Gemeinsame NordBrew-Basis

Stand nach dem Synchronisations-Commit `9e93592`.

## Festgelegt

- Wir arbeiten in einem gemeinsamen NordBrew-Repository und an einer gemeinsamen Basis.
- Use Cases sind in High, Mid und Low Prio markiert.
- UC-11 Neukunden-Compliance wird später umgesetzt.
- Die erste technische Grundlage ist Website-/Mitarbeiter-Compliance.
- PostgreSQL übernimmt die sichere Audit- und Governance-Schicht.
- Google Sheets bleiben die fachliche Arbeitsoberfläche für strukturierte Geschäftsdaten.
- Berechtigungen werden serverseitig und deterministisch geprüft.
- Der Admin erhält keinen pauschalen Zugriff auf fachliche Kundendaten.

## Diese Implementierung

- `docker-compose.yml` startet PostgreSQL und n8n lokal.
- `admin/db/01-schema.sql` definiert Rollen, Fixture-Nutzer, Ressourcen, Policies und Audit-Events.
- `admin/db/02-seed.sql` enthält synthetische Rollen und erlaubte/verweigerte Zugriffsfälle für das Organigramm.
- `n8n/contracts/` definiert den gemeinsamen Governance-Request.
- `n8n/workflows/governance-check.json` bildet die n8n-Brücke ab.

## Bewusst später

- echte Anmeldung und Identitätsprovider
- Website-Formular und Lead-Workflow
- Neukundenprüfung nach UC-11
- Ollama im fachlichen Workflow
- vollständiges CRM-Datenmodell und Google-Sheets-Anbindung
- Reporting-Dashboard und Performance-Reports
