# Aufgaben und Umsetzungsplan

Stand: 10. Dezember 2026. Diese Datei enthält historische Task-Nachweise und
die aktuelle Umsetzungsübersicht. Für die Session-Reihenfolge ist
[roadmap-sessions.md](roadmap-sessions.md) kanonisch. `[x]` bedeutet geprüft
erledigt, `[~]` teilweise erledigt oder mit Abnahme offen, `[ ]` offen.
Fachliche Anforderungen stehen in [specs.md](specs.md), übergreifende
Grundsätze in [constitutions.md](constitutions.md).

**Aktuelles lokales Ausführungsprofil (9. Dezember 2026):** Für die
Portfolio-Demo sind Website, n8n, PostgreSQL, lokaler Provider und Mailpit der
verbindliche Day-One-Pfad. Mattermost ist entfernt; Google-/Gmail-/Drive-
Aufgaben und Discord bleiben optionale Connector-Abnahmen. Sie werden nicht als
Voraussetzung für den lokalen Demo-Start behauptet. Siehe
[`local-demo.md`](local-demo.md) und [`decision-log-local-demo.md`](decision-log-local-demo.md).

## Aufgaben

## Kanonischer aktueller Arbeitsstand

Die folgenden Einträge bündeln die aktuellen Planungsstände. Die ausführlichen
historischen Nachweise darunter bleiben zur Rückverfolgbarkeit erhalten.

### Erledigt und integriert

- `[x]` Notifications-Tabelle, Provider-API, Website-API, Indicator und Inbox
  (Sessions 01 und 03).
- `[x]` Rollencontext über serverseitige Demo-Accounts und Account-Menü.
- `[x]` `expected_value` aus Opportunity-Positionen und Owner-Zuweisung mit
  Lastgrenze (Session 02).
- `[x]` persönliches Chat-Widget mit Preview, Quellen und Aktualisierungszeit
  (Session 03b).
- `[x]` CRM-Listen und Navigation für Accounts, Pipeline, Angebote, Freigaben,
  Kontakte, Verträge und Produkte.

### Teilweise erledigt – Abnahme oder Ausbau fehlt

- `[~]` Freigabenliste und Notifications vorhanden; Angebotsdetail, Aktionen
  und Feedback fehlen noch (Session 04/05).
- `[~]` lokale Admin- und Fehlergrundlage vorhanden; vollständige Adminsicht,
  Due-Übersicht und Mailpit-Ansicht fehlen (Session 06B).
- `[~]` Owner- und Lead-Pfade existieren; vollständiger End-to-End-Nachweis
  über alle Rollen und Quellen fehlt (Session 08).
- `[~]` `/nb-approve`, `/nb-reject` und `/nb-revise` sind als lokale bzw.
  Connector-Pfade vorhanden; UC-04/UC-05-Abnahme und Statuskette fehlen.

### Offen nach Sessions

- `[ ]` Session 04: Positionen bearbeiten, Parent-Accounts verlinken,
  Kontakte und Angebots-/Freigabe-Detailflächen vervollständigen.
- `[ ]` Session 05: Angebotserstellung, Revisionen, Statuskette, Vertrag und
  lokale Dokument-/PDF-Rückgabe end-to-end schließen.
- `[ ]` Session 06A: alle vier Reminder-Arten, Eskalationsstufen und Due-
  Idempotenz abschließen.
- `[ ]` Session 07A: Rollen-Dashboards mit dem Rollen-Kernset bauen.
- `[ ]` Session 07B: sichtbare Texte in eine DE/EN-Sprachschicht überführen.
- `[ ]` Session 07C: `crm.templates.content_html` und den 3:2-Template-Editor
  ergänzen.
- `[ ]` Session 07D: Department-Gruppenchat mit gemeinsamer Historie später
  separat umsetzen.
- `[ ]` Session 08: lokale Gesamt-Abnahme, Security-/Dependency-/Image-Checks
  und Vorbereitung des Dev-Merges.

### Begriffsregel

UI- und Business-Texte verwenden `Account/Accounts`. Technische Felder wie
`customer_id` bleiben unverändert; eine Anzeige dieses technischen Feldes wird
nicht stillschweigend in eine andere Datenbedeutung umbenannt.

### Zuordnung der neuen Planungsstände

