# Aufgaben und Umsetzungsplan

Stand: 23. November 2026. Die Dokumentationsstruktur ist angelegt; die technische Umsetzung steht noch aus. Offene Aufgaben sind mit `[ ]` markiert und werden erst nach überprüfter Erfüllung abgehakt. Fachliche Anforderungen stehen in [specs.md](specs.md), übergreifende Grundsätze in [constitutions.md](constitutions.md).

## Mit Basti abzustimmen (vor weiterer Konkretisierung)

- [ ] T-00: Compliance-Prüfung möglicher Neukunden (UC-11) inhaltlich festlegen. Zu klären: Prüfkriterien (zum Beispiel Bonität, Sanktions- und Embargolisten, Branchenausschlüsse, Mindestauftragswert), Datenquellen für die Demo, Entscheidungsweg und Wirkung eines negativen Ergebnisses (harte Sperre des Angebots oder Freigabeaufgabe für die Geschäftsführung). Ergebnis anschließend in specs.md UC-11 übernehmen.
- [ ] T-00b: Finale Liste der Use-Cases für die Demo festlegen. Der Katalog in specs.md umfasst nach der Rollenkonkretisierung UC-01 bis UC-20; zu entscheiden ist, welche davon umgesetzt, welche nur dokumentiert und welche gestrichen werden.
- [x] T-00c: Zugriffsumfang der Administration entscheiden. Entschieden am 23. November 2026: kein Vollzugriff auf fachliche Daten. Die Administration legt Datenstruktur und Tabellen fest und arbeitet mit Schema, Metadaten und pseudonymisierten Beispieldaten; Workflows nutzen eigene technische Dienstkonten, weitergehender Zugriff nur als protokollierter Notfallzugriff. Festgehalten in constitutions.md Abschnitt 5 und specs.md Abschnitt 4.2.
- [ ] T-00d: Reporting-Ansatz entscheiden. Zu klären: feste Standard-Reports, Self-Service-Auswertungen oder Beantwortung über den Wissensassistenten; Zustellweg und Zeitplan der Reports für UC-19 und UC-20.

## Als Nächstes: Konzept und MVP festlegen

- [x] T-01: NordBrew-Geschäftsmodell und Produktkatalog validieren. Bestätigt am 23. November 2026: Produktkatalog mit Kauf-, Miet- und Servicepreisen, Lagerbestände mit Mindestbestand, Einkaufspreise je Lieferant sowie die Rabattmatrix mit Wert- und Mengengrenzen. Die Höchstrabatte bleiben über alle Kategorien oberhalb der Einkaufspreise. Am selben Tag nachgezogen: Leistungsinhalt des Wartungsvertrags, Wartung als Bestandteil der Miete, Rabattmatrix durchgängig auf das Auftragsvolumen umgestellt und die Bestellhistorie als eigenes Spreadsheet angelegt. Offen bleibt die Bestätigung der angenommenen internen Wartungskosten von 70 € je Termin, von denen die Rentabilitätsrechnung des NB Compact 20 abhängt.
- [ ] T-02: MVP-Umfang und Reihenfolge der Use-Cases festlegen. Ausgangspunkt ist Phase 2 mit UC-01, UC-02 und UC-08; spätere Erweiterungen gesondert einplanen.
- [ ] T-03: Datenmodell für Accounts, Kontakte, Leads, Opportunities, Angebote, Verträge, Produkte, Aufgaben, Wissensdokumente und Freigaben entwerfen. Datensatzzuordnung, Preisgültigkeit und Bestandsbewegungen berücksichtigen.
- [ ] T-04: Anmeldeverfahren und technische Durchsetzung der Rollen- und Datensatzrechte entscheiden. Rollenmatrix mit erlaubten und verweigerten Zugriffen dokumentieren.
- [ ] T-05: Prozessdiagramm für SpreeWorks erstellen, einschließlich Rabattfreigabe, Fehlerfällen und Zuständigkeiten. Die Anforderungen aus specs.md als Abnahmepunkte zuordnen.
- [ ] T-06: Ollama-Modell und RAG-Ansatz auswählen sowie Hardwarebedarf und Leistung anhand einer kleinen lokalen Probe prüfen.
- [ ] T-07: Art der simulierten E-Mail-, WhatsApp- und Signaturintegrationen festlegen. Für den MVP benötigte Schnittstellen und Simulationsgrenzen dokumentieren.
- [ ] T-08: Testdaten, Qualitätsmaßstäbe und manuelle Baseline-Zeiten definieren. Messbare Zielwerte anschließend festlegen.

## Fundament aufbauen

Voraussetzung: MVP-Umfang, Datenmodell und Zugriffskonzept sind geklärt.

