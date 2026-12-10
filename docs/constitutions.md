# NordBrew Demo – Projektgrundsätze

Version 0.3 · 24. November 2026

Diese Constitution beschreibt die verbindlichen Grundsätze für Planung, Umsetzung und Weiterentwicklung der NordBrew Demo. Grundlage ist das [Projektspezifikation](specs.md). Sie beschreibt Anforderungen an die Umsetzung; sie bestätigt keine bereits implementierten Funktionen.

## 1. Projektzweck und Umfang

Die Plattform demonstriert KI-gestützte Geschäftsprozesse des fiktiven Unternehmens NordBrew Coffee GmbH. Im Mittelpunkt steht ein nachvollziehbarer Prozess von der Kundenanfrage über Angebot und Rabattfreigabe bis zum Vertragsentwurf und Follow-up. Neue Funktionen müssen einem dokumentierten Use-Case oder dessen sicherem, zuverlässigem Betrieb dienen.

## 2. Synthetische Daten und Datenschutz

- Die Demo verwendet ausschließlich synthetische Unternehmens-, Kunden-, Beschäftigten- und Vertragsdaten.
- Daten werden auf den für den jeweiligen Prozess erforderlichen Umfang begrenzt.
- Zugangsdaten und Geheimnisse dürfen weder im Repository noch in Modellkontexten oder Protokollen abgelegt werden.
- Externe Integrationen und Datenübermittlungen müssen ausdrücklich konfiguriert und in der Projektdokumentation beschrieben sein.
- Ein produktiver Einsatz mit echten Daten erfordert eine gesonderte Prüfung der im PRD beschriebenen Datenschutz- und Sicherheitsanforderungen.

## 3. Verlässliche Fakten und Geschäftsregeln

- Preise, Bestände, Rabatte, Steuern, Lieferzeiten und Vertragsstatus stammen aus den dafür vorgesehenen strukturierten Datenquellen.
- Berechnungen und Geschäftsregeln werden außerhalb des Sprachmodells durchgesetzt und geprüft.
- Dokumentenbasierte Antworten nennen ihre Quellen und berücksichtigen deren Version, Gültigkeit und Zugriffsrechte.
- Fehlende oder widersprüchliche Informationen werden kenntlich gemacht und zur Klärung weitergegeben. Das Modell darf sie nicht durch erfundene Fakten ersetzen.

## 4. Menschliche Kontrolle

- Externe Nachrichten und Angebote benötigen vor dem Versand eine menschliche Freigabe.
- Rabatte oberhalb der konfigurierten Berechtigungsgrenze erfordern die Freigabe der zuständigen Rolle. Im aktuellen Demoszenario lösen 10 % Rabatt bei einer Grenze von 5 % eine Freigabe der Teamleitung Sales aus.
- Verträge bleiben Entwürfe, bis die zuständigen Personen Prüfung und Unterzeichnung übernehmen.
- Datenschutzanfragen dürfen keine ungeprüfte Löschung auslösen; Identität, Ausnahmen und Freigaben sind Teil des Prozesses.
- Unsichere Entscheidungen werden an zuständige Personen eskaliert.

## 5. Berechtigungen vor Datenzugriff und Aktionen

- Rollen- und Datensatzrechte werden server- oder datenbankseitig geprüft, bevor Daten abgerufen, in den Modellkontext übernommen oder Aktionen ausgeführt werden.
- Jede Rolle erhält nur die für ihre Aufgaben erforderlichen Rechte. Technische Administration begründet keinen pauschalen fachlichen Datenzugriff.
- Die Administration der Workflows und KI-Systeme erhält keinen Vollzugriff auf fachliche Daten. Sie legt Datenstruktur, Felder und Tabellen fest und arbeitet mit Schema, Metadaten und pseudonymisierten Beispieldaten. Das genügt, um Prozesse zu entwerfen, und vermeidet einen Zugriff, der nach DSGVO nicht erforderlich wäre.
- Workflows greifen über eigene technische Dienstkonten mit auf ihre Aufgabe begrenzten Tabellen- und Feldrechten auf Daten zu, nicht unter der Identität der Administration. Ein darüber hinausgehender Zugriff auf Echtdaten erfolgt nur als begründeter, befristeter und protokollierter Notfallzugriff.
- Prompts ersetzen keine Zugriffskontrolle. Inhalte aus E-Mails, Dokumenten und anderen Quellen dürfen Berechtigungen oder Geschäftsregeln nicht verändern.
- Bei fehlender Berechtigung oder nicht verlässlich durchführbarer Prüfung wird der Zugriff beziehungsweise die Aktion verweigert.

## 6. Modularer und reproduzierbarer Betrieb

