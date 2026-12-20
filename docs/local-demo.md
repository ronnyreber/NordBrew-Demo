# Lokale NordBrew-Demo

Stand: 2026-12-14
Geltungsbereich: `integration/stable-local-demo`

Dieses Dokument ist die verbindliche Installations- und Betriebsanleitung für
die Portfolio-Demo. Es beschreibt nur den lokalen Zielpfad; die früheren
Connector- und Mattermost-Annahmen sind archiviert.

Die technische Architektur ist vollständig in
[`architecture-local-demo.md`](architecture-local-demo.md) beschrieben. Dieses
Runbook konzentriert sich auf Installation, Betrieb, Tests und Reset.

## Separater Wissenschat mit pgvector

Im Worktree für `feature/enterprise-rag` startet `./scripts/rag.sh` das eigene Compose-Projekt `nordbrew-rag`. Es verwendet neue Volumes und das auf einen Digest festgelegte PostgreSQL-17-Image mit pgvector. Bestehende Demo-Volumes nicht umhängen. Das Skript ergänzt für diesen Worktree einen lokalen Zufallsschlüssel in der ignorierten `.env`. Zugriff auf Docker, Compose, OpenSSL und ein erreichbares lokales Ollama vorausgesetzt. Vorher mit `ollama list` die installierten Modelle prüfen. Der Pilot verwendet hier `nomic-embed-text:latest` und `mistral-nemo:latest`. Es erfolgt kein Modelldownload.

