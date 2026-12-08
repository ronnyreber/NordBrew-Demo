# NordBrew Demo

Eine Demonstrationsplattform für KI-gestützte Geschäftsprozesse bei der fiktiven NordBrew Coffee GmbH. NordBrew verkauft und vermietet professionelle Kaffeemaschinen für Büros, Coworking-Spaces und kleinere Hotels sowie Bohnen, Zubehör und Serviceleistungen.

Das Projekt verbindet Vertrieb und operative Abläufe: von der Kundenanfrage über Lead-Qualifizierung, Angebot und Rabattfreigabe bis zu Vertragsentwürfen und Follow-ups. Ein interner Wissensassistent soll aktuelle Produktinformationen und dokumentierte Unternehmensregeln zugänglich machen.

## Projektstand (Readback 2026-12-05)

Die gemeinsame Phase-1-Governance-Basis und die Discord-first Companychat-Verträge
sind im Checkout `feature/open-chatbot` bei `b3dbfe3` vorhanden; der Working Tree
enthält noch uncommitted Änderungen. Der separate lokale Demo-Stack läuft:
n8n auf `127.0.0.1:4269`, PostgreSQL auf `127.0.0.1:5433` und der
Discord-Adapter sind gestartet; PostgreSQL ist healthy. Die Workflow-JSONs sind
syntaktisch lesbar, `docker compose config --quiet` ist grün.

Rollenfilternde Wissensabfragen sowie Sales-Aktionen für Entwurfsrevision und
Freigabe sind als lokale Workflow-/Vertragsbasis vorhanden. Ein aktueller
externer Connector- oder sichtbarer Discord-End-to-End-Nachweis wurde in diesem
Readback nicht erbracht. Die Testausführung über pytest war auf diesem Host nicht
möglich, weil `pytest` nicht installiert ist. Alle Unternehmens-, Kunden- und
Vertragsdaten der Demo sind synthetisch.

## Struktur

- `docs/`: Projektgrundsätze, Anforderungen, Aufgaben und Agent-Koordination.
- `backend/`: PostgreSQL-Schema/Fixtures und n8n-Verträge/Workflows.
- `website/`: lokale Website als Eingangspunkt der Demo.
- `scripts/` und `tests/`: reproduzierbarer Bootstrap, Smoke-Test und Vertragsprüfungen.
- `backend/n8n/contracts/`: kanalneutraler Companychat-, Knowledge- und Sales-Prozessvertrag.

## Branchmodell

- `dev` ist der Integrationsbranch für die laufende Entwicklung.
- Neue Feature- und Testbranches entstehen aus `dev` und werden nach Prüfung kontrolliert wieder in `dev` gemergt. Ein Pull Request ist dafür optional und keine Voraussetzung.
- `main` enthält ausschließlich getaggte Releaseversionen im Format `vMAJOR.MINOR.PATCH`.

## Dokumentation

| Datei                                          | Inhalt                                                                                     |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------ |
| [docs/specs.md](docs/specs.md)                           | Geschäftsmodell, Demo-Daten, Use-Cases, Anforderungen, Architektur und Qualitätsmaßstäbe   |
| [docs/tasks.md](docs/tasks.md)                           | Nächste Aufgaben, offene Entscheidungen, Ausbauphasen und Abnahmekriterien                 |
| [docs/constitutions.md](docs/constitutions.md)           | Verbindliche Projektgrundsätze zu Datenschutz, Kontrolle, Berechtigungen und Qualität      |
| [docs/agent-instructions.md](docs/agent-instructions.md) | Arbeitsanweisungen für KI-Agenten und Regeln für die KI-Verarbeitung in der Demo           |
| [docs/shared-foundation.md](docs/shared-foundation.md)   | Gemeinsame technische Basis und Phase-1-Abnahme                                            |
| [docs/Agent Claims.md](docs/Agent%20Claims.md)           | Gemeinsames Ledger für Datei-Claims und Branch-Koordination                                |
| [website/](website/README.md)                  | Lokale Website mit Anfrage- und Bestellformular als Eingangsquelle der Demo              |

## Geplante technische Grundlage

Docker Desktop / Compose für die selbst betriebenen Dienste, n8n für Workflows und Ollama für lokale Sprachmodelle. Strukturierte Geschäftsdaten werden in Google Spreadsheets geführt, weil sie im Alltag ohne eigene Oberfläche bearbeitbar sind. Ein ausschließlich lokaler Betrieb ist keine Vorgabe; maßgeblich sind Datenschutzkonformität und geringe laufende Kosten. Eine Web-/Chat-Oberfläche soll Fragen, Aufgaben und Freigaben bündeln.

Discord ist derzeit der erste interaktive Adapter. Die Befehle `/nb-ask`,
`/nb-revise` und `/nb-approve` übertragen verifizierte Discord-Rollen an n8n;
Slack/Teams und eine interne Website können später denselben Vertrag nutzen.

## Einstieg und Mitarbeit

Lies zunächst die Projektgrundsätze und die Spezifikation. Die unmittelbar nächsten Schritte stehen am Anfang von [docs/tasks.md](docs/tasks.md): offene Punkte im Team abstimmen, MVP-Umfang eingrenzen sowie Datenmodell und Berechtigungen entwerfen. KI-Agenten erhalten zusätzlich [docs/agent-instructions.md](docs/agent-instructions.md) als Projektkontext.

Das Portfolio soll Sales-/Revenue-Operations- und AI-Operations-Kompetenzen anhand reproduzierbarer Abläufe, nachvollziehbarer Entscheidungen und messbarer Prozessqualität zeigen.