| Planpunkt | Status | Session |
| --- | --- | --- |
| Notifications und New-Indicator | erledigt | 01/03 |
| Mail-/Draft-Ansicht | offen | 06B |
| Angebote abrufen, ändern und neu versenden | teilweise/offen | 04/05 |
| Freigabenansicht, Notification und Feedback | teilweise/offen | 04/05 |
| Kontakte | Liste vorhanden, Abnahme offen | 04 |
| Adminview mit Logs und Audit | technische Grundlage vorhanden | 06B |
| Rollen-Dashboards | offen | 07A |
| Lead-Notification | Providerpfad vorhanden, E2E-Nachweis offen | 05/08 |
| Notification-Inbox mit Beschreibungen | erledigt | 03 |
| automatische und faire Owner-Zuweisung | erledigt, E2E-Nachweis offen | 02/08 |
| persönliches Chat-Widget | erledigt | 03b |
| Department-Gruppenchat | bewusst später | 07D |
| Opportunity-Nettowert | erledigt, UI-Änderungspfad offen | 02/04 |
| Opportunity-Positionen und „Angebot erstellen“ | Positionen offen, Button offen | 04/05 |
| Opportunity-/Log-Sichten für Rollen | Grundlage vorhanden, Dashboard offen | 06B/07A |
| Reminder und Eskalationsstufen | teilweise/offen | 06A |
| Revise mit Kommentar und neuer Revision | Backendpfad vorhanden, E2E offen | 05/08 |

- [x] T-00: Compliance-Prüfung möglicher Neukunden (UC-11) festlegen. @Basti @Ronny
  - Vertagt von Basti und Ronny: untergeordnet gegenüber den Workflows des Tagesgeschäfts. Prüfkriterien, Datenquellen und die Wirkung eines negativen Ergebnisses sind bei Wiederaufnahme nach specs.md UC-11 zu entscheiden.
- [x] T-00b: Finale Liste der Use-Cases festlegen. @Basti @Ronny
  - UC-01 bis UC-20 nach hoher, mittlerer und niedriger Priorität sortiert (specs.md Abschnitt 5).
  - Start mit Website und Compliance-Struktur. Audit-Daten in PostgreSQL, die Google Spreadsheets bleiben Frontend.
- [x] T-00c: Zugriffsumfang der Administration entscheiden. @Basti @Ronny
  - Entschieden am 23. November 2026: kein Vollzugriff auf fachliche Daten, sondern Schema, Metadaten und pseudonymisierte Beispieldaten. Workflows nutzen eigene Dienstkonten, weitergehender Zugriff nur als protokollierter Notfallzugriff (constitutions.md Abschnitt 5, specs.md Abschnitt 4.2).
- [x] T-00d: Reporting-Ansatz entscheiden. @Basti @Ronny
  - Tendenz: eine feste Dashboard-Übersicht, die bei Aufruf aktualisiert wird. Struktur der Reports für UC-19 und UC-20 später.
- [x] T-00e: Designvorlage der Landingpage abstimmen. @Ronny
  - Entwurf freigegeben, das Ergebnis ist in T-03 eingeflossen.
- [x] T-01: Geschäftsmodell und Produktkatalog validieren. @Basti @Ronny
  - Bestätigt am 23. November 2026: Kauf-, Miet- und Servicepreise, Lagerbestände mit Mindestbestand, Einkaufspreise je Lieferant, Rabattmatrix auf das Auftragsvolumen. Die Höchstrabatte bleiben über allen Einkaufspreisen. Wartung ist Bestandteil der Miete, die Bestellhistorie ein eigenes Spreadsheet.
  - Offen daraus: die angenommenen internen Wartungskosten von 70 € je Termin bestätigen. Davon hängt die Rentabilitätsrechnung des NB Compact 20 ab.
- [x] T-02: MVP-Umfang und Reihenfolge der Use-Cases festlegen. @Basti @Ronny
  - Phase 2 mit UC-01, UC-02 und UC-08; spätere Erweiterungen gesondert.
- [x] T-03: Website mit Anfrageformular aufsetzen. @Ronny
  - Bestätigt am 30. November 2026: Die Seite liegt im Unterordner `website`, das Formular übergibt an den Lead-Eingang ([lead-intake.md](lead-intake.md)). Sie ist die Eingangsquelle der Demo und macht den Ablauf ohne erfundene E-Mail vorführbar.
  - Offen daraus: Hosting für die Vorführung, Schutz gegen automatisierte Einsendungen und die Entscheidung, ob das Formular später auch Verbrauchsmaterial bestellt.
