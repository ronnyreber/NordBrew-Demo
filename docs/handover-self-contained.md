# Handover: Self-contained Local Stack

Stand: 2026-12-09  
Branch: `feature/self-contained-local-stack`  
Remote: `origin/feature/self-contained-local-stack`  
Commit: wird nach der Fresh-Volume-Abnahme ergänzt

## Warum dieser Schritt?

Der bisherige NordBrew-Stand ist für die Connector-Demo an Google Sheets,
Google Drive, Gmail und Discord gebunden. Das ist für den ersten Prozessnachweis
brauchbar, aber nicht self-contained und nicht reproduzierbar ohne externe
Secrets.

Dieser Branch baut deshalb einen lokalen Demonstrationspfad auf. n8n bleibt
die zentrale Workflow-/API-Grenze; nur die Quellen und Adapter werden lokal
ersetzbar gemacht.

## Was ist jetzt enthalten?

- Postgres enthält ein normalisiertes lokales Datenmodell unter `crm.*` und
  ist in diesem Branch die führende lokale strukturierte Snapshot-Quelle.
- `crm.customers`, `crm.accounts`, `crm.contacts`, `crm.products`,
  `crm.opportunities`, `crm.offers`, `crm.contracts`, Positionstabellen,
  Einkauf, Bestand, Bestellungen, Tickets und Vorlagen sind über echte
  Fremdschlüssel und Constraints verbunden.
- Der Snapshot deckt zehn Quellarten ab: Produktkatalog, Kunden, Pipeline,
  Angebote, Verträge, Einkauf, Bestand, Bestellungen, Tickets und Vorlagen.
- Drei versionierte, synthetische Sheet-Snapshots liegen unter
  `backend/local-provider/data/google-snapshot-*.json`. Der Import ist
  idempotent und schreibt seine Herkunft nach `crm.import_runs`; alle
  Originalzeilen bleiben in `crm.source_rows` erhalten.
- `local-provider` lädt diese Snapshots beim ersten Start automatisch in ein
  frisches Postgres-Volume. Es ist kein manueller Python-Aufruf und kein
  externer Google-Download erforderlich.
- `local_knowledge_records` bleibt nur als kompatibler Fallback für ältere
  Volumes bestehen; der Provider liest zuerst aus dem normalisierten Modell.
- `local-provider` beantwortet rollenabhängige Wissensfragen, rendert HTML/DOCX/PDF
  und legt lokale Mail-Drafts an.
- `company-chat-local.json` verbindet Website und Mattermost über n8n mit dem
  lokalen Provider.
- Die Website hat `/chat` mit Demo-Rollen `sales`, `teamlead_sales` und `ceo`.
- Die Website bietet ein Burger-Menü für die drei Governance-Fixture-User.
  Der ausgewählte Account bleibt lokal gespeichert und wird als `fixture_user`
  plus Rolle an n8n übergeben.
- Der Mattermost-Adapter nimmt `/hooks/nb-ask` entgegen.
- Der lokale UC-05-Workflow `contract-create-local.json` und der Endpoint
  `/v1/contracts/create` erzeugen aus einer freigegebenen Angebotsrevision
  idempotent `VT-xxxx` samt lokalem Doc/PDF, Vertragspositionen und
  Opportunity-Abschluss.
- `offer-actions-local.json` und `/v1/offers/action` bilden den lokalen UC-04-
  Vorlauf für Revision, Rabattfreigabe und Ablehnung ab.
- Mailpit stellt lokale Drafts sichtbar unter Port 8025 bereit.
- Der öffentliche Pfad verweigert sensible Fragen.
- Die bestehenden Google-/Discord-Workflows bleiben unverändert.

## Reproduzierbarer Start

```bash
cp .env.example .env
docker compose up -d --build postgres n8n local-provider mailpit
```

Der n8n-Startpfad importiert und veröffentlicht die lokalen Company-Chat-,
Offer-Action- und Contract-Workflows automatisch, bevor Webhooks registriert
werden. `scripts/import-local-workflow.sh` ist nur noch für Updates in einem
bereits laufenden Bestand gedacht.
Die Website kann zusätzlich gestartet werden:

```bash
docker compose --profile self-contained up -d --build website
```

Wichtige lokale URLs:

| Dienst | URL |
| --- | --- |
| n8n | `http://localhost:4269` |
| Website-Chat | `http://localhost:3000/chat` |
| Mailpit | `http://localhost:8025` |
| Mattermost | `http://localhost:8065` |

Wenn ein Port belegt ist, kann er über die Variablen in `.env` oder beim
Compose-Aufruf überschrieben werden.

## Was wurde bereits validiert?

- `./scripts/test-suite.sh` ist grün.
- `docker compose config --quiet` ist grün.
- Website-Produktionsbuild und neue Container bauen erfolgreich.
- Chrome-MCP: Produktfrage, Opportunity-Frage und Angebotsfrage wurden sichtbar
  beantwortet; Quelle und Aktualisierungszeit erscheinen.
- Chrome-MCP: Der Wechsel von `Demo Sales` zu `Demo Teamleitung Sales` wurde
  sichtbar getestet; die Antwort weist den ausgewählten Account aus.
- Postgres enthält die zehn lokalen Quellarten. Ein komplett leeres Fresh
  Volume lädt 1.295 importierte Sheet-Zeilen: 168 Accounts, 127 Kunden, 300
  Kontakte, 38 Opportunities, 11 Angebote, 56 Verträge, 12 Produkte, 214
  Bestellungen und 2 Tickets; die übrigen Zeilen entfallen auf Positionen,
  Einkauf, Bestand und Rabattregeln.
- Der echte lokale n8n-Webhook `/webhook/nordbrew/company-chat-local/` liefert
  nach dem Fresh-Start eine Produktkatalogantwort für den Demo-Account `sales-01`.
- Mattermost-Adapter beantwortet synthetische `/nb-ask`-Requests.
- Mailpit zeigt einen Draft.
- Der Dokument-Service erzeugt HTML, DOCX und PDF.

## Was ist der nächste Plan?

### Jetzt als nächstes

1. Mattermost-Erstkonto lokal anlegen.
2. Team und dedizierte Channels `sales` und `management` anlegen.
3. Outgoing Webhook oder Slash Command auf
   `http://mattermost-adapter:8091/hooks/nb-ask` konfigurieren.
4. Die tatsächliche Mattermost-Gruppen-/Rollenabbildung gegen `sales`,
   `teamlead_sales` und `ceo` testen.
5. Danach die Website und Mattermost-Oberfläche mit denselben lokalen Quellen
   gegen die drei Demo-Rollen abnehmen.

### Danach

1. Die echte Google-Connector-Abnahme von `/nb-revise`, `/nb-approve` und
   `/nb-reject` durchführen; die lokalen Varianten sind bereits vorhanden.
2. Lokale Angebots-/Vertragsvorlagen aus dem Dokument-Service weiter gegen die
   echten Drive-Vorlagen spiegeln.
3. Freigabestatus, Revisionen und Draft-E-Mails im Google-Pfad end-to-end testen.
4. Optional Ollama als Formulierungsprovider zuschalten; der deterministische
   Provider bleibt der Zero-Config-Fallback.
5. Erst danach Review und Merge nach `dev` vorbereiten.

## Bewusste Grenzen

- Git enthält den synthetischen Demo-Snapshot, aber keine Google-Zugangsdaten
  und keinen produktiven Kundendatenstand. Ein neuer Rechner braucht für den
  lokalen Demo-Stack keinen separat bereitgestellten Export.
- Demo-Rollen ersetzen noch keine echte Authentifizierung oder SSO.
- Mattermost-Konto, Team und Webhook werden bewusst nicht per Git provisioniert.
- Ein lokaler RAG-Index für unstrukturierte Dokumente ist nicht Teil dieses
  Schrittes.
- Der bestehende Google-/Discord-Pfad bleibt der Connector-Referenzpfad, bis
  die lokale Variante fachlich abgenommen ist.
