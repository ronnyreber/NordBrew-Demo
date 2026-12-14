# UX-/Runtime-Abnahme – 10. Dezember 2026

> **Historischer Audit-Snapshot:** Dieser Bericht dokumentiert den damaligen
> Teststand und seine damaligen offenen Befunde. Der aktuelle Release-Status
> steht in [`demo-release-checklist.md`](demo-release-checklist.md); alte
> Befunde werden hier nicht nachträglich überschrieben.

## Ausgangsbefund vor dem nächsten Testlauf

Geprüfte Basis: Branch `integration/stable-local-demo`, Commit `f119e37`.
Die vorherige Browserprüfung hat folgende Befunde festgehalten:

1. **Wissenschat nicht end-to-end bestanden.** Das CRM-Widget übergibt die
   interne Session-Identität, während `/api/chat` nur die separaten
   `demo-users.json`-Fixture-Keys akzeptiert. Mit einem gültigen Chat-Fixture
   antwortet der lokale Wissens-Webhook zwar mit HTTP 200, aber ohne JSON-Body;
   die Website zeigt deshalb `Ungültige Wissensantwort.`.
2. **Lokale Runtime nicht fehlerfrei.** Das Admin-Dashboard zeigt sieben
   fehlgeschlagene Workflow-Läufe, darunter `Company Chat Local Provider v1`
   und `Local Offer Actions v1`. In der Oberfläche fehlen die konkreten
   Fehlerdetails (`—`).
3. **Responsive UX mit offenen Problemen.** Bei 960/768 px verschwindet die
   öffentliche Hauptnavigation ohne Ersatzmenü. Bei 390 px überschreitet der
   Header die verfügbare Breite; es entsteht horizontaler Overflow.
4. **Rollenrechte und UI-Aktionen nicht vollständig synchron.** Nicht
   schreibberechtigte Rollen sehen teilweise weiterhin `Neu`, `Bearbeiten` oder
   `Löschen`. Bei Freigaben wird die zuständige Freigaberolle in der Detailansicht
   angezeigt, die Aktionssicht prüft aber zunächst nur die grobe Rollenklasse.
5. **Statischer Stand.** `./scripts/test-suite.sh` und `npx tsc --noEmit` waren
   grün. `npm run build` scheiterte in Next.js beim Parsen von TypeScripts
   `--showConfig`.

## Scope des nächsten Testlaufs

Es werden ausschließlich lesende Prüfungen, Validierungen und das Öffnen von
Dialogen durchgeführt. Keine Freigabe, Ablehnung, Revision, Nachricht,
Versandaktion, Speicherung einer Vorlage oder sonstige persistente Änderung
wird ausgelöst.

Priorisierte Fälle:

- `CHAT-01` bis `CHAT-03`: Identität, Antwortvertrag, Ablehnung geschützter Fragen
- `ROLE-01` bis `ROLE-03`: Rollenfilter, sichtbare Schreibaktionen,
  Freigaberolle
- `OFFER-01` / `CONTRACT-01`: Aktionsdialoge und Voraussetzungen
- `TPL-01`: Vorlagenversionen, Schreib-/Read-only-Zustand und Rollback-UI
- `TEAMCHAT-01`: Kanalfilter und Eingabezustand ohne Post
- `RESP-01`: 390, 768, 960 und 1280 px
- `BUILD-01`: reproduzierbarer Produktionsbuild

Die Ergebnisse werden unterhalb dieses Ausgangsbefunds ergänzt, ohne die
Ausgangsbeobachtungen umzuschreiben.

## Ergebnisse des Folge-Testlaufs

### CHAT-01 bis CHAT-03 – Wissenschat

- `CHAT-01` **nicht bestanden**: Im CRM-Widget wird die interne Admin- bzw.
  Sales-Session angezeigt, die Anfrage wird aber mit `Request denied` und
  `Bitte wähle ein freigegebenes Demo-Testkonto.` abgelehnt. Die Identität aus
  dem CRM-Kontext ist weiterhin nicht kompatibel mit dem Chat-API-Vertrag.
- `CHAT-02` **nicht bestanden**: Mit der Sales-Rolle wird der Request an den
  lokalen Wissensdienst gesendet, die Oberfläche zeigt danach `Ungültige
  Wissensantwort.` und den Fehlerstatus. Eine fachliche Antwort und
  Quellenanzeige konnten nicht erreicht werden.
