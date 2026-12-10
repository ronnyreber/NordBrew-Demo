# NordBrew – aktive Aufgaben und Session-Board

Stand: 10. Dezember 2026
Kanonischer Fahrplan: [roadmap-sessions.md](roadmap-sessions.md)
Archiv des vorherigen Gesamtstands: [tasks-before-session-cleanup.md](archive/2026-12-10/tasks-before-session-cleanup.md)

Diese Datei enthält nur den aktuellen Arbeitsvorrat: noch nicht erledigte
Arbeit, Abnahmen und bewusst zurückgestellte Punkte. Die ausführlichen
historischen Nachweise und bereits erledigten Tasktexte liegen im datierten
Archiv. `[~]` bedeutet teilweise erledigt oder mit Abnahme offen, `[ ]` offen.

## Lokaler Zielpfad

Für die Portfolio-Demo sind Website/CRM, PostgreSQL, n8n, Local Provider und
Mailpit der Day-One-Pfad. Mattermost ist entfernt. Google Drive, Gmail und
Discord bleiben optionale Connector-Abnahmen und sind keine Voraussetzung für
den lokalen Start. Accounts ist der UI- und Business-Begriff; technische
Felder wie `customer_id` bleiben unverändert.

## Aktuelle Sessions

| Status | Session | Ergebnis | Verantwortlich |
| --- | --- | --- | --- |
| `[~]` | 04 | CRM-Datenflächen, Positionen, Parent-Accounts, Kontakte, Angebots-/Freigabe-Details | Ronny |
| `[~]` | 05 | UC-04/UC-05 lokal end-to-end: Angebot, Freigabe, Revision, Vertrag, PDF und Draft | Basti + Ronny |
| `[~]` | 06A | Reminder, Due-Stufen, Empfängerauflösung und Idempotenz | Basti |
| `[~]` | 06B | Adminsicht, Fehlereskalation, Due-Übersicht und Mailpit-Ansicht | Basti + Ronny |
| `[~]` | 07A | Dashboards für Sales, Teamleitung, Geschäftsführung und Admin | Ronny + Basti |
| `[~]` | 07B | DE/EN-Sprachschicht ohne Änderung technischer Schlüssel; lokal live geprüft | Ronny |
| `[~]` | 07C | lokaler Template-Editor mit Rechte-, Versions- und Rendernachweis | Ronny + Basti |
| `[~]` | 07D | lokaler Department-Gruppenchat mit gemeinsamer Historie und systemischen Notification-Posts; Connector-Ausbau offen | Ronny + Basti |
| `[~]` | 08 | lokale Rollen-/Dokument-/Flow-Abnahme grün; Connector-, Security- und Dev-Merge-Gates offen | Basti + Ronny |

Bereits integriert und nicht erneut als offene Arbeit zu planen: Notifications,
Indicator/Inbox, Demo-Rollencontext, `expected_value`, faire Owner-Zuweisung,
persönliches Chat-Widget, lokaler Department-Gruppenchat, grundlegende CRM-Listen und Navigation sowie die
Kontakt-, Angebots- und Freigabe-Detailseiten. Die Rollen-Dashboards und die
technische Adminsicht sind implementiert; für 06B/07A fehlen noch die
Abnahmefälle mit laufendem Mailpit und der vollständige Rollentest.

## Offene historische Tasks und Restarbeiten

Die IDs bleiben erhalten, damit ältere Handover, Branches und Abnahmen
rückverfolgbar bleiben. Doppelte Umsetzung wird in den Sessions erledigt.

