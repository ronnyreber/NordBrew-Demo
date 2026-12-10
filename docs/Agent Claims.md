# Agent Claims

Dieses Dokument verhindert, dass mehrere Personen oder Agenten gleichzeitig dieselben
Dateien im gemeinsamen NordBrew-Repository bearbeiten.

`Agent Claims.md` ist dabei die bewusst gemeinsam bearbeitbare Ausnahme: Die Datei
selbst muss nicht geclaimt werden und darf von allen Personen und Agenten parallel
aktualisiert werden. Mehrere gültige Einträge im Ledger sind ausdrücklich erlaubt.
Bei einem Merge-Konflikt werden alle gültigen Einträge erhalten und anschließend auf
Status, Branch und Dateipfade geprüft. Diese Ausnahme gilt nur für diese
Koordinationsdatei, nicht für die darin aufgeführten Arbeitsdateien.

## Verbindlicher Ablauf

1. **Synchronisieren:** Vor einer Claim-Anfrage `git fetch --all --prune` ausführen und
   den aktuellen Stand von `main` sowie aktive Remote-Branches prüfen.
2. **Arbeitszweig anlegen:** Jede Änderung bekommt einen eigenen Branch.
   - Feature: `feature/<work-item-in-kebab-case>`
   - Testfall: `test/<test-case-id>-<kurzbeschreibung>`
3. **Dateien exakt claimen:** Vor dem ersten funktionalen Edit werden die konkreten
   Repository-Pfade in dieser Datei als `active` eingetragen. `Agent Claims.md` selbst
   ist davon ausgenommen; jeder darf sich dort frei eintragen oder einen gültigen
   Eintrag ergänzen. Keine pauschalen Claims wie `admin/` oder `*.md`.
4. **Claim zuerst committen:** Der erste Commit des Branches enthält nur den Claim.
   Empfohlenes Format: `chore(claim): claim <work-item-or-test-case> files`.
5. **Claim sichtbar machen:** Den Branch pushen, bevor die funktionale Arbeit beginnt.
   Andere Agenten prüfen aktive Claims auf `main` und allen aktuellen Remote-Branches.
6. **Nur innerhalb des Claims arbeiten:** Neue oder zusätzliche Dateien müssen vor der
   Bearbeitung in einem weiteren Claim-Commit ergänzt werden.
7. **Vor Übergabe prüfen:** Tests, `git diff --check` und der Vergleich mit `main` sind
   Pflicht. Ungeplante Änderungen an fremden Claims werden zurückgenommen oder separat
   abgestimmt.
8. **Claim freigeben:** Nach Abschluss wird der Status auf `released` oder `merged`
   gesetzt. Ein freigegebener Pfad darf erst danach neu geclaimt werden.

## Konfliktregeln

- Ein aktiver Claim auf einem Pfad blockiert parallele Änderungen an diesem Pfad.
- Bei überlappenden Claims wird nicht geraten und nicht parallel weitergearbeitet. Die
  betroffenen Personen stimmen eine Aufteilung oder Reihenfolge ab.
- Gemeinsame Grundsatz- und Planungsdateien wie `constitutions.md`, `specs.md` und
  `tasks.md` werden besonders sparsam geändert und möglichst in kleinen, isolierten
  Commits gepflegt. `Agent Claims.md` ist davon als gemeinsames Ledger ausgenommen.
- Ein Claim ist kein Eigentumsrecht an fachlichen Entscheidungen. Er reserviert nur die
  Bearbeitung der genannten Dateien für den angegebenen Arbeitszweig.
- `Agent Claims.md` ist die Koordinationsquelle und darf unabhängig von aktiven Claims
  aktualisiert werden. Einträge werden nicht überschrieben, nur weil ein anderer
  Branch parallel einen weiteren gültigen Eintrag ergänzt.

## Claim-Ledger

Historische `released`- und `merged`-Zeilen behalten die Pfade, die zum Zeitpunkt
der jeweiligen Arbeit galten. Aktive Claims verwenden immer die aktuelle Struktur.