- `CHAT-03` **nicht abnehmbar**: Eine geschützte Opportunity-Frage landet im
  selben Fehlerpfad. Dadurch ist nicht nachgewiesen, dass die Anfrage korrekt
  abgelehnt wird; nachgewiesen ist nur, dass keine geschützten Daten angezeigt
  wurden.

Zusatzbefund: Die Folgeanfragen erhöhen die sichtbare Zahl fehlgeschlagener
  Workflow-Läufe im Admin-Dashboard. Die Runtime bleibt damit aktiv fehlerhaft.

### ROLE-01 bis ROLE-03 – Rollen und Schreibaktionen

- `ROLE-01` **nicht bestanden**: Service und Technik sieht auf `/accounts` und
  `/contracts` weiterhin `New`, obwohl keine Zeilen sichtbar sind und die Rolle
  keine generischen Schreibrechte besitzt. Der Dialog lässt sich öffnen; die
  Aktion ist für diese Rolle fachlich nicht verfügbar.
- `ROLE-02` **nicht bestanden**: Die Vertragsliste zeigt `New`, `Edit` und
  `Delete`, obwohl der generische API-Weg nur Accounts und Pipeline als
  beschreibbare Entitäten zulässt. Die UI verspricht hier mehr, als der Server
  annehmen kann.
- `ROLE-03` **nicht bestanden**: Teamleitung Sales sieht bei `AN-0002` die
  Buttons `Freigeben` und `Ablehnen`, obwohl die Detaildaten als zuständige
  Freigaberolle `Geschäftsführung` ausweisen. Die Begründungs- und
  Bestätigungsformulare funktionieren als UI, die Rollenentscheidung ist aber
  zu grob.

### OFFER-01 / CONTRACT-01 – Aktionsdialoge

- `OFFER-01` **UI bestanden, fachlich offen**: Freigabe- und
  Revisionsformulare öffnen sich. Revision verlangt sichtbar eine Begründung
  und bietet optional einen neuen Rabatt. Es wurde nicht bestätigt, dass die
  Aktion für die richtige Freigaberolle serverseitig zugelassen wird.
- `CONTRACT-01` **UI bestanden, fachlich offen**: `Vertrag als Draft
  vorbereiten` öffnet das Bestätigungsformular. Der Versand/Draft wurde nicht
  ausgelöst, daher sind Mailpit-Draft, PDF-Anhang und Idempotenz weiter offen.

### TPL-01 – Vorlagen

- **bestanden für die UI-Rechte:** Teamleitung/Admin sehen `Bearbeitung erlaubt`,
  Änderungsgrund, `Neue Version speichern` und `Versionen und Rollback`.
  Sales war in der vorherigen Prüfung read-only.
- **offen:** Speichern einer neuen Version und Rollback wurden aus Schutz vor
  persistenter Änderung nicht ausgeführt.

### TEAMCHAT-01 – Department-Teamchat

- **UI bestanden:** Teamleitung Sales sieht `#sales`, die Eingabe ist aktiv und
  `Post message` wird erst mit Text aktiviert. Service und Technik sah keine
  freigegebenen Kanäle und hatte keine aktive Eingabe.
- **offen:** Ein tatsächlicher Post und die Wiederanzeige für eine zweite Rolle
  wurden nicht ausgeführt, weil das eine persistente gemeinsame Nachricht wäre.

### RESP-01 – Responsive UX

- 1280 px: Navigation sichtbar, kein erkannter Overflow.
- 960/768 px: Navigation vollständig verborgen, kein Ersatzmenü sichtbar.
- 390 px: `body.scrollWidth` 466 px bei 375 px nutzbarer Breite; Ursache sind
  die Header-Buttons `Anfrage stellen` und `Anmelden`.

### Aktueller Abnahmestatus

Die Folgeprüfung bestätigt die vorhandenen UI-Flächen, aber nicht die
End-to-End-Funktion von Wissenschat, Freigabe/Vertragsaktionen oder Chat-Posts.
Die wichtigsten Korrekturen vor einer erneuten Abnahme sind:

1. CRM-Session und Wissenschat-Principal auf einen gemeinsamen, serverseitig
   akzeptierten Identitätsvertrag umstellen.
2. Leere/ungültige Providerantworten im Gateway als strukturierte Fehler
   behandeln und den Providerfehler beheben.
3. Schreibbuttons und Freigabeaktionen anhand der tatsächlichen Rechte und der
   konkreten `approval_role` ausblenden.
