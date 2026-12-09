# Self-contained Demo-Stack

Dieser Branch ist die lokale Zielarchitektur für die NordBrew-Portfolio-Demo.
Das Repository enthält keine Google-Secrets und keinen produktiven Kundendatenstand.
Für die Demo sind drei versionierte, synthetische Sheet-Snapshots enthalten. Ein
frischer Start benötigt deshalb weder einen Google-Download noch ein manuelles
Python-Importskript.

## Start

```bash
cp .env.example .env
docker compose up -d --build postgres n8n local-provider mailpit
```

Beim Start importiert `backend/n8n/start-local.sh` die drei lokalen Workflows in
die n8n-Datenbank und veröffentlicht sie vor dem ersten Serverstart. Im n8n-UI
unter `http://localhost:4269` lässt sich der Status prüfen. Das Skript
`scripts/import-local-workflow.sh` bleibt für spätere Aktualisierungen eines
bereits laufenden Stacks verfügbar, ist für den ersten Start aber nicht nötig.
Danach ist der lokale API-Pfad verfügbar:

```text
POST http://localhost:4269/webhook/nordbrew/company-chat-local/
```

Die Website startet optional mit:

```bash
docker compose --profile self-contained up -d --build website
```

Sie ist dann unter `http://localhost:3000/chat` erreichbar. Die Auswahl der
Demo-Rolle ersetzt dort eine echte Unternehmensanmeldung und ist bewusst nur
für die lokale Demo gedacht.

Für den lokalen UC-05-Test wird nach dem Import zusätzlich der Workflow
`NordBrew · Local Contract Create v1` aktiviert. Sein Webhook
`/webhook/nordbrew/contracts-local` erzeugt aus einer freigegebenen
Angebotsrevision einen lokalen Vertragsentwurf, legt Doc/PDF im lokalen
Dokumentenbereich ab und schreibt Vertrag sowie Vertragspositionen in `crm.*`.
Der vorgelagerte Workflow `NordBrew · Local Offer Actions v1` stellt unter
`/webhook/nordbrew/offers-local` die lokalen Aktionen `revise`, `approve` und
`reject` mit Owner- und Rollenprüfung bereit.

## Mattermost und Mailpit

```bash
docker compose --profile mattermost up -d --build mattermost mattermost-adapter
```

Mattermost läuft unter `http://localhost:8065`. Der Adapter nimmt einen
Mattermost-Webhook auf `POST /hooks/nb-ask` an und ruft ausschließlich den
lokalen n8n-Webhook auf. Die Rollen werden über `MATTERMOST_ROLE_MAP` auf
`sales`, `teamlead_sales` und `ceo` abgebildet. Die genaue Slash-Command-/Webhook-
Konfiguration in Mattermost bleibt eine lokale Einrichtung und wird nicht in
Git gespeichert.

Mailpit zeigt lokale Entwürfe unter `http://localhost:8025`. Der lokale
Provider speichert zusätzlich `.eml`-Dateien unter seinem Datenvolume. DOCX
und, wenn LibreOffice im Image verfügbar ist, PDF-Dateien landen im selben
lokalen Datenbereich.

## Tests

```bash
./scripts/test-suite.sh
docker compose config --quiet
```

Der Vertragstest prüft den lokalen Katalogpfad, Rollenfilter, öffentliche
Sicherheitsgrenze, Compose-Dienste und den n8n-Webhook. Er ersetzt keinen
sichtbaren Browser-/Mattermost-Abnahmelauf. Für diesen Lauf eine synthetische
Frage stellen, z. B. `Welche Maschine passt für 25 bis 60 Personen?`, und
Quelle sowie Aktualisierungszeit kontrollieren.

## Lokales Datenmodell

Der self-contained Branch verwendet für strukturierte Geschäftsdaten das
normalisierte Schema `crm` in PostgreSQL. Es enthält Kunden, Accounts,
Kontakte, Produkte, Rabattregeln, Opportunities, Angebots- und
Vertragspositionen, Einkauf, Bestand, Bestellungen, Tickets und Vorlagen.
Fremdschlüssel und fachliche `CHECK`-Constraints verhindern verwaiste
Positionen und ungültige Revisionen. Die versionierten Repo-Snapshots werden bei
einem frischen Volume automatisch und idempotent in dieses Schema importiert.
`crm.import_runs` und `crm.source_rows` halten Herkunft und alle importierten
Originalzeilen fest. Nach dem Import überspringt der Provider das Fixture-Seeding
bei Neustarts. `scripts/import-google-snapshot.py` bleibt als Werkzeug für
spätere Connector-Exporte erhalten, ist aber kein Bestandteil des Day-One-Starts.

`local_knowledge_records` bleibt vorübergehend als kompatibler Import-/Fallback-
Envelope erhalten. Der Provider liest zuerst aus `crm.*` und nutzt den JSON-KV-
Bestand nur, wenn das normalisierte Schema oder ein Datensatz in einem alten
Volume noch fehlt. Dadurch können bestehende Volumes migriert werden, ohne
eine destruktive Datenlöschung zu verlangen.

## Grenzen des Branches

- Ein frischer Clone startet reproduzierbar mit den drei versionierten,
  synthetischen Snapshots: 1.295 Originalzeilen, 168 Accounts, 127 Kunden,
  300 Kontakte, 38 Opportunities, 11 Angebote, 56 Verträge, 12 Produkte,
  214 Bestellungen und 2 Tickets. Diese Demo-Daten liegen im Repository; es
  werden keine externen Daten heruntergeladen.
- Die normalisierten Tabellen sind die Abfrage- und Workflow-Schnittstelle.
  `crm.source_rows` bewahrt jede Originalspalte als JSONB-Rohzeile, damit beim
  Mapping keine Sheet-Information verloren geht.
- Zwei historische Angebotsreferenzen ohne Pipelinezeile werden als minimale
  Opportunity-Platzhalter angelegt, damit die Fremdschlüssel intakt bleiben.
- Vertrags-/Angebotsvorlagen werden über den lokalen Dokument-Service erzeugt;
  die produktive UC-04/UC-05-Geschäftslogik bleibt im bestehenden Google-
  Connector-Workflow.
- Eine echte Unternehmens-SSO-/Mattermost-Identität und ein lokaler RAG-Index
  sind nicht Teil dieses ersten self-contained Schritts.
- Ollama ist optional. Ohne Ollama antwortet der deterministische Provider
  reproduzierbar; dadurch bleibt der Stack ohne Modell-Download testbar.