- Ein ausschließlich lokaler Betrieb ist keine Vorgabe. Maßgeblich sind Datenschutzkonformität und geringe laufende Kosten.
- Die KI-Verarbeitung erfolgt vorrangig über ein lokal betriebenes Modell (Ollama). Cloud-Modelle werden nur eingesetzt, wenn die Aufgabe sie erfordert; in diesem Fall sind Rechtsgrundlage, Datenminimierung und Auftragsverarbeitung vorab zu klären und zu dokumentieren.
- Strukturierte Geschäftsdaten werden in Google Spreadsheets geführt, weil sie im Alltag ohne zusätzliche Oberfläche bearbeitbar sind. Zugriff, Freigaben und Protokollierung dieser Tabellen sind Teil des Berechtigungskonzepts.
- Docker Compose, n8n und Ollama bilden die technische Grundlage. Ergänzend dient eine PostgreSQL-Datenbank ausschließlich als Audit- und Protokollablage für Compliance-Zwecke. Fachliche Geschäftsdaten gehören nicht in diese Datenbank; führend bleiben die Google Spreadsheets.
- Komponenten erhalten klar beschriebene Zuständigkeiten und Schnittstellen.
- Einrichtung, Konfiguration und Wiederherstellung eines definierten Demo-Ausgangszustands werden dokumentiert.
- Laufende Lizenz- und API-Kosten werden möglichst vermieden. Zusätzliche Abhängigkeiten werden mit Zweck und Betriebsfolgen dokumentiert.

## 7. Nachvollziehbarkeit und Fehlerbehandlung

- Workflows protokollieren relevante Statusänderungen, Entscheidungen, Freigaben und Fehler so, dass ein Vorgang nachvollzogen werden kann.
- Protokolle enthalten möglichst wenige personenbezogene Inhalte und unterliegen Zugriffsbeschränkungen.
- Externe Aufrufe und längere Verarbeitungsschritte berücksichtigen Timeouts, begrenzte Wiederholungsversuche und manuelle Eskalation.
- Wiederholungsversuche dürfen keine unbeabsichtigten doppelten Angebote, Aufgaben oder externen Aktionen auslösen.
- Fehler führen zu einem nachvollziehbaren Status und sicheren Standardentscheidungen.

## 8. Qualität und Abnahme

- Die Umsetzung erfolgt schrittweise entlang der Phasen und Abnahmekriterien des PRD.
- Für jeden umgesetzten Use-Case werden der erwartete Ablauf, relevante Fehlerfälle und erforderliche Freigaben überprüft.
- Berechtigungsprüfungen müssen auch verweigerte Zugriffe und unzulässige Anweisungen aus abgerufenen Inhalten abdecken.
- Der zentrale Demoablauf mit SpreeWorks Coworking muss reproduzierbar vorführbar sein.
- Qualitäts- und Zeitkennzahlen werden anhand dokumentierter Testfälle und einer manuellen Baseline bewertet. Zielwerte werden erst nach Erhebung dieser Baseline festgelegt.
- Dokumentation unterscheidet zwischen geplantem Umfang, implementiertem Verhalten und offenen Entscheidungen.

## 8.1 Sprache im Code

Englisch ist die verbindliche Projektsprache im Backend. Maßgeblich ist die Trennung zwischen Backend und Frontend:

- **Backend durchgängig Englisch.** Variablen, Funktionen, Typen, Parameter, Dateinamen, Verzeichnisse, Datenbankobjekte, Kommentare, Docstrings, die Feldnamen der veröffentlichten Verträge in `backend/n8n/contracts/`, die Knotennamen der n8n-Workflows und die Statuswerte der Betriebstabellen (`intake.*`, `governance.*`).
- **Frontend mehrsprachig gebaut.** Die Website wird so gebaut, dass zwischen Deutsch und Englisch umgeschaltet werden kann. Sichtbare Texte stehen dafür in der Sprachschicht, nicht fest im Code; die Bezeichner des Codes bleiben englisch.
- **Ausgenommen sind die Kundendaten selbst.** Firmennamen, Anschriften, Notizen und die fachlichen Wertelisten der Kundendatenbank (`crm.accounts.status`, `crm.opportunities.phase`, `crm.opportunity_positions.product_type`, `crm.tickets.priority`) bleiben deutsch. Sie sind Inhalt, nicht Code. Neue Inhalte, die neben diese Daten geschrieben werden, folgen ihnen.
- **Deutsch bleibt auch** die Sprache der Dokumentation in `docs/`, der Projektunterlagen und der Discord-Meldungen an den Vertrieb; ebenso der Prompt an das lokale Modell in der Lead-Qualifizierung, weil er deutsche Websites liest und in dieser Form erprobt ist. Wo ein solcher Prompt deutsche Schlüssel zurückgibt, werden sie an der Grenze zum Backend auf englische Feldnamen übersetzt.
- Bestehender Code wird bei Berührung angeglichen, nicht in einem großen Zug umgeschrieben. Ausnahmen waren die Umstellungen vom 25. November 2026 und vom 10. Dezember 2026; letztere hat Provider, Schemata, Skripte, den Vertrag als `lead-intake.v3` und den Workflow `lead-intake` umgestellt. Die Knotennamen und Feldnamen der acht Workflows, die noch an Google hängen, folgen mit deren Umstellung.