1. [CRM auf Port 3117](http://127.0.0.1:3117/) öffnen und „Anmelden“ wählen. Der Pilot startet als `sales-01` (S. Mertens). Für parallele lokale Demos ein eigenes Browserprofil verwenden, da Cookies für denselben Host portübergreifend gelten.
2. Im persönlichen Wissenschat „Rabattbeispiel ausprobieren“ wählen und absenden. Für einen konkreten Vorgang „Darf ich bei AN-0001 einen Rabatt von 10 % anbieten? Bitte um einen Entwurf.“ eingeben. Der tatsächlich gespeicherte Freigabestatus und die Simulation sind getrennt. Es wird keine Änderung am Angebot vorgenommen.
3. Die nummerierten Belege öffnen. Für eine allgemeine Richtlinienfrage „Interne Leitfäden durchsuchen“ wählen. Beispielsweise „Was muss ich vor dem Versand prüfen?“ fragen. Der Pilot hält den persönlichen Verlauf nur während des geöffneten Chats. Bei Schließen, Ausblenden der Seite oder Wechsel des Kontos wird er geleert.

Weitere Fragen für S. Mertens im unveränderten Pilot

| Frage | Erwartete Auskunft |
| --- | --- |
| Wie ist der Vertragsstatus von VT-0009? | Aktiver Wartungsvertrag. Eine freigegebene Angebotsrevision ist im importierten Datensatz nicht belegt. |
| Wie lange liegen meine offenen Vertragsentwürfe schon vor? | Die Schaltfläche „Offene Vertragsentwürfe prüfen“ füllt die Frage aus. Der Ausgangsbestand enthält keine offenen Entwürfe. |
| Wann kann ich bei AN-0001 nachfassen? | Kontaktpräferenz E-Mail, Angebotsfrist und letzte CRM-Änderung. Ohne Versandnachweis bleibt die Prüfung intern. |
| Welche Aufgaben sind überfällig? | Zahl der eigenen überfälligen Fristen, bis zu zehn Vorgänge und ihre AU-Nummern. Die Frage „Aufgabe AU-1“ öffnet den passenden Eintrag, sofern vorhanden und berechtigt. |
| Formuliere eine Aufgabe für AC-0001. | Vorschlag zur Prüfung des Ansprechpartners. Es entsteht keine Aufgabe im CRM. |
| Was liegt in meinem Posteingang? | Bis zu zehn aktuelle Eingänge mit EM-Nummern. Anschließend beispielsweise „Antwortentwurf für EM-1“ mit der angezeigten Nummer fragen. |

Für diese Fragen genügt die Eingabe im persönlichen Chat. Die Teamleitung darf die Vertragsauskunft im eigenen Team verwenden. Die Wiedervorlage ist auf eigene offene Angebote von Sales beschränkt. Bei abgelaufenen Angeboten, fremden Vorgängen oder fehlendem Zugriff gibt es keine Detailauskunft. Nach Änderungen an CRM-Daten oder Rechten die Frage erneut stellen.

| Dienst | Port auf 127.0.0.1 |
| --- | --- |
| Website | 3117 |
| n8n | 4287 |
| Local Provider | 8117 |
| PostgreSQL | 5457 |
| Mailpit UI und SMTP | 8057 und 1057 |
| Posteingangsdienst `rag-inbox` | Nur im Compose-Netz erreichbar |

Der Pilot verarbeitet ausschließlich synthetische Nachrichten für `vertrieb@nordbrew.example` im lokalen Mailpit. n8n startet die Prüfung einmal pro Minute. Frische Volumes enthalten zunächst keine Eingangsmails. Nur Testadressen aus dem lokalen CRM verwenden. Die SMTP-Adresse für den Pilot lautet `127.0.0.1:1057`. Der Dienst übernimmt keine Anhänge oder Mailtexte in den Wissensindex. Für die Zuordnung zählt ein eindeutiger CRM-Kontakt. Bei gesperrtem oder ungeklärtem E-Mail-Kontaktweg fehlt der Antworttext.

Vertriebsanfragen gehen an den im CRM hinterlegten Accountverantwortlichen. Störungen mit bekanntem Kontakt sieht das Demo-Konto `support-01`. Die Teamleitung Sales sieht bei der Posteingangsfrage nur die Zahl der manuell zu prüfenden Fälle. Werbung und Newsletter erhalten ausschließlich eine Kategorie. Die Admin-Oberfläche des lokalen Mailpit dient dem Testbetrieb und hat eigene Zugriffsgrenzen.

```bash
./scripts/rag.sh ps
./scripts/rag.sh logs --tail 30 local-provider
python3 tests/test_rag_runtime.py --work
python3 tests/test_rag_runtime.py --sales
python3 tests/test_rag_runtime.py
./scripts/rag.sh exec -T local-provider python - --database < tests/test_rag_runtime.py
./scripts/rag.sh exec -T local-provider python - --compare < tests/test_rag_runtime.py
```

Der vollständige HTTP-Test setzt unveränderte synthetische Testfälle, aktive Vektorsuche und lokale Inferenz voraus. `--sales` prüft separat Verträge und Wiedervorlagen. Der DB-Test prüft Sperren in einer zurückgerollten Transaktion. Der Suchvergleich misst nur die Reihenfolge der Treffer. `./scripts/rag.sh stop` stoppt lediglich den Pilot und erhält seine Daten.

Der SMTP-Test verwendet ausschließlich ein eigenes Testprojekt. Er setzt eine konfigurierte Pilot-`.env` und freie Testports voraus. Die synthetischen Testmails bleiben im separaten Projekt. Der erste Zeitplanlauf kann eine Minute dauern.

```bash
(
  export POSTGRES_PORT=5467 N8N_HOST_PORT=4297 WEBSITE_PORT=3127 LOCAL_PROVIDER_PORT=8127
  export MAILPIT_SMTP_PORT=1067 MAILPIT_UI_PORT=8067
  docker compose -p nordbrew-rag-uc0801-check -f docker-compose.yml -f compose.rag.yml --profile self-contained up -d --build --wait --wait-timeout 420 &&
  python3 tests/test_rag_inbox.py
)
```

Nach Änderungen an freigegebenen Markdown-Dateien Prüfsumme, Fassung und Freigabe in der [lokalen Liste](../backend/local-provider/knowledge/approvals.json) prüfen und `./scripts/rag.sh restart local-provider` ausführen. Beim Start wird der kleine Index in einer Transaktion neu aufgebaut. Bei ungültiger Prüfsumme startet der Pilot-Provider nicht. Bei fehlenden Embeddings bleibt Volltext verfügbar. Meldet Ollama bei der Antwortgenerierung einen Speicherfehler (HTTP 500 mit `out of memory`), versucht der Pilot einmal dieselbe Anfrage auf der CPU. Das kann länger dauern. Wenn auch dieser Versuch fehlschlägt, erscheint der freigegebene Originalabschnitt.

## 1. Zielbild

Die Demo stellt eine kleine fiktive Firma dar, deren Geschäftsprozesse durch
n8n orchestriert werden:

```text
Website / optional Discord
          │
          ▼
        n8n  ─────► lokale Wissens- und Workflow-API
          │                         │
          ▼                         ▼
      PostgreSQL                  Mailpit
```

n8n ist die sichtbare Automationsschicht und der kanalneutrale Vertrag. Der
lokale Provider formuliert deterministische Demoantworten und erzeugt lokale
Dokumente/Drafts. PostgreSQL ist die führende strukturierte Datenquelle.

## 2. Voraussetzungen

- Docker Engine mit Docker Compose v2
- Git
- `openssl` für die lokale Secret-Erzeugung
- mindestens die im Docker-Build benötigte Netzwerkverbindung zum Abruf der
  Basis-Images beim ersten Start; danach liegen die Images lokal vor

Für die vollständige KI-Demo ist ein lokales Ollama-Chatmodell erforderlich.
Der Provider bevorzugt einen verfügbaren OLLAMA_MODEL-Tag und wählt sonst
das zuletzt aktualisierte lokale Modell mit Textgenerierung. Fehlt es,
zeigt der Start einen Installationshinweis. Siehe [Ollama](ollama-setup.md).
Die Geschäftsabläufe funktionieren auch ohne Google, Discord und Inferenz.
Beim Start richtet n8n die fehlende interne PostgreSQL-Verbindung ein.
Der Provider ergänzt bei Bestandsvolumes die Diagnosefelder.

## 3. Installation

```bash
git clone --branch integration/stable-local-demo git@github.com:ronnyreber/NordBrew-Demo.git
cd NordBrew-Demo
./scripts/start-local-demo.sh
```

Das Skript:

1. kopiert `.env.example` einmalig nach `.env`,
2. erzeugt `POSTGRES_PASSWORD` und `N8N_ENCRYPTION_KEY` mit `openssl rand -hex 32`,
3. setzt `.env` auf Modus `600`,
4. prüft, dass `.env` nicht von Git verfolgt wird,
5. startet `docker compose --profile self-contained up -d --build`.

Besteht bereits eine `.env`, wird sie nicht überschrieben. Vor jedem Start
kann sie mit folgendem Befehl geprüft werden:

```bash
./scripts/check-local-demo-env.sh
```

### Erster n8n-Aufruf

Ein frisches n8n-Volume benötigt einmalig einen lokalen Owner-Account:

1. [http://localhost:4269/setup](http://localhost:4269/setup) öffnen.
2. Einen lokalen Demo-Owner anlegen.
3. Keine produktiven Zugangsdaten verwenden.

Die Webhook-Routen werden vom Startskript vor dem n8n-Serverstart importiert
und veröffentlicht. Ein manueller Workflow-Import ist nicht nötig.

## 4. Dienste und Daten

| Dienst | Zweck | Standardbindung |
| --- | --- | --- |
| `postgres` | n8n-Datenbank und `crm`-Domänenmodell | `127.0.0.1:5433` |
| `n8n` | Workflow- und Webhook-Grenze | `127.0.0.1:4269` |
| `local-provider` | Rollenfilter, Wissensantworten, Dokumente, Drafts | `127.0.0.1:8090` |
| `mailpit` | lokale SMTP-/Draft-Ansicht | `127.0.0.1:1025`, `8025` |
| `website` | Demo-Website und Burger-Menü für Testrollen | `127.0.0.1:3100` |

Die drei Snapshots unter `backend/local-provider/data/google-snapshot-*.json`
sind synthetische Demo-Daten. Sie werden bei einem leeren Volume automatisch
importiert. Es gibt keinen externen Google-Download und keinen zweiten lokalen
Excel-Datenstand.

Der lokale Provider legt Dokumente und Mail-Drafts im Docker-Volume ab. Mailpit
versendet nichts an das Internet. Die Vertrags- und Angebotsworkflows arbeiten
mit lokalen `AN-`-/`VT-`-Dokumenten.

## 5. Demo-Ablauf

1. Website unter `/chat` öffnen.
2. Im Burger-Menü `Demo Sales`, `Demo Teamleitung Sales` oder `Demo
   Geschäftsführung` wählen.
3. Eine generische Produktfrage stellen.
4. Quelle und `read_at` in der Antwort prüfen.
5. Den DE/EN-Umschalter in der CRM-Topbar prüfen; er ändert nur den
   `nordbrew_locale`-Cookie, nicht Rolle oder Datenzugriff.
6. Für UC-04 die lokale Angebotsrevision über den n8n-Webhook testen.
7. Für UC-05 nur eine freigegebene lokale Angebotsrevision in einen
   Vertragsentwurf überführen.

Die lokale Website-Rolle ist eine Testidentität. Sie ersetzt weder SSO noch
eine echte Benutzerverwaltung. Sensible Fragen bleiben für den öffentlichen
Website-Pfad gesperrt.

## 6. Optionaler Discord-Adapter

Der Standardstart benötigt weder Discord- noch Google-Zugangsdaten. Die alten
Workflows sind im bestehenden n8n archiviert. Die Referenzen im Repository
enthalten Platzhalter und sind inaktiv. Eine Reaktivierung erfordert neue
Berechtigungen und Zuordnungen. Die lokalen Nachfolger der Eingangstriage
und der automatischen Standortsuche sind als T-24 und T-25 im
[Aufgabenboard](tasks.md) geplant.


Discord ist ein optionaler Integrationsadapter, nicht die Voraussetzung für den
lokalen Demo-Start. Er wird nur gestartet, wenn lokale Discord-Werte in `.env`
gesetzt sind:

```bash
docker compose --profile discord up -d --build discord-adapter
```

Für eine spätere Aktivierung braucht der Adapter `DISCORD_GOVERNANCE_BOT_TOKEN`,
`DISCORD_GUILD_ID` und ein neu erzeugtes `N8N_ADAPTER_SHARED_SECRET` sowie die
passende n8n-Verbindung. Diese Werte gehören ausschließlich in `.env`. Die Dateien unter
`secrets/` bleiben lokal und werden nicht committet. Die rollenbezogenen
Commands sind in der Discord-Dokumentation beschrieben.

## 7. Sicherheitsregeln

- Ports werden standardmäßig ausschließlich an `127.0.0.1` gebunden.
- `.env` ist ignoriert, wird mit zufälligen Werten erzeugt und muss Modus `600`
  haben.
- PostgreSQL und n8n verlangen lokale Secrets. Der optionale Discord-Adapter verweigert den Start ohne eigene Zugangsdaten.
- Container-Images sind über Digest gepinnt; Updates erfolgen bewusst und mit
  erneutem Audit.
- `N8N_BLOCK_ENV_ACCESS_IN_NODE=true` verhindert den Zugriff importierter
  Expressions-/Code-Knoten auf Container-Umgebungsvariablen.
- MCP ist standardmäßig deaktiviert.
- Google-/Gmail-/Drive-Credentials werden im lokalen Zielpfad nicht benötigt.
- Demo-Rollen und synthetische Daten dürfen nicht als produktive Identität oder
  produktive Datenbasis ausgegeben werden.

Für ein öffentliches Deployment wären zusätzlich HTTPS, echte Authentifizierung,
Secret-Management, Netzwerksegmentierung, Rate-Limits, Backup-/Restore-Tests,
Dependency- und Image-Scanning sowie ein externes Threat Model erforderlich.

## 8. Tests und Reset

```bash
./scripts/test-suite.sh
./scripts/test-lead-intake-runtime.sh
./scripts/test-admin-escalation.sh
./scripts/test-ux-acceptance.sh
docker compose config --quiet
./scripts/security-audit.sh
```

Die drei Runtime-Skripte verwenden markierte Wegwerfdatensätze und räumen
Opportunitys, Dokumente, Notifications, Due Items sowie Mailpit-Drafts nach
dem Lauf wieder auf. Der Lead-Test prüft zusätzlich den Audit-Eintrag mit den
erzeugten Positionen; der Eskalationstest prüft eine interne Admin-Notification
für einen nicht auflösbaren Empfänger. Ein externer Discord-, Drive- oder
Gmail-Nachweis ist darin absichtlich nicht enthalten.

Der aktuelle npm-Audit ist für Website und Discord sauber (`0 vulnerabilities`).
Website, Provider und Discord-Adapter verwenden zusätzlich auf Digest gepinnte
Base-Images; PostgreSQL, n8n und Mailpit sind ebenfalls digest-gepinnt.
Für eine Prüfung mit lokalem npm-Cache kann der npm-Teil ausdrücklich offline
laufen. Die beiden optionalen Scanner können alternativ temporär über `uvx`
und Docker ausgeführt werden:

```bash
NORDBREW_SECURITY_OFFLINE=1 \
NORDBREW_PIP_AUDIT_UVX=1 \
NORDBREW_TRIVY_DOCKER=1 \
./scripts/security-audit.sh
```

`security-audit.sh` verlangt für einen vollständigen Release-Gate zusätzlich
`pip-audit` und Trivy. Fehlt einer der Scanner und ist kein Fallback aktiviert,
endet der Lauf mit Status 2, statt einen vollständigen Produktionsaudit zu
behaupten. Der Trivy-Fallback verwendet das feste Image
`aquasec/trivy:0.58.1` und einen lokalen Docker-Cache.

Für einen vollständigen Neuaufbau des lokalen Demo-Volumes:

```bash
docker compose down -v
./scripts/start-local-demo.sh
```

`docker compose down -v` löscht nur die benannten lokalen Demo-Volumes. Vor
dem Einsatz in einer geteilten Umgebung prüfen, dass wirklich der richtige
Compose-Projektnamen aktiv ist.

## 9. Troubleshooting

| Symptom | Maßnahme |
| --- | --- |
| `.env` fehlt oder ist zu offen | `./scripts/bootstrap-local-demo.sh` und danach `./scripts/check-local-demo-env.sh` |
| n8n zeigt Setup | lokalen Owner unter `/setup` anlegen |
| Webhook 404 nach altem Volume | Stack neu starten; die Workflows werden beim n8n-Start veröffentlicht |
| alte Daten sichtbar | `docker compose down -v` nur für einen bewussten Demo-Reset verwenden |
| Port belegt | Variable in `.env` ändern und Stack neu erzeugen |

## 10. Archiv und Entscheidungsstand

Die Dokumente vor der Umstellung liegen unter
`docs/archive/2026-12-09/`. Die Abweichungen vom ursprünglichen Google-/Discord-
und Mattermost-orientierten Stand sind in
[`decision-log-local-demo.md`](decision-log-local-demo.md) begründet.