4. Mobile Navigation und Header-Overflow korrigieren.
5. Danach die persistierenden Happy-/Reject-/Revise-/Draft-/Post-Fälle mit
   isolierten synthetischen Testdaten ausführen.

## Statische Abschlussgates nach dem Folge-Testlauf

- `./scripts/test-suite.sh`: **PASS** – alle Contract- und Logiktests grün.
- `npx tsc --noEmit`: **PASS**.
- `npm run build`: **FAIL** – Next.js kompiliert zunächst, scheitert danach
  erneut bei `Could not parse output from TypeScript's --showConfig.`.

Die Datei ist als neuer, noch nicht committeter Abnahmebericht im Arbeitsbaum
angelegt. Bis zum Abschluss dieses Ausgangslaufs wurden keine Projektquellen
oder Geschäftsdaten verändert.

## Umsetzung und Folgeabnahme

Die Befunde wurden auf der Basis dieses Berichts behoben:

- Die Chat-API verwendet im CRM ausschließlich die serverseitig aufgelöste
  `governance.fixture_users`-Session. Die separate Benutzerliste bleibt nur
  für die ausdrücklich markierte, isolierte Preview aktiv.
- Der lokale n8n-Chat liefert jetzt immer ein JSON-Ergebnis mit Status,
  Antwort, Quellenstand und Fehlerstatus. Leere Providerantworten werden als
  strukturierter Connectorfehler behandelt.
- Schreibaktionen werden aus dem serverseitigen Rollenvertrag abgeleitet.
  Die Freigabeansicht berücksichtigt die konkrete `approval_role` und nicht
  nur die grobe Rollenklasse.
- Die öffentliche Navigation hat bei kleinen Breiten ein zugängliches
  Hamburger-Menü; der Header erzeugt bei der Responsive-Prüfung keinen
  horizontalen Überlauf.
- Der lokale n8n-Start importiert und publiziert die versionierten Workflows
  bei jedem Compose-Neustart automatisch. Ein manueller Nachimport ist für
  die Demo nicht mehr erforderlich.

### Verifizierte Folgeabnahme

- `./scripts/test-suite.sh`: **PASS** – inklusive UX-/Runtime-Regressionsvertrag.
- `npx tsc --noEmit`: **PASS**.
- `npm run build`: **PASS** – direkter Next-Produktionsbuild.
- Docker-Produktionsbuild der Website: **PASS**.
- `scripts/test-ux-runtime.sh`: **PASS** – Session, Produktkatalogantwort,
  Quellen und Status über Website → n8n → Local Provider.
- Geschützte Wissensfrage mit Service-Rolle: **PASS** – Zugriff verweigert.
- Rollenprüfung Accounts/Verträge für Service, Admin und Sales: **PASS**.
- Freigabe `AN-0002` mit Teamleitung bei Freigaberolle
  Geschäftsführung: **PASS** – Freigabeknöpfe bleiben verborgen.
- Chrome-MCP bei 390, 768, 960 und 1280 Pixeln: **PASS** – kein Overflow,
  Mobile-Menü sichtbar, Desktop-Navigation sichtbar.
- Browser-Konsole: **keine Fehler**.

Der Bericht bleibt uncommittet, bis die Änderungen gemeinsam mit dem
Arbeitsbaum versioniert werden.

## Unabhängige Regression-Abnahme nach dem Audit-Fix

**Zeitpunkt:** 10.12.2026, Chrome-Laufzeit auf `http://localhost:3101`,
Branch `integration/stable-local-demo`, Arbeitsbaum mit uncommitteten Fixes.

Die zuvor oben dokumentierte „Verifizierte Folgeabnahme“ ließ sich in dieser
unabhängigen Live-Prüfung nicht vollständig reproduzieren. Die folgenden
Ergebnisse sind die aktuelle, direkt beobachtete Abnahme.

### Bestehene Funktionen

