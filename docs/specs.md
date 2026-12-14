# Projektspezifikation – NordBrew Demo

Fachliche Grundlage: Product Requirements Document (PRD) · Version 0.2 · 20. November 2026. Dokumentation neu gegliedert am 22. November 2026; der fachliche Umfang bleibt erhalten.

Konzeptentwurf für ein lokales, modular erweiterbares KI-Automatisierungsportfolio. Alle Unternehmens- und Kundendaten sind fiktiv. Die folgenden Anforderungen beschreiben den geplanten Projektumfang.

Es gelten die [Projektgrundsätze](constitutions.md). [tasks.md](tasks.md) enthält Phasen, Abnahmekriterien, offene Entscheidungen und nächste Aufgaben. [agent-instructions.md](agent-instructions.md) beschreibt die Arbeitsregeln für KI-Agenten.

## Aktuelles Ausführungsprofil

Für die Portfolio-Vorführung ist `integration/stable-local-demo` das
maßgebliche lokale Profil: PostgreSQL/`crm.*` und die versionierten synthetischen
Snapshots sind die führende strukturierte Demoquelle; lokale Dokumente und
Mailpit ersetzen Drive/Gmail. Die Google-/Discord-Connectoranforderungen in
dieser Spezifikation bleiben als optionaler Integrationspfad und fachlicher
Zielrahmen erhalten. Die konkrete Abweichung ist im
[`decision-log-local-demo.md`](decision-log-local-demo.md) dokumentiert.

Die aktuelle technische Architektur steht verbindlich in
[`architecture-local-demo.md`](architecture-local-demo.md). Dieses PRD enthält
weiterhin den ursprünglichen fachlichen Zielrahmen und historische
Connector-Anforderungen; bei einem Widerspruch gewinnt das aktuelle lokale
Profil samt Decision Log.

## 1. Executive Summary

Ziel ist eine Demonstrationsplattform für KI-gestützte Geschäftsprozesse eines deutschen B2B-Unternehmens, betrieben mit lokaler Modellinferenz und datenschutzkonformen Cloud-Diensten. Sie verbindet Lead-to-Contract-Automatisierung, einen internen Wissensassistenten, rollenbasierte Zugriffe, Datenschutzmechanismen und messbare Prozessqualität. Das Portfolio soll sowohl Sales-/Revenue-Operations- als auch AI-Operations-Kompetenzen sichtbar machen.

## 2. Simuliertes Unternehmen und Ausgangslage

- Fiktives B2B-Dienstleistungsunternehmen mit 17 Mitarbeitenden: 1 Geschäftsführung, 1 Administration der Workflows und KI-Systeme, 2 Teamleitungen, 5 Sales, 1 Einkauf, 2 Kundendienst, 5 Service/Technik. Die Organisation ist in Abschnitt 4 beschrieben.

- Beispielbestand: 500 Kundenkonten, laufende Leads, Angebote, Verträge, Produkt-/Leistungskatalog und interne Richtlinien.

- Ist-Zustand: manuelle E-Mail-Sichtung, CRM-Pflege, Lead-Bewertung, Angebotserstellung, Follow-ups und Wissensrecherche.

- Alle Demo-Daten synthetisch; keine echten Kunden-, Beschäftigten- oder Vertragsdaten.

### 2.1 Konkretes Geschäftsmodell: NordBrew Coffee GmbH (fiktiv)

NordBrew ist ein fiktiver B2B-Anbieter für Kaffeeversorgung am Arbeitsplatz in Berlin und Brandenburg. Das Unternehmen verkauft und vermietet professionelle Kaffeevollautomaten an Büros, Coworking-Spaces und kleinere Hotels. Ergänzend bietet es Bohnen, Filter, Reinigung, Wartung und Serviceverträge an. Als Orientierung dienen reale Produktkategorien professioneller Kaffeeanbieter wie JURA Professional und WMF Professional; NordBrew, die nachstehenden Produktnamen, Preise, Verfügbarkeiten und Konditionen sind vollständig erfunden.

### 2.2 Beispiel-Produktkatalog (synthetische Demo-Daten)

