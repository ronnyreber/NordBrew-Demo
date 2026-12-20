# 02 · Wissensbedarf aller 20 Anwendungsfälle

[Übersicht](README.md) · [Fachlicher Katalog](../specs.md) · [Rechte je Rolle](04-security.md)

Die Tabelle beschreibt das Ziel je Prozess. Eine Zeile erteilt keine Berechtigung und bestätigt keine Implementierung. Nur UC-04, UC-07 und UC-10 gehören zum ersten Pilot. Die übrigen Zeilen spezifizieren den Anschluss an die Wissensschicht. Die Spalte „Fachquelle“ begrenzt die benötigten Informationen. Alle aufgeführten Felder unterliegen zusätzlich der tatsächlichen Policy.

**Aktualität** bedeutet bei *live* eine neue autorisierte Abfrage je Frage und bei *Revision* die Prüfung der aktuell maßgeblichen Fassung vor Ausgabe. *Stichtag* verlangt einen ausgewiesenen Berichtszeitraum oder Abrufzeitpunkt. Für jede Richtlinie gilt zusätzlich die Freigabeprüfung zur Lesezeit.

| ID | Prozess | Nutzer und Sicht | Fachquelle und notwendige Felder | Wissensdokument | Aktualität | Zulässige Hilfe und Grenze |
| --- | --- | --- | --- | --- | --- | --- |
| UC-01 | E-Mail-Triage | Triage-Dienst je Postfach, zuständiges Sales- oder Supportkonto | Eingang mit Nachrichten-ID, Kategorie, Zuordnung, freigegebene Produktinformationen | Triage-Leitfaden | live | Kategorie und Antworttext vorschlagen. Unbekannte Zuordnung an Menschen, keine Zustellung. |
| UC-02 | Lead-Generierung und Qualifizierung | Sales, eigene Leads | Lead, Bedarf, Standort, Zuständigkeit, Dublettensignal | Qualifizierungsleitfaden | live | Fehlende Angaben erfragen. Keine Accounts zusammenführen. |
| UC-03 | Account-Anreicherung | Sales, eigener Account | Bestätigte Firmendaten, Standort, Fundstelle und Abrufzeit | Quellenrichtlinie | Stichtag | Unterschiede mit Herkunft zeigen. Unbestätigte Standorte nicht übernehmen. |
| UC-04 | Angebotserstellung | Sales, eigener Vorgang | Opportunity, Positionen, Menge, Laufzeit, Preis, Rabattregel, Revision | Angebotsleitfaden | Revision | Rechenweg erläutern und Begleittext entwerfen. Keine Änderung von Positionen oder Preisen. |
| UC-05 | Vertragsentwürfe | Sales, eigene Verträge und Teamleitung Sales im Team | Freigegebene Angebotsrevision, Vertrag, Leistungsumfang, Status, erstellt am | Vertragsprozess | Revision | Liegedauer ab Erstellzeit und nächste Prüfung nennen. Keine Klauseln ändern oder versenden. |
| UC-06 | Follow-up | Sales, eigene offene Angebote | Angebotsstatus, Frist, Kontaktpräferenz, letzte Aktivität | Kontaktregeln | live | Wiedervorlage begründen. Bei Kontaktsperre keinen Nachrichtentext anbieten. |
| UC-07 | Wissensassistent | Alle acht Rollen innerhalb ihrer Sicht | Ausschließlich erlaubte Projektionen der jeweiligen Fachquelle | Freigegebene Fach- und Unternehmensdokumente | live | Quellenbelegte Auskunft. Bei Mehrdeutigkeit Rückfrage, kein globaler Datenzugriff. |
| UC-08 | Aufgabenmanagement | Mitarbeitende im eigenen Bereich | Vorgangsreferenz, Verantwortliche, Fälligkeit, Status | Aufgabenleitfaden | live | Aufgabe „Ansprechpartner prüfen“ formulieren. Keine Anlage oder Zuweisung. |
| UC-09 | Datenschutzanfragen | Nur gesondert berechtigter Fallbearbeiter | Fallnummer, Prüfschritt, Frist und Identitätsprüfstatus | Freigegebener Bearbeitungsprozess | live | Checkliste erklären. Keine Daten herausgeben oder löschen. Bis zur Rollenzuordnung gesperrt. |
| UC-10 | Genehmigungsworkflow | Sales im eigenen Vorgang, Teamleitung Sales im Team, Geschäftsführung nach Policy | Angebotsrevision, Volumen, Regel-ID, Grenzwerte, zuständige Rolle, Freigabestatus | Freigabeanweisung | Revision | Erforderliche Prüfung begründen. Keine Freigabe oder Anforderung auslösen. |
| UC-11 | Compliance-Prüfung Neukunden | Geschäftsführung, autorisierter Fall | Prüfstatus, zugelassene Kriterien, Belegdatum | Freigegebener Prüfkatalog | Stichtag | Belege ordnen. Bis zur Festlegung der Kriterien gesperrt, keine Bewertung nach außen. |
| UC-12 | Bestellung und Beschaffung | Einkauf, berechtigte Bestellungen | Bestellposition, Menge, Lieferadresse und Termin | Beschaffungsablauf | live | Fehlmengen zeigen. Keine Vertragskonditionen oder Buchung. |
| UC-13 | Bestandsüberwachung und Nachbestellung | Einkauf, zuständiges Lager | Artikel, verfügbarer Bestand, Mindestmenge, Nachbestellmenge, Lieferant | Nachbestellregeln | live | Regelbasierten Vorschlag erklären. Keine Bestellung auslösen. |
| UC-14 | Lieferanten und Einkaufskonditionen | Einkauf, freigegebene Lieferanten | Artikel, Einkaufspreis, Staffel, Lieferzeit, Gültigkeit | Verhandlungsleitfaden | Stichtag | Vergleich mit Gültigkeit und Anfrageentwurf. Kein erfundener Preis oder Versand. |
| UC-15 | Kundendienst-Tickets | Kundendienst, eigene Tickets | Ticket, Gerät, Priorität, Vertragsstatus, Leistungsanspruch | Support-Handbuch | live | Lösung und Antwort vorschlagen. Unklaren Anspruch eskalieren. |
| UC-16 | Wartungs- und Einsatzplanung | Serviceleitung im Team, Technik nur zugewiesen | Auftrag, Gerät, Termin, Standort, Wartungsfälligkeit, Arbeitsumfang | Wartungshandbuch | live | Checkliste für den Einsatz zeigen. Keine Konditionen oder Terminbestätigung. |
| UC-17 | Ersatzgeräte, Reparaturen und Retouren | Kundendienst im Fall, Technik im Einsatz | Gerät, Standort, Ersatzstatus, Rücklauf, Leistungsanspruch je Rolle | Retourenprozess | live | Nächsten Schritt erläutern. Keine Reservierung oder Lagerbewegung. |
| UC-18 | Kündigung, Storno und Reakquise | Kundendienst im Fall, Sales bei eigener Zuordnung | Eingang, Frist, Vertragsstatus, Kontakterlaubnis | Kündigungsprozess | Revision | Frist nennen und zulässige Rückfrage entwerfen. Eingang weder ändern noch verzögern. |
| UC-19 | Workflow-Monitoring und Betriebsreport | Technische Administration | Workflow-ID, Zeit, Ergebnis, Laufzeit, bereinigte Fehlerklasse | Betriebshandbuch | Stichtag | Fehler gruppieren und Diagnose vorschlagen. Keine Rohdaten oder automatische Wiederholung. |
| UC-20 | Team-Performance-Report | Jeweilige Teamleitung im eigenen Team | Autorisierte Aggregation nach Zeitraum, Volumen und Status | Kennzahlendefinitionen | Stichtag | Berechnungsweg und Abweichungen erklären. Kein Zugriff auf fremde Teams oder verborgene Einzeldaten. |