- [ ] T-04: Anmeldeverfahren und technische Durchsetzung der Rollen- und Datensatzrechte entscheiden, Rollenmatrix mit erlaubten und verweigerten Zugriffen dokumentieren. @Basti
- [x] T-05: Datenmodell für Accounts, Kontakte, Leads, Opportunities, Angebote, Verträge, Produkte, Aufgaben, Wissensdokumente und Freigaben entwerfen. @Basti @Ronny
  - Connector-Modus bleibt mit Google Sheets kompatibel. Der self-contained Branch ergänzt seit dem 9. Dezember 2026 das normalisierte Schema `crm.*` mit Beziehungen und Constraints für die strukturierten Phase-1-Quellen; der Fixture-Import ist über `crm.import_runs` nachvollziehbar. Der Export der echten Geschäftsdaten ist ein eigener Abnahmeschritt.
- [x] T-06: Dublettenprüfung des Lead-Eingangs testen. @Ronny @Claude
  - Geprüft am 26. November 2026 mit vier Anfragen, alle vier Fälle bestätigt: neue Firma mit neuem Kontakt, bekannte Firma mit neuem Kontakt, beides bekannt, neue Firma mit bekannter E-Mail-Adresse. Normalisierung von Rechtsform, Straßenschreibweise und Groß-/Kleinschreibung eingeschlossen ([lead-intake.md](lead-intake.md)).
  - Offen daraus: der Umgang mit einer bekannten E-Mail-Adresse bei neuer Firma. Bis UC-08 steht, bleibt es bei einem Vermerk in der Notiz der Opportunity.
- [x] T-07: Datenbank sichtbar machen. @Ronny
  - DBeaver ist am 26. November 2026 mit der lokalen Datenbank auf Port 5433 verbunden und geprüft.
  - Offen daraus: ob Basti denselben Zugang über pgAdmin im Container bekommt.
- [x] T-08: E-Mail-Triage des Sales-Postfachs nach UC-01 bauen. @Ronny @Claude
  - Abgeschlossen am 27. November 2026, geprüft gegen 14 Testmails, davon sieben Prompt-Injection-Versuche ([sales-triage.md](sales-triage.md), [testmails.md](testmails.md)). Ollama läuft auf dem Host mit Gemma 4 ([ollama-setup.md](ollama-setup.md)); `OLLAMA_BASE_URL` und `OLLAMA_MODEL` werden an den n8n-Container durchgereicht.
  - Offen daraus: Der Workflow ist in n8n weiterhin nicht aktiviert (geprüft am 7. Dezember 2026), und ein Aufräumlauf für `intake.email_triage` fehlt.
- [x] T-09: Modell für den Antwortentwurf festlegen. @Ronny
  - Entschieden am 27. November 2026: `gemma4:e4b` ist Standard, die größeren Varianten sind entfernt. Die Temperatur bleibt bei 0,2; der niedrigere Wert ist der vorsichtigere, weil eine höhere Temperatur erfundene Angaben begünstigt ([ollama-setup.md](ollama-setup.md)).
- [x] T-10: Wissensspeicher spezifizieren. @Basti @Ronny
  - Im Connector-Modus bleiben aktuelle Google Spreadsheets und kuratierte Drive-Dokumente die Quellen; PostgreSQL hält dort Quellenmetadaten und Audit-Daten. Im self-contained Branch werden strukturierte Quellen zusätzlich in `crm.*` importiert und vom lokalen Provider gelesen. Vektorindex und RAG bleiben ein späterer Retrieval-Adapter.
- [x] T-11: Governance-Grundlage mit den Wissens- und Sales-Workflows verbinden. @Basti @Ronny
  - `knowledge-query.v1` und `sales-process.v1` prüfen externe Rollen, Policies und Audit-Ereignisse vor jeder Aktion.
  - Offen daraus: Lead-Eingang und Triage sichern erst nachgelagert ab; eine Rechteprüfung vor jedem Tabellenabruf fehlt.
- [x] T-12: Chat-Schnittstelle als Discord-first Adapter umsetzen. @Ronny @Basti
  - `/nb-ask`, `/nb-revise` und `/nb-approve` nutzen den kanalneutralen Vertrag `company-chat.v1`; Slack, Teams und eine interne Website können ihn später ebenso verwenden. Die öffentliche Website-Projektion akzeptiert keine Rollen oder Drive-Credentials aus dem Browser.