| Status | Task | Verbleibender Umfang / Abnahmekriterium |
| --- | --- | --- |
| `[ ]` | T-01 | interne Wartungskosten von 70 € je Termin bestätigen; Rentabilitätsannahme dokumentieren |
| `[ ]` | T-03 | Demo-Hosting, Anti-Bot-Schutz und Frage klären, ob das Formular später Verbrauchsmaterial-Bestellungen auslöst |
| `[ ]` | T-04 | echte Authentifizierung/technische RBAC für Produktion; Demo-Accountauswahl bleibt lokaler Testmechanismus |
| `[~]` | T-06 | Policy für bekannte E-Mail-Adresse bei neuer Firma festlegen; aktueller Vermerk in der Opportunity bleibt bis zur Entscheidung |
| `[~]` | T-07 | pgAdmin-Zugang für Basti bestätigen; DBeaver-Nachweis existiert bereits |
| `[~]` | T-08 | n8n-Triage aktivieren und `intake.email_triage` aufräumen; Connector ist nicht Teil des lokalen Day-One-Pfads |
| `[~]` | T-11 | Rechteprüfung vor jedem Quellenabruf vollständig nachweisen; Knowledge-Contract-Fall „Rolle ohne Katalogrecht ohne `source_ids`“ ergänzen |
| `[ ]` | T-13 | optionale Google-/Gmail-Abnahme: Drive-Ordner/Vorlagen, Lagerbestand und Mailbox-Routing mit echten Connector-Credentials |
| `[~]` | T-14 | externe Drive-Abnahme mit PDF-Export und Gmail-Draft-Anhang; lokaler Vertragsweg ist Vorarbeit, nicht der Connector-Nachweis |
| `[ ]` | T-15 | Discord/Drive/Gmail End-to-End: sichtbare Meldung, richtige Mailbox, PDF-Anhang, Denials, Freigabe und Folgeaufgaben |
| `[~]` | T-16 | verbleibende Workflow-Import-/Credential-Fälle und der offene Knowledge-Contract-Test |
| `[~]` | T-17 | UC-04-Abnahme vervollständigen: `customer_id` statt falscher „Kundennummer“, SpreeWorks-Szenario und Dokumentkopie bereinigen |
| `[~]` | T-18 | echte Connector-Abnahme von `/nb-approve`, `/nb-reject`, `/nb-revise`, Rollen-/Policy-Rechte, Discord/Gmail und UC-05-Anschluss |
| `[~]` | T-19 | Formel-/Append-Lücke, Standort-/Vertragspositionen und `customer_id`-Mengenregel abschließen |
| `[ ]` | T-21 | reale Website-Qualifizierung mit Audit-Nachweis durchspielen |
| `[~]` | T-22 | Multi-Standort-Opportunity, `wert_netto`, Positionen, Rabatt-/Zubehörregeln und Audit end-to-end nachweisen |
| `[~]` | T-23 | Aufräumlauf für `governance.workflow_runs`, Dauerfehler-Eskalation und Admin-Discord-Ping live nachweisen |

## Template-Rechte und Control-Pattern

Diese Regel gilt für lokale Templates und wird in Session 07C technisch
durchgesetzt:

- `sales`: Templates lesen und für ein Angebot verwenden; kein Überschreiben.
- `teamlead_sales`: Templates anlegen, bearbeiten, aktivieren und als neue
  Version veröffentlichen.
- `ceo`: dieselben Schreib-/Freigaberechte wie Teamleitung Sales.
- `admin_ai_ops`: technische Korrektur und Wiederherstellung; jede Änderung
  wird auditiert.
- Kein Löschen und kein stilles Überschreiben. Jede Version ist unveränderlich.
- Ein Rollback erzeugt eine neue Version aus einer alten Version, mit
  `source_version`, Grund, Actor, Zeitstempel und Audit-Ereignis. So bleibt die
  Historie vollständig und die Datenmenge wächst nur um echte Änderungen.
- Vorlagen werden nach `kind` und Rolle gefiltert; die lokale PDF-/Dokument-
  erzeugung verwendet immer die aktive Version.

Technischer Session-Auftrag: `crm.templates.content_html`, Version/Status,
Rollenprüfung, Rollback-Route und Audit. Kein öffentlicher HTML-Editor und kein
Drive-Schreibzugriff im lokalen Standardpfad.

## Mailpit – offene Rechteentscheidung

