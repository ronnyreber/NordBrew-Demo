# NordBrew – kanonischer Session-Fahrplan

Stand: 14. Dezember 2026
Basis: `integration/stable-local-demo`
Ziel: vollständige lokale Demo aus dem Repository, ohne externe Demo-Secrets.

## Dokumentationsregel

Dieser Fahrplan ist die aktuelle Arbeitsquelle. Historische Nachweise in
`docs/tasks.md`, alten Handovern und `docs/archive/` bleiben erhalten, ersetzen
aber nicht den hier dokumentierten Status.

Die Umsetzung erfolgt sessionweise auf eigenen Branches. Jede Session prüft
Claims, ändert nur den angegebenen Scope und endet mit einem Übergabebericht.

## Zielbild

- Website und CRM sind die primäre lokale Oberfläche.
- Rollen werden serverseitig aus dem ausgewählten Demo-Account aufgelöst.
- `governance.notifications`, `governance.due_items` und Audit-Daten bilden die
  gemeinsame technische Grundlage.
- Accounts sind der UI- und Business-Begriff. Technische Felder wie
  `customer_id` bleiben aus Kompatibilitätsgründen unverändert.
- Chat-Widget und späterer Department-Gruppenchat sind getrennte Ausbaustufen.
- Google Drive, Gmail und Discord bleiben optionale Connector-Abnahmen; der
  lokale Demo-Pfad läuft mit PostgreSQL, n8n, Local Provider und Mailpit.

## Aktueller Stand

| Bereich | Status | Nachweis / Einordnung |
| --- | --- | --- |
| Notifications, Indicator und Inbox | integriert | Session 01/03, Rollenfilter und Als-gelesen-Markieren vorhanden |
| Rollencontext und Demo-Accounts | integriert | serverseitige Session plus Account-Menü |
| Nettowert und Owner-Zuweisung | integriert | Session 02, Positionssumme und Lastgrenze |
| Persönliches Chat-Widget | integriert | Session 03b, Quellen- und Standanzeige |
| CRM-Listen und Navigation | integriert | Accounts, Pipeline, Angebote, Freigaben, Kontakte, Verträge, Produkte; serverseitiger Owner-Scope |
| Positionen bearbeiten und Parent-Accounts | lokal integriert / isoliert geprüft | Session 04 |
| Angebotsdetail und Freigabeaktionen | lokal integriert / isoliert geprüft | Session 04/05 |
| UC-04 und UC-05 lokal end-to-end | lokal grün mit PDF und Draft | Session 05 |
| vollständige Reminder-Kette | lokal integriert / isoliert geprüft | Session 06A |
| Adminsicht und Mailpit-Ansicht | lokal integriert / isoliert geprüft | Session 06B |
| Rollen-Dashboards | lokal integriert / Rollen-Scope geprüft | Session 07A |
| Sprachschicht | integriert / live geprüft | Session 07B |
| Template-Editor | lokal integriert / Render-Abnahme grün | Session 07C |
| Department-Gruppenchat | zurückgestellt; Backend bleibt vorbereitet | Session 07D |
| finale lokale Abnahme | grün; Security-Gates grün, Connectoren optional | Session 08 |

## Session-Reihenfolge

| Session | Ziel | Verantwortlich | Abhängigkeit |
| --- | --- | --- | --- |
| 01 | gemeinsamer Notifications-Vertrag und Website-API | Basti + Ronny | keine |
| 02 | Datenqualität, Nettowert und Owner-Zuweisung | Basti | 01 |
| 03 | Inbox, Indicator und Rollencontext | Ronny | 01 |
| 03b | isoliertes persönliches Chat-Widget | Ronny | 01; parallel möglich |
| 04 | CRM-Datenoberflächen und Navigation vervollständigen | Ronny | 01, 02, 03 |
| 05 | UC-04/UC-05 und lokale Angebots-/Vertragskette | Basti + Ronny | 02, 04 |
| 06A | Reminder, Due-Stufen und Übergangsauflösung | Basti | 05 |
| 06B | Adminsicht, Fehlerpfad und Mailpit-Ansicht | Basti + Ronny | 06A |
| 07A | Rollen-Dashboards | Ronny + Basti | 05, 06B |
| 07B | DE/EN-Sprachschicht | Ronny | 07A |
| 07C | lokaler Template-Editor | Ronny + Basti | 05, 07A |
| 07D | Department-Gruppenchat und gemeinsame Historie | Ronny + Basti | 06B, 07A; späterer Block |
| 08 | finale lokale Abnahme und Vorbereitung des Dev-Merges | Basti + Ronny | 01–07C |