- [ ] T-13: Restliche Google- und Gmail-Connectoren live abnehmen. @Basti @Ronny
  - Nachgewiesen am 7. Dezember 2026 über den Durchlauf des Lead-Eingangs: Kundendatenbank schreibend, Produktkatalog lesend.
  - Offen: Drive-Ordner und Vorlagen, Lagerbestand sowie Mailbox-Routing. Lokal fehlt weiterhin das OAuth-Credential `Google Vertrieb Drive Account`; der Sheets-Trigger ist deshalb korrekt auf `googleSheetsTriggerOAuth2Api` vorbereitet, aber bis zur Credential-Anlage deaktiviert.
- [ ] T-14: Vertragsentwurf gegen synthetische Drive-Daten abnehmen. @Basti @Ronny
  - Google-Docs-Platzhaltervertrag, PDF-Export, Gmail-Draft-Anhang und idempotente Angebots- und Vertragsrevisionen.
  - Erledigt am 9. Dezember 2026 als Vorarbeit: Die Vertragsvorlage liegt als Google Doc in `Sales/Verträge`, und das Datenmodell ist in `Verträge` (21 Spalten) und das neue Blatt `Vertragspositionen` (zwölf Spalten) getrennt, Bestand übernommen. Struktur und Platzhalter stehen in specs.md UC-05. Offen bleibt der Workflow selbst mit PDF-Export und Gmail-Anhang.
  - Offen daraus: Der Zweig `service_entitlement` von `knowledge-query.json` liest `produkt` noch aus dem Blatt `Verträge`; die Spalte steht jetzt in den Positionen, deshalb bleibt das Feld `product` leer. @Basti
  - Self-contained Gegenstück ergänzt am 9. Dezember 2026: `contract-create-local.json` und `/v1/contracts/create` erzeugen aus einer freigegebenen lokalen Angebotsrevision idempotent `VT-xxxx`, lokale Doc/PDF-Dateien und `crm.contract_positions`. Die echte Drive-Abnahme bleibt separat offen.
- [ ] T-15: Discord-, Drive- und Gmail-Abnahme von Anfang bis Ende durchführen. @Basti @Ronny
  - Sichtbare Chat-Benachrichtigung, richtige Mailbox, richtiger PDF-Anhang, Rollen-Denials, Freigabe und Folgeaufgaben.
- [ ] T-16: Vier Punkte aus dem Import der Wissens-Workflows nachziehen. @Basti
  1. **Credential-ID.** Die Google-Sheets-Knoten von `knowledge-query.json` und den Sales-Workflows verwenden jetzt die lokale Credential `Google Service Account NordBrew Vertrieb` (`wp1ECDGgowdxUsOB` im lokalen n8n-Readback). Der Google-Sheets-Trigger von `angebot-erstellen.json` verwendet davon getrennt den n8n-Typ `googleSheetsTriggerOAuth2Api`; dafür muss `Google Vertrieb Drive Account` in der jeweiligen n8n-Umgebung angelegt werden.
  2. **Reihenfolge im Bootstrap.** `scripts/bootstrap-phase1.sh` startet n8n nach dem Credential-Import und vor dem Workflow-Import/Veröffentlichen neu; damit wird der Credential-Cache vor der Aktivierung aufgefrischt. Erledigt am 9. Dezember 2026.
  3. **Rechteprüfung je Quelle.** Behoben in `923f98b`: Der Code-Knoten hinter `Load Authorized Knowledge Sources` wertete das Filterergebnis nicht aus, sodass `service_tech` den vollständigen Produktkatalog erhielt und das Audit-Ereignis dazu `allow` schrieb. Offen bleibt der Testfall „Rolle ohne Katalogrecht fragt ohne `source_ids`" in `tests/test_knowledge_contract.py`.
  4. **Python auf dem Entwicklungsrechner.** `scripts/test-suite.sh` führt die dependency-freien Python- und Node-Contracts reproduzierbar aus; der Lauf ist am 9. Dezember 2026 grün. `requirements-dev.txt` dokumentiert pytest als optionalen Entwicklungsrunner, ist für die Contract-Suite aber nicht erforderlich.