- [ ] T-09: Dienste für n8n und Ollama mit Docker Compose einrichten und die Google-Spreadsheet-Anbindung über ein Dienstkonto konfigurieren. Konfiguration, Start und Stopp dokumentieren; Zugangsdaten getrennt verwalten.
- [ ] T-10: Datenbankschema, Rollen und Datensatzrechte umsetzen. Vor der Anbindung an KI-Workflows erlaubte und verweigerte Zugriffe prüfen.
- [ ] T-11: Reproduzierbare synthetische Testdaten entsprechend specs.md erzeugen und einen dokumentierten Rücksetzvorgang bereitstellen.
- [ ] T-12: Grundlegende Protokollierung, Timeouts, begrenzte Wiederholungsversuche und manuelle Eskalation einrichten. Doppelte Aktionen bei Wiederholungen verhindern.

## MVP und weitere Ausbaustufen

- [ ] T-13: UC-01 E-Mail-Triage, UC-02 Lead-Qualifizierung und UC-08 Aufgabenmanagement umsetzen. Einen Lead wiederholbar vom Eingang bis zur Aufgabe verarbeiten; Dubletten, Fehlerfälle und Versandfreigabe prüfen.
- [ ] T-14: UC-04 Angebotserstellung, UC-10 Rabattfreigabe, UC-06 Follow-up und UC-05 Vertragsentwürfe umsetzen. SpreeWorks mit zwei NB Office 50 und 10 % Rabatt durchspielen; Berechnung, Freigabe und Audit-Log prüfen.
- [ ] T-15: UC-07 Wissensassistent mit direkten Produkt-/Bestandsabfragen und dokumentenbasiertem RAG umsetzen. Quellen, Gültigkeit, Unsicherheit und Datensatzrechte prüfen.
- [ ] T-16: UC-03 Account-Anreicherung anhand freigegebener Quellen oder Demo-Daten ergänzen. Herkunft und Aktualität der Informationen nachweisen.
- [ ] T-17: UC-09 Datenschutzanfragen einschließlich Identitätsprüfung, Fristen, Ausnahmen und Freigaben umsetzen. Rollenrechte über alle Workflows hinweg prüfen und Angriffe über abgerufene Inhalte testen.
- [ ] T-18: Live-Demo, Architektur, Datenflüsse, Use-Case-Steckbriefe und Testprotokolle dokumentieren. Baseline und gemessene Ergebnisse gegenüberstellen; Grenzen der Demo benennen.
- [ ] T-19 (optional): Eigenlösung mit Salesforce-/HubSpot-KI-Funktionen vergleichen. Aktuellen Funktionsumfang und Lizenzlage gesondert verifizieren.

## Phasen und Abnahmekriterien

Die Phasen beschreiben den Ausbauumfang. Berechtigungen, Datenschutz und erforderliche Freigaben gelten bereits ab dem ersten betroffenen Workflow; ihre Prüfung wird in Phase 5 vertieft.

| Phase | Lieferumfang | Abnahmekriterium |
| --- | --- | --- |
| 0 · Konzept | PRD, Demo-Datenmodell, Rollen, Prozessdiagramm | Ein konsistentes End-to-End-Szenario dokumentiert |
| 1 · Fundament | Docker, n8n, Ollama, Google Spreadsheets, Testdaten | Dienste erreichbar; Demo-Datensatz vorhanden |
| 2 · MVP | E-Mail-Triage, Lead-Anlage, Aufgaben | Ein Lead läuft reproduzierbar durch den Prozess |
| 3 · Sales-Prozess | Angebot, Rabattfreigabe, Follow-up, Vertragsentwurf | Genehmigungen und Audit-Logs funktionieren |
| 4 · Wissensassistent | Produkt-/Bestandsabfragen, RAG, Quellen | Aktuelle Fakten und Dokumentquellen unterscheidbar |
| 5 · Governance | RBAC, Zugriffstests, Datenschutzworkflow | Unberechtigte Datenabfragen werden blockiert |
| 6 · Portfolio | Live-Demo, Architektur, Metriken, Make-or-Buy | Vorführbare Story und dokumentierte Grenzen |

## Noch offene Entscheidungen aus dem PRD

Die folgenden Punkte bleiben bis zur dokumentierten Entscheidung offen. Die Aufgaben T-02 bis T-08 konkretisieren ihre Bearbeitung. Geschäftsmodell und Produktkatalog sind mit T-01 bestätigt.

- Minimaler Umfang des MVP und Priorisierung der Use-Cases.

- Benutzeranmeldung und technische Durchsetzung von RBAC.

- Gewähltes Ollama-Modell, RAG-Ansatz und Hardware-/Leistungstests.

- Art der simulierten E-Mail-, WhatsApp- und Signaturintegrationen.

- Definition der Testdaten, Qualitätsmaßstäbe und Baseline-Zeiten.

## Pflege des Aufgabenstands

Bei Abschluss einer Aufgabe werden das Ergebnis und die durchgeführte Prüfung beim jeweiligen Eintrag ergänzt. Änderungen an Anforderungen werden in specs.md gepflegt; Auswirkungen auf Aufgaben und Projektgrundsätze werden mitgeprüft. Abhängigkeiten werden vor Beginn der jeweiligen Aufgabe aufgelöst.