## Session 04 – CRM-Daten und Navigation

- Positionen auf der Pipeline-Detailseite hinzufügen, ändern und entfernen.
- `expected_value` ausschließlich lesend anzeigen.
- Haupt- und Nebenstandorte aus `parent_account_id` verlinken.
- Kontakte, Angebote und Freigaben als rollenabhängige Listen vervollständigen.
- Angebotsdetailseite mit PDF-/Dokument-Link vorbereiten.
- Begriffe in UI und Business-Text auf Account/Accounts vereinheitlichen.

Nicht enthalten: neue Workflowlogik, direkte Drive-/Gmail-Anbindung oder
Freigabeentscheidungen im Browser ohne serverseitige Prüfung.

## Session 05 – Angebots- und Vertragsfluss

- Angebotserstellung aus einer Opportunity anstoßen.
- Statuskette von `Angebot angefordert` bis `Closed` umsetzen.
- Immutable Revisionen sowie idempotentes Approve, Reject und Revise sichern.
- Vertragsnummern im Format `VT-xxxx` erzeugen.
- Lokale Dokument-/PDF-Artefakte und Statuslinks zurückgeben.
- Versand und erneuter Versand erzeugen einen idempotenten Mailpit-Draft mit
  PDF-Anhang, schreiben den Versandstatus und legen die Kundenantwortfrist an.
- Vertragsentwürfe entstehen nur aus freigegebenen Angeboten, übernehmen den
  Kontakt, erhalten eine `VT-xxxx`-Nummer und können lokal als PDF-Draft
  versendet, erneut versendet und als unterzeichnet markiert werden. Versand
  und Signatur schließen die jeweils offenen Vertragsfristen und erzeugen
  Notifications.
- Jede Statusänderung erzeugt passende Notifications und Due-Events.

Abnahme: Happy Path, Reject mit Begründung, Revise mit Rücksetzung, Draft mit
PDF-Anhang und Vertragserstellung erst nach gültiger Freigabe. Der lokale
Angebots-/Vertrags-Happy-Path ist isoliert und über die Website geprüft; offen
bleiben nur externe Connectoren und zusätzliche visuelle Produktionsabnahme.

## Session 06A – Reminder und Due Items

- `approval_pending`: zuständige Rolle nach 24 Stunden, Eskalation nach oben.
- `offer_no_reply`: 48 Stunden nach Angebotsversand.
- `contract_no_reply`: 48 Stunden nach Vertragsversand.
- `contract_stale`: 24 Stunden nach Vertragsentwurf.
- `fired_at`, Empfängerauflösung und Idempotenz für jeden Scheduler-Lauf.
- Erfolgreiche Übergänge schließen alle offenen Stufen derselben Sache.

## Session 06B – Adminbetrieb und Mailpit

- Adminsicht für Audit Events, Workflow-Runs, Due Items und Fehler.
- Schwere und wiederholte Workflowfehler an die Adminrolle eskalieren.
- Read-only Mailpit-Ansicht mit Draft-Liste und Nachrichtenpreview; Sales sieht
  eigene Drafts, Teamleitung Team-Drafts, Geschäftsführung alle Sales-Drafts.
- `admin_ai_ops` darf vollständigen Mailtext und Anhänge sehen; die Oberfläche
  markiert diesen Zugriff als lokale Demo-/Diagnosefunktion.
- Die rollenbezogene CRM-Draftansicht `/mail` filtert lokale Drafts über
  serverseitig geprüfte Routing-Header; die externe Mailpit-Weboberfläche
  bleibt als technische Admin-/Diagnoseverknüpfung erhalten.
- Kein Senden, Löschen oder Antworten aus der CRM-Ansicht.

## Session 07A–07D – sichtbarer Ausbau

### 07A Dashboards

- Sales: eigene Opportunities, Angebote und Fristen.
- Teamleitung Sales: Team-Pipeline, offene Freigaben und Eskalationen.
- Geschäftsführung: Gesamtpipeline, Werte und Eskalationen.
- Admin: Workflow-Runs, Fehler, Audit Events und Due Items.

### 07B Sprachschicht

- sichtbare UI-Texte in DE/EN-Sprachschicht überführen;
- technische Schlüssel und Datenbankwerte nicht umbenennen;
- Umschalter ohne Rollen- oder Datenzugriffsänderung.
- umgesetzt über den serverseitig gelesenen `nordbrew_locale`-Cookie und
  `/api/locale`;
