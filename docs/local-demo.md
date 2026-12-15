# Lokale NordBrew-Demo

Stand: 2026-12-15
Geltungsbereich: Release `v1.1.0` auf `main`

Dieses Dokument ist die verbindliche Installations- und Betriebsanleitung für
die Portfolio-Demo. Es beschreibt nur den lokalen Zielpfad; die früheren
Connector- und Mattermost-Annahmen sind archiviert.

Die technische Architektur ist vollständig in
[`architecture-local-demo.md`](architecture-local-demo.md) beschrieben. Dieses
Runbook konzentriert sich auf Installation, Betrieb, Tests und Reset.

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
git clone --branch v1.1.0 git@github.com:ronnyreber/NordBrew-Demo.git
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

### n8n-Owner und Workflow-Start

Ein frisches n8n-Volume kann die lokalen Workflows ohne Owner-Account
importieren, veröffentlichen und ausführen. Deshalb funktionieren Website,
Webhooks, Wissenschat sowie Angebots- und Vertragsflows direkt nach dem
Compose-Start. Ein manueller Workflow-Import ist nicht nötig.

Der Owner-Account wird nur benötigt, wenn die n8n-Editoroberfläche selbst
geöffnet und verwaltet werden soll. Dann einmalig
[http://localhost:4269/setup](http://localhost:4269/setup) öffnen und einen
lokalen Demo-Owner anlegen. Bis dahin bleibt n8n standardmäßig nur an
`127.0.0.1` gebunden; diese lokale Demo-Konfiguration darf nicht öffentlich
exponiert werden.

## 4. Dienste und Daten

| Dienst | Zweck | Standardbindung |
| --- | --- | --- |
| `postgres` | PostgreSQL-17-Alpine-Datenbank für n8n und `crm.*` | `127.0.0.1:5433` |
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
- Der letzte Image-Scan ist differenziert zu lesen: n8n und Mailpit sind ohne
  HIGH-/CRITICAL-Funde, der Local Provider wird mit aktualisierten OS-Paketen
  und pip gebaut. Verbleibende Website-/PostgreSQL-Funde stammen aus
  gebündelten Next-Abhängigkeiten bzw. dem offiziellen PostgreSQL-Image und
  werden deshalb nicht durch einen ungetesteten Major-Version-Sprung ersetzt.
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
| Bestehendes PostgreSQL-16-Volume nach dem Image-Update | Für die Demo einen frischen Stack bzw. `docker compose down -v` mit bewusstem Ziel verwenden; produktive Volumes nicht ohne Migration umstellen. |

## 10. Archiv und Entscheidungsstand

Die Dokumente vor der Umstellung liegen unter
`docs/archive/2026-12-09/`. Die Abweichungen vom ursprünglichen Google-/Discord-
und Mattermost-orientierten Stand sind in
[`decision-log-local-demo.md`](decision-log-local-demo.md) begründet.
