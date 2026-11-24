# Gemeinsame NordBrew-Basis

Gemeinsame technische Basis mit reproduzierbarer Phase-1-Runtime-Abnahme.

## Festgelegt

- Wir arbeiten in einem gemeinsamen NordBrew-Repository und an einer gemeinsamen Basis.
- Use Cases sind in High, Mid und Low Prio markiert.
- UC-11 Neukunden-Compliance wird später umgesetzt.
- Die erste technische Grundlage ist Website-/Mitarbeiter-Compliance.
- PostgreSQL übernimmt die sichere Audit- und Governance-Schicht.
- Google Sheets bleiben die fachliche Arbeitsoberfläche für strukturierte Geschäftsdaten.
- Der Wissens-MVP nutzt die fünf strukturierten Listen aus `specs.md` sowie die Website als Eingangs- und Bedienoberfläche.
- Ein Vektorindex und RAG für unstrukturierte Wissensdokumente sind bewusst nicht Teil des MVP.
- Berechtigungen werden serverseitig und deterministisch geprüft.
- Der Admin erhält keinen pauschalen Zugriff auf fachliche Kundendaten.

## Diese Implementierung

- `docker-compose.yml` startet PostgreSQL und n8n lokal.
- `backend/admin/db/01-schema.sql` definiert Rollen, Fixture-Nutzer, Ressourcen, Policies und Audit-Events.
- `backend/admin/db/02-seed.sql` enthält synthetische Rollen und erlaubte/verweigerte Zugriffsfälle für das Organigramm.
- `backend/n8n/contracts/` definiert den gemeinsamen Governance-Request.
- `backend/n8n/workflows/governance-check.json` bildet die n8n-Brücke ab.
- `scripts/bootstrap-phase1.sh` importiert Credential und Workflow reproduzierbar.
- `scripts/smoke-phase1.sh` prüft einen erlaubten und einen verweigerten Request samt Audit-Log.

## Phase 1 Abnahme

```bash
./scripts/bootstrap-phase1.sh
./scripts/smoke-phase1.sh
```

Die Abnahme gilt nur als bestanden, wenn n8n den Webhook tatsächlich verarbeitet,
PostgreSQL die Policy auswertet und genau beide Testentscheidungen im Audit-Log stehen.

## Bewusst später

- echte Anmeldung und Identitätsprovider
- Website-Formular und Lead-Workflow
- Neukundenprüfung nach UC-11
- Ollama im fachlichen Workflow
- vollständiges CRM-Datenmodell und Google-Sheets-Anbindung
- Vektorindex/RAG für unstrukturierte Wissensdokumente
- Reporting-Dashboard und Performance-Reports