- Navigation, Listen/Paginierung, Dashboard, Inbox, Mailpit, Teamchat und
  Wissenschat verwenden die Sprachschicht; der Produktionsbuild und ein
  lokaler DE→EN-Request wurden live geprüft.

### 07C Template-Editor

- `crm.templates.content_html` als lokales Inhaltsfeld ergänzen;
- 3:2-Ansicht mit HTML-Editor rechts und Vorschau links;
- lokale Dokument-/PDF-Erzeugung aus gespeicherter Vorlage;
- Sales darf lesen und verwenden; Teamleitung Sales, Geschäftsführung und
  Admin dürfen neue Versionen anlegen und aktivieren;
- Versionen unveränderlich halten; Rollback als neue Version mit Grund,
  Ausgangsversion und Audit-Ereignis; kein Löschen.
- UC-04/UC-05-Renderlauf lokal nachgewiesen: aktive Angebots- und
  Vertragsvorlage wird verwendet, Platzhalter werden vor der Dokumenterzeugung
  ersetzt; temporäre Abnahmedaten werden bereinigt.

### 07D Department-Gruppenchat

- persönliches Chat-Widget nicht ersetzen;
- gemeinsame Historie je Department;
- Notifications und Workflowmeldungen als Chatbeiträge darstellen;
- Rollen- und Channel-Zugriff serverseitig prüfen.
- Der Department-Gruppenchat ist als Backend-Prototyp vorhanden, wird aber aus
  der aktuellen Oberfläche und Abnahme herausgenommen. Gemeinsame Historie,
  Notification-Posts und Discord-Spiegelung werden erst nach dem stabilen
  Wissenschat wieder aufgenommen.

## Session 08 – finale Abnahme

1. frische Installation und Upgrade eines bestehenden Volumes;
2. alle Demo-Accounts und Rollen auswählen;
3. Lead, Owner-Notification und Opportunity prüfen;
4. Positionen und berechneten Nettowert prüfen;
5. Angebot, Freigabe, Reject und Revise prüfen;
6. alle Reminder künstlich fällig setzen;
7. Vertrag, lokales PDF und Draft-Mail erzeugen;
8. Dokument und Angebotsstand über NB Ask abrufen;
9. Admin-Audit, Workflowfehler und Eskalation prüfen;
10. Rollen- und Account-Isolation durchlaufen;
11. Secret-, Dependency- und Image-Checks ausführen;
12. erst danach Pull Request nach `dev` vorbereiten.

### Lokaler Abnahmelauf

Der lokale Mehrrollenlauf ist am 10.12.2026 grün durchlaufen und anschließend
vollständig bereinigt worden. Geprüft wurden Lead-Intake mit Owner-Zuweisung,
eine zusätzliche Site, Positionen und der berechnete Nettowert `5059`, Angebot,
Revision mit Rabatt, die Freigabe durch die Teamleitung sowie Angebot- und
Vertragsversand. Wiederholungen mit identischem Action-Key blieben
idempotent. Zusätzlich wurden der Vertragsentwurf mit `VT-xxxx`-Nummer, eine
fällige Due-Stufe, NB-Ask sowie die Admin-/Sales-Isolation geprüft. Der Lauf
endete mit HTTP `200` für den Adminzugriff und `403` für den Saleszugriff auf
die Adminroute.

Die verwendeten Test-Accounts, Opportunities, Angebote, Verträge, Due Items,
Notifications, Chatzeilen und Dokumente wurden entfernt; Mailpit steht wieder
bei `total=0`, `unread=0`. Das ist ein Nachweis für den lokalen Pfad, nicht für
Google Drive/Gmail/Discord-Connectoren.

## Definition of Done

Alle lokalen Pflichtbausteine bis 07C sind dokumentiert, getestet und
integriert; 07D ist bewusst zurückgestellt. Der lokale Session-08-Abnahmelauf
ist grün. Die Security-/Dependency-/Image-Gates sind ebenfalls grün. Offen
bleiben nur die optionalen Google-/Gmail-/Discord-Connector-Nachweise und der
finale Demo-Tag. Der lokale Phase-1-Pfad muss frisch aus dem Repository ohne
externe Demo-Secrets startbar sein; Connectoren werden separat als optionaler
Nachweis ausgewiesen.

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