Mailpit ist ein lokaler SMTP-Sink mit Web-UI auf Port 8025. Er verschickt keine
echten Mails, sondern nimmt lokale Drafts an und zeigt deren Header, Text und
Anhänge. Die Rechtefrage betrifft daher, wer diese möglicherweise sensiblen
Draft-Inhalte in der CRM-Ansicht sehen darf; sie ist getrennt von der Frage,
welcher Workflow einen Draft erzeugen darf.

Empfehlung für die Demo:

- Sales sieht eigene Drafts.
- Teamleitung Sales sieht Drafts des eigenen Teams.
- Geschäftsführung sieht alle Sales-Drafts.
- `admin_ai_ops` darf in der lokalen Demo vollständige Inhalte und Anhänge
  sehen. Die Ansicht kennzeichnet diesen Zugriff ausdrücklich als
  Demo-/Diagnosefunktion und nicht als Produktionsfreigabe.
- Niemand kann aus der CRM-Ansicht senden, löschen oder antworten.

Diese Rechteentscheidung ist für Session 06B verbindlich: vollständige
Admin-Sicht nur im lokalen Demo-Kontext; für einen späteren produktiven Betrieb
braucht es eine eigene Datenschutz- und Notfallzugriffsentscheidung.

## Designreferenzen

Die bereitgestellte ZIP ist jetzt im Repo versioniert:

[`docs/design-references/2026-12-10/nordbrew-detailseiten-entwuerfe.zip`](design-references/2026-12-10/nordbrew-detailseiten-entwuerfe.zip)

Sie enthält die sechs PNG-Referenzen für Account, Kontakt, Angebot, Vertrag,
Katalog und Freigabe. Die entpackten Dateien liegen im selben datierten Ordner
und sind reine UI-Referenzen, keine Implementierungsanweisung.

## Definition of Done

## Aktueller Implementierungsstand – 10. Dezember 2026

- Commit `6eb5442` enthält die CRM-Detailseiten für Kontakte, Angebote und
  Freigaben inklusive rollenabhängiger Aktionen.
- Der aktuelle Arbeitsblock ergänzt die vier Dashboard-Zuschnitte, die
  Adminseite mit Audit-/Workflow-/Due-Ansichten sowie einen admin-only
  Mailpit-Draft-Viewer. Die Werte werden serverseitig aus PostgreSQL geladen;
  Nicht-Admin-Rollen erhalten keinen Zugriff auf die technische Adminsicht.
- Der Opportunity-Block ergänzt die Positionsbearbeitung aus dem Katalog,
  systemische Nettowertberechnung und lokale Angebotserstellung inklusive
  Dokument-/PDF-Erzeugung. Die Owner-Prüfung löst CRM-Owner-Schlüssel über
  `fixture_user_owner_map` auf, statt sie mit den Demo-Login-Schlüsseln zu
  verwechseln.
- Der Angebots-Flow unterstützt jetzt Revisionen mit Positionskopie,
  Freigabe-/Rejectionschluss der Approval-Due-Items sowie `send`/`resend`.
  Ein Versand erzeugt einen lokalen Mailpit-Draft mit PDF-Anhang, schreibt
  `sent_at`, `last_draft_id` und `dispatch_count`, legt die 48-Stunden-
  Kundenantwortfrist an und ist über `governance.offer_dispatch_actions`
  retry-sicher.
- Verifiziert: `npx tsc --noEmit`, `scripts/test-suite.sh`, sichtbarer Chrome-
  Test für `/home` und `/admin` mit Admin-Konto sowie Sales-Session für die
  Opportunity-Aktionsleiste. Die lokale API lieferte dabei 100 Audit-Events,
  25 Workflow-Läufe und 0 offene Due Items.
- Verifiziert: Mailpit-Draft mit PDF-Anhang, Angebotsstatus/Versandzähler,
  Owner-Notification, 48-Stunden-Due-Item und idempotenter Wiederholung mit
  demselben `action_key`; der isolierte Testdatensatz wurde danach entfernt.