## 9. Änderungen an den Grundsätzen

Änderungen an dieser Constitution werden mit Begründung und Auswirkungen im Projektverlauf dokumentiert. Bei fachlichen Widersprüchen zwischen PRD und Constitution wird die betroffene Anforderung vor ihrer Umsetzung geklärt und in beiden Dokumenten konsistent angepasst. Eine Änderung der technischen Umsetzung allein hebt diese Grundsätze nicht auf.

## 10. Gemeinsame Datei-Claims und Branch-Koordination

- `Agent Claims.md` ist die gemeinsam bearbeitbare Ausnahme dieses Prozesses. Die
  Datei muss nicht geclaimt werden und darf von allen Personen und Agenten parallel
  aktualisiert werden. Mehrere gültige Ledger-Einträge dürfen gleichzeitig ergänzt
  werden; bei einem Textkonflikt werden die gültigen Einträge zusammengeführt und
  anschließend auf Status, Branch und Pfade geprüft. Diese Ausnahme gilt ausschließlich
  für `Agent Claims.md`.

- Vor jeder funktionalen Änderung wird ein eigener, korrekt benannter Branch angelegt:
  `feature/<work-item-in-kebab-case>` für Features oder
  `test/<test-case-id>-<kurzbeschreibung>` für Testfälle.
- Vor dem ersten funktionalen Edit werden die konkret bearbeiteten Repository-Pfade —
  außer `Agent Claims.md` selbst — in [Agent Claims.md](Agent%20Claims.md) als `active`
  reserviert. Verzeichnisweite oder unspezifische Claims sind nicht zulässig.
- Der erste Commit eines Arbeitszweigs enthält ausschließlich den Claim. Er folgt dem
  Format `chore(claim): claim <work-item-or-test-case> files` und wird vor Beginn der
  eigentlichen Arbeit auf den Remote-Branch übertragen.
- Vor der Arbeit werden `main` und die aktiven Remote-Branches synchronisiert und auf
  überlappende aktive Claims geprüft. Ein aktiver Claim blockiert parallele Änderungen
  an demselben Pfad.
- Werden während der Arbeit weitere Dateien benötigt, werden sie vor ihrer Bearbeitung
  in einem eigenen Claim-Commit ergänzt. Änderungen an fremden Claims werden nicht
  stillschweigend übernommen.
- Vor Merge oder Übergabe werden die Claim-Dateien freigegeben, Tests ausgeführt und
  die Änderung gegen `main` geprüft. Ein Claim ist erst nach `released` oder `merged`
  wieder verfügbar.
- `Agent Claims.md` ist die verbindliche Koordinationsquelle für Dateiüberschneidungen.
  Die Datei selbst darf ohne Claim gepflegt werden; für alle anderen Dateien ersetzen
  lokale Annahmen oder uncommittete Änderungen keinen Claim.

## 11. Branch- und Release-Modell

- `dev` ist der gemeinsame Integrationsbranch. Jeder neue Feature- oder Testbranch
  wird vom aktuellen `dev` erstellt und nach Prüfung kontrolliert wieder in `dev`
  gemergt. Ein Pull Request ist für diesen Merge optional und keine Voraussetzung;
  entscheidend sind Claim-Prüfung, Tests und die bewusste Abnahme durch das Team.
- `main` ist der Releasebranch. Direkte Feature- oder Test-Merges und direkte
  Entwicklungscommits auf `main` sind nicht vorgesehen.
- Ein Release wird erst nach der Abnahme auf `dev` als annotiertes Tag im Format
  `vMAJOR.MINOR.PATCH` markiert. Danach wird `main` auf genau diesen getaggten
  Release-Commit aktualisiert. Der Kopf von `main` muss immer auf einer getaggten
  Releaseversion liegen.
- Release-Tags enthalten nur geprüfte, reproduzierbare Stände. Änderungen nach dem
  Release beginnen wieder als Branch von `dev`.
- Die technische Durchsetzung kann zusätzlich über GitHub-Branchschutz erfolgen:
  Für `main` bleiben direkte Entwicklungs-Pushes ausgeschlossen und ein Update
  muss zu einem geprüften Release-Tag gehören. Für `dev` ist ein Pull Request
  dagegen nicht vorgeschrieben; der kontrollierte direkte Merge ist der vereinbarte
  Teamprozess.