- [ ] T-17: UC-04 Angebotserstellung umsetzen. @Ronny @Claude
  - Fachplanung steht seit dem 3. Dezember 2026 in specs.md UC-04. Nach dem Abgleich mit Basti am 4. Dezember 2026 führt Ronny die Umsetzung; die Prüf- und Freigabelogik liegt als T-18 bei Basti.
  - Erledigt am 3. Dezember 2026: Blätter `Angebote` und `Angebotspositionen` in der Kundendatenbank mit Nummernkreis `AN-0001` und Auswahllisten, Pipeline-Phase `Angebot angefordert` vor `Angebot erstellt`, Angebotsvorlage `v1.0` im Drive-Ordner `Sales/Angebote`.
  - Nach T-18 verschoben: die Policy-Zeilen und die Discord-Benachrichtigung der Freigabe. UC-04 braucht daraus die Zeilen für `sales` auf `offers`; ohne sie legt der Workflow kein Angebot an.
  - Erledigt am 7. Dezember 2026: der Workflow `NordBrew · Angebot erstellen v1`, siehe [angebotserstellung.md](angebotserstellung.md). Sheets-Trigger auf der Spalte `phase`, eine Zeile je Revision, Positionen aus den Pipelinepositionen, Dokument und PDF im Ordner `Sales/Angebote`, Audit-Ereignis, Meldung nach Discord `sales`.
  - Erledigt am 7. Dezember 2026: Docs API im Projekt `nordbrew` aktiviert, der Workflow auf die Credential `NordBrew Vertrieb Service Account` umgestellt. Drive und Docs antworten, die Tabellenzugriffe laufen.
  - Erledigt am 7. Dezember 2026: Der Workflow läuft erstmals vollständig durch (Lauf 94). Die acht Knoten des Dokumentteils arbeiten mit der OAuth2-Credential `Google Vertrieb Drive Account` des Kontos nordbrewvertrieb@gmail.com, weil ein Dienstkonto in Drive keine Datei anlegen kann (kein Speicherkontingent) und eine geteilte Ablage nur mit Google Workspace zu haben ist. Der Scope `drive` deckt auch die Docs-API, deshalb genügt eine Credential für Drive- und Docs-Knoten. Die Tabellenknoten und der Trigger bleiben beim Dienstkonto.
  - Erledigt am 7. Dezember 2026: `Angebot erfassen` und `Phase setzen` haben das Spaltenschema bekommen, das n8n bei `mappingMode: defineBelow` verlangt; ohne es bricht der Knoten ab.
  - Erledigt am 7. Dezember 2026: Der Probelauf-Zweig ist entfernt, der Workflow hat 26 Knoten und einen einzigen Einstieg über den Statuswechsel.
  - Erledigt am 7. Dezember 2026: Der Sheets-Trigger ist am echten Weg nachgewiesen (Lauf 98) — ein Statuswechsel an OP-0002 legte AN-0002 Revision 2 mit eigenem Dokument, eigener PDF und den Positionen AP-0005 und AP-0006 an. Der Rückschlag des Triggers durch das Zurückschreiben der Phase lief in Lauf 99 in den Filter.
  - Erledigt am 7. Dezember 2026 nach Rückmeldung von Ronny: echte Umlaute im Kundentext, Dateiname `JJJJ-MM-TT_[Angebotsnummer]-[Revision] Angebot [Firma] [Kundennummer]` für Doc und PDF, Fußzeile der Vorlage wieder entfernt (Nachweis Lauf 101).
  - Offen: Das Dokument beschriftet die `account_id` als „Kundennummer". Richtig wäre die `customer_id`, die jetzt im Dateinamen steht; betrifft die Vorlage und den Platzhalter `{{account_id}}`. @Ronny
  - Erledigt am 8. Dezember 2026: Der Rabattwert kommt aus der neuen Pipeline-Spalte `rabatt_prozent`, Bohnen werden mit 7 Prozent versteuert, und die Vorlage weist beide Steuersätze getrennt aus (Lauf 117).
  - Erledigt am 8. Dezember 2026: UC-04 wertet die Rabattmatrix selbst aus und schreibt `rabatt_regel`, `max_rabatt`, `freigabe_rolle` und `freigabe_status` in das Blatt `Angebote`. Unter 5,0 Prozent bleibt es bei `nicht erforderlich`, darüber steht `ausstehend`; über `max_rabatt` und ohne passende Staffel entscheidet immer die Geschäftsführung (Festlegung von Ronny). Die Meldung geht nach `sales` oder `management` und nennt die zuständige Rolle im Text, ohne `@`-Mention. Nachgewiesen mit den Läufen 132, 135, 138 und 143 an AN-0002 Revision 5 bis 8.
  - Offen daraus: Begleitschreiben auf Modelltext umstellen, Blatt `Mitarbeitende` für die Zuständigen, Aufräumschritt für eine liegengebliebene Dokumentkopie. Die acht Dokumentknoten tragen zusätzlich die ungenutzte Dienstkonto-Credential mit; der MCP-Zugang kennt keine Operation, die eine Credential entfernt, das geht nur in der n8n-Oberfläche.
  - Offen: Abnahme gegen das Szenario SpreeWorks — zwei NB Office 50 mit Rabattwunsch 10 %. Erwartet werden das Auftragsvolumen in RM-02, Rabatt 0 im Entwurf, der Wunsch wörtlich im Feld `kundenwunsch` und eine Freigabeaufgabe erst, wenn Sales den Rabatt einträgt.