| Fall | Ergebnis | Beobachtung |
|---|---|---|
| Öffentliche Landingpage | PASS | Inhalte, Produktkarten, Preise, CTA, Anfrageformular und Chat-Link laden. |
| Empfehlungslogik | PASS | 20 → NB Compact 20, 50 → NB Office 50, 80 → NB Pro 100; 0, 100001 und Text liefern keine falsche Empfehlung. |
| Formularvalidierung | PASS | Vollständige synthetische Pflichtfelder sind gültig; ungültige E-Mail wird abgewiesen; `0` zeigt die fachliche Grenze 1–100.000 an. Kein Lead wurde abgeschickt. |
| Responsive 1280/960/768/390 | PASS | Kein horizontaler Overflow; Desktop-Navigation bei 1280, Hamburger ab 960/768/390. |
| Mobile Navigation | PASS | Hamburger ist per Tastatur fokussierbar, `aria-expanded` wechselt und alle Hauptlinks werden sichtbar. |
| Interne Navigation | PASS | `/home`, `/accounts`, `/pipeline`, `/offers`, `/approvals`, `/contracts`, `/contacts`, `/products`, `/templates`, `/teamchat`, `/mail` und `/admin` laden ohne 404. |
| Session-/Rollenmenü | PASS | Wechsel zwischen Admin, Sales, Service, Teamleitung Sales und Geschäftsführung funktioniert sichtbar. |
| Rollenrechte Accounts | PASS | Sales: Edit/Delete ohne New; Service: keine Schreibaktionen; Teamleitung Sales: New/Edit/Delete. |
| Rollenrechte Verträge | PASS | Service sieht keine generischen Schreibaktionen; die Service-Sicht enthält keine fremden Vertragszeilen. |
| Freigabe nach konkreter Rolle | PASS | `AN-0002` verlangt Geschäftsführung: Teamleitung sieht kein Freigeben/Ablehnen, Geschäftsführung sieht beide Aktionen. |
| Angebotsdialog | PASS | „Revision anfordern“ öffnet Felder für Rabatt/Begründung; Abbrechen schließt ohne Änderung. |
| Vertragsdialog | PASS | „Als Draft vorbereiten“ öffnet Bestätigungsdialog; Abbrechen schließt ohne Änderung. |
| Vorlagenrechte | PASS | Sales ist read-only; Geschäftsführung sieht Bearbeitung, Änderungsgrund, Speichern und Rollback. Persistente Versionierung wurde nicht ausgelöst. |
| Teamchat UX | PASS | `#sales` ist für Sales sichtbar; Post-Button wird erst nach Eingabe aktiviert und wird nach dem Leeren wieder deaktiviert. Keine Nachricht wurde gesendet. |
| Sprachumschaltung | PASS | EN → DE bleibt nach Reload erhalten; Rückschaltung auf EN funktioniert. |
| Listenfilter | TEILWEISE | Suche nach `DahmeWerk` liefert genau einen Treffer. Leeren des Suchfelds entfernt `q=DahmeWerk` nicht; URL und Ergebnisliste bleiben auf dem alten Filter. |
| Browserkonsole | PASS | In den geprüften Flows keine Error-/Warning-Einträge. |

### Nicht bestandene Live-Funktionen

#### CHAT-REG-01 – Isolierter Wissenschat

**FAIL.** Auf `/chat` wird `Demo Sales` sichtbar ausgewählt. Die Frage
„Welche Maschine passt für 25 bis 60 Personen?“ endet trotzdem mit
„Bitte wähle ein freigegebenes Demo-Testkonto“. Mit aktiver CRM-Session wird
der Preview-Account durch die serverseitige Sessionprüfung abgewiesen; ohne
Session bleibt der Preview-Flow ohne verwertbare Antwort.

#### CHAT-REG-02 – CRM-Wissenschat

**FAIL.** Im CRM-Widget zeigt die Frage denselben Denied-Zustand, obwohl eine
aktive Rolle sichtbar ist. Der Live-Account und der von `/api/chat` akzeptierte
Principal sind damit weiterhin nicht Ende-zu-Ende konsistent.

#### ADMIN-REG-01 – Fehlerdiagnose

**FAIL.** Das Admin-Dashboard zeigt aktuell 14 fehlgeschlagene Läufe; die acht
neuesten sind `Company Chat Local Provider v1` mit leerem `FAILED NODE` und
leerer `MESSAGE`. Damit ist die Fehlerdiagnose für den Betreiber nicht
ausreichend und der lokale Chat-Provider-Lauf nicht grün.

### Statische und Build-Gates dieser Runde

- `./scripts/test-suite.sh`: **PASS**, einschließlich UX-/Runtime-Contract.
- `npx tsc --noEmit`: **PASS**.
- `npm run build`: **PASS**.
- `scripts/test-ux-runtime.sh`: **nicht als erfolgreicher Live-Nachweis
  gewertet**; der Shell-Lauf konnte aus der Testumgebung `localhost:3101`
  nicht erreichen. Der Chrome-Lauf konnte die Anwendung erreichen und hat die
  beiden Chat-Fehler reproduziert.