| Status | Work Item / Test Case | Branch | Agent / Person | Dateien | Erstellt (UTC) | Hinweis |
| --- | --- | --- | --- | --- | --- | --- |
| merged | backend-english | `refactor/backend-english` | Claude | `backend/local-provider/app.py`, `backend/n8n/contracts/lead-intake.v3.schema.json`, `backend/n8n/workflows/lead-intake.json`, `backend/admin/db/*.sql`, `scripts/*.py`, `scripts/*.sh`, `website/app/api/lead/route.ts`, `website/components/RequestForm.tsx`, `website/lib/lead.ts`, `tests/test_lead_contract.py`, `tests/test_lead_intake_contract.py`, `docs/constitutions.md`, `docs/lead-intake.md` | 2026-12-10 | Backend auf Englisch umgestellt, Vertrag als lead-intake.v3. Zusaetzlich beruehrt: `backend/admin/db/03-intake.sql`, `04-triage.sql`, `06-workflow-runs.sql`, `scripts/bootstrap-phase1.sh`, `scripts/smoke-phase1.sh`, `docs/decision-log-local-demo.md`. Nicht beruehrt: `website/lib/lead.ts` (gibt es nicht). Gemerged auf dev am 2026-12-10. |
| released | public-project-context | `feature/public-project-context` | Codex | `README.md`, `LICENSE`, `AUTHORS.md`, `THIRD_PARTY_NOTICES.md` | 2026-12-09 | Öffentliche Projektkommunikation, gemeinsame Urheberschaft und Drittanbieterhinweise umgesetzt in `9583c44` |
| merged | lead-intake-v2 | `n8n/lead-intake-v2` | Claude | `backend/n8n/workflows/lead-intake.json`, `backend/n8n/workflows/sales-triage.json`, `backend/n8n/workflows/knowledge-query.json`, `backend/n8n/workflows/offer-approval.json`, `backend/n8n/workflows/offer-approval-required.json`, `backend/n8n/workflows/offer-revise.json`, `backend/n8n/workflows/workflow-fehler.json`, `backend/n8n/workflows/workflow-runs-cleanup.json`, `backend/admin/db/09-local-domain.sql`, `backend/local-provider/app.py`, `scripts/import-google-snapshot.py`, `website/lib/record.ts`, `docker-compose.yml`, `.env.example`, `docs/lead-intake.md`, `docs/decision-log-local-demo.md`, `docs/tasks.md` | 2026-12-09 | Lead-Eingang an die migrierten Daten angleichen, crm.customers aufloesen |
| merged | nordbrew-crm | `feature/nordbrew-crm` | Claude | `website/app/admin/`, `website/app/login/`, `website/lib/`, `website/components/`, `website/package.json`, `website/package-lock.json`, `website/.env.example` | 2026-12-09 | Internes Webinterface: Login, Kontenmenue und CRM-Masken auf dem crm-Schema |
| merged | testlauf-positionen | `feature/testlauf-positionen` | Claude | `docs/lead-intake.md`, `docs/tasks.md` | 2026-12-07 | Durchlauf des Lead-Eingangs mit Positionen nachweisen |
| merged | antwort-vor-dem-schreiben | `feature/antwort-vor-dem-schreiben` | Claude | `backend/n8n/workflows/lead-intake.json`, `docs/lead-intake.md`, `docs/tasks.md` | 2026-12-07 | Antwort an die Website vom Schreiben trennen |
| merged | workflow-runs-protokoll | `feature/workflow-runs-protokoll` | Claude | `backend/admin/db/06-workflow-runs.sql`, `backend/n8n/workflows/workflow-runs-*.json`, `docs/workflow-fehlermeldung.md`, `docs/tasks.md`, `docs/specs.md` | 2026-12-07 | Alle Workflow-Ausführungen protokollieren, Fehlschläge nach Discord #ci |
| merged | ci-meldung-lead-bot | `feature/ci-meldung-lead-bot` | Claude | `docs/workflow-fehlermeldung.md`, `docs/tasks.md` | 2026-12-07 | Lead-Bot als Absender der ci-Meldungen festhalten |
| merged | error-workflow-ueberall | `feature/error-workflow-ueberall` | Claude | `docs/workflow-fehlermeldung.md`, `docs/tasks.md` | 2026-12-07 | Error Workflow bei allen Fachworkflows eingetragen |
| merged | fehlermeldung-entscheidungen | `feature/fehlermeldung-entscheidungen` | Claude | `backend/n8n/workflows/workflow-fehler.json`, `docs/workflow-fehlermeldung.md`, `docs/tasks.md` | 2026-12-07 | Fehlertext ungefiltert und ungebündelt, Kürzung gelockert |
| merged | exporte-error-workflow | `feature/exporte-error-workflow` | Claude | `backend/n8n/workflows/*.json`, `docs/workflow-fehlermeldung.md` | 2026-12-07 | errorWorkflow in den exportierten Workflow-Dateien nachtragen |
| merged | tasks-aufraeumen | `feature/tasks-aufraeumen` | Claude | `docs/tasks.md` | 2026-12-07 | Aufgabenliste kürzen, Stand prüfen, nach Kennung sortieren |
| merged | angebotsfreigabe-plan | `feature/angebotsfreigabe-plan` | Claude | `docs/angebotsfreigabe.md`, `docs/tasks.md` | 2026-12-07 | Plan fuer Angebotsfreigabe und UC-05 festhalten |
| merged | angebot-umlaute-dateinamen | `feature/angebot-umlaute-dateinamen` | Claude | `backend/n8n/workflows/angebot-erstellen.json`, `docs/specs.md`, `docs/angebotserstellung.md`, `docs/tasks.md` | 2026-12-07 | Umlaute im Angebotstext, Dateinamen fuer Doc und PDF, entfallene Fusszeile |
| merged | trigger-nachweis | `feature/trigger-nachweis` | Claude | `docs/angebotserstellung.md`, `docs/tasks.md` | 2026-12-07 | Nachweis des Sheets-Triggers und der zweiten Revision festhalten |
| merged | probelauf-entfernen | `feature/probelauf-entfernen` | Claude | `backend/n8n/workflows/angebot-erstellen.json`, `docs/angebotserstellung.md`, `docs/tasks.md` | 2026-12-07 | Probelauf-Zweig aus dem Angebotsworkflow entfernen |
| merged | angebot-oauth2 | `feature/angebot-oauth2` | Claude | `backend/n8n/workflows/angebot-erstellen.json`, `docs/angebotserstellung.md`, `docs/tasks.md` | 2026-12-07 | Dokumentteil des Angebotsworkflows auf OAuth2 umstellen und Spaltenschema ergaenzen |
| merged | vertriebs-dienstkonto | `feature/vertriebs-dienstkonto` | Claude | `backend/n8n/workflows/angebot-erstellen.json`, `docs/angebotserstellung.md`, `docs/tasks.md` | 2026-12-07 | Angebotsworkflow auf das Vertriebs-Dienstkonto umstellen |
| merged | angebot-erstellen | `feature/angebot-erstellen` | Claude | `backend/n8n/workflows/angebot-erstellen.json`, `docs/specs.md`, `docs/tasks.md`, Angebotsvorlage (Google Doc), Blätter `Angebote`, `Angebotspositionen`, `Pipeline` | 2026-12-07 | UC-04 Angebotserstellung als n8n-Workflow bauen |
| merged | vorlage-bereinigen | `feature/vorlage-bereinigen` | Claude | `docs/specs.md`, Angebotsvorlage (Google Doc) | 2026-12-07 | Versionsvermerk, Platzhalter revision und deutsche Beschriftung |
| merged | angebotsposition-laufzeit | `feature/angebotsposition-laufzeit` | Claude | `docs/specs.md`, `docs/tasks.md`, Angebotsvorlage (Google Doc), Blatt `Angebotspositionen` | 2026-12-07 | Laufzeit der Position im Angebot ausweisen |
| merged | pipelinepositionen | `feature/pipelinepositionen` | Claude | `backend/n8n/workflows/lead-intake.json`, `docs/specs.md`, `docs/lead-intake.md`, `docs/tasks.md` | 2026-12-07 | Positionen der Opportunity in eigenem Blatt, mehrere Sorten je Vorgang |
| merged | opportunity-mehrere-standorte | `feature/opportunity-mehrere-standorte` | Claude | `backend/n8n/workflows/lead-intake.json`, `website/data/products.json`, `docs/specs.md`, `docs/lead-intake.md`, `docs/tasks.md` | 2026-12-07 | Opportunities je Standort, Konfigurations- und Preisfelder in der Pipeline |
| merged | discord-role-compliance-test | `feature/discord-role-compliance-test` | Codex | `docker-compose.yml`, `.env.example`, `backend/admin/db/01-schema.sql`, `backend/admin/db/02-seed.sql`, `backend/admin/db/03-role-compliance.sql`, `backend/n8n/contracts/governance-check.v2.schema.json`, `backend/n8n/contracts/governance-check.v2.examples.json`, `backend/n8n/workflows/governance-check.json`, `backend/discord/Dockerfile`, `backend/discord/package.json`, `backend/discord/package-lock.json`, `backend/discord/src/index.js`, `backend/discord/README.md`, `backend/discord/discord-role-map.example.json`, `scripts/bootstrap-phase1.sh`, `scripts/configure-discord-roles.sh`, `scripts/smoke-discord-role-test.sh`, `tests/fixtures/discord-role-map.test.json`, `tests/fixtures/role-scenarios.json`, `tests/test_discord_contract.py`, `tests/test_role_matrix.py`, `docs/discord-role-compliance.md` | 2026-11-25 | In `feature/data-model-and-compliance-integration` integriert in `4ed6559` |
| released | data-model-and-compliance-integration | `feature/data-model-and-compliance-integration` | Codex | `docker-compose.yml`, `.env.example`, `backend/discord/README.md` | 2026-11-30 | Governance-Bot-Schlüssel mit dem aktuellen Dev-Stand zusammengeführt und der Compliance-Pfad mit Triage/Intake kompatibel gehalten |
| released | discord-knowledge-lead-to-contract | `feature/data-model-and-compliance-integration` | Codex | `backend/admin/db/02-seed.sql`, `backend/admin/db/05-knowledge-sales.sql`, `backend/n8n/contracts/company-chat.v1.schema.json`, `backend/n8n/contracts/company-chat.v1.examples.json`, `backend/n8n/contracts/knowledge-query.v1.schema.json`, `backend/n8n/contracts/knowledge-query.v1.examples.json`, `backend/n8n/contracts/sales-process.v1.schema.json`, `backend/n8n/contracts/sales-process.v1.examples.json`, `backend/n8n/workflows/knowledge-query.json`, `backend/n8n/workflows/sales-process.json`, `backend/discord/src/index.js`, `backend/discord/package.json`, `backend/discord/README.md`, `website/app/api/knowledge/route.ts`, `website/README.md`, `tests/test_company_chat_contract.py`, `tests/test_knowledge_contract.py`, `tests/test_sales_process_contract.py`, `docs/specs.md`, `docs/tasks.md`, `README.md` | 2026-11-30 | Discord-first Companychat, rollenfilternde Wissensabfragen und fail-closed Sales-Entwurfs-/Freigabeschnittstellen umgesetzt |
| released | discord-knowledge-bootstrap | `feature/data-model-and-compliance-integration` | Codex | `scripts/bootstrap-phase1.sh`, `backend/admin/README.md` | 2026-11-30 | Knowledge-/Sales-Migration und beide Workflows in den reproduzierbaren Bootstrap aufgenommen |
| released | discord-commands-help | `feature/data-model-and-compliance-integration` | Codex | `backend/discord/src/index.js`, `backend/discord/README.md`, `tests/test_company_chat_contract.py` | 2026-11-30 | Ephemerer `/commands`-Hilfe-Befehl für die Discord-Kommandos umgesetzt und geprüft |
| released | activate-chat-workflows | `feature/data-model-and-compliance-integration` | Codex | `backend/n8n/workflows/knowledge-query.json`, `backend/n8n/workflows/sales-process.json`, `scripts/bootstrap-phase1.sh`, `backend/admin/README.md`, `tests/test_knowledge_contract.py`, `tests/test_sales_process_contract.py` | 2026-11-30 | Knowledge-/Sales-Webhooks werden beim Bootstrap veröffentlicht; ohne Connector bleibt der Status sicher `connector_required` |
| released | product-catalog-sheets-connector | `feature/data-model-and-compliance-integration` | Codex | `backend/n8n/workflows/knowledge-query.json`, `backend/admin/db/05-knowledge-sales.sql`, `tests/test_knowledge_contract.py`, `backend/admin/README.md`, `docs/tasks.md` | 2026-11-30 | Direkter Google-Sheets-Leseknoten für Produkte mit Rollenprüfung, deterministischer Antwort, Quellenstand und statischen Vertragschecks; Credential/Sheet-Freigabe bleiben als Live-Schritt zu verifizieren |
| released | product-catalog-credential-binding | `feature/data-model-and-compliance-integration` | Codex | `backend/n8n/workflows/knowledge-query.json`, `tests/test_knowledge_contract.py`, `backend/admin/README.md` | 2026-11-30 | Credential-Referenz an die vorhandene lokale Google-Service-Account-Credential gebunden; synthetischer Company-Chat liefert lokal HTTP 200 und status answered |
| released | product-catalog-field-sanitization | `feature/data-model-and-compliance-integration` | Codex | `backend/n8n/workflows/knowledge-query.json`, `tests/test_knowledge_contract.py` | 2026-11-30 | Leere Google-Sheet-Felder werden nicht mehr als 0–0 ausgegeben; Bereichsabfragen antworten bei fehlenden Kapazitätsdaten sicher mit keinem Treffer |
| released | product-catalog-source-column-audit | `feature/data-model-and-compliance-integration` | Codex | `backend/n8n/workflows/knowledge-query.json`, `tests/test_knowledge_contract.py` | 2026-11-30 | Live-Spalten ermittelt und als Quellenmetadaten dokumentiert; keine Bestands-/Lieferbarkeitsspalte im aktuellen Sheet vorhanden |
| released | product-catalog-german-column-mapping | `feature/data-model-and-compliance-integration` | Codex | `backend/n8n/workflows/knowledge-query.json`, `tests/test_knowledge_contract.py` | 2026-11-30 | `zielgruppe` und `miete_monat_netto` werden ausgewertet; Range-Test 25–60 liefert NB Office 50 korrekt |
| released | branch-strategy | `feature/branch-strategy` | Codex | `README.md`, `docs/constitutions.md`, `docs/agent-instructions.md` | 2026-11-24 | `dev` als Integrationsbranch und getaggte Releases auf `main` in `6bc88b6` dokumentiert |
| released | reorganize-repository-structure | `feature/reorganize-repository-structure` | Codex | `README.md`, `docs/agent-instructions.md`, `docs/constitutions.md`, `docs/specs.md`, `docs/tasks.md`, `docs/shared-foundation.md`, `backend/admin/`, `backend/n8n/`, `docker-compose.yml`, `tests/test_contract.py`, `website/README.md`, `.obsidian/workspace.json` | 2026-11-24 | Root-Dokumente und Backend-Artefakte in `cf7d934` neu geordnet und verifiziert |
| released | shared-agent-claims-exception | `feature/shared-agent-claims-exception` | Codex | `constitutions.md` | 2026-11-24 | Constitution um die gemeinsam bearbeitbare Ausnahme für `Agent Claims.md` ergänzt in `942aa80` |
| released | agent-claims-protocol | `feature/agent-claims-protocol` | Codex | `Agent Claims.md`, `constitutions.md` | 2026-11-24 | Bootstrap der gemeinsamen Claim-Regel abgeschlossen |
| released | governance-demo-foundation | `feature/governance-demo-foundation` | Codex | `.env.example`, `.gitignore`, `docker-compose.yml`, `admin/README.md`, `admin/db/01-schema.sql`, `admin/db/02-seed.sql`, `docs/shared-foundation.md`, `n8n/contracts/governance-check.v1.schema.json`, `n8n/contracts/governance-check.v1.examples.json`, `n8n/workflows/governance-check.json`, `tests/test_policy_matrix.sql`, `tests/test_contract.py` | 2026-11-24 | Gemeinsamer PostgreSQL-/n8n-/Test-Demo-Pack abgeschlossen |
| released | phase-1-runtime-smoke | `feature/phase-1-runtime-smoke` | Codex | `Agent Claims.md`, `admin/README.md`, `docs/shared-foundation.md`, `n8n/workflows/governance-check.json`, `scripts/bootstrap-phase1.sh`, `scripts/smoke-phase1.sh`, `tests/test_contract.py` | 2026-11-24 | Reproduzierbarer n8n-Import und echter Governance-Smoke-Test in `cca8a30` verifiziert |
| merged | website-landingpage | `feature/website-landingpage` | Claude | `website/README.md`, `website/package.json`, `website/package-lock.json`, `website/next.config.mjs`, `website/tsconfig.json`, `website/.gitignore`, `website/.env.example`, `website/app/layout.tsx`, `website/app/page.tsx`, `website/app/globals.css`, `website/app/api/anfrage/route.ts`, `website/components/Kopfzeile.tsx`, `website/components/Hero.tsx`, `website/components/Geraete.tsx`, `website/components/Angebot.tsx`, `website/components/AnfrageFormular.tsx`, `website/components/Ablauf.tsx`, `website/components/Fusszeile.tsx`, `website/data/products.json`, `website/lib/empfehlung.ts` | 2026-11-24 | Landingpage mit Anfrageformular nach T-03 abgeschlossen; zusaetzlich n8n-Host-Port auf 4269 geaendert |
| merged | scripts-windows-kompatibel | `feature/scripts-windows-kompatibel` | Claude | `scripts/bootstrap-phase1.sh`, `scripts/smoke-phase1.sh` | 2026-11-24 | Phase-1-Skripte unter Windows mit Git Bash lauffaehig gemacht; python3 bleibt Voraussetzung |
| merged | website-kleine-firmen | `feature/website-kleine-firmen` | Claude | `website/lib/empfehlung.ts` | 2026-11-24 | Auswahlstufe unter 10 Mitarbeitende im Anfrageformular |
| released | n8n-mcp-reset | `feature/n8n-mcp-reset` | Codex | `.env.example`, `docker-compose.yml` | 2026-11-24 | n8n-Benutzerzugang zurückgesetzt; MCP-Zugriff für den lokalen Demo-Stack per Environment aktiviert |
| released | direct-dev-integration | `feature/direct-dev-integration` | Codex | `README.md`, `docs/constitutions.md` | 2026-11-24 | Kontrollierter Merge nach `dev`; Pull Request für `dev` optional, Release-Regeln für `main` bleiben bestehen |
| released | lead-intake | `feature/lead-intake` | Claude | `backend/n8n/contracts/lead-intake.v1.schema.json`, `backend/n8n/contracts/lead-intake.v1.examples.json`, `backend/n8n/workflows/lead-intake.json`, `tests/test_lead_contract.py`, `docs/lead-intake.md` | 2026-11-24 | Lead-Eingang gebaut; Workflow liegt als Entwurf in n8n, Google-Dienstkonto fehlt noch |
| released | secrets-ordner | `feature/secrets-ordner` | Claude | `.gitignore`, `secrets/README.md` | 2026-11-24 | Ablage für Schlüsseldateien, Inhalt vom Versionsstand ausgenommen |
| released | knowledge-mvp-scope | `feature/knowledge-mvp-scope` | Codex | `docs/specs.md`, `docs/shared-foundation.md`, `docs/tasks.md` | 2026-11-24 | MVP-Wissensumfang auf fünf strukturierte Listen und Website begrenzen; Vektorindex/RAG später |
| released | lead-eingangsprotokoll | `feature/lead-eingangsprotokoll` | Claude | `backend/admin/db/03-intake.sql`, `backend/n8n/workflows/lead-intake.json`, `docs/lead-intake.md`, `docs/discord-lead-benachrichtigung.md` | 2026-11-25 | Anfrage vor der Verarbeitung in PostgreSQL protokollieren, Discord-Benachrichtigung vorbereiten |
| released | english-code | `feature/english-code` | Claude | `docs/constitutions.md`, `website/lib/empfehlung.ts`, `website/components/`, `website/app/`, `backend/admin/db/03-intake.sql`, `backend/n8n/workflows/lead-intake.json`, `tests/test_lead_contract.py`, `website/README.md`, `docs/lead-intake.md` | 2026-11-25 | Code durchgaengig auf englische Bezeichner und Dateinamen umstellen |
| released | discord-token-verweise | `feature/discord-token-verweise` | Claude | `.env.example`, `docs/discord-lead-benachrichtigung.md`, `secrets/README.md` | 2026-11-25 | Verweise auf den Discord-Token an den neuen Ablageort angleichen |
| released | discord-schluessel-trennen | `feature/discord-schluessel-trennen` | Claude | `.env.example` | 2026-11-25 | Schluessel der beiden Discord-Bots eindeutig benennen |
| released | lead-timeout | `feature/lead-timeout` | Claude | `website/app/api/lead/route.ts`, `backend/n8n/workflows/lead-intake.json`, `docs/lead-intake.md` | 2026-11-25 | Zeitlimit der Website an die Laufzeit des Workflows angleichen, Korrekturen aus dem ersten Durchlauf sichern |
| released | tasks-naechste-schritte | `feature/tasks-naechste-schritte` | Claude | `docs/tasks.md` | 2026-11-25 | Dublettentest und Datenbank-Visualisierung als Aufgaben aufnehmen |
| released | dublettentest | `feature/dublettentest` | Claude | `docs/lead-intake.md`, `docs/tasks.md` | 2026-11-26 | Ergebnis des Dublettentests festhalten |
| released | dublettentest-fall4 | `feature/dublettentest-fall4` | Claude | `docs/lead-intake.md`, `docs/tasks.md` | 2026-11-26 | Vierten Dublettenfall testen und Befund festhalten |
| released | uc08-hinweis | `feature/uc08-hinweis` | Claude | `docs/specs.md` | 2026-11-26 | Befund aus dem Dublettentest bei UC-08 vermerken |
| released | kundenvorgaenge | `feature/kundenvorgaenge` | Claude | `docs/specs.md`, `docs/tasks.md` | 2026-11-26 | Tabelle Kundenvorgaenge und neue Ordnerstruktur dokumentieren, T-07 abhaken |
| released | ticket-opportunity-ids | `feature/ticket-opportunity-ids` | Claude | `docs/specs.md`, `docs/lead-intake.md`, `backend/admin/db/03-intake.sql`, `backend/n8n/workflows/lead-intake.json` | 2026-11-26 | vorgang_id in ticket_id und opportunity_id aufteilen |
| released | auswahllisten | `feature/auswahllisten` | Claude | `docs/specs.md` | 2026-11-26 | Auswahllisten in den Google Tabellen dokumentieren |
| released | sales-postfach | `feature/sales-postfach` | Claude | `website/components/Footer.tsx`, `docs/specs.md` | 2026-11-26 | Sales-Postfach auf das Gmail-Testkonto umstellen |
| merged | sales-triage | `feature/sales-triage` | Claude | `backend/n8n/workflows/sales-triage.json`, `backend/admin/db/04-triage.sql`, `docs/sales-triage.md`, `docs/ollama-setup.md`, `docs/testmails.md`, `docs/specs.md`, `docs/tasks.md`, `.env.example` | 2026-11-26 | Triage gebaut und gegen den Injection-Korpus geprueft; Ollama auf dem Host ergaenzt |
| merged | standard-modell-e4b | `feature/standard-modell-e4b` | Claude | `backend/n8n/workflows/sales-triage.json`, `docs/ollama-setup.md`, `docs/specs.md`, `docs/sales-triage.md`, `docs/tasks.md`, `.env.example` | 2026-11-27 | gemma4:e4b als Standardmodell festlegen, die groesseren Varianten entfernen |
| merged | aufgaben-morgen | `feature/aufgaben-morgen` | Claude | `docs/tasks.md`, `docs/sales-triage.md` | 2026-11-27 | Aufgaben fuer den 28. November aufgenommen, zweiter Korpuslauf mit gemma4:e4b bestaetigt |
| merged | ollama-env | `feature/ollama-env` | Claude | `docker-compose.yml`, `backend/n8n/workflows/sales-triage.json`, `docs/ollama-setup.md`, `docs/sales-triage.md`, `docs/tasks.md` | 2026-11-30 | Modellname und Basis-URL aus der Umgebung durchgereicht (env-Sperre dafuer geoeffnet), T-03 und T-09 abgehakt |
| merged | technikerplanung | `feature/technikerplanung` | Claude | `docs/specs.md` | 2026-11-30 | Google Tabelle Technikerplanung fuer UC-16 anlegen und dokumentieren |
| merged | wissensquellen-rechtepruefung | `feature/wissensquellen-rechtepruefung` | Claude | `backend/n8n/workflows/knowledge-query.json` | 2026-12-03 | Produktkatalog nur noch fuer Rollen lesen, denen die Quelle freigegeben ist |
| merged | notiz-basti-knowledge | `feature/notiz-basti-knowledge` | Claude | `docs/tasks.md` | 2026-12-03 | Offene Punkte aus dem Workflow-Import als T-16 fuer Basti festhalten |
| merged | uc04-angebotserstellung | `feature/uc04-angebotserstellung` | Claude | `docs/specs.md`, `docs/tasks.md` | 2026-12-03 | UC-04 Angebotserstellung ausplanen und Entscheidungen festhalten |
| merged | angebote-datenstruktur | `feature/angebote-datenstruktur` | Claude | `docs/specs.md`, `docs/tasks.md` | 2026-12-03 | Angebotsblaetter, Pipeline-Phase und PDF-Ablage festhalten |
| merged | angebotsvorlage | `feature/angebotsvorlage` | Claude | `docs/specs.md`, `docs/tasks.md` | 2026-12-03 | Angebotsvorlage und Platzhalter dokumentieren |
| merged | miro-sales-prozess | `feature/miro-sales-prozess` | Claude | `docs/specs.md` | 2026-12-04 | Miro-Board zum Sales-Prozess verlinken |
| merged | discord-im-prozessbild | `feature/discord-im-prozessbild` | Claude | `docs/specs.md`, `docs/tasks.md` | 2026-12-04 | Discord-Benachrichtigungen im Prozessbild nachziehen |
| merged | zustaendigkeiten-uc04 | `feature/zustaendigkeiten-uc04` | Claude | `docs/tasks.md` | 2026-12-04 | Aufteilung UC-04 und Freigabelogik festhalten |
| merged | standorte-im-datenmodell | `feature/standorte-im-datenmodell` | Claude | `docs/specs.md`, `docs/tasks.md` | 2026-12-07 | Standortzeilen, Kundennummer und abgeleitete Standortzahl dokumentieren |
| merged | customer-id-als-spalte-a | `feature/customer-id-als-spalte-a` | Claude | `docs/specs.md`, `docs/tasks.md`, `.claude/launch.json` | 2026-12-07 | Kundennummer als customer_id in Spalte A dokumentieren |
| merged | mitarbeiterzahl-als-zahl | `feature/mitarbeiterzahl-als-zahl` | Claude | `website/`, `backend/n8n/contracts/lead-intake.v2.*`, `backend/n8n/workflows/lead-intake.json`, `tests/test_lead_contract.py`, `docs/specs.md`, `docs/lead-intake.md`, `docs/tasks.md` | 2026-12-07 | Mitarbeiterzahl als Zahl, Produktspannen und Firmenwebseite im Formular |
| merged | webseite-in-accounts | `feature/webseite-in-accounts` | Claude | `backend/n8n/workflows/lead-intake.json`, `docs/specs.md`, `docs/lead-intake.md`, `docs/tasks.md` | 2026-12-07 | Spalte webseite in den Accounts und im Lead-Eingang |
| merged | lead-qualifizierung-standorte | `feature/lead-qualifizierung-standorte` | Claude | `backend/n8n/workflows/lead-intake.json`, `docs/specs.md`, `docs/lead-intake.md`, `docs/tasks.md` | 2026-12-07 | Standortzahl nur bei eindeutiger Angabe, optionale Lead-Qualifizierung |
| released | n8n-node-version-fix | `feature/data-model-and-compliance-integration` | Codex | `backend/n8n/workflows/lead-intake.json`, `backend/n8n/workflows/sales-triage.json` | 2026-11-30 | Webhook- und PostgreSQL-Nodes an die in n8n 2.22.5 verfügbaren Versionen anpassen |
| released | intake-schema-bootstrap | `feature/data-model-and-compliance-integration` | Codex | `docker-compose.yml`, `backend/admin/db/03-intake.sql`, `backend/admin/db/04-triage.sql` | 2026-11-30 | Intake- und Triage-Schemas bei neuen Compose-Volumes reproduzierbar initialisieren |
| released | knowledge-ask-opportunity-revise | `feature/knowledge-ask-opportunity-revise` | Codex | `backend/discord/src/index.js`, `backend/discord/README.md`, `backend/admin/db/05-knowledge-sales.sql`, `backend/n8n/contracts/knowledge-query.v1.schema.json`, `backend/n8n/contracts/knowledge-query.v1.examples.json`, `backend/n8n/workflows/knowledge-query.json`, `tests/test_knowledge_contract.py`, `tests/test_company_chat_contract.py` | 2026-12-04 | NB Ask um Opportunity-/Angebotsabfragen erweitert und NB Revise als externen Workflow-Trigger abgesichert; umgesetzt in `9e7aed3`, Ronnys Workflow bleibt unberührt |
| released | knowledge-owner-alias-config | `feature/knowledge-ask-opportunity-revise` | Codex | `docker-compose.yml`, `.env.example` | 2026-12-04 | Owner-/Techniker-Zuordnung für persönliche Wissens-Scopes an n8n durchgereicht in `9e7aed3` |
| merged | rabatt-und-mwst-im-angebot | `feature/rabatt-und-mwst-im-angebot` | Claude | `backend/n8n/workflows/angebot-erstellen.json`, `docs/angebotserstellung.md`, `docs/specs.md` | 2026-12-08 | Rabattwert aus der Pipeline uebernehmen, Bohnen mit 7 Prozent versteuern |
| merged | freigabestatus-und-revise-rabatt | `feature/freigabestatus-und-revise-rabatt` | Claude | `backend/n8n/workflows/angebot-erstellen.json`, `backend/n8n/workflows/angebot-revidieren.json`, `backend/discord/src/index.js`, `backend/discord/README.md`, `backend/n8n/contracts/company-chat.v1.schema.json`, `backend/n8n/contracts/company-chat.v1.examples.json`, `tests/test_company_chat_contract.py`, `.env.example`, `docker-compose.yml`, `docs/angebotserstellung.md`, `docs/angebotsfreigabe.md`, `docs/specs.md` | 2026-12-08 | Freigabestatus aus der Rabattmatrix und Discord-Routing in UC-04, nb-revise mit optionalem Rabattwert |
| merged | vertraege-alt-entfernt | `feature/vertraege-alt-entfernt` | Claude | `docs/specs.md` | 2026-12-09 | Hinweis auf das geloeschte Blatt Vertraege_alt entfernen |
| merged | vertragsdatenmodell | `feature/vertragsdatenmodell` | Claude | `docs/specs.md`, `docs/tasks.md` | 2026-12-09 | Struktur der Blaetter Vertraege und Vertragspositionen sowie die Vertragsvorlage nachtragen |
| merged | nachweis-revision-acht | `feature/nachweis-revision-acht` | Claude | `docs/angebotserstellung.md`, `docs/tasks.md` | 2026-12-08 | Nachweis fuer Revision 8 und Stand von T-17 und T-18 nachtragen |
## Statuswerte

- `active`: Dateien sind reserviert und dürfen nicht parallel bearbeitet werden.
- `blocked`: Arbeit wartet auf Abstimmung oder eine externe Voraussetzung.
- `released`: Arbeit ist beendet, Dateien sind wieder frei.
- `merged`: Branch wurde integriert, Claim ist historisch abgeschlossen.