- Die CRM-Draftansicht ist jetzt rollenbezogen: Sales sieht eigene markierte
  Drafts, Teamleitung Sales den Sales-Scope, Geschäftsführung alle Sales-Drafts
  und `admin_ai_ops` alles. Lokale Drafts tragen dafür interne Routing-Header;
  die Ansicht bleibt read-only.
- Die CRM-Listen und Detailseiten erzwingen denselben Read-Scope serverseitig:
  Sales wird über `fixture_user_owner_map` auf eigene Accounts, Vorgänge,
  Kontakte, Angebote und Verträge begrenzt; Teamleitung, Geschäftsführung und
  Admin erhalten den erweiterten Scope. Der Produktkatalog bleibt als
  generische Wissensquelle für jede angemeldete Demo-Rolle lesbar. Ein
  Live-Test mit einem fremden Account lieferte für Sales `404`, für die
  Teamleitung `200`.
- Der generische CRM-Schreibpfad ist nun ebenfalls serverseitig begrenzt:
  Sales darf nur eigene Account-/Pipeline-Zeilen ändern, Teamleitung Sales und
  Geschäftsführung den Sales-Scope; neue Zeilen dürfen nur diese beiden
  Rollen anlegen. Kontakte, Angebote, Freigaben und der Produktkatalog bleiben
  über Fachprozesse bzw. read-only geschützt. Live geprüft mit `sales-04` und
  `sales-lead-01`; der Test-Account wurde entfernt.
- Rollen-Dashboard und Adminschutz sind per lokaler HTTP-Abnahme geprüft:
  `admin-01` erreicht `/home`, `/admin` und `/mail` mit `200`; `sales-04`
  erreicht `/home` mit `200`, erhält für `/admin` aber keine Adminseite
  (`307`-Umleitung). Das ist ein Rollencheck, noch kein vollständiger
  Mehrrollen-Abnahmelauf für Session 08.
- Lead-Intake, faire Owner-Zuweisung und Lead-Notification sind live gegen
  den lokalen Provider geprüft: Ein neuer Lead wurde dem am wenigsten
  ausgelasteten Owner zugewiesen, als `lead_assigned` an den zugehörigen
  Demo-Account gemeldet und danach vollständig bereinigt. Der separate
  Backfill-Endpunkt `/v1/accounts/assign-owners` wurde mit einem isolierten
  Account ohne Owner ebenfalls geprüft.
- Für bestehende lokale Postgres-Volumes entfernt Migration
  `13-local-schema-compat.sql` die veralteten `customer_id`-Foreign-Keys auf
  `crm.customers`. Ohne diese Upgrade-Migration scheitert ein neuer Lead trotz
  korrekter fachlicher Daten an der alten Schema-Version.
- Die Due-Mechanik ist lokal live geprüft: Eine fällige Freigabestufe mit
  `approval_role = Geschäftsführung` erzeugte eine Notification für `ceo-01`;
  ein absichtlich nicht auflösbarer Empfänger ließ das Due Item offen und
  erzeugte eine einmalige `escalation`-Notification für `admin-01`. Die
  Testzeilen wurden jeweils entfernt. Die Discord-Eskalation des n8n-Error-
  Workflows bleibt davon getrennt und wartet auf die Connector-Abnahme.
- Session 07C ist als lokaler Editor integriert: Sales kann die beiden
  Repo-Vorlagen lesen, Teamleitung Sales/CEO/Admin dürfen neue Versionen
  speichern und auf eine alte Version zurückrollen. Versionen sind im lokalen
  `crm.template_versions` unveränderlich, der Schreibpfad auditierbar und der
  Editor zeigt Vorschau links sowie HTML rechts. Der isolierte Rechte-/Save- /
  Rollback-Test war grün und wurde vollständig bereinigt. Ein anschließender
  lokaler UC-04/UC-05-Renderlauf erzeugte aus einer markierten aktiven Vorlage
  eine Angebotsrevision und daraus nach Freigabe einen Vertragsentwurf; beide
  HTML-Dokumente enthielten den Marker und alle geprüften Platzhalter waren
  ersetzt. Die temporären Revisionen, Vorlagen, Governance-Zeilen und Dateien
  wurden danach vollständig entfernt. Dabei wurde der Revise-Pfad korrigiert,
  sodass Account, Opportunity, Positionen, Netto-Wert und Rabatt ebenfalls an
  den Renderer übergeben werden.