## Anschluss bereits geplanter Workflows

- **T-24 zu UC-01 und UC-15.** Die [lokale Mailpit-Triage](../tasks.md) trennt Eingang und eigene Entwürfe. Der Wissensdienst bekommt nur die für die Frage benötigten Daten. Der Workflow übernimmt Zuordnung, Dublettenschutz per Nachrichten-ID und gegebenenfalls das Schreiben eines Entwurfs. Anhänge bleiben außerhalb des Index.
- **T-25 zu UC-02 und UC-03.** Die Standortsuche liefert geprüfte Fundstellen. Der Wissensdienst ruft keine übermittelten URLs ab. Ein Ausfall darf den Lead-Eingang nicht blockieren. Der Fachworkflow entscheidet über das Anlegen eines Standorts.
- **Querschnitt.** Dashboards und Benachrichtigungen öffnen den berechtigten Vorgang. Der Template-Editor bleibt für Vorlagen zuständig. Mailpit, Abteilungschat, Audit und Logs sind keine allgemeinen Dokumentenquellen. UC-19 nutzt ausschließlich die bereinigte Betriebsprojektion.

Jede neue Integration benötigt eine fachlich verantwortliche Stelle, ein registriertes Leserecht, eine erlaubte Feldliste und je einen positiven und negativen Test aus derselben Prozesszeile. Fehlt ein Baustein, bleibt der Abruf gesperrt.