- [ ] T-18: Prüf- und Freigabelogik für Angebote hinter den Chatbefehlen bauen. @Basti @Claude
  - Seit dem 4. Dezember 2026 in Arbeit, aus T-17 herausgelöst, damit Angebotserstellung und Freigabe nicht gleichzeitig an derselben Stelle entstehen.
  - Implementiert im Repo am 9. Dezember 2026: `/nb-revise` läuft über `offer-revise.json`, prüft Rolle/Owner/Revision, kopiert Drive-Dokument und PDF, schreibt Angebots- und Positionsrevision, protokolliert Audit und stößt bei Rabattfreigabe den Benachrichtigungsworkflow an. `/nb-approve` und `/nb-reject` schreiben Freigabestatus, Zeitstempel bzw. Begründung zurück in `Angebote` und ergänzen die Drive-Datei.
  - Offen bleiben die echte Connector-Abnahme mit den lokalen Google-Credentials, der Gmail-/Discord-End-to-End-Nachweis und der Vertragsentwurf UC-05.
  - Der frühere Stand „Repo 24 Knoten, laufende Instanz sechs“ ist nach dem Bootstrap nicht mehr reproduzierbar: Repo und lokale laufende Instanz haben beide 24 Knoten (Readback 9. Dezember 2026). Der Revisionszweig bleibt bewusst als eigener Workflow außerhalb von `sales-process`.
  - Am 7. Dezember 2026 geplant und in [angebotsfreigabe.md](angebotsfreigabe.md) festgehalten: Rabattgrenze 4,99 Prozent, zwei Freigaben (Rabatt und Versand), Ablehnung als neuer Intent, Meldungen nach  und , Policy-Zeilen und der Übergang zu UC-05. Nichts davon ist gebaut. Basti baut dazu den Offer Policy Validator, der am selben Abend noch nicht gepusht war.
  1. Policy-Zeilen in `governance.policies`: `sales` auf `offers` mit `create`, `read` und `update` im Scope `own`. Die Rolle fehlt dort bisher vollständig.
  2. Die beiden Freigaberechte trennen (Entscheidung von Ronny am 3. Dezember 2026, specs.md UC-04): Versandfreigabe bei `sales` im Scope `own`, Rabattfreigabe bei `teamlead_sales` und `ceo` passend zur Spalte `freigabe_rolle`. Heute steht `approvals/approve` für `sales` auf `deny`. Zu klären ist, ob die Versandfreigabe überhaupt als `approval.decide` zählt — die Funktionsmatrix der Präsentation sagt für `sales` dort „—".
  3. Prüfung vor der Freigabe, deterministisch und außerhalb des Sprachmodells: Rabatt gegen `max_rabatt` und `freigabe_ab` der angewendeten Regel, Revision gegen den Stand im Blatt `Angebote`, Zuständigkeit gegen `owner`.
  4. Discord-Benachrichtigung der Freigabeanfrage an Teamleitung Sales oder Geschäftsführung, mit Angebotsnummer, Revision, Rabatt und Regel. Kanal und Adapter stehen bereits für die Lead-Benachrichtigung.
  5. Jede Entscheidung schreibt ein Ereignis nach `governance.audit_events`, mit Rolle, Datensatz, Revision und Begründung.
- [ ] T-19: Standortbezug im Datenmodell nachziehen. @Ronny @Claude
  - Am 7. Dezember 2026 wurden die Standorte im Blatt `Accounts` zu eigenen Zeilen mit eigener `account_id` und gemeinsamer `customer_id` (specs.md Abschnitt 2.4).
  - Erledigt am 7. Dezember 2026: Der Lead-Eingang schreibt die `customer_id` fort und beschreibt `standorte` nicht mehr mit einer festen 1.
  - Offen: Die Spalte `standorte` bleibt in angehängten Zeilen leer, weil die Formel nur in den Zeilen des Bestands steht — geprüft am 7. Dezember 2026 an AC-0167 und AC-0168. Dasselbe `append`-Problem wie bei `wert_netto` in T-22, mit derselben Lösung über `updateCells`.
  - Offen: Geräte und Verträge mehrstandortiger Kunden zeigen auf die `account_id` des Hauptstandorts, obwohl das Gerät an einem Standort steht; das Feld `standort` im Blatt `Geräte` trägt nur einen Ortsnamen. Zu entscheiden ist, ob die `account_id` je Gerät auf die Standortzeile umzieht — betrifft auch die Technikerplanung von UC-16.
  - Offen: Die Mengenregel von UC-04 zählt über `customer_id`. Beim Bau des Workflows prüfen, damit ein Angebot nicht die Standortzahl einer einzelnen Zeile verwendet.