- Session 07D ist lokal integriert: `governance.department_chat_messages`
  speichert die gemeinsame Historie, `#sales` ist für Sales/Teamleitung und
  `#management` für Geschäftsführung/Admin sichtbar. Nutzerbeiträge werden
  serverseitig anhand der Session-Rolle geprüft; deduplizierte Workflow-
  Notifications erscheinen als Governance-Beiträge im passenden Kanal. Der
  isolierte Sales-/Teamlead-History-Test, die Management-Sperre und der
  Notification-Post wurden live geprüft und vollständig bereinigt. Eine
  Discord-/externe Connector-Spiegelung ist davon getrennt und bleibt offen.
- Session 07B ist als lokale DE/EN-Sprachschicht integriert: der Locale-Cookie
  wird serverseitig gelesen, der Umschalter aktualisiert die aktuelle Ansicht,
  und Navigation, Listen, Dashboard, Inbox, Mailpit, Teamchat und Wissenschat
  verwenden die jeweilige Sprache. Technische Rollen-, Status- und
  Datenbankwerte bleiben unverändert. TypeScript, Website-Build und ein echter
  DE→EN-Request gegen `127.0.0.1:3100` waren grün.
- Der lokale Session-08-Abnahmelauf ist grün: Lead-Intake, Site, Positionen und
  systemischer Nettowert (`5059`), Angebot, Revision mit Rabatt, Freigabe durch
  Teamleitung, Versand und idempotenter Wiederholungsversand wurden mit mehreren
  Rollen durchlaufen. Daraus wurden ein Vertragsentwurf (`VT-0057`), ein
  idempotenter Vertragsversand, eine fällige Due-Stufe (`19`), NB-Ask sowie die
  Admin-/Sales-Isolation geprüft. Testdaten, Dokumente, Chat-/Notification-
  Zeilen und Mailpit wurden danach vollständig bereinigt.
- Ergänzt und isoliert verifiziert: Vertragsentwürfe übernehmen den
  Angebotskontakt, erhalten eine `VT-xxxx`-Nummer, können über
  `/v1/contracts/action` als Draft versendet/erneut versendet und als
  unterzeichnet markiert werden. PDF-Anhang, Routing-Header, Status,
  `contract_stale`/`contract_no_reply`, Notifications und idempotenter
  Wiederholungsversand wurden geprüft; Testdaten und Mailpit-Nachricht wurden
  danach entfernt.

- Sessions 04–07D sind dokumentiert und die jeweiligen lokalen Bausteine
  statisch bzw. isoliert geprüft. Die lokale Session-08-Abnahme ist ebenfalls
  dokumentiert und grün; Connectoren, Security-Gates und der finale Dev-Merge
  bleiben als separate Abschlussarbeiten offen.
- Der lokale Start funktioniert aus einem frischen Clone ohne externe Demo-
  Secrets und ohne manuelles Python-Seed-Skript.
- Rollen, Quellen, Dokumente, Freigaben, Revisionen, Drafts und Due Items sind
  für den lokalen Pfad isoliert belegt. Die vollständige Fehlereskalation und
  Connector-Abnahme gehören noch in Session 08.
- Offene Connector-Abnahmen bleiben als solche gekennzeichnet und werden nicht
  als lokaler Live-Nachweis ausgegeben.
- Der verfügbare lokale Security-Audit ist grün für Website und Discord-
  Produktionsdependencies (`npm audit`: `0 vulnerabilities`); die Base-Images
  sind digest-gepinnt. `pip-audit` und Trivy sind auf dieser Umgebung nicht
  installiert und bleiben deshalb als zusätzliche externe Scanner-Gates offen.

Jede Session endet mit:

```text
Status:
Erledigt:
Offen:
Tests:
Commit:
Branch:
Nächster Schritt:
```
