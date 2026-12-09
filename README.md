# NordBrew Demo

NordBrew ist eine fiktive Kaffeehandelsfirma und eine lokale Portfolio-Demo für
automatisierte Geschäftsprozesse mit [n8n](https://n8n.io/). Der Demoablauf
zeigt Wissensabfragen, Rollenprüfung, Angebotsrevisionen, Freigaben,
Vertragsentwürfe und lokale Mail-Drafts.

Der kanonische Betriebsmodus ist bewusst lokal: Website, n8n, PostgreSQL,
Mailpit und der lokale Provider werden mit Docker Compose gestartet. Die
synthetischen Demo-Daten und lokalen Workflows liegen im Repository. Google-
Zugangsdaten, externe Downloads und produktive Kundendaten sind für diesen
Pfad nicht erforderlich.

## In drei Schritten starten

Voraussetzungen: Docker mit Compose v2, Git und `openssl`.

```bash
git clone --branch feature/self-contained-local-stack git@github.com:ronnyreber/NordBrew-Demo.git
cd NordBrew-Demo
./scripts/start-local-demo.sh
```

Das Startskript erzeugt einmalig eine lokale `.env` mit zufälligen Secrets,
prüft deren Dateirechte und startet den Stack inklusive Website. Beim ersten
n8n-Aufruf einmalig unter [http://localhost:4269/setup](http://localhost:4269/setup)
den lokalen Owner-Account anlegen.

Danach:

| Oberfläche | Adresse |
| --- | --- |
| Website und Chat | [http://localhost:3000/chat](http://localhost:3000/chat) |
| n8n | [http://localhost:4269](http://localhost:4269) |
| Mailpit | [http://localhost:8025](http://localhost:8025) |

Die Demo-Rolle wird im Website-Burger-Menü ausgewählt. Das ist eine sichtbare
Testidentität, keine produktive Authentifizierung.

## Was automatisch passiert

- PostgreSQL initialisiert das normalisierte `crm`-Schema.
- Der lokale Provider importiert die drei versionierten Snapshots aus
  `backend/local-provider/data/` in ein frisches Volume.
- n8n importiert und veröffentlicht den lokalen Company-Chat-, Offer-Action-
  und Contract-Create-Workflow vor dem Serverstart.
- Die Website fragt denselben lokalen n8n-Vertrag ab.
- Mailpit nimmt lokale Drafts entgegen; es wird keine echte E-Mail versendet.

Der optionale Discord-Adapter bleibt als separater Integrationsnachweis
erhalten und wird nur mit eigenen lokalen Secrets gestartet:

```bash
docker compose --profile discord up -d --build discord-adapter
```

Mattermost ist bewusst kein Bestandteil dieses Repositories mehr. Die
Begründung und die Abweichungen vom früheren Stand stehen in
[`docs/decision-log-local-demo.md`](docs/decision-log-local-demo.md); die alten
Dokumente liegen unter [`docs/archive/2026-12-09/`](docs/archive/2026-12-09/).

## Prüfen

```bash
./scripts/check-local-demo-env.sh
./scripts/test-suite.sh
docker compose config --quiet
```

Die Testsuite ist eine statische Vertrags- und Logikprüfung. Für einen sichtbaren
Lauf im Browser die Produktfrage „Welche Produkte passen für 25 bis 60
Personen?“ stellen und Rolle, Quelle und Aktualisierungszeit kontrollieren.

## Dokumentation

- [`docs/local-demo.md`](docs/local-demo.md): vollständiges Installations-, Betriebs- und Testhandbuch
- [`docs/agent-instructions.md`](docs/agent-instructions.md): Installations- und Arbeitsregeln für KI-Agenten
- [`docs/decision-log-local-demo.md`](docs/decision-log-local-demo.md): neue Entscheidungen und Abweichungen
- [`docs/specs.md`](docs/specs.md): fachlicher Zielrahmen
- [`docs/constitutions.md`](docs/constitutions.md): unveränderliche Projektgrundsätze
- [`docs/tasks.md`](docs/tasks.md): fachliche nächste Schritte und Abnahmekriterien

## Sicherheitsgrenze

Der Standardstack bindet alle Ports an `127.0.0.1`, verwendet zufällige lokale
Secrets, deaktiviert MCP-Zugriff standardmäßig, blockiert n8n-Umgebungszugriff
aus Workflow-Ausdrücken und pinnt die verwendeten Container-Images. Die Demo
ist damit für eine lokale Vorführung vorbereitet, aber kein öffentliches
Produktionsdeployment: HTTP, Demo-Identitäten und lokale Testdaten bleiben
bewusst sichtbar und einfach.