- [x] T-20: Unternehmenswebsite in den Accounts speichern. @Ronny
  - Entschieden und erledigt am 7. Dezember 2026: eine eigene Spalte `webseite` zwischen `land` und `owner`, nicht ein Eintrag in `notiz`, weil die Angabe sonst nicht auswertbar wäre. Der Bestand ist aus der E-Mail-Domain des ersten Kontakts abgeleitet, der Lead-Eingang schreibt die Angabe aus dem Formular mit.
- [ ] T-21: Lead-Qualifizierung absichern und nachweisen. @Ronny @Claude
  - Der optionale Qualifizierungsschritt des Lead-Eingangs läuft seit dem 7. Dezember 2026 (specs.md Abschnitt 2.4, [lead-intake.md](lead-intake.md)).
  1. Sie schreibt kein Audit-Ereignis, obwohl sie Zeilen in der Kundendatenbank anlegt. Nach `governance.audit_events` gehört ein Eintrag mit Quellseite und vergebenen Kennungen.
  2. Getestet ist nur die Prüflogik mit nachgestellten Seiten und Modellantworten. Ein Durchlauf gegen eine echte Website fehlt, weil der Demo-Datenbestand nur Adressen auf `.example` führt; dafür braucht es eine erreichbare Testseite mit mehreren Standorten.
  3. Zu entscheiden: ob der Schritt auch bei einem bekannten Account laufen soll. Heute läuft er nur bei einem neu angelegten.