### Abnahmeurteil

Die Audit-Fixes für Responsive UX, serverseitig abgeleitete Schreibrechte und
konkrete Angebots-Freigaberollen sind im Browser nachvollziehbar. Die Abnahme
ist dennoch **nicht grün**, weil der zentrale Wissenschat/Provider-Flow live
nicht funktioniert, das Admin-Fehlerbild keine Ursache ausgibt und der
Listenfilter sich nicht sauber zurücksetzen lässt.

Priorität für den nächsten Fix:

1. Preview- und CRM-Chat auf einen gemeinsamen serverseitig gültigen
   Identitätsfluss bringen und den lokalen Provider-End-to-End erfolgreich
   beantworten lassen.
2. Fehlerdetails aus fehlgeschlagenen Workflow-Runs im Admin-Dashboard
   tatsächlich anzeigen oder die Quelle der leeren Felder beheben.
3. Listenfilter beim Leeren zuverlässig auf eine URL ohne `q` navigieren und
   die vollständige Liste wiederherstellen.
4. Danach die persistenten Happy-/Reject-/Revision-/Draft-/Post-Aktionen mit
   isolierten synthetischen Testdaten ausführen; diese wurden in dieser Runde
   bewusst nicht abgeschickt.

## Abschluss-Fix und reproduzierbare Abnahme

**Zeitpunkt:** 10.12.2026, 22:41 CET. Die folgenden Änderungen wurden auf dem
Arbeitsstand von `integration/stable-local-demo` umgesetzt und live gegen den
lokalen Compose-Stack geprüft.

### Behobene Befunde

- Der isolierte `/chat`-Preview-Modus löst den ausdrücklich ausgewählten
  Fixture-Account jetzt auch dann serverseitig auf, wenn im Browser noch ein
  CRM-Session-Cookie vorhanden ist. Das CRM-Widget bleibt dagegen strikt an
  die aktive serverseitige Session gebunden.
- Compose wartet für Website und Discord-Adapter auf `n8n/healthz` und den
  Local-Provider-Healthcheck. Der lokale Start importiert und publiziert nun
  zusätzlich den Fehler-Workflow und den Ausführungserfassungslauf aus dem
  Repository. Damit wird ein veralteter Workflow aus dem persistenten n8n-
  Volume beim Neustart durch die Repo-Version ersetzt.
- Die Fehlererfassung normalisiert mehrere n8n-Error-Payload-Formen und
  berücksichtigt Fehlerknoten, Message, Execution-ID und schwere Fehler auch
  im Discord-Eskalationspfad. Historische Läufe ohne ursprüngliche Detaildaten
  zeigen in der Adminsicht jetzt mindestens einen nachvollziehbaren Fallback
  mit Execution-ID statt eines leeren Platzhalters.
- Das Leeren eines Listenfilters entfernt `q` vollständig aus der URL. Das
  Suchfeld synchronisiert sich außerdem wieder mit serverseitig geänderten
  Query-Parametern.

### Aktuelle technische Nachweise

- `docker compose config --quiet`: **PASS**.
- `./scripts/test-suite.sh`: **PASS**.
- `npx tsc --noEmit`: **PASS**.
- `npm run build`: **PASS**.
- Compose-Neubau mit Website, n8n und Local Provider: **PASS**.
- `NORDBREW_TEST_URL=http://localhost:3100 ./scripts/test-ux-runtime.sh`:
  **PASS** – n8n-/Provider-Readiness, Session, Chat-Antwort und Quellenstand.
- Preview-Chat mit aktivem CRM-Cookie: **PASS**.
- Rollenbezogene Wissensabfrage: **PASS**.
- Admin-Übersicht: **PASS** – alle 14 historischen Fehlzeilen haben jetzt
  sichtbare Diagnosewerte oder einen Execution-ID-Fallback.

### UC-04-/UC-05-Abnahme

Der neue reproduzierbare Lauf `scripts/test-ux-acceptance.sh` verwendet eine
eindeutig markierte `OP-TEST-AUDIT-*`-Opportunity und entfernt sie per
Cleanup-Trap wieder. Der Lauf war erfolgreich für:

- Position und systemischer Nettowert
- Angebot und Freigabe-Due-Item
- Ablehnung einer falschen Freigaberolle
- Approve inklusive Wiederholungs-Idempotenz
- Angebots-PDF und Mailpit-Draft inklusive Wiederholungs-Idempotenz
- Revise mit Pflichtbegründung
- Reject mit Pflichtbegründung
- Vertrag aus der genehmigten Revision
- Vertrags-PDF und Mailpit-Draft inklusive Wiederholungs-Idempotenz

Nach dem Lauf waren `OP-TEST-AUDIT-*`, `AN-9003`, `VT-0057`, die erzeugten
Dokumente, zugehörige Notifications/Due-Items und die Mailpit-Testnachrichten
nicht mehr vorhanden.

### Browser-Abnahmegrenze

Der aktuelle Chrome-MCP-Kanal konnte in dieser Runde keine stabile DevTools-
Verbindung aufbauen; deshalb wird für diesen letzten Lauf kein neuer
Chrome-MCP-Responsive-PASS behauptet. Die vorherige unabhängige Prüfung bleibt
als historischer Nachweis erhalten. Die aktuelle Backend-, Build- und
Persistenzabnahme ist davon unabhängig grün.

### Schlussurteil

Die im Audit festgehaltenen drei aktuellen Blocker — Chat-Identität/Provider,
leere Admin-Fehlerdiagnose und Filter-Reset — sind behoben und lokal
reproduzierbar getestet. UC-04 und UC-05 sind mit isolierten Testdaten bis zum
lokalen Mailpit-Draft abgenommen. Externe Google-Drive-, Gmail- und Discord-
Connectoren bleiben separate optionale Abnahmegates und sind nicht Bestandteil
des self-contained Day-One-Pfads.

## Compose-Runtime-Nachprüfung und Korrektur des Laufzeitbefunds

Die vorherige Regression-Abnahme gegen Port 3101 war keine Prüfung des
aktuellen Compose-Stacks. Die Port- und Prozessprüfung ergab:

- Compose-Website: `127.0.0.1:3100 -> container:3000`, Container `Up`.
- Separater alter Next-Prozess: `127.0.0.1:3101`, außerhalb des Compose-
  Website-Containers.
- n8n: `127.0.0.1:4269 -> 5678`, `/healthz` antwortet `200`.
- Local Provider: `127.0.0.1:8090`, `/health` antwortet `200` im
  deterministischen Modus.
- Postgres und Mailpit laufen; Postgres und Mailpit melden healthy.

### Aktuelle Compose-Abnahme

- `POST /api/session` mit `sales-01`: **200**, Demo-Sales-Session wird
  ausgestellt.
- `POST /api/chat` gegen `http://127.0.0.1:3100` mit dieser Session:
  **200**, `status: answered`, zwei Produktdatensätze und
  `source_evidence` für den lokalen Produktkatalog.
- `NORDBREW_TEST_URL=http://127.0.0.1:3100 ./scripts/test-ux-runtime.sh`:
  **PASS**.
- `./scripts/test-ux-runtime.sh` ohne Override mit dem Standardziel
  `http://localhost:3100`: **PASS**.
- Chrome gegen `http://localhost:3100`: CRM-Chat nach Wechsel auf Demo Sales
  liefert eine fachliche Antwort und Quellenstand.
- Chrome gegen `http://localhost:3100/chat`: isolierte Preview ohne aktive
  CRM-Session liefert ebenfalls Antwort, Actor und Quellenstand.
- Compose-Landingpage: geschlossener Responsive-Zustand bei 1280/960/768/390
  ohne horizontalen Überlauf; Desktop-Navigation bzw. Hamburger-Schalter sind
  vorhanden. Der einmalige Überlauf-Messwert beim Öffnen des Menüs ließ sich
  mit stabiler Interaktion nicht reproduzieren und bleibt ein optionaler
  Nachtest, kein bestätigter Blocker.

### Korrigierter Status

`CHAT-REG-01` und `CHAT-REG-02` sind für die aktuelle Compose-Runtime **PASS**.
Der frühere Denied-Befund beschreibt die alte/separate 3101-Runtime bzw. eine
aktive Session, deren Account nicht zum ausgewählten Preview-Fixture passte.

`ADMIN-REG-01` bleibt als **Observability-Fund offen**: Die Admin-API zeigt
historische Fehlerläufe bis 20:16 Uhr mit `n8n_status: error`, aber ohne
`failed_node`, `error_message` oder `error_log`. Der aktuelle Chat-Smoke-Test
ist dennoch grün; die historischen Datensätze beweisen keinen aktuellen
Providerfehler.