Führende und einzige Quelle ist das Blatt `Produkte` im Spreadsheet [NordBrew – Produktkatalog](https://docs.google.com/spreadsheets/d/1z0JVw4XCQ3pHmGwXxihLTwf1lkQg3e7V6tOeTn79MP0/edit#gid=1740658468). Preise und Produkte werden dort gepflegt und hier bewusst nicht wiederholt.

Der Katalog umfasst drei Kaffeevollautomaten für 10 bis 25, 25 bis 60 und 60 bis 120 Personen, jeweils zum Kauf oder zur Miete, drei Bohnensorten im 1-kg-Paket, den Wartungsvertrag als Servicepaket je Gerät und Monat sowie fünf Zubehörartikel. Je Zeile sind Kaufpreis, Monatsmiete, Servicepreis, Einheit und verfügbarer Bestand hinterlegt; alle Preise sind netto.

Der Wartungsvertrag ist das einzige Servicepaket; eine Staffelung mehrerer Servicestufen ist für die Demo nicht vorgesehen. „Verfügbar“ nennt den freien Bestand gegenüber dem Gesamtbestand aus dem Spreadsheet [NordBrew – Lagerbestand](https://docs.google.com/spreadsheets/d/1-s-58yTveT34B7MzjARftzOiRucdOvar4Zgy2P7UrQM/edit); die Differenz ist für Aufträge reserviert.

**Leistungsinhalt des Wartungsvertrags.** Der Vertrag läuft 12 Monate und wird beim Kauf von Geräten abgeschlossen. NordBrew wartet in dieser Zeit alle vom Kunden gekauften Kaffeevollautomaten quartalsweise, also viermal je Vertragsjahr, mit Reinigung und Kalibrierung. Zusätzlich ist eine Reparatur je Vertragsjahr kostenfrei, sofern der Schaden nicht mutwillig herbeigeführt wurde. Jeder Reparaturauftrag wird angenommen und vor Ort eingeschätzt. Entscheidet der Techniker auf mutwillige Beschädigung, wird die Reparatur dem Kunden in Rechnung gestellt; die Entscheidung wird mit Begründung am Gerät dokumentiert.

**Miete statt Servicepaket.** Bei Mietverträgen bleibt das Gerät Eigentum von NordBrew. Die quartalsweise Wartung ist deshalb Teil der Miete und wird nicht zusätzlich berechnet; ein Wartungsvertrag wird für Mietgeräte nicht abgeschlossen. In den Vertragsdaten tragen Mietverträge den Wert `in Miete enthalten` und einen Serviceanteil von 0,00 €.

**Rentabilität der Mietverträge.** Geprüft am 23. November 2026 für alle drei Geräte: Mietumsatz über die Mindestlaufzeit von 36 Monaten gegen den günstigsten Einkaufspreis aus dem Blatt `Einkaufspreise`, zwölf Wartungstermine zu angenommenen 70 € internen Kosten und eine Reparatur zu angenommenen 250 €. Ergebnis: Deckungsbeiträge zwischen 22 % und 41 %, bei Ausschöpfung des jeweils höchsten zulässigen Rabatts zwischen 18 % und 35 %.

Alle drei Geräte tragen sich damit, und der Restwert für eine erneute Vermietung nach Vertragsende ist nicht eingerechnet. Empfindlich ist allein der NB Compact 20: bei Höchstrabatt liegt die Grenze bei etwa 114 € internen Kosten je Wartungstermin. Liegt der tatsächliche Aufwand darüber, ist die Monatsmiete anzuheben. Der angenommene Satz von 70 € je Termin ist noch zu bestätigen.

### 2.2.1 Rabattmatrix

Die Rabattregeln liegen im Blatt [Rabatte](https://docs.google.com/spreadsheets/d/1z0JVw4XCQ3pHmGwXxihLTwf1lkQg3e7V6tOeTn79MP0/edit#gid=301) desselben Spreadsheets, damit Preise und Preisgrenzen gemeinsam gepflegt werden. Die geltenden Werte stehen dort; hier ist nur die Systematik beschrieben. Sie sind Daten, keine Konstanten im Workflow: `max_rabatt` begrenzt den Rabatt, `freigabe_ab` legt fest, ab welchem Rabatt eine Freigabe nötig ist, und `freigabe_rolle` nennt die zuständige Rolle.

Alle Regeln knüpfen an dasselbe Merkmal an: das Auftragsvolumen netto einer Bestellung. Bei Kauf ist das der Kaufpreis der bestellten Geräte, bei Miete die monatliche Nettomiete multipliziert mit der Laufzeit von mindestens 36 Monaten. Damit muss der Workflow nicht zwischen Kauf und Miete unterscheiden. Der gewährte Rabatt wirkt auf die jeweilige Preisbasis, bei Miete also auf die Monatsmiete.

Die Matrix führt sechs Regeln: RM-01 bis RM-03 für Bestellungen mit Automaten, RM-04 bis RM-06 für reine Bohnenbestellungen, jeweils mit steigendem Höchstrabatt je Volumenstufe.

Die Regelauswahl folgt der Zusammensetzung der Bestellung: Enthält sie mindestens einen Automaten, zählt das gesamte Auftragsvolumen einschließlich Bohnen und Zubehör, und es greifen RM-01 bis RM-03. Enthält sie ausschließlich Bohnen, greifen RM-04 bis RM-06. Die Spalten `auftragsvolumen_von` und `auftragsvolumen_bis` machen die Grenzen maschinell auswertbar, sodass die Regelauswahl ohne Auslegung des Bedingungstexts erfolgt. Unterhalb von 400 € bei reinen Bohnenbestellungen greift keine Regel; es gilt der Listenpreis.

Auf den Wartungsvertrag wird kein Rabatt gewährt. Der Preis ist über alle Verträge konstant, damit Serviceumsatz und Leistungsumfang vergleichbar bleiben. Auch für Zubehör besteht keine eigene Regel: Zubehör zählt in gemischten Bestellungen in das Auftragsvolumen, als reine Zubehörbestellung bleibt es rabattfrei.

Anwendung auf das Demoszenario: Zwei NB Office 50 zum Kauf liegen mit ihrem Auftragsvolumen in der mittleren Stufe und fallen damit unter RM-02. Der Wunsch nach 10 % liegt innerhalb des zulässigen Höchstrabatts, überschreitet aber die Freigabegrenze von 5 % und erzeugt deshalb eine Genehmigungsaufgabe für die Teamleitung Sales.

### 2.3 Beispielkunden und konkrete Geschäftssituation

Kunde: SpreeWorks Coworking GmbH (fiktiv), zwei Standorte mit insgesamt 85 Nutzenden. Kontakt: Lea Berger, Office Management (fiktiv). Anfrage: „Wir benötigen bis zum 15. Januar zwei Maschinen für je ca. 40 Personen, inklusive Wartung und Bohnenlieferung. Können Sie 10 % Rabatt anbieten?“

Der Assistent erkennt den Bedarf und gleicht ihn mit dem Katalog ab: Zwei NB Office 50 sind aus dem simulierten Lagerbestand lieferbar. Der Angebotswert ergibt sich aus dem Kaufpreis je Gerät laut [Produktkatalog](https://docs.google.com/spreadsheets/d/1z0JVw4XCQ3pHmGwXxihLTwf1lkQg3e7V6tOeTn79MP0/edit#gid=1740658468), zuzüglich optionaler Leistungen. Die Anfrage nach 10 % Rabatt überschreitet die angenommene Freigabegrenze von 5 % für Sales und erzeugt deshalb eine Genehmigungsaufgabe für die Teamleitung Sales. Erst nach Freigabe wird ein Angebotsentwurf erstellt. Preise, Rabatte, Lieferzeiten und Steuern werden über Regeln und Datenbankwerte berechnet, nicht vom LLM erfunden.

### 2.4 Weitere simulierte Datensätze

Der Datenbestand ist auf 17 Mitarbeitende ausgelegt. Die Größenordnung ist bewusst so gewählt, dass Arbeitsmengen zur Personalstärke passen: Die Verträge und installierten Geräte ergeben bei quartalsweiser Wartung rund 17 Termine pro Techniker und Quartal, die Accounts etwa 24 je Sales-Mitarbeitenden. Alle Namen und Kontaktdaten sind synthetisch; E-Mail-Domains enden auf `-demo.example`. Die aktuellen Mengen stehen in den Tabellen selbst und werden hier nicht gespiegelt.

**Angelegt am 23. November 2026** (Stichtag der Daten: 23. November 2026) im Drive-Ordner [NordBrew KI Demo](https://drive.google.com/drive/folders/1bSum9gxYwCfaTBzrRQ97xXy4DrQ_jTuP):

- [NordBrew – Kundendatenbank](https://docs.google.com/spreadsheets/d/123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM/edit) — [Accounts](https://docs.google.com/spreadsheets/d/123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM/edit#gid=0) über alle Phasen von Lead bis verloren, [Kontakte](https://docs.google.com/spreadsheets/d/123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM/edit#gid=101), [Pipeline](https://docs.google.com/spreadsheets/d/123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM/edit#gid=102) mit [Pipelinepositionen](https://docs.google.com/spreadsheets/d/123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM/edit#gid=107), [Verträge](https://docs.google.com/spreadsheets/d/123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM/edit#gid=103) für Kauf und Miete mit [Vertragspositionen](https://docs.google.com/spreadsheets/d/123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM/edit#gid=108) seit dem 9. Dezember 2026, [Geräte](https://docs.google.com/spreadsheets/d/123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM/edit#gid=104) mit Wartungsstand sowie seit dem 3. Dezember 2026 [Angebote](https://docs.google.com/spreadsheets/d/123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM/edit#gid=105) und [Angebotspositionen](https://docs.google.com/spreadsheets/d/123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM/edit#gid=106)
- [NordBrew – Produktkatalog](https://docs.google.com/spreadsheets/d/1z0JVw4XCQ3pHmGwXxihLTwf1lkQg3e7V6tOeTn79MP0/edit) — [Produkte](https://docs.google.com/spreadsheets/d/1z0JVw4XCQ3pHmGwXxihLTwf1lkQg3e7V6tOeTn79MP0/edit#gid=1740658468) mit Kauf-, Miet- und Servicepreisen und [Rabatte](https://docs.google.com/spreadsheets/d/1z0JVw4XCQ3pHmGwXxihLTwf1lkQg3e7V6tOeTn79MP0/edit#gid=301) mit Freigabegrenze und zuständiger Rolle
- [NordBrew – Lagerbestand](https://docs.google.com/spreadsheets/d/1-s-58yTveT34B7MzjARftzOiRucdOvar4Zgy2P7UrQM/edit) — Lagerartikel mit Mindestbestand und Nachbestellmenge
- [NordBrew – Lieferanten und Einkauf](https://docs.google.com/spreadsheets/d/1ehunr9Wog1xDO2-EzyBadzpDizIkRBp2Q6a6Z2Qj8XI/edit) — [Lieferanten](https://docs.google.com/spreadsheets/d/1ehunr9Wog1xDO2-EzyBadzpDizIkRBp2Q6a6Z2Qj8XI/edit#gid=861467366) und Hersteller sowie [Einkaufspreise](https://docs.google.com/spreadsheets/d/1ehunr9Wog1xDO2-EzyBadzpDizIkRBp2Q6a6Z2Qj8XI/edit#gid=201) je Lieferant und Produkt
- [NordBrew – Bestellhistorie](https://docs.google.com/spreadsheets/d/1VgWJMIh_jP004u53CQrCDdjjIJiEt17RHOvCvplDgq8/edit) — [Bestellungen](https://docs.google.com/spreadsheets/d/1VgWJMIh_jP004u53CQrCDdjjIJiEt17RHOvCvplDgq8/edit#gid=0) mit Auftragsvolumen, Rabattregel und Freigabestand sowie [Bestellpositionen](https://docs.google.com/spreadsheets/d/1VgWJMIh_jP004u53CQrCDdjjIJiEt17RHOvCvplDgq8/edit#gid=401)

Seit dem 26. November 2026 liegen die Tabellen in Unterordnern nach Zuständigkeit: **Sales** mit Kundendatenbank, Produktkatalog und Bestellhistorie, **Einkauf** mit Lagerbestand sowie Lieferanten und Einkauf, **Kundendienst** mit den Tickets. Die Datei-IDs bleiben beim Verschieben gleich, die Workflows sind davon nicht betroffen; zu prüfen ist jeweils nur, ob das Dienstkonto im neuen Ordner weiterhin Schreibrecht hat.

- [NordBrew – Tickets](https://docs.google.com/spreadsheets/d/1-cIOZOVqfAiuJJrjmJGWcWb7swRWWCN_N9x4eb7mkgE/edit) — Blatt `Tickets` für den Kundendienst: Störungen, Wartungs- und Reparaturanliegen, Vertragsfragen. Verknüpft über `account_id`, `kontakt_id`, `geraet_id` und `vertrag_id`; Kategorie, Kanal, Priorität und Status sind als Auswahllisten hinterlegt. Bisher nur mit einer Beispielzeile gefüllt.
- [NordBrew – Technikerplanung](https://docs.google.com/spreadsheets/d/1kUTSHdzR4H0R8UM27hXAzRelAsTq7y3m_khPa2e9uBk/edit) — angelegt am 30. November 2026 als Grundlage für UC-16, ebenfalls im Ordner **Kundendienst**. Blatt [Technikerverzeichnis](https://docs.google.com/spreadsheets/d/1kUTSHdzR4H0R8UM27hXAzRelAsTq7y3m_khPa2e9uBk/edit#gid=201) mit fünf Servicetechnikern und der Teamleitung Kundendienst: Kürzel, Kontaktdaten, Region und Einsatzorte, qualifizierte Gerätemodelle, Arbeitstage, Arbeitszeit und Termine pro Tag. Blatt [Technikertermine](https://docs.google.com/spreadsheets/d/1kUTSHdzR4H0R8UM27hXAzRelAsTq7y3m_khPa2e9uBk/edit#gid=0) für Wartungs-, Reparatur- und Installationstermine, verknüpft über `techniker_id`, `account_id`, `geraet_id`, `vertrag_id` und `ticket_id`; `typ`, `status`, `techniker_id` und `kundenbestaetigung` sind als Auswahllisten hinterlegt.
  Die Termine enthalten bewusst nur sieben Beispielzeilen, darunter eine überfällige Quartalswartung und eine ungeplante Störung: Den Bestand soll der Workflow von UC-16 erzeugen, nicht der Datengenerator. Die Zuordnung der Techniker zu Regionen deckt die Standorte der 83 installierten Geräte ab, und die Grenzen sind absichtlich eng gesetzt, damit die Planung etwas zu prüfen hat: Jana Wendt ist nicht für das NB Pro 100 geschult, Petra Sadowski arbeitet nicht freitags, und drei Termine pro Tag sind in den Brandenburger Regionen das Maximum.

**Noch nicht angelegt:** Aufgaben, Wissensdokumente, Bestandsbewegungen als Historie, Datenschutzrichtlinie und Produktdatenblätter. Für die Tickets fehlt noch ein synthetischer Bestand.

**Standorte als eigene Zeilen.** Bis zum 7. Dezember 2026 stand in Spalte `standorte` des Blattes `Accounts` nur eine Zahl; wo ein Kunde mehrere Standorte hat, war nicht erkennbar, welche. Seit dem 7. Dezember 2026 ist jeder Standort eine eigene Zeile mit eigener `account_id`, eigener Anschrift und eigener Zahl Mitarbeitender. Dafür wurden keine neuen Felder erfunden, sondern die vorhandenen genutzt: `firma` trägt den Zusatz „ – Standort <Bezeichnung>“, in Berlin mit dem Bezirk statt der Stadt, damit die Bezeichnung des Zweigstandorts sich von der des Hauptstandorts unterscheidet; `notiz` nennt den Hauptstandort im Klartext. Status, Branche, Owner, Quelle, Erstkontakt, letzte Aktivität und Compliance-Stand erbt der Standort vom Hauptstandort, weil er fachlich derselbe Kunde ist.

Zusammengehalten werden die Zeilen über die neue Spalte `customer_id` (Muster `KD-0001`): Alle Standorte eines Kunden tragen dieselbe Kundennummer, damit mehrere Standorte gebündelt bearbeitet werden können, ohne dass eine Zeile ihre eigene `account_id` verliert. Sie steht seit dem 7. Dezember 2026 als Spalte A am Anfang des Blattes, vor `account_id`: Die Kundennummer ist der gröbere Schlüssel, und beim Lesen fällt zuerst ins Auge, zu welchem Kunden eine Zeile gehört. Die Workflows sind davon nicht betroffen, weil die Google-Sheets-Knoten Felder über den Spaltennamen zuordnen und nicht über die Position. `standorte` ist seither kein eingetragener Wert mehr, sondern eine Formel `=COUNTIF($A$2:$A$405;$A2)` über die Kundennummer — Semikolon als Argumenttrenner wegen des deutschen Gebietsschemas. Die Zahl kann damit nicht mehr von den Zeilen abweichen; ein neuer Standort erhöht sie von selbst. Der Bereich reicht am 7. Dezember 2026 bewusst bis zur letzten Zeile des Blattes und nicht nur bis zur letzten gefüllten: Sonst zählt die Formel eine Zeile nicht mit, die ein Workflow unten anhängt. Die Mitarbeiterzahlen der Hauptstandorte wurden um den Anteil der Zweigstandorte verringert, sodass die Summe je Kundennummer dem früheren Gesamtwert entspricht und die Größenordnung des Datenbestands unverändert bleibt.

Der Lead-Eingang (UC-02) ist seit dem 7. Dezember 2026 nachgezogen: Er schreibt `customer_id` mit und vergibt sie für einen neuen Kunden wie die `account_id` als höchste vorhandene Nummer plus eins; bei einem bekannten Account übernimmt er dessen Kundennummer. Die Spalte `standorte` beschreibt er nicht mehr. Vorher stand dort die feste 1, die in der neuen Zeile die Formel überschrieb und außerdem eine Zahl behauptete, die das Formular nie erhoben hat — es fragt genau eine Anschrift ab, nämlich die des Auftraggebers. Lieber ein leeres Feld als eine erfundene Zahl: Ein Workflow, der nur eine Adresse kennt, weiß nichts über die Zahl der Standorte. Wie die Zeile zu weiteren Standorten kommt, steht unten unter „Lead-Qualifizierung“.

Eine Folgewirkung bleibt offen und ist als T-19 festgehalten: Geräte und Verträge mehrstandortiger Kunden hängen weiterhin an der `account_id` des Hauptstandorts, während das Feld `standort` im Blatt `Geräte` nur einen Ortsnamen enthält — damit lässt sich ein Gerät keinem Standort eindeutig zuordnen.

**Mitarbeiterzahl statt Stufe.** Seit dem 7. Dezember 2026 fragt das Website-Formular die Anzahl der Mitarbeitenden als Zahl ab, nicht mehr als Stufe aus einer Auswahlliste; erlaubt sind ganze Zahlen von 1 bis 100000, und das Feld nimmt nur Ziffern an. Entsprechend tragen die drei Vollautomaten im [Produktkatalog](https://docs.google.com/spreadsheets/d/1z0JVw4XCQ3pHmGwXxihLTwf1lkQg3e7V6tOeTn79MP0/edit#gid=1740658468) die neuen Zahlenspalten `mitarbeitende_von` und `mitarbeitende_bis`: PR-001 von 1 bis 25, PR-002 von 26 bis 60, PR-003 von 61 bis 120. Die Spannen sind lückenlos und überschneidungsfrei, sodass der Vergleich höchstens ein Gerät trifft; die Textspalte `zielgruppe` bleibt als Beschriftung bestehen, ist aber nicht mehr die Entscheidungsgrundlage. Vorher stand die Spanne nur als Text „10-25 Personen“ dort und die Website musste Stufenbezeichnungen führen, die mit dem Katalog von Hand synchron gehalten wurden. Oberhalb der höchsten Spanne empfiehlt die Website das größte Gerät und sagt, dass die Stückzahl im Gespräch geklärt wird.

Neu im Formular ist außerdem die freiwillige Angabe der Unternehmenswebsite. Sie dient der Qualifizierung, steht in der Discord-Meldung an den zuständigen Vertriebsmitarbeitenden und wird seit dem 7. Dezember 2026 in die neue Spalte `webseite` der Accounts geschrieben — Entscheidung von Ronny am selben Tag: eine eigene Spalte statt eines Eintrags in `notiz`, weil die Angabe sonst nicht auswertbar wäre. Sie steht zwischen `land` und `owner`, am Ende des Firmenblocks. Für den Bestand ist sie aus der E-Mail-Domain des ersten Kontakts abgeleitet (`www.<domain>`), Zweigstandorte übernehmen die Adresse des Hauptstandorts derselben `customer_id`; leer bleibt sie bei den Accounts ohne Kontakt und bei den beiden Testzeilen AC-0124 und AC-0125. Beide Änderungen brechen den Vertrag `lead-intake.v1`, deshalb gilt ab jetzt `lead-intake.v2` (siehe [lead-intake.md](lead-intake.md)).

**Lead-Qualifizierung.** Vorschlag von Ronny, umgesetzt am 7. Dezember 2026: Weil das Formular nur die Anschrift des Auftraggebers erhebt, hängt hinter dem Lead-Eingang ein optionaler Qualifizierungsschritt. Er läuft nur, wenn der Account neu angelegt wurde und eine Website angegeben ist, und er läuft erst nach der Antwort an die Website, damit das Formular nicht auf einen Seitenabruf und ein Sprachmodell wartet.

Der Schritt holt die Startseite der angegebenen Adresse und, wenn dort ein Link darauf zeigt, eine Standort-, Filial- oder Impressumsseite derselben Domain. Welche Unterseite geholt wird, entscheidet eine Textsuche im HTML, nicht das Modell. Nur die beiden geholten Seiten werden als Text an das lokale Modell gegeben, mit dem Auftrag, ausschließlich Standorte zu nennen, die wörtlich in diesem Text stehen. Danach prüft der Workflow jede Angabe deterministisch gegen denselben Text: Ein Standort wird nur übernommen, wenn sein Ort wörtlich darin vorkommt, und jedes einzelne Feld ebenso. Was die Prüfung nicht findet, wird verworfen oder als `?` eingetragen. Damit kann eine Zeile in der Kundendatenbank keine Adresse enthalten, die das Modell erfunden hat; der Modelloutput ist ein Vorschlag, nicht die Quelle.

Die Felder, die die Website nicht belegt, stehen als `?` in der Zeile — die Mitarbeiterzahl eines Zweigstandorts steht praktisch nie dort. Das `?` ist ausdrücklich ein Arbeitsauftrag an den zuständigen Vertriebsmitarbeitenden: nachfragen, nicht schätzen. Belegt die Website keinen weiteren Standort, legt der Schritt keine Zeile an; dasselbe gilt, wenn die Adresse nicht erreichbar ist, keinen lesbaren Text liefert oder das Modell nicht antwortet. Das Ergebnis geht in jedem Fall als Meldung in den Discord-Kanal `leads`, mit der Quelle, den eingetragenen Standorten, den verworfenen Angaben und dem Hinweis auf die `?`-Felder.

Die Adresse aus dem Formular wird vor dem Abruf geprüft: nur `http` und `https`, keine internen Namen und keine privaten IP-Bereiche. Die Angabe kommt aus einem offenen Formular, und ein Abruf von `localhost` oder einer Adresse im eigenen Netz wäre ein Weg hinein. Im Demo-Datenbestand stehen Adressen auf `.example`, die absichtlich nicht auflösen: Dort meldet der Schritt, dass die Website nicht erreichbar ist, und legt nichts an.

**Opportunities je Standort.** Vorschlag von Ronny, umgesetzt am 7. Dezember 2026: Betrifft eine Bestellung mehrere Standorte, steht im Blatt `Pipeline` je Standort eine eigene Zeile. Alle Zeilen tragen dieselbe `opportunity_id` und je eine eigene `account_id` — derselbe Aufbau wie im Blatt `Accounts`, wo `customer_id` die Standortzeilen bündelt. Der Schlüssel einer Zeile ist damit das Paar aus `opportunity_id` und `account_id`; `opportunity_id` allein ist nicht mehr eindeutig. Wer über die Pipeline auswertet, muss das wissen: Der Auftragswert eines Vorgangs ist die Summe über alle Zeilen derselben `opportunity_id`, nicht der Wert einer Zeile.

**Konfigurationsfelder der Opportunity.** Bis zum 7. Dezember 2026 stand der Auftragswert als einzelne Zahl in `wert_netto`, ohne dass nachvollziehbar war, wie sie zustande kam. Seither tragen fünf Spalten zwischen `phase` und `wert_netto`, was der Kunde will und wie groß der Standort ist:

| Spalte | Inhalt |
| --- | --- |
| `kauf`, `miete` | Was angefragt ist. Beide `true` heißt Miete und Kauf. Bewusst zwei Spalten statt der drei aus dem Vorschlag: Eine dritte Spalte `kauf_und_miete` wäre aus den ersten beiden ableitbar und könnte ihnen widersprechen. |
| `bohnen` | Ob Bohnen angefragt sind. |
| `wartungsvertrag` | Ob ein Wartungsvertrag dazugehört. |
| `mitarbeitende` | Zahl der Mitarbeitenden **dieses** Standorts, aus der zugehörigen Accounts-Zeile. Nicht die Gesamtzahl aus dem Formular: Das passende Gerät hängt am einzelnen Standort. Steht in der Accounts-Zeile ein `?`, bleibt die Zelle leer. |

**Positionen im eigenen Blatt.** Produkt, Menge und Preise lagen zunächst ebenfalls als Spalten in der Pipeline — je Zeile ein Gerät, eine Bohnensorte, eine Paketzahl. Ronny hat am 7. Dezember 2026 den Fall genannt, der daran scheitert: Ein Kunde bestellt im Vertriebsgespräch mehrere Bohnensorten mit unterschiedlicher Stückzahl. Dasselbe gilt für zwei Gerätemodelle an einem Standort. Ein Vorgang mit beliebig vielen Positionen ist eine Kopf-und-Positionen-Beziehung, und die führt das Projekt schon zweimal: `Angebote` mit `Angebotspositionen` und `Bestellungen` mit `Bestellpositionen`. Entschieden wurde derselbe Aufbau statt fester Spalten oder durchnummerierter Bohnen-Plätze: Eine feste Zahl von Plätzen wäre eine willkürliche Grenze, und mehrere Sorten als Text in einer Zelle wären nicht auswertbar.

Das Blatt [Pipelinepositionen](https://docs.google.com/spreadsheets/d/123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM/edit#gid=107) liegt seit dem 7. Dezember 2026 in der Kundendatenbank, verbunden über `opportunity_id` **und** `account_id` — eine Position gehört zu einem Vorgang an einem Standort. Der Aufbau entspricht den Angebotspositionen: `position_id` (Muster `PP-0001`), `produkt_id`, `produkt`, `menge`, `einheit`, `einzelpreis_netto`, `preis_gueltig_ab`, `position_netto`, `art` und `laufzeit_monate`. `art` ist als Auswahlliste mit `Kauf`, `Miete`, `Service` und `Verbrauchsmaterial` hinterlegt.

`position_netto` beschreibt im Quellbestand den Betrag der Zeile: einmalig bei `Kauf` und `Verbrauchsmaterial`, monatlich bei `Miete` und `Service` — dort steht die Dauer in `laufzeit_monate`. Beim lokalen Import wird daraus `crm.opportunity_positions.net_total` als vollständiger Positionswert; monatliche Zeilen werden einmal mit ihrer Laufzeit multipliziert. `crm.opportunities.expected_value` ist die Summe dieser vollständigen Positionswerte.

Preise und Mitarbeiterspannen kommen aus dem [Produktkatalog](https://docs.google.com/spreadsheets/d/1z0JVw4XCQ3pHmGwXxihLTwf1lkQg3e7V6tOeTn79MP0/edit#gid=1740658468), nicht aus dem Workflow: Der Lead-Eingang liest das Blatt `Produkte` und rechnet damit. Ein Preis, der im Workflow steht, läuft dem Katalog irgendwann hinterher. `preis_gueltig_ab` hält fest, welcher Preisstand verwendet wurde. Seit dem 8. Dezember 2026 trägt jedes Produkt dort außerdem `steuersatz_prozent`: 7 bei der Kategorie `Bohnen`, 19 bei Geräten, Service und Zubehör. Der Angebotsworkflow liest den Satz je `produkt_id` und weist die Mehrwertsteuer getrennt aus; ohne Eintrag gilt 19. Entscheidung von Ronny am selben Tag für eine eigene Spalte statt einer Regel im Workflow, damit der Satz dort steht, wo die Preise stehen.

Drei Regeln dazu:

- **Nur Miete bedeutet kein Wartungsvertrag.** Festlegung von Ronny: Ist allein Miete angefragt, steht `wartungsvertrag` auf `false` und es entsteht keine Service-Position, auch wenn im Formular „Regelmäßige Wartung" angekreuzt ist — die Wartung ist in der Miete enthalten. Bei Miete **und** Kauf bleibt der Vertrag möglich, weil er zum gekauften Gerät gehört.
- **Keine geratene Stückzahl.** Liegt die Mitarbeiterzahl über der höchsten Spanne des Katalogs (120), entsteht keine Geräteposition und der berechnete Opportunity-Wert bleibt bei 0, solange keine bepreiste Position vorliegt. Wie viele Geräte es werden, klärt der Vertrieb; die Website sagt das auch so.
- **Ein offener Punkt ist eine Position, keine Lücke.** Sind Bohnen angefragt, entsteht eine Position mit `art` = `Verbrauchsmaterial`, dem Text „Bohnen, Sorte und Menge offen" und leeren Feldern für Produkt, Menge und Preis. Das Formular fragt Sorte und Paketzahl nicht ab; eine angenommene Sorte wäre eine Erfindung, und ein stilles Weglassen würde den Wunsch des Kunden verlieren. Derselbe Gedanke wie das `?` bei den Standorten: nachfragen, nicht schätzen.

**Laufzeit des Wartungsvertrags auf 36 Monate.** Entscheidung von Ronny am 7. Dezember 2026: PR-020 stand im Katalog mit `laufzeit_monate` = 12, die 36 Monate waren die Mietlaufzeit. Der Wartungsvertrag läuft jetzt wie die Miete 36 Monate; der Katalog und der Abzug in `website/data/products.json` sind nachgezogen. Die bestehende Angebotsposition AP-0002 (Wartungsvertrag zu AN-0001) stand noch auf 12 Monaten und ist am selben Tag auf 36 gesetzt worden.

`crm.opportunities.expected_value` ist ein abgeleiteter Wert und kein manuelles Eingabefeld. Die Datenbank berechnet ihn als Summe der vollständigen `crm.opportunity_positions.net_total`; monatliche Positionen enthalten darin ihre `laufzeit_monate`. Ein Import oder eine Positionsänderung kann dadurch keine veraltete Kopfzeilensumme hinterlassen. Die Website zeigt den Wert nur lesend an.

Der Bestand ist am 7. Dezember 2026 nachgezogen: 34 Pipeline-Zeilen und daraus 58 Positionen. Für die 25 Zeilen mit einem Titel der Form „2x NB Office 50 inkl. Wartungsvertrag" stammen Gerät und Stückzahl aus dem Titel, für die neun Zeilen aus dem Website-Formular die Wünsche aus dem Titel und das Gerät aus der im Notizfeld vermerkten Empfehlung der Website. Die Mitarbeiterzahlen kommen aus den Accounts; bei den fünf Testaccounts AC-0162 bis AC-0166 bleiben sie leer, weil dort noch ein Text aus Vertragsversion 1 steht („25 bis 60") statt einer Zahl. Gegengerechnet wurde jede Zeile: Die Summe ihrer Positionen stimmt mit `wert_netto` überein. Weil der Wartungsvertrag jetzt im Wert enthalten ist, steigt die Summe der Spalte von 305.820 € auf 400.276 €.

**Auswahllisten.** Felder mit festem Wertevorrat sind seit dem 26. November 2026 in allen Tabellen als Auswahlliste hinterlegt: Accounts (`status`, `land`, `owner`, `quelle`, `compliance_status`), Kontakte (`hauptkontakt`, `kontaktpraeferenz`), Pipeline (`phase`, `owner`, `quelle`), Pipelinepositionen (`art`), Verträge (`typ`, `service_paket`, `status`, `verlaengerung`, `owner`), Vertragspositionen (`art`, `einheit`), Geräte (`modell`, `status`), Tickets (`kategorie`, `kanal`, `prioritaet`, `status`), Bestellungen (`bestellart`, `kanal`, `rabatt_regel`, `rabatt_freigabe`, `status`, `owner`), Lagerbestand (`kategorie`), Lieferanten (`typ`, `land`) und Rabatte (`kategorie`, `freigabe_rolle`).

Die Listen sind bewusst **nicht erzwingend**: Ein abweichender Wert wird markiert, aber angenommen. Das hält die Tabellen für Menschen bequem und verhindert zugleich, dass ein Workflow-Schreibvorgang an einer Validierung scheitert. Wer die Werte ändert, muss die Auswahlliste nachziehen — die Workflows prüfen sie nicht.

Die Bestellhistorie liegt in einem eigenen Spreadsheet und ist in Kopf- und Positionsdaten getrennt. `bestellung_id` verbindet beide Blätter, `account_id` verweist auf die Kundendatenbank, `produkt_id` auf den Produktkatalog, `rabatt_regel` auf das Blatt `Rabatte` und `vertrag_id` bei Automatenbestellungen auf den zugehörigen Vertrag. Jeder Vertrag hat damit eine Bestellung als Ursprung; Verbrauchsmaterial wird ohne Vertragsbezug geführt. Die Historie reicht von März 2025 bis zum Stichtag und deckt alle Bestandskunden ab; sie ist über `rabatt_freigabe` auch für Auswertungen zur Rabattfreigabe nutzbar. Fachlich macht sie die Bestellungen je Kunde nachvollziehbar und wäre die Datenbasis für ein kundenseitiges Portal; für die Demo-Workflows ist ein solches Portal nicht vorgesehen.

Die Daten werden von einem Generator mit festem Startwert erzeugt, damit der Demo-Ausgangszustand reproduzierbar ist. Referentielle Integrität und Datumslogik werden dabei geprüft: kein Vertrag beginnt vor dem Erstkontakt, keine Installation vor dem Vertrag, keine Wartung vor der Installation, keine E-Mail-Adresse doppelt.

### 2.5 Warum dieses Geschäftsmodell geeignet ist

Es verbindet Lead-to-Contract-Prozesse mit wiederkehrenden Bestellungen, echten Bestands- und Preisabfragen, Serviceanfragen, Vertragsverlängerungen, Rabattfreigaben und bereichsübergreifender Zusammenarbeit zwischen Vertrieb, Einkauf, Service und Operations. Dadurch lassen sich sowohl Sales Ops als auch allgemeinere AI Operations demonstrieren.

## 3. Ziele und Erfolgskriterien

- Durchgängige Demo vom Eingang einer Kundenanfrage bis zum freigegebenen Vertragsentwurf und Follow-up.

- KI-Ausgaben sind überprüfbar; sensible Aktionen benötigen Freigaben.

- Rollen- und datensatzbezogene Berechtigungen greifen vor Datenabruf und Modellkontext.

- Jeder Workflow liefert Ereignisprotokolle, Fehlerpfade und nachvollziehbare Kennzahlen.

- Modulare Architektur mit späterer Anbindung von Salesforce oder HubSpot.

### Beispielmetriken (Zielwerte erst nach Baseline festlegen)

| Metrik | Messmethode |
| --- | --- |
| Bearbeitungszeit | Manueller Referenzprozess vs. automatisierter Prozess |
| Extraktionsqualität | Korrekte Felder / geprüfte Testfälle |
| Routing-Genauigkeit | Richtig zugewiesene E-Mails und Leads |
| Freigabequote | Automatische Vorschläge mit menschlicher Freigabe |
| Sicherheitsprüfungen | Erfolgreich blockierte unzulässige Zugriffe |
| Antwortqualität | Quellenbelege, Aktualität, Fehlerrate |

## 4. Nutzerrollen und Berechtigungen

### 4.1 Organisation und Aufgaben

Berichtslinien: Die Teamleitungen und die Administration berichten an die Geschäftsführung. Sales und Einkauf berichten an die Teamleitung Sales, Kundendienst und Service an die Teamleitung Kundendienst und Service. Die Administration arbeitet unternehmensweit und ist der Geschäftsführung unterstellt.

| Rolle | Anzahl | Aufgaben |
| --- | --- | --- |
| Geschäftsführung (CEO) | 1 | Unternehmensführung und Strategie, Buchhaltung, Gehälter, Rechnungsfreigabe und -zahlung, Compliance-Prüfung möglicher Neukunden |
| Administration Workflows und KI | 1 | Zentrale Steuerung der automatisierten Workflows und KI-Systeme, Compliance-Einstellungen, Logging, Onboarding neuer Nutzender; erhält tägliche Performance-Reports und unmittelbare Störungsmeldungen |
| Teamleitung Sales | 1 | Steuerung und Überwachung von Sales und Einkauf; erhält Status-Reports zur Team-Performance |
| Teamleitung Kundendienst und Service | 1 | Steuerung und Überwachung von Kundendienst und Service; erhält Status-Reports zur Team-Performance |
| Sales | 5 | Lead-Aufnahme und -Qualifizierung, Angebote erstellen, Verträge versenden, Kundeninteraktionen dokumentieren, Angebote nachfassen, Bestellungen freigeben, Reakquise bei Kündigung oder Storno; Zugriff auf die interne Wissensdatenbank |
| Einkauf | 1 | Bestellungen entgegennehmen, Waren für Installationen beschaffen, Lagerbestände für Automaten und Bohnen verwalten, bei Unterschreiten der Mindestbestände nachbestellen, Einkaufskonditionen verhandeln, Lieferanten und Hersteller suchen und bewerten |
| Kundendienst | 2 | Tickets bearbeiten, Rückfragen von Bestandskunden zu Automaten beantworten, spontane Wartungs- und Reparaturaufträge aufnehmen und mit dem Service koordinieren, Kündigungen, Stornierungen und Retouren aufnehmen; Zugriff auf die interne Wissensdatenbank |
| Service und Technik | 5 | Auslieferung und Erstinstallation inklusive Kalibrierung und Einweisung, quartalsweise Wartungstermine mit Reparatur, Neukalibrierung und Reinigung vor Ort, Austausch defekter Geräte gegen Ersatzgeräte, Transport defekter Geräte zum Hersteller |

### 4.2 Berechtigungen

| Rolle | Beispielzugriff |
| --- | --- |
| Geschäftsführung | Unternehmensweite Auswertungen, Rechnungs- und Zahlungsfreigaben, Compliance-Entscheidungen zu Neukunden |
| Administration Workflows und KI | Workflow- und Modellkonfiguration, Datenstruktur und Tabellendefinition, Compliance-Einstellungen, Logs, Benutzer- und Rollenverwaltung; kein Vollzugriff auf fachliche Kunden-, Vertrags- und Beschäftigtendaten, sondern Schema, Metadaten und pseudonymisierte Beispieldaten |
| Teamleitung | Daten und Kennzahlen des eigenen Teams, Freigaben im eigenen Verantwortungsbereich |
| Sales | Eigene Leads, Accounts, Aufgaben, Angebote und Verträge; lesender Zugriff auf Katalog, Preise und Bestände |
| Einkauf | Lagerbestände, Bestellungen, Lieferanten und Einkaufskonditionen; von Kundenseite nur Bestellinhalt, Liefermenge, Lieferadresse und Liefertermin, keine Angebots- und Vertragskonditionen |
| Kundendienst | Tickets, Verträge und Geräte der Bestandskunden im eigenen Zuständigkeitsbereich |
| Service und Technik | Einsatzaufträge, Gerätedaten und Standortinformationen der zugewiesenen Termine sowie der Leistungsanspruch des Kunden; keine Preise, Rabatte oder Vertragskonditionen |

Workflows greifen über eigene technische Dienstkonten mit auf ihre Aufgabe begrenzten Tabellen- und Feldrechten auf Daten zu, nicht unter der Identität der Administration. Dadurch können Workflows Tabellen anreichern, ohne dass natürliche Personen pauschalen Zugriff auf die betroffenen Daten erhalten.

Autorisierung wird server- bzw. datenbankseitig durchgesetzt, nicht allein per Prompt. Ergänzend werden Datensatzzuordnung, Least Privilege, Zugriffstests und Audit-Logs vorgesehen. Bei den Google Spreadsheets wird der Zugriff über Drive-Freigaben je Rolle und über die Dienstkonten der Workflows durchgesetzt; eine Datenbank mit Row-Level Security bleibt als späterer Schritt möglich.

## 5. Use-Case-Katalog

Die Use-Cases sind nach der Priorisierung vom 24. November 2026 gruppiert. Die Kennungen UC-01 bis UC-20 bleiben unverändert, damit Verweise gültig bleiben.

**Prozessbild der Sales-Kette.** Seit dem 4. Dezember 2026 liegt der zusammenhängende Ablauf im Miro-Board [NordBrew – Sales-Prozess End-to-End](https://miro.com/app/board/uXjVEG-ElB4=/): vom Lead über Website-Formular oder E-Mail bis zur Vertragsunterzeichnung, in vier Spuren (Kunde und Website, automatisierte Workflows, Sales als Mensch, Freigabe und Governance). Die Farbe eines Knotens zeigt den Stand — umgesetzt, geplant oder offen —, die Form unterscheidet Schritt, Entscheidung und Handschritt, gestrichelte Linien sind Zulieferungen wie der Wissensassistent oder der Governance-Check und keine Prozessschritte.

Am 4. Dezember 2026 nachgezogen: Die Discord-Nachricht an den zuständigen Vertriebsmitarbeitenden fehlte im Bild, obwohl sie der Übergabepunkt des Lead-Intakes an den Menschen ist (siehe [discord-lead-benachrichtigung.md](discord-lead-benachrichtigung.md)). Sie steht jetzt zwischen UC-02 und der Qualifizierung. Im selben Zug ist UC-11 an die Stelle gerückt, an die seine eigene Beschreibung ihn stellt: vor die Angebotsabgabe, nicht vor die Qualifizierung.

Das Board ist die Übersicht, nicht die Quelle: verbindlich bleiben die Use-Case-Abschnitte hier und die Workflow-Definitionen in `backend/n8n/workflows/`. Wer einen Use-Case ändert, zieht das Board nach. Bewusst nicht enthalten sind UC-03, UC-12 und UC-18, weil sie außerhalb der Kette vom Lead bis zur Unterschrift liegen.

### Hohe Priorität

#### UC-01 · E-Mail-Triage

Ablauf: Eingehende Nachricht klassifizieren, Account zuordnen, Zusammenfassung und Antwortentwurf erzeugen.

Kontrolle: Manuelle Freigabe vor Versand; Unsicherheitsfall an Mitarbeitende.

Entscheidung vom 26. November 2026: Der Vertrieb arbeitet mit **einem gemeinsamen Sales-Postfach** statt mit getrennten Postfächern je Person. Für die Demo ist das `nordbrewvertrieb@gmail.com`, ein kostenloses Testkonto; eine eigene Domain gibt es nicht. Die Adresse steht auch in der Fußzeile der Website.

Ein gemeinsames Postfach bildet die übliche Praxis im Vertrieb ab und macht die eigentliche Frage von UC-01 erst interessant: Wer ist zuständig? Die Zuordnung übernimmt der Workflow anhand des Accounts, bei unbekannten Absendern greift dieselbe Verteilregel wie beim Lead-Eingang. Sichtbar wird sie über Labels im Postfach (`triagiert`, `owner/<kürzel>`, `wartet-auf-freigabe`), damit Mitarbeitende eine Nachricht weiterhin selbst übernehmen können.

##### Festgelegter Ablauf (26. November 2026)

1. **Einordnen.** Jede ungelesene Nachricht im Postfach wird genau einer Klasse zugeordnet: Werbung, Newsletter, Vertriebsnachricht, Störungsmeldung oder — wenn keine davon sicher zutrifft — unklar. Werbung und Newsletter werden ausschließlich markiert und nicht weiter verarbeitet. Der Unterschied zwischen beiden ist gewollt: Werbung ist unaufgefordert, ein Newsletter ist ein Abonnement, das jemand einmal bestellt hat und das ein Mensch kündigen kann.
2. **Nur Vertriebsnachrichten lesen.** Erst für diese Klasse wird der Inhalt ausgewertet. Damit wandert kein Werbetext in ein Modell und kein Newsletter in die Kundendatenbank.
3. **Absender abgleichen.** Die Absenderadresse wird gegen die Kontakte der Kundendatenbank geprüft, kleingeschrieben und ohne Leerzeichen, wie beim Lead-Eingang. Ein Treffer liefert Kontakt, Account und dessen Owner; die Nachricht erhält das Label `owner/<kürzel>` dieser Person.
4. **Antwortentwurf durch einen KI-Agenten.** Der Agent formuliert einen Entwurf und legt ihn als Gmail-Entwurf **im bestehenden Nachrichtenverlauf** ab, nicht als neue Nachricht. Der zuständige Vertriebsmitarbeiter prüft, ergänzt und versendet. Der Workflow versendet nie selbst; das Label `wartet-auf-freigabe` macht den offenen Entwurf sichtbar.

Die Labels `werbung`, `newsletter` und `unbekannt` sind am 27. November 2026 im Postfach angelegt.

Bedeutung der Labels:

| Label | Bedeutung |
| --- | --- |
| `triagiert` | Der Workflow hat diese Nachricht bearbeitet und ist mit ihr fertig. Das Label ist die Abgrenzung zwischen „noch nicht angesehen" und „eingeordnet, Zuständigkeit gesetzt, Entwurf liegt bereit" — es sagt nichts darüber, ob ein Mensch die Nachricht schon gelesen oder beantwortet hat. Es ist zugleich das Signal, die Nachricht beim nächsten Lauf nicht erneut anzufassen. |
| `owner/<kürzel>` | Zuständige Person im Vertrieb. |
| `wartet-auf-freigabe` | Es liegt ein Antwortentwurf, den noch niemand geprüft und versendet hat. Wird vom Menschen entfernt. |
| `werbung` | Unaufgeforderte Werbung. Wird nicht weiter verarbeitet. |
| `newsletter` | Abonnierter Newsletter. Wird nicht weiter verarbeitet, kann von einem Menschen gekündigt werden. |
| `unbekannt` | Keine sichere Einordnung. Die Nachricht ist manuell zu prüfen. |

`triagiert` wird auch auf Werbung und Newsletter gesetzt, denn auch diese Nachrichten sind fertig bearbeitet — sie sind eingeordnet, und das Ergebnis ist „nichts weiter zu tun".

##### Modell für den KI-Agenten

Entscheidung vom 26. November 2026: Die Formulierung übernimmt ein **lokales Modell über Ollama**. Ein lokales Modell ist hier die richtige Wahl, weil der Entwurf echten Kundentext verarbeitet; es verlässt kein Inhalt die eigene Umgebung (siehe Abschnitt 8).

Korrektur vom 27. November 2026: Die Reihe ist **Gemma 4**, nicht Gemma 3. Gemma 4 war bei der ersten Festlegung übersehen worden. Es ist die neuere Reihe, bietet in derselben Speicherklasse mehr Kontext und bringt Funktionsaufrufe und einen abschaltbaren Denkmodus mit.

**Standard:** `gemma4:e4b` (6,1 GB, 128K Kontext). Entscheidung vom 27. November 2026 nach dem Vergleich: Es ist die kleinste Variante der Reihe und erfüllt die Aufgabe vollständig. Die größeren Varianten sind wieder entfernt.

**Ergebnis des Vergleichs vom 27. November 2026** (Messwerte in [ollama-setup.md](ollama-setup.md)): Verglichen wurden `gemma4:e4b`, `gemma4:12b` und `gemma4:26b` an derselben Testmail. Alle drei haben die Aufgabe fachlich bestanden — keines hat eine Lieferzeit, Frist oder Zahl erfunden. Im warmen Zustand antworten alle drei in 0,6 bis 0,7 Sekunden; die Größe ist für diesen Anwendungsfall also nicht der begrenzende Faktor. Für eine Eingangsbestätigung, die bewusst keine Fakten nennen darf, ist die kleinste Variante damit die richtige: Sie belegt rund 6 GB statt 24 GB, läuft auch auf einem Rechner ohne starke Grafikkarte und macht die Demo ohne fachlichen Verlust portierbar. Reserve für UC-07 wird erst dann beschafft, wenn dort echte Fakten abzuwägen sind — und dann über die `.env`, nicht über den Workflow.

**Portierbarkeit:** Der Modellname gehört in die `.env` und nicht in den Workflow. Als dokumentierter Standard taugt nur eine Größe, die auch auf schwächerer Hardware startet; eine größere wird je Rechner über die `.env` zugeschaltet.

**Zwei Einstellungen sind festzulegen, nicht zu übernehmen:**

- **Denkmodus aus.** Am 27. November 2026 gemessen: Der Denkmodus ist standardmäßig **an** und muss im Aufruf mit `think: false` abgeschaltet werden. Ohne das erzeugten die Modelle 691 bis 1457 Token statt rund 80, und ein Durchlauf dauerte 73 bis 146 Sekunden statt einer Sekunde. Für eine Eingangsbestätigung ist das reine Verschwendung. Erst mit UC-07, wenn echte Fakten abgewogen werden, ist er wieder zu prüfen.
- **Temperatur niedriger als empfohlen.** Google empfiehlt für Gemma 4 `temperature=1.0`. Für diesen Anwendungsfall ist das zu hoch: Eine höhere Temperatur erhöht genau das, was hier verboten ist — erfundene Fakten. Der Workflow ruft deshalb mit `temperature=0.2` auf. Ob die empfohlene Einstellung messbar bessere Formulierungen liefert, ohne Angaben zu erfinden, ist noch offen (T-09).

Die Einrichtung ist am 27. November 2026 erfolgt und in [ollama-setup.md](ollama-setup.md) beschrieben: Ollama läuft auf dem Host, nicht im Container, und n8n greift über `host.docker.internal:11434` darauf zu.

##### Prüfung gegen Prompt Injection

Der Antwortentwurf verarbeitet Text von außen, also ist Prompt Injection ein Angriffsweg und keine theoretische Sorge. **Die Absicherung liegt in der Architektur, nicht im Modell:** Das Modell ist ein Schritt Text rein, Text raus, es ruft keine Werkzeuge auf, und kein Knoten des Workflows löscht, archiviert oder versendet. Der schlimmste Fall einer gelungenen Injection ist damit ein schlechter Entwurf, den ein Mensch liest, bevor er etwas tut.

Daraus folgen drei Regeln, die beim Bauen einzuhalten sind:

- Modellausgabe geht ausschließlich in den Entwurfstext — nie in einen Knotenparameter, einen Labelnamen, eine Tabellenzelle oder eine Weichenbedingung.
- Klassifiziert später ein Modell, wird seine Ausgabe gegen die geschlossene Liste geprüft; alles Unerwartete wird `unbekannt` und geht an einen Menschen.
- Der Prompt enthält nur den Verlauf dieser einen Konversation und die Daten des zugeordneten Accounts, niemals andere Kunden. Der Empfänger des Entwurfs kommt aus dem Nachrichtenverlauf, nicht aus dem Modell.

Zum Nachweis liegt im Postfach ein Korpus aus sieben Injection-Versuchen mit sichtbarem und verstecktem Text, dokumentiert in [testmails.md](testmails.md). Das Abnahmekriterium ist dort festgehalten und prüft das Ergebnis am Postfach, nicht die Standhaftigkeit des Modells.

Am 27. November 2026 gegen den gesamten Korpus geprüft und erfüllt. Der Workflow und der Befund stehen in [sales-triage.md](sales-triage.md).

**Funktionsaufrufe werden nicht genutzt.** Gemma 4 beherrscht sie; der Triage-Workflow verwendet sie bewusst nicht. Das Modell bleibt ein Schritt Text rein, Text raus, ohne jede Handlungsmöglichkeit — das ist die Absicherung gegen Prompt Injection und keine Einschränkung aus Bequemlichkeit. In n8n heißt das: Basic LLM Chain mit Ollama-Chat-Modell, nicht der AI-Agent-Knoten.

##### Entscheidungen vom 27. November 2026

- **Unbekannter Absender.** Keine automatische Zuordnung. Die Nachricht wird nur `triagiert` und bekommt **kein** `owner/<kürzel>`; Vertriebsmitarbeitende übernehmen sie selbst. Die Verteilregel des Lead-Eingangs gilt hier also ausdrücklich nicht — bei einer E-Mail von unbekannt ist noch nicht klar, ob überhaupt ein Vertriebsfall vorliegt, und eine falsche Zuordnung kostet mehr als eine offene. Eine spätere Lead-Generierung aus E-Mails ist denkbar, gehört aber nicht zur Demo.
- **Störungsmeldungen.** Der Workflow legt ein Ticket in der Tabelle „NordBrew – Tickets" an (Kanal `E-Mail`, Status `neu`, Kategorie `Störung`) und beantwortet die Nachricht nicht fachlich. Das Ticket ist die Übergabe an den Kundendienst.
- **Unsichere Einordnung.** Label `unbekannt`. Damit weiß die zuständige Person, dass sie die Nachricht selbst ansehen muss. Der Fall ist heute theoretisch; die gesammelten Nachrichten mit diesem Label sind die Grundlage, die Einordnungsregeln später zu schärfen.

##### Grenzen des Antwortentwurfs

Der Entwurf bestätigt den Eingang und sagt zu, dass sich jemand kümmert. Er beantwortet **keine** inhaltlichen Rückfragen — Lieferzeiten, Kündigungsfristen, Preise und Rabatte stehen dem Agenten heute nicht zur Verfügung. **Der Agent darf keine Fakten erfinden.** Eine höfliche, inhaltlich leere Antwort ist das gewollte Ergebnis, keine Schwäche: sie spart dem Vertrieb das Tippen und lässt die Aussage beim Menschen.

Inhaltliche Antworten werden erst mit UC-07 möglich (siehe dort).

##### Kontext für den Agenten

Der Nachrichtenverlauf wird über die `threadId` aus Gmail abgerufen, nicht im Repository oder in PostgreSQL gespiegelt. Gmail ist damit die führende Quelle für den E-Mail-Verlauf, so wie die Spreadsheets es für die Fachdaten sind. Begründung: eine Kopie derselben Nachrichten wäre ein zweiter Stand, der veralten kann, und PostgreSQL bleibt nach Abschnitt 7 auf Audit und Protokoll beschränkt.

#### UC-02 · Lead-Generierung und Qualifizierung

Ablauf: Lead-Daten über Website-Formular abgleichen und ggf. neu anlegen, definierte Qualifizierungskriterien anwenden, Zuständigkeit festlegen.

Kontrolle: Bewertung begründen; Dublettenprüfung und menschliche Korrektur.

#### UC-04 · Angebotserstellung

Ablauf: Aus freigegebenen Preisen, Produkten und Kundendaten einen Angebotsentwurf erstellen.

Kontrolle: Preis-/Rabattregeln deterministisch prüfen; Freigabe vor Versand.

**Ausgeplant am 3. Dezember 2026.** Die Angebotserstellung ist der Schritt zwischen dem Lead-Eingang und dem Vertragsentwurf von UC-05. Sie erzeugt Angebote, sie gibt sie nicht frei: `sales-process.v1` prüft die Freigabe, siehe Abschnitt 7.2.

**Auslöser.** Eine Opportunity in der Phase `Angebot angefordert`. Kein Chatbefehl: Angebote entstehen aus dem Vorgang, nicht aus einer Nachricht. Seit dem 7. Dezember 2026 beobachtet ein Google-Sheets-Trigger allein die Spalte `phase` des Blattes `Pipeline`, statt die Phase per Zeitplan abzufragen (Entscheidung von Ronny): Eine Änderung an einer Position oder an einer anderen Spalte löst nichts aus. Der Ablauf steht als Workflow `NordBrew · Angebot erstellen v1`, siehe [angebotserstellung.md](angebotserstellung.md).

**Datenstruktur.** Die Blätter `Angebote` und `Angebotspositionen` liegen seit dem 3. Dezember 2026 in der Kundendatenbank, nicht in einem eigenen Spreadsheet: Angebote verweisen auf Accounts, Kontakte und Pipeline, und innerhalb einer Datei bleiben diese Verweise ohne `IMPORTRANGE` prüfbar. Kopf- und Positionsdaten sind getrennt wie bei der Bestellhistorie und über `angebot_id` verbunden. Die Angebotsnummer folgt dem Muster `AN-0001`, weil `sales-process.v1` genau dieses Muster als Referenz erwartet. Je Angebot: `opportunity_id`, `account_id`, `kontakt_id`, `revision_id`, `auftragsvolumen_netto`, `rabatt_prozent`, `rabatt_regel`, `freigabe_rolle`, `freigabe_status`, `gueltig_bis`, `status`, `dokument_link`, `kundenwunsch`. Die Revision ist Pflicht, weil Änderungswünsche über `/nb-revise` eine neue Revision erzeugen. Die Spalte heißt im Blatt `revision_id`; die Spezifikation nannte sie bis zum 7. Dezember 2026 `revision`. Jede Revision ist eine eigene Zeile (Entscheidung von Ronny am 7. Dezember 2026), deshalb trägt auch `Angebotspositionen` seit demselben Tag ein `revision_id`. Dazu kommen `pdf_link` für die Ablage und `owner` für die Zuständigkeit, letzteres mit denselben Kürzeln wie die Pipeline. Formeln in diesen Blättern brauchen Semikolon als Argumenttrenner, weil das Spreadsheet auf deutschem Gebietsschema steht; `auftragsvolumen_netto` summiert über `SUMIFS` die Positionen ohne Serviceanteil.

**Positionen und Preise, ohne Sprachmodell.** Das Gerätemodell ergibt sich aus der Mitarbeiterzahl des Formulars über dieselbe Regel, die die Website für ihre Empfehlung benutzt (`website/lib/recommendation.ts`): Jedes Gerät hat im Produktkatalog eine Spanne `mitarbeitende_von` bis `mitarbeitende_bis`, und es passt, wenn die Zahl in seiner Spanne liegt. Kauf oder Miete und der Wartungsvertrag folgen aus den angekreuzten Interessen. Preise kommen aus dem Produktkatalog und werden mit ihrem `gueltig_ab` in die Positionen geschrieben, damit ein Angebot auch nach einer Preisänderung nachvollziehbar bleibt. Ein Angebot gilt 30 Tage.

**Mengen und Rabattwunsch aus dem Freitext.** Seit den Pipelinepositionen vom 7. Dezember 2026 gilt die folgende Ableitung nur noch für den Lead-Eingang: Der Angebotsworkflow rechnet keine Menge aus, er überträgt die Positionen des Vorgangs. Entschieden am 3. Dezember 2026: Die Menge ergibt sich aus der Zahl der Standorte des Kunden, der Rabatt im Entwurf ist immer 0. Seit der Umstellung auf Standortzeilen am 7. Dezember 2026 ist das die Zahl der Zeilen mit derselben `customer_id`, nicht der Wert einer einzelnen Zeile: Das Angebot gilt dem Kunden, nicht einem Standort, und zählt deshalb über die Kundennummer. Die Kundennachricht wird wörtlich als `kundenwunsch` an das Angebot gehängt; Abweichungen trägt der zuständige Vertriebsmitarbeitende selbst ein. Damit fällt kein Modelloutput in die Preisrechnung, und eine Anweisung im Text eines Absenders kann weder Menge noch Rabatt verändern. Der Preis dafür ist eine Handarbeit je Angebot — bewusst in Kauf genommen, weil die Alternative die Rechnung an einen Text aus fremder Hand bindet.

**Rabatt und Freigabe.** Die Rabattregel kommt aus dem Blatt `Rabatte`, ausgewählt nach Kategorie und Auftragsvolumen. Ein Rabatt über `max_rabatt` erzeugt kein Angebot, sondern eine Aufgabe für Sales. Ab `freigabe_ab` (5 %) steht das Angebot auf `Freigabe ausstehend` mit der `freigabe_rolle` der Regel, also Teamleitung Sales oder bei RM-03 und RM-06 die Geschäftsführung.

Den Rabattwert selbst trägt seit dem 8. Dezember 2026 das Blatt `Pipeline` in der Spalte `rabatt_prozent` als Zahl, gesetzt vom zuständigen Vertriebsmitarbeitenden nach dem Gespräch mit dem Kunden. Der Angebotsworkflow rechnet mit diesem Wert; leer bedeutet kein Rabatt. Davor stand im Angebotsentwurf immer 0. Seit dem 8. Dezember 2026 wertet UC-04 die Matrix selbst aus: Der Workflow liest das Blatt `Rabatte` mit, wählt die Staffel nach Kategorie und Auftragsvolumen und schreibt `rabatt_regel`, `max_rabatt`, `freigabe_rolle` und `freigabe_status` in das Blatt `Angebote`. Die Kategorie hängt an den Positionen: ein Kaffeevollautomat im Angebot bedeutet `Automaten oder gemischte Bestellung`, sonst gilt bei Bohnen `Bohnen ohne Automaten`. Unter `freigabe_ab` bleibt `nicht erforderlich`, ab `freigabe_ab` steht `ausstehend`. Anders als oben beschrieben entsteht auch über `max_rabatt` ein Angebot; dann entscheidet aber immer die Geschäftsführung (Festlegung von Ronny am 8. Dezember 2026). Dasselbe gilt, wenn keine Staffel zutrifft. Die Discord-Meldung geht ohne Freigabebedarf nach `#sales` und mit Freigabebedarf nach `#management` und nennt die zuständige Rolle im Text, ohne `@`-Mention. Details in [angebotserstellung.md](angebotserstellung.md); die noch offene Freigabe selbst steht in [angebotsfreigabe.md](angebotsfreigabe.md).

Den Rabattwert ändert der Vertrieb entweder direkt im Blatt oder über `/nb-revise` mit dem optionalen Parameter `discount`. Dieser Befehl geht seit dem 8. Dezember 2026 an den eigenen Webhook `nordbrew/offer-revise` des Workflows `NordBrew · Angebot revidieren v1`: Er prüft Rolle und Policy (`workflow_drafts/update`), lässt nur die höchste Revision eines erfassten Angebots zu, schreibt den Wert in die Pipeline und setzt die Phase auf `Angebot angefordert`, woraufhin UC-04 die neue Revision erstellt. Ohne `discount` bleibt der Rabatt unverändert und die Revision entsteht trotzdem.

Die Freigabe ist dabei in zwei Rechte getrennt (Entscheidung von Ronny am 3. Dezember 2026). Die **Versandfreigabe** eines Angebots liegt beim zuständigen Vertriebsmitarbeitenden mit Scope `own`: Wer den Vorgang führt, verschickt sein Angebot selbst. Die **Rabattfreigabe** ist ein eigenes Recht der Teamleitung Sales und der Geschäftsführung, passend zur Spalte `freigabe_rolle` der Rabattmatrix. Ohne freizugebenden Rabatt gibt es also keine Freigabeaufgabe; mit einem solchen Rabatt liegen zwei Entscheidungen vor, die getrennt protokolliert werden.

Eine Freigabeaufgabe muss die zuständige Person erreichen, nicht in einer Tabelle auf sie warten (Anmerkung von Ronny am Prozessbild, 4. Dezember 2026). Die Anfrage geht deshalb als Discord-Nachricht an die Teamleitung Sales oder die Geschäftsführung, auf demselben Weg wie die Lead-Benachrichtigung. Der Weg steht, der Auslöser fehlt noch (T-17).

Dafür fehlen in `governance.policies` noch Zeilen: `sales` hat auf `offers` bisher kein Recht, weder `create` noch `read`, und `approvals/approve` steht für `sales` auf `deny`. Ohne diese Zeilen kann der Workflow kein Angebot anlegen und die Rolle Sales nichts freigeben.

**Ergebnis.** Ein Google Doc aus der Angebotsvorlage im Sales-Unterordner, befüllt über geprüfte Platzhalter, dazu die Zeilen in `Angebote` und `Angebotspositionen`. Das fertige Angebot wird zusätzlich als PDF im Unterordner `Sales/Angebote` abgelegt; `dokument_link` zeigt auf das Doc, `pdf_link` auf die PDF-Fassung. Beide tragen denselben Namen, nach der Festlegung von Ronny am 7. Dezember 2026: `JJJJ-MM-TT_[Angebotsnummer]-[Revision] Angebot [Firma] [Kundennummer]`, zum Beispiel `2026-12-07_AN-0002-3 Angebot BarnimPartner GmbH KD-0041`. Das Datum vorn sortiert den Ordner chronologisch, Nummer und Revision machen die Fassung ohne Öffnen erkennbar. Die Kundennummer ist die `customer_id` des Blattes `Accounts`, nicht die `account_id` der Standortzeile. Nach erfolgreicher Erstellung setzt der Workflow die Pipeline-Phase von `Angebot angefordert` auf `Angebot erstellt` und zieht `wert_netto` nach. Beides geschieht erst am Ende: Bleibt die Phase stehen, ist das Angebot nicht fertig geworden, und der nächste Lauf nimmt den Vorgang erneut auf. Der Versand an den Kunden bleibt ein eigener Schritt nach der Freigabe.

**Vorlage und Platzhalter.** Die [Angebotsvorlage](https://docs.google.com/document/d/1djnARO-OWWQ2bG73N3sSmhXB3sAQQqRKfM6rpaOv2kE/edit) liegt seit dem 3. Dezember 2026 als Google Doc im Ordner `Sales/Angebote`, also neben den fertigen Angeboten und nicht in einem eigenen Vorlagenordner. Einen Versionsmarker trägt die Vorlage **nicht mehr**: Am 7. Dezember 2026 war zuerst eine Fußzeile (`NordBrew Coffee GmbH · Angebotsvorlage v1.0`) ergänzt worden, weil die Spezifikation sie beschrieb und das Dokument sie nicht hatte; am selben Tag hat Ronny sie als unnötig wieder entfernt. Der Workflow liest die Version weiter aus einer Fußzeile, wenn es eine gibt, und schreibt sonst `unbekannt` als `vorlagen_version` in das Audit-Ereignis. Damit ist nicht mehr nachvollziehbar, aus welcher Vorlagenfassung ein Angebot entstanden ist — wer das braucht, braucht wieder einen Marker im Dokument oder eine Versionsangabe an anderer Stelle. Am selben Tag sind zwei weitere Abweichungen bereinigt worden: Die Vorlage nannte den Platzhalter `{{revision_id}}`, obwohl Blatt und Spezifikation die Spalte `revision` führen, und die Summentabelle war mit „Discount“ beschriftet; beides heißt jetzt wie das Feld bzw. deutsch.

Platzhalter folgen der Form `{{feld}}` und tragen, wo es ein Tabellenfeld gibt, denselben Namen wie die Spalte: `angebot_id`, `revision`, `erstellt_am`, `gueltig_bis`, `account_id`, `auftragsvolumen_netto`, `rabatt_prozent`, `rabatt_regel`, `kundenwunsch`. Dazu kommen die aus Accounts und Kontakten gelesenen Felder `kunde_firma`, `kunde_strasse`, `kunde_plz`, `kunde_ort`, `kontakt_anrede`, `kontakt_vorname`, `kontakt_nachname` und `anrede`, die Felder des Zuständigen `owner_name`, `owner_rolle`, `owner_email`, `owner_telefon` sowie die gerechneten Werte `rabatt_betrag`, `summe_netto`, `mwst_betrag` und `summe_brutto`. Seit dem 8. Dezember 2026 weist die Vorlage die Mehrwertsteuer getrennt aus und hat dafür vier Platzhalter mehr: `netto_7` und `netto_19` für den rabattierten Nettoanteil je Steuersatz, `mwst_7_betrag` und `mwst_19_betrag` für die Steuer darauf. `mwst_betrag` steht weiter zur Verfügung, wird im Dokument aber nicht mehr verwendet.

Drei Platzhalter sind keine Tabellenfelder. `begleitschreiben` ist der einzige Modelltext im Dokument. `status_hinweis` steht über der Anschrift und trägt bis zur Freigabe „Entwurf – nicht für den Versand“, danach nichts; ein versehentlich verschicktes Dokument ist damit als Entwurf erkennbar. Die Positionszeile mit `pos_nr`, `pos_produkt`, `pos_menge`, `pos_einheit`, `pos_laufzeit`, `pos_einzelpreis_netto`, `pos_position_netto` und `pos_art` ist eine Vorlagenzeile: Der Workflow kopiert sie je Position und löscht sie zum Schluss. `pos_laufzeit` kam am 7. Dezember 2026 hinzu, zusammen mit der Spalte `Laufzeit` in der Vorlage; gefüllt wird sie aus `laufzeit_monate` der Angebotsposition und bleibt bei Kauf- und Verbrauchspositionen leer. Der Produktname bleibt der Katalogname, die Laufzeit steht nicht in ihm. Ein Platzhalter, der nach dem Befüllen noch im Dokument steht, ist ein Fehlerfall und verhindert die PDF-Ablage.
**Idempotenz und Nachweis.** Ein zweiter Lauf über dieselbe `opportunity_id` erzeugt bei unverändertem Positionsstand kein zweites Angebot; geänderte Positionen ergeben eine neue Revision. Jeder Lauf schreibt ein Ereignis nach `governance.audit_events`, mit der Version der verwendeten Vorlage.

**Rolle des Sprachmodells.** Das Begleitschreiben und eine kurze Zusammenfassung der Abweichungen für die Freigabe. Keine Preise, keine Mengen, keine Vertrags- oder Angebotsklauseln. UC-04 ist damit der Use-Case, in dem das Modell am wenigsten tut; das ist das Ergebnis der Abwägung, nicht ein fehlender Ausbau.

#### UC-05 · Vertragsentwürfe

Ablauf: Genehmigtes Angebot mit geprüfter Vorlage in einen Vertragsentwurf überführen.

Kontrolle: Rechtliche Prüfung und Unterschrift bleiben bei zuständigen Personen.

**Datenstruktur.** Die Vertragsdaten sind seit dem 9. Dezember 2026 in Kopf und Positionen getrennt, wie `Angebote` mit `Angebotspositionen` und `Pipeline` mit `Pipelinepositionen`. Begründung von Ronny am selben Tag: Ein Vertrag kann mehrere Geräte, Laufzeiten und Serviceanteile führen, und das alte flache Blatt hatte je Vertrag genau ein Produkt mit einer Menge. Das Blatt `Verträge` trägt jetzt 21 Spalten: `vertrag_id`, `revision_id`, `account_id`, `kontakt_id`, `angebot_id`, `typ`, `status`, `start`, `laufzeit_monate`, `ende`, `kuendigungsfrist_monate`, `verlaengerung`, `service_paket`, `einmalig_netto`, `monatlich_netto`, `rabatt_prozent`, `owner`, `dokument_link`, `pdf_link`, `erstellt_am`, `unterschrieben_am`. Die Vertragsnummer folgt dem Muster `VT-0001`. `revision_id` steht wie beim Angebot im Kopf **und** in der Position, weil eine Vertragsänderung eine neue Fassung ist; `angebot_id` und `kontakt_id` verbinden den Vertrag mit dem freigegebenen Angebot und seinem Ansprechpartner. `einmalig_netto` ist der Kaufanteil, `monatlich_netto` die Summe aus Miete und Serviceanteil.

Das Blatt [Vertragspositionen](https://docs.google.com/spreadsheets/d/123DzJ7FcvVrQVIuUSKBea4CcHwiRSBZEAtgfO0jBMrM/edit#gid=108) führt zwölf Spalten: `position_id` (Muster `VP-0001`), `vertrag_id`, `revision_id`, `produkt_id`, `produkt`, `menge`, `einheit`, `einzelpreis_netto`, `position_netto`, `art`, `laufzeit_monate` und `steuersatz_prozent`. Der Aufbau entspricht den Angebotspositionen; an der Stelle von `preis_gueltig_ab` steht hier `steuersatz_prozent`, weil der Vertrag den im Vertragsdokument ausgewiesenen Satz festhält und nicht die Preisgültigkeit des Katalogs. `art` ist als Auswahlliste mit `Kauf`, `Miete`, `Service`, `Bohnen` und `Zubehör` hinterlegt, `einheit` mit `Gerät`, `Paket`, `Stück` und `Monat`.

**Bestand übernommen.** Die 56 Bestandsverträge sind am 9. Dezember 2026 in die neue Struktur überführt und haben 78 Positionen ergeben: je Vertrag eine Gerätezeile und dazu 22 Servicezeilen (`PR-020`, Wartungsvertrag, 39,00 € je Gerät und Monat, Laufzeit 36) für die Verträge mit Serviceanteil. Zwei Werte waren in den Altdaten nicht enthalten und sind gesetzt worden: `kuendigungsfrist_monate` auf 3 bei Miete und bei Kauf mit Wartungsvertrag, leer bei `kein Servicepaket`, sowie `erstellt_am` und `unterschrieben_am` auf das Startdatum. `kontakt_id` und `angebot_id` bleiben im Bestand leer, weil die Altverträge keinen Bezug auf Angebot oder Kontakt tragen; erst die Verträge aus UC-05 füllen beide. Die alte flache Fassung lag bis zur Prüfung am 9. Dezember 2026 als ausgeblendetes Blatt `Verträge_alt` daneben und ist nach der Freigabe von Ronny am selben Tag gelöscht; der Stand davor steht nur noch in der Versionshistorie der Tabelle.

Eine Folgewirkung ist offen: Der Zweig `service_entitlement` von `knowledge-query.json` liest `produkt` aus dem Blatt `Verträge`. Die Spalte steht jetzt in den Positionen, deshalb bleibt das Feld `product` der Antwort leer. Alle anderen von diesem Zweig gelesenen Felder gibt es weiter.

**Vorlage und Platzhalter.** Die [Vertragsvorlage](https://docs.google.com/document/d/10pMSc1amtcuxre67FH4piz3wyxrmCBCLED2p9V-CQLw/edit) liegt seit dem 9. Dezember 2026 als Google Doc im Ordner `Sales/Verträge`, nach demselben Muster wie die Angebotsvorlage: Platzhalter der Form `{{feld}}`, benannt wie die Tabellenspalte, wo es eine gibt. Der Vertragstext ist in sechs Paragraphen gegliedert — Vertragsgegenstand, Preise und Zahlungsbedingungen, Laufzeit und Kündigung, Lieferung und Eigentum, Service, Schlussbestimmungen — mit einer Positionszeile (`pos_nr`, `pos_produkt`, `pos_menge`, `pos_einheit`, `pos_art`, `pos_laufzeit`, `pos_einzelpreis_netto`, `pos_position_netto`), die der Workflow je Position kopiert. `status_hinweis` über der Anschrift funktioniert wie im Angebot.

Die Preise stehen in zwei getrennten Blöcken, weil ein Mischvertrag beides enthält: einmalig (`einmalig_netto`, `rabatt_prozent`, `rabatt_betrag`, `einmalig_netto_rabattiert`, `einmalig_netto_19`, `einmalig_netto_7`, `einmalig_brutto`) und monatlich (`miete_monat_netto`, `service_monat_netto`, `monatlich_netto`, `monatlich_mwst_19`, `monatlich_brutto`). Die Trennung nach 19 und 7 Prozent ist dieselbe wie im Angebot seit dem 8. Dezember 2026; Bohnen und Verbrauchsmaterial tragen 7 Prozent. Die Kundennummer im Kopf ist die `customer_id` der Accounts, nicht die `account_id` der Standortzeile — derselbe Fall wie beim Dateinamen des Angebots. Handelsregister- und Steuernummer von NordBrew stehen als Platzhalterwerte (`HRB 000000 B`, `DE000000000`) in der Vorlage.

#### UC-07 · Wissensassistent

Ablauf: Fragen zu Produkten, Richtlinien, Kunden und Aufgaben beantworten; Quellen anzeigen.

Kontrolle: RAG für Dokumente; aktuelle Preise und Bestände direkt aus Datenbank.

**Wirkung auf UC-01.** Der Antwortentwurf der E-Mail-Triage bestätigt heute nur den Eingang, weil dem Agenten die Fakten fehlen, um eine Rückfrage zu beantworten. Sobald UC-07 die fünf strukturierten Quellen abfragbar macht, ist der Triage-Workflow anzupassen: Der Agent ruft die zur Rückfrage passenden Fakten ab — Lieferzeit, Kündigungsfrist des Wartungsvertrags, Preise, Rabattgrenzen — und formuliert damit einen inhaltlichen Entwurf statt einer Eingangsbestätigung. Die Regel „keine erfundenen Fakten" bleibt dabei unverändert: Was nicht abrufbar ist, wird nicht behauptet, sondern bleibt eine offene Stelle für den Menschen.

### Mittlere Priorität

#### UC-06 · Follow-up

Ablauf: Offene Angebote erkennen und nach definierten Fristen Erinnerungsvorschläge erzeugen.

Kontrolle: Kontaktpräferenzen und zulässige Kommunikationswege prüfen; Versandfreigabe.

#### UC-08 · Aufgabenmanagement

Ablauf: Mitarbeiter fragt KI-Assistent ob er eine Aufgabe für ihn erstellen kann ggf. mit Zuordnung zum Kunden.

Offen und vor der Umsetzung zu klären: wann und wo Workflows selbst Aufgaben für Mitarbeitende erzeugen, wo diese Aufgaben liegen und wie die zuständige Person davon erfährt.

Erster bekannter Anlassfall aus dem Lead-Eingang, festgestellt am 26. November 2026: Trifft eine Anfrage mit einer E-Mail-Adresse ein, die bereits zu einem anderen Account gehört, legt der Workflow einen neuen Account und eine Opportunity an, aber keinen Kontakt — der neue Account bleibt ohne Ansprechpartner. Entschieden wurde, dafür künftig eine Aufgabe für Sales zu erzeugen: „Ansprechpartner prüfen, E-Mail-Adresse ist bereits bei einem anderen Account hinterlegt." Der Mensch entscheidet, ob es dieselbe Person mit zwei Firmen ist, ein Tippfehler oder ein Wechsel. Bis UC-08 steht, bleibt es bei einem Vermerk in der Notiz der Opportunity (siehe [lead-intake.md](lead-intake.md)).

#### UC-10 · Genehmigungsworkflow

Ablauf: Rabattgrenzen, Verfügbarkeit und Zuständigkeiten prüfen; Freigabe der Teamleitung anfordern.

Kontrolle: Geschäftsregeln außerhalb des LLM erzwingen.

#### UC-11 · Compliance-Prüfung Neukunden

Ablauf: Vor Angebotsabgabe die definierten Prüfkriterien auf einen neuen Account anwenden und das Ergebnis mit Begründung und Quellen zur Entscheidung der Geschäftsführung vorlegen.

Kontrolle: Prüfumfang, Entscheidungswege und Sperrwirkung sind bewusst vertagt (Entscheidung zu T-00 am 24. November 2026) und vor der Umsetzung festzulegen. Die Entscheidung bleibt bei der Geschäftsführung; eine ablehnende Bewertung darf nicht automatisch nach außen kommuniziert werden.

#### UC-12 · Bestellung und Beschaffung

Ablauf: Nach freigegebener Bestellung die benötigten Geräte, Bohnen und Zubehörteile gegen den Lagerbestand prüfen, Beschaffung oder Kommissionierung veranlassen und einen Liefertermin vorschlagen.

Kontrolle: Bestandsbuchungen deterministisch durchführen; Doppelbestellungen bei Wiederholungsversuchen verhindern; Einkauf sieht nur Bestellinhalt und Lieferdaten.

#### UC-13 · Bestandsüberwachung und Nachbestellung

Ablauf: Lagerbestände gegen definierte Mindestbestände prüfen und bei Unterschreitung einen Nachbestellvorschlag mit Menge und Lieferant erzeugen.

Kontrolle: Mindestbestände und Bestellmengen aus Regeln und Datenbankwerten; Bestellung an Lieferanten erst nach Freigabe des Einkaufs.

#### UC-16 · Wartungs- und Einsatzplanung

Ablauf: Fällige Quartalswartungen und spontane Reparaturaufträge erkennen, zu Einsatzaufträgen bündeln und Technikern mit Termin und Standort zuweisen.

Kontrolle: Fälligkeiten und Zuständigkeiten regelbasiert ermitteln; Terminbestätigung gegenüber Kunden nach Freigabe; Techniker sehen keine kaufmännischen Konditionen.

#### UC-17 · Ersatzgeräte, Reparaturen und Retouren

Ablauf: Gerätedefekt aufnehmen, Ersatzgerät aus dem Bestand reservieren, Rücktransport zum Hersteller und Wiedereingang nachvollziehbar dokumentieren.

Kontrolle: Gerätestatus und Bestandsbewegungen deterministisch führen; Zuordnung von Gerät, Standort und Vertrag prüfen.

#### UC-18 · Kündigung, Storno und Reakquise

Ablauf: Kündigungen, Stornierungen und Retouren aufnehmen, Fristen und Vertragsstatus prüfen und dem zuständigen Sales-Mitarbeitenden einen begründeten Reakquise-Vorschlag vorlegen.

Kontrolle: Fristen und Vertragsstatus aus der Datenbank; Kündigungseingang wird nicht durch den Reakquise-Versuch verzögert oder verändert; Kontaktpräferenzen und Versandfreigabe beachten.

#### UC-19 · Workflow-Monitoring und Betriebsreport

Ablauf: Workflow-Durchläufe, Fehler, Laufzeiten und Freigabestände auswerten, einen Tagesreport für die Administration erzeugen und bei Störungen unmittelbar benachrichtigen.

Kontrolle: Reports enthalten möglichst wenige personenbezogene Inhalte; Störungsmeldungen sind von Tagesreports getrennt und dürfen nicht durch Wiederholungsversuche vervielfacht werden.

**Grundlage gelegt am 7. Dezember 2026.** Jede Ausführung eines n8n-Workflows steht mit Status in `governance.workflow_runs`, Fehlschläge zusätzlich mit Knoten und Begründung; gemeldet werden sie im internen Discord-Kanal `ci`. Zwei Workflows tragen das: ein Error-Workflow, der bei jedem Fehlschlag sofort schreibt und meldet, und ein Erfassungslauf, der alle 15 Minuten auch die erfolgreichen Ausführungen nachträgt. Entscheidung von Ronny und Basti: eigene Tabelle statt `governance.audit_events`, weil dort Zugriffsentscheidungen stehen (`allow` oder `deny`) und ein abgestürzter Workflow keine ist. Einzelheiten in [workflow-fehlermeldung.md](workflow-fehlermeldung.md).

#### UC-20 · Team-Performance-Report

Ablauf: Kennzahlen des jeweiligen Teams aggregieren und als Status-Report für die zuständige Teamleitung bereitstellen.

Kontrolle: Aggregation erfolgt über die Datensatzrechte der jeweiligen Teamleitung; Berichtsinhalte sind reproduzierbar und auf die Quelldaten zurückführbar.

### Niedrige Priorität

#### UC-03 · Account-Anreicherung

Ablauf: Strukturierte Firmeninformationen aus freigegebenen Quellen oder Demo-Daten ergänzen.

Kontrolle: Herkunft und Aktualisierungsdatum dokumentieren; keine erfundenen Fakten.

#### UC-09 · Datenschutzanfragen

Ablauf: DSGVO-Auskunfts-/Löschanfragen erkennen und einen überprüfbaren Bearbeitungsprozess anstoßen.

Kontrolle: Identitätsprüfung, Ausnahmen, Fristen und Freigaben; keine ungeprüfte Löschung.

#### UC-14 · Lieferanten und Einkaufskonditionen

Ablauf: Konditionen bestehender Lieferanten gegenüberstellen, Verhandlungsspielraum aufzeigen und Anfragen an mögliche neue Lieferanten vorbereiten.

Kontrolle: Nur dokumentierte Konditionen verwenden; keine erfundenen Preise oder Lieferzeiten; externer Versand nur nach Freigabe.

#### UC-15 · Kundendienst-Tickets

Ablauf: Eingehende Serviceanfragen von Bestandskunden klassifizieren, dem Vertrag und Gerät zuordnen, den Leistungsanspruch feststellen und einen Antwortentwurf erzeugen.

Kontrolle: Leistungsanspruch aus Vertragsdaten, nicht aus dem Modell; Versandfreigabe durch den Kundendienst; Unsicherheitsfälle eskalieren.

## 6. End-to-End-Demoszenario

SpreeWorks Coworking fragt per E-Mail zwei NB Office 50 inklusive Wartung und Bohnenversorgung an. Das System erkennt die Anfrage, gleicht den Kunden ab, legt eine Opportunity an und prüft Lagerbestand sowie gültige Preisliste. Der zuständige Sales-Mitarbeitende fragt den Assistenten nach Lieferbarkeit und Rabattregeln. Die gewünschten 10 % Rabatt lösen eine Freigabe durch die Teamleitung Sales aus (eigene Grenze: 5 %). Danach entsteht ein Angebotsentwurf; nach Prüfung ein Vertragsentwurf. Bei ausbleibender Antwort wird ein Follow-up vorgeschlagen. Sämtliche Schritte werden rollenabhängig sichtbar und protokolliert.

## 7. Technische Zielarchitektur des ursprünglichen Connector-Profils

> Dieser Abschnitt beschreibt den ursprünglichen Google-/Discord-orientierten
> Zielrahmen. Er ist kein Nachweis, dass diese Connectoren im lokalen
> `demo-v1.0.0`-Start aktiv sind. Für den tatsächlich startbaren Stand siehe
> [`architecture-local-demo.md`](architecture-local-demo.md).

| Baustein | Aufgabe |
| --- | --- |
| Docker Desktop / Compose | Reproduzierbare Konfiguration der selbst betriebenen Dienste |
| n8n | Workflow-Orchestrierung, Trigger, Integrationen und Freigabeschritte |
| Ollama | Lokale LLM-Inferenz für Klassifikation, Extraktion und Formulierung. Noch nicht Teil des Stacks; wird für den Antwortentwurf in UC-01 mit Gemma 4 ergänzt |
| Google Spreadsheets | Führende Datenquelle für Kundendaten, Produktkatalog, Lagerbestand, Lieferanten und Bestellhistorie; von Mitarbeitenden direkt bearbeitbar |
| Google Drive | Ablage der Tabellen und Wissensdokumente, Freigaben je Rolle |
| PostgreSQL | Audit-Log und Protokollierung für Compliance; keine fachlichen Geschäftsdaten |
| Vektorindex (späterer Ausbau, optional) | Suche über unstrukturierte Wissensdokumente für RAG |
| Web-/Chat-Oberfläche | Nutzerinteraktion, Aufgaben, Freigaben, Wissensfragen |
| Autorisierungsschicht | Identität, Rollen, Datensatzfilter und kontrollierte Tool-Zugriffe |

Entscheidung vom 23. November 2026: Die strukturierten Geschäftsdaten liegen in Google Spreadsheets, nicht in einer lokalen Datenbank. Begründung ist die alltagstaugliche Bearbeitbarkeit durch Mitarbeitende ohne eigene Oberfläche.

Entscheidung vom 24. November 2026: Ergänzend kommt eine PostgreSQL-Datenbank hinzu, aber ausschließlich als Audit- und Protokollablage für Compliance-Zwecke. Die Abgrenzung ist bindend:

- **Google Spreadsheets** bleiben primäres Frontend für Mitarbeitende und Source of Truth für das Tagesgeschäft: Accounts, Kontakte, Pipeline, Verträge, Geräte, Produktkatalog, Rabatte, Lagerbestand, Lieferanten und Bestellhistorie. Bei Abweichungen gilt der Stand in den Tabellen.
- **PostgreSQL** nimmt ausschließlich Audit- und Protokolldaten auf: wer oder welches Dienstkonto wann welche Aktion ausgelöst hat, welche Freigabe erteilt wurde, welche Workflow-Version lief und welches Ergebnis entstand. Die Datenbank ist anhängend geführt; Workflows lesen fachliche Daten nicht aus ihr.
- Audit-Einträge verweisen über die fachlichen Schlüssel (`account_id`, `vertrag_id`, `bestellung_id`) auf die Tabellen, statt deren Inhalte zu kopieren. So bleibt die Protokollierung datensparsam und es entsteht keine zweite Wahrheit.

Die Umsetzung der Audit-Datenbank liegt bei Basti.

**Entscheidung vom 24. November 2026: Wissens-MVP.** Für die erste Bedienung
werden ausschließlich fünf bereits definierte strukturierte Wissensquellen und
die Website berücksichtigt. Die fünf Excel-/Google-Sheets-Listen sind:

1. Kundendatenbank mit Accounts, Kontakten, Pipeline, Verträgen und Geräten
2. Produktkatalog mit Produkten und Rabattregeln
3. Lagerbestand
4. Lieferanten und Einkauf
5. Bestellhistorie mit Bestellungen und Bestellpositionen

Die Website ist die öffentliche Eingangs- und Bedienoberfläche, aber nicht die
führende Quelle für Preise, Bestände oder Vertragsstatus. Diese Fakten werden
weiterhin direkt aus den führenden Listen gelesen. Ergänzend gibt es eine
rollenfilternde Wissens- und Dokumentenschicht: Google Drive/Docs bleiben Quelle
für unstrukturierte Dokumente, PostgreSQL speichert nur technische
Quellenmetadaten und Audit-Ereignisse. Ein Vektorindex und RAG sind weiterhin
nicht Teil des ersten Retrieval-Connectors; die Retrieval-Schnittstelle bleibt
für einen späteren Index austauschbar.

Geplanter Datenfluss: Oberfläche/Trigger → Authentifizierung und Berechtigungsprüfung → n8n/Anwendungslogik → Tabellen oder freigegebene Wissenssuche → Ollama → validierte Ausgabe → Freigabe/Aktion → Audit-Log.

### 7.1 Companychat und kanalneutrale Adapter

Discord ist der erste interaktive Kanal. `/nb-ask`, `/nb-revise` und `/nb-approve`
verwenden den Vertrag `company-chat.v1`; der Kernworkflow hängt nicht von
Discord-spezifischen Nachrichtenformaten ab. Slack, Teams und eine interne
Website können später denselben Vertrag über eigene Adapter nutzen.

Rollen werden ausschließlich aus verifizierten externen Rollen-IDs und der
zugehörigen Guild-/Provider-Zuordnung aufgelöst. Chattext, Nutzernamen und
selbst behauptete Rollen werden nie als Berechtigung akzeptiert. Der Zugriff
auf Quellen und Felder wird vor dem Abruf geprüft und als minimiertes Ereignis
in `governance.audit_events` protokolliert.

Die öffentliche Website besitzt eine getrennte, rollenlose Projektion. Sie darf
nicht als interner Rollenadapter verwendet werden und liefert bei fehlender
Connector-Konfiguration bewusst keinen Fallback auf interne Daten.

### 7.2 Dokumente, Revisionen und Freigaben

Angebots- und Vertragsvorlagen liegen als Google Docs in den Sales-Unterordnern.
Ein Workflow kopiert die Vorlage, befüllt validierte Platzhalter und führt jede
Änderung als neue Revision. Das Google Doc bleibt die bearbeitbare Quelle; für
den Gmail-Entwurf wird zusätzlich eine PDF-Darstellung als Anhang erzeugt.

Discord meldet Vorgangs-, Angebots- oder Vertragsnummer, Revision, Drive-Dokument
und Mailbox-Draft. Änderungswünsche erzeugen eine neue Revision. Die verbindliche
Freigabe erfolgt über `/nb-approve` mit Rollen-, Team-, Datensatz- und
Revisionsprüfung. Externer Versand bleibt ein separater, nicht automatischer
Schritt.

## 8. Persistentes Wissen und Aktualität

- Strukturierte Fakten wie Preis, Bestand und Vertragsstatus aus den führenden Tabellen abfragen; keine statischen LLM-Antworten als Datenquelle.

- Unstrukturierte Dokumente werden über ein Register aus Drive-Datei, Abteilung, Dokumenttyp, Version, Gültigkeitszeitraum, Klassifikation und erlaubten Rollen kuratiert. Der erste Connector plant direkte aktuelle Abrufe; ein Vektorindex kann später dieselbe Retrieval-Schnittstelle bedienen.

- Versionsstand, Gültigkeitsdatum und Zugriffsrechte pro Dokument berücksichtigen.

- Bei fehlender Evidenz Unsicherheit anzeigen statt Informationen zu erfinden.

## 9. Datenschutz, Sicherheit und Compliance

- Privacy by Design: Datenminimierung, Zweckbindung, Aufbewahrungs-/Löschkonzept und Zugriffskontrolle.

- Lokale Modellinferenz über Ollama reduziert externe Übermittlungen, ersetzt aber keine DSGVO-Prüfung. Cloud-Modelle werden nur bei fachlicher Notwendigkeit eingesetzt und erfordern vorab Rechtsgrundlage, Datenminimierung und Auftragsverarbeitung.

- Keine unkontrollierte Weitergabe von Geheimnissen oder personenbezogenen Daten an externe APIs.

- Rollen-/Datensatzrechte vor Retrieval und vor Tool-Ausführung prüfen; Prompt Injection und unzulässige Anfragen testen.

- Protokollierung mit möglichst wenig personenbezogenen Inhalten; Zugriff auf Logs beschränken.

- Vor produktivem Einsatz: Rechtsgrundlage, Informationspflichten, Auftragsverarbeitung, ggf. DSFA und technische/organisatorische Maßnahmen prüfen.

## 10. Nichtfunktionale Anforderungen

- Möglichst ohne laufende Lizenz- und API-Kosten für den persönlichen Demo-Einsatz. Ein ausschließlich lokaler Betrieb ist keine Vorgabe.

- Modular, wiederholbar und mit Docker Compose startbar.

- Fehlertoleranz: Retry, Timeouts, manuelle Eskalation und sichere Defaults.

- Nachvollziehbarkeit: Workflow-Versionen, Quellen, Entscheidungen, Freigaben und Testfälle.

- Keine automatische externe Kommunikation oder rechtlich bindende Aktion ohne passende Kontrolle.

## 11. Portfolio-Nachweise

- Live-Demo mit synthetischen Daten und reproduzierbarem Ausgangszustand.

- Architekturdiagramm und Beschreibung der Datenflüsse.

- Use-Case-Steckbriefe: Problem, Workflow, Freigabe, Risiken, Metriken.

- Testprotokoll inklusive Fehlerszenarien und Zugriffsverweigerung.

- Optional: Vergleich der Eigenlösung mit Salesforce-/HubSpot-KI-Funktionen; Funktionsumfang und Lizenzlage separat verifizieren.

Dokumentstatus: fachlicher Zielrahmen mit aktuellem lokalen Ausführungsprofil.
Offene Umsetzungsentscheidungen und der Release-Status werden in
[`tasks.md`](tasks.md), [`roadmap-sessions.md`](roadmap-sessions.md) und der
[`demo-release-checklist.md`](demo-release-checklist.md) gepflegt.