- [ ] T-22: Opportunities über mehrere Standorte absichern. @Ronny @Claude
  - Die Pipeline trägt seit dem 7. Dezember 2026 eine Zeile je Standort, Konfigurationsspalten und die Positionen im Blatt `Pipelinepositionen` (specs.md Abschnitt 2.4, [lead-intake.md](lead-intake.md)).
  - Erledigt am 7. Dezember 2026: Durchlauf über das Website-Formular mit `AC-0167`, `OP-0035` und den Positionen `PP-0059` bis `PP-0061`, Wahrheitswerte und Preise mit richtigem Datentyp. Dabei kam heraus, dass die Antwort an die Website 19,4 statt 9 Sekunden brauchte; sie ist deshalb am selben Tag vom Schreiben getrennt worden und geht nach 0,13 Sekunden hinaus.
  1. Mehrstandort-Opportunities entstehen noch von Hand, weil das Formular genau eine Anschrift nennt. Zu entscheiden: ob die Lead-Qualifizierung die weiteren Standorte auch in der Pipeline ergänzt oder ob das beim Vertrieb bleibt.
  2. `wert_netto` ist ein geschriebener Wert und keine `SUMIFS`-Formel über die Positionen, weil eine vorbelegte Formel das Anhängen verschieben würde. Der Wert kann veralten, sobald jemand eine Position ändert. Zu prüfen, ob `updateCells` statt `append` den Weg für eine Formel frei macht — Vorbild ist `auftragsvolumen_netto` der Angebote.
  3. Die Mitarbeiterzahl der Testaccounts AC-0162 bis AC-0166 steht noch als Text aus Vertragsversion 1 (etwa „25 bis 60"), geprüft am 7. Dezember 2026. Solange das so ist, bleiben die zugehörigen Pipeline-Zeilen ohne Mitarbeiterzahl.
  4. Die Positionen kennen keine Rabatte und keinen Zubehörbedarf. Beides gehört dorthin, sobald UC-04 steht: Rabattregeln aus dem Produktkatalog, Zubehör als PR-030 bis PR-034.
  5. Das Audit-Ereignis nennt die angelegten Positionen nicht, nur Account, Kontakt und Opportunity.
- [ ] T-23: Fehlermeldung und Ausführungsprotokoll abschließen. @Ronny @Claude
  - Grundlage steht seit dem 7. Dezember 2026: Tabelle `governance.workflow_runs`, Error-Workflow mit Meldung in den Discord-Kanal `ci`, Erfassungslauf alle 15 Minuten, bei allen Fachworkflows eingetragen und mit einem erzwungenen Fehlschlag nachgewiesen ([workflow-fehlermeldung.md](workflow-fehlermeldung.md)).
  - Entschieden am 7. Dezember 2026: Absender bleibt der bestehende Lead-Bot; der Fehlertext wird nicht gefiltert, auch wenn er Kundendaten nennt, weil gerade der verletzte Wert den Fehler erklärt; jeder Fehlschlag zählt einzeln, ohne Bündelung.
  1. Erledigt im Repo am 9. Dezember 2026: `workflow-fehler.json` prüft Wiederholungen im letzten Zeitfenster und markiert ab drei Fehlern einen Eskalationsfall. Zusätzlich werden schwere Betriebsfehler (Credentials/Berechtigung, Timeout/Verbindung, Quota/Rate-Limit, Aktivierungsfehler, Ressourcenfehler und ähnliche Blocker) sofort eskaliert; die optionale Discord-Rolle wird über `NORDBREW_FAILURE_ESCALATION_ROLE_ID` erwähnt.
  2. Erledigt im Repo am 9. Dezember 2026: `workflow-runs-cleanup.json` löscht täglich Läufe älter als `NORDBREW_WORKFLOW_RUN_RETENTION_DAYS` (Default 90 Tage). Der Live-Readback nach Bootstrap ist grün; eine manuelle Löschprobe wurde bewusst nicht ausgeführt.

Die Use-Cases sind seit dem 24. November 2026 nach Priorität gruppiert (specs.md Abschnitt 5). Aufgaben für die Umsetzung der einzelnen Use-Cases werden beim jeweiligen Start aufgenommen; der geplante Ausbauumfang steht in den Phasen weiter unten.

## Phasen und Abnahmekriterien

Die Phasen beschreiben den Ausbauumfang, nicht den Aufgabenstand. Berechtigungen, Datenschutz und erforderliche Freigaben gelten bereits ab dem ersten betroffenen Workflow; ihre Prüfung wird in Phase 5 vertieft.

| Phase                | Lieferumfang                                        | Abnahmekriterium                                   |
| -------------------- | --------------------------------------------------- | -------------------------------------------------- |
| 0 · Konzept          | PRD, Demo-Datenmodell, Rollen, Prozessdiagramm      | Ein konsistentes End-to-End-Szenario dokumentiert  |
| 1 · Fundament        | Docker, n8n, Ollama, Google Spreadsheets, Testdaten | Dienste erreichbar; Demo-Datensatz vorhanden       |
| 2 · MVP              | E-Mail-Triage, Lead-Anlage, Aufgaben                | Ein Lead läuft reproduzierbar durch den Prozess    |
| 3 · Sales-Prozess    | Angebot, Rabattfreigabe, Follow-up, Vertragsentwurf | Genehmigungen und Audit-Logs funktionieren         |
| 4 · Wissensassistent | Produkt-/Bestandsabfragen über fünf Listen und Website; Vektorindex später | Aktuelle Fakten und Quellen unterscheidbar |
| 5 · Governance       | RBAC, Zugriffstests, Datenschutzworkflow            | Unberechtigte Datenabfragen werden blockiert       |
| 6 · Portfolio        | Live-Demo, Architektur, Metriken, Make-or-Buy       | Vorführbare Story und dokumentierte Grenzen        |

## Noch offene Entscheidungen aus dem PRD

Die folgenden Punkte bleiben bis zur dokumentierten Entscheidung offen. T-02 konkretisiert den ersten Punkt, T-05 den zweiten; die übrigen werden nach der finalen Use-Case-Liste zu Aufgaben. Geschäftsmodell und Produktkatalog sind mit T-01 bestätigt.

- Minimaler Umfang des MVP und Priorisierung der Use-Cases.

- Benutzeranmeldung und technische Durchsetzung von RBAC.

- Für den späteren Ausbau: gewähltes Ollama-Modell, Vektorindex/RAG-Ansatz und Hardware-/Leistungstests.

- Art der simulierten E-Mail-, WhatsApp- und Signaturintegrationen.

- Definition der Testdaten, Qualitätsmaßstäbe und Baseline-Zeiten.

## Pflege des Aufgabenstands

Bei Abschluss einer Aufgabe werden das Ergebnis und die durchgeführte Prüfung beim jeweiligen Eintrag ergänzt. Änderungen an Anforderungen werden in specs.md gepflegt; Auswirkungen auf Aufgaben und Projektgrundsätze werden mitgeprüft. Abhängigkeiten werden vor Beginn der jeweiligen Aufgabe aufgelöst.