Der verbleibende Listenfilter-Befund aus 3101 ist für die aktuelle Compose-
Runtime noch einmal separat zu bestätigen, bevor er als aktueller
Produktionsblocker gewertet wird.

## Wiederholungsprüfung nach den letzten Änderungen

**Abnahmeziel:** aktueller Compose-Stack auf `localhost:3100`.

- `docker compose ps`: Website, n8n, Local Provider, Postgres und Mailpit
  laufen.
- Container-Health: n8n, Local Provider, Postgres und Mailpit **healthy**.
  Die Website hat weiterhin keinen eigenen Container-Healthcheck, antwortet
  aber auf Port 3100.
- Port 3101 ist in dieser Prüfung nicht mehr belegt; der alte Vergleichs-
  Prozess ist damit aus dem aktuellen Lauf entfernt.
- `./scripts/test-ux-runtime.sh`: **PASS** gegen das Standardziel
  `http://localhost:3100`.
- `./scripts/test-suite.sh`: **PASS**.
- `npx tsc --noEmit`: **PASS**.
- `npm run build`: **PASS**.
- `scripts/test-ux-acceptance.sh`: **PASS** für `AN-9003` und `VT-0057`.
  Der Cleanup-Nachweis ergibt danach jeweils 0 Opportunities, Offers,
  Contracts, Notifications, Due-Items und Mailpit-Nachrichten für die
  markierten Testdaten.
- Listenfilter gegen 3100: Suche nach `DahmeWerk` liefert 1 Treffer; Leeren
  stellt 30 Einträge wieder her und entfernt `q` aus der URL.
- Admin-UI: Nach frischer Navigation sind `Detail nicht erfasst` und die
  Execution-ID-Fallbacks sichtbar. Eine bereits zuvor geladene Browserroute
  zeigte einmal noch den alten `— / —`-Stand; das war ein Client-/Route-
  Cache-Effekt und verschwand nach frischer Navigation.
- Browserkonsole: **keine Error-/Warning-Einträge** in den geprüften Flows.

### Aktuelles Urteil

Der aktuelle self-contained Compose-Stand ist für den geprüften Day-One-Pfad
**grün**. Die vormals roten Chat-, Filter- und Admin-Diagnosebefunde sind gegen
3100 reproduzierbar behoben. Als Resthinweis bleibt nur, dass offene alte
Browser-Tabs nach einem Frontend-Rebuild eine frische Navigation oder einen
Reload benötigen können.

## Persistenter UI-Akzeptanzbatch

Mit ausdrücklicher Nutzerbestätigung wurde ein markierter Browser-Batch auf
`localhost:3100` gegen `OP-TEST-UI-1796940098` ausgeführt:

- Position über die Opportunity-UI hinzufügen: **PASS**.
- Angebot über die Opportunity-UI erstellen: **PASS**, `AN-9003`.
- Freigabe als Teamleitung Sales bestätigen: **PASS**.
- Angebots-Draft als Sales vorbereiten: **PASS**, Status `Versendet`,
  Versandanzahl 1 und Mailpit-Draft vorhanden.
- Revision mit Begründung und 6 % Rabatt anfordern: **PASS**, Revision 2.
- Revision mit Begründung ablehnen: **PASS**, Status `Abgelehnt`.

Danach wurden `OP-TEST-UI-1796940098`, `AN-9003`, Positionen, Approval-
Actions, Dispatch-Action, Notifications, Due-Items, lokale Dokumente und die
Test-Mailpit-Nachricht entfernt. Der Nachweis ergab überall 0 Restzeilen bzw.
0 Mailpit-Nachrichten.

### Visuelle Screenshot-Abnahme

Die DOM- und UI-Schritte waren erreichbar und zeigten keine offensichtlichen
Überlappungen oder abgeschnittenen Inhalte. Eine pixelbasierte Screenshot-
Abnahme konnte jedoch nicht abgeschlossen werden: CUA- und Chrome-DevTools-
`Page.captureScreenshot` liefen bei User-Tab, neuem Tab, Vollbild und
Viewport-Crop jeweils in einen CDP-Timeout. Deshalb wird für diesen Batch kein
Screenshot-PASS behauptet. Die visuelle Abnahme bleibt offen, bis der
Screenshot-/DevTools-Kanal wieder verfügbar ist.
