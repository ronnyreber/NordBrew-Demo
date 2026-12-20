# 09 · Umsetzung, Aufwand und Betriebsfreigabe

[Übersicht](README.md) · [Testkatalog](08-evaluation.md) · [Aktueller Projektstand](../tasks.md)

## Reihenfolge und Abhängigkeiten

Ein Personentag (PT) bezeichnet hier einen Arbeitstag einer Person einschließlich der zugehörigen Tests und Dokumentation. Die Spannen sind erste Planungsschätzungen für einen lokalen, synthetischen Stack. Sie sind keine gemessenen Arbeitszeiten. Die Schätzung für weitere Prozesse setzt verfügbare und geprüfte Fachmodule voraus.

| Phase | Ergebnis und Verantwortungsbereich | Voraussetzung | Abnahme vor dem nächsten Schritt | PT |
| --- | --- | --- | --- | --- |
| 1 · Spezifikation | Produkt und Fachbereiche prüfen Pilot, Matrix, Risiken und Verträge | Bestehende Demo und Fachkatalog | Zehn Dokumente, 20 Prozesse, acht Rollen, konsistente Beispiele | 2–4 |
| 2 · Identität und Register | Backend und Betrieb führen delegierte Leserechte, Policy-Prüfung, lokale Quelltypen und Audit ein | Phase 1 | S01–S04 und S08 auf der Dienstgrenze, fehlende Rechte sperren | 4–7 |
| 3 · Dokumente und Index | Fachbereich und Backend liefern freigegebene Testtexte, Volltext und isolierten Vektorvergleich | Phase 2 | K01, K04, B03 und Suchvergleich Q01 | 4–7 |
| 4 · Wissensabfrage | Backend und n8n verbinden kontrollierte Fachabfragen, Quellenprüfung und lokale Formulierung | Phasen 2 und 3, validierter Rabattrechner | F01–F06, K02–K03, S05–S06, B01–B02 und U02 | 5–9 |
| 5 · CRM-Pilot | Frontend und Vertrieb erproben DE/EN-Dialoge, Entwürfe und Quellenansicht | Phase 4 | U01 und S07 im Browser, vollständiger Pilotlauf einschließlich Verbotsproben | 3–5 |
| 6 · Fachmodule | Je Prozess verantwortliches Team ergänzt einen begrenzten Leseadapter und Fachtests | Abgenommener Pilot und betriebsbereites Fachmodul | Positiv- und Negativprobe je neuer Matrixzeile sowie Nachweis der Prozessgrenze | 1–3 je zusätzlichem UC |
| 7 · Pflege im CRM | Fachbereiche und Frontend ergänzen Entwurf, Prüfung, Widerruf, Ablaufwarnung und Indexstatus | Phasen 2 bis 5 | Zwei-Personen-Prüfung, Zugriffstrennung und Wiederanlauf mit entzogenen Rechten | 5–9 |
| 8 · Unternehmensbetrieb | Betrieb und Sicherheit planen produktionsnahe Identitäten, Last, Wiederherstellung und Überwachung | Festgelegte reale Betriebsumgebung und Datenklassen | Sicherheitsreview und dokumentierte Betriebsentscheidung | 5–10 für Vorprüfung |

**Orientierung ab freigegebener Spezifikation:** Phasen 2 bis 5 umfassen zusammen 16–28 PT für den lokalen Pilot. Bei 17 zusätzlichen Use Cases ergeben sich rechnerisch 17–51 PT für deren Integration. Die Entwicklung fehlender Fachprozesse, Anpassungen am Identitätsanbieter, externe Audits und der tatsächliche Produktionsaufbau sind separat zu schätzen. Phase 7 kann nach dem Pilot parallel zum fachlichen Ausbau beginnen.

## Reihenfolge der Fachintegration

1. **Vertrieb abschließen.** UC-05, UC-06, UC-08 und UC-01. Zunächst Vertragsstatus und Liegedauer, dann Kontaktpräferenzen und Entwürfe für die lokale Triage.
2. **Eingang und Betrieb.** UC-02, UC-03, UC-19 und UC-20 mit bestätigten Standortquellen, bereinigten Laufdaten und zulässigen Teamaggregaten.
3. **Einkauf und Service.** UC-12 bis UC-18 mit separaten Projektionen für Einkauf, Support und zugewiesene Techniker.
4. **Besonders geschützte Verfahren.** UC-09 und UC-11 erst nach Fachentscheidung über Identitätsprüfung, Verantwortliche, Prüfkriterien und zulässige Ausgaben. Bis dahin bleiben die betreffenden Zugriffe geschlossen.

## Einführung und Rückweg

- **Vor dem Pilot:** Der [Snapshot-Importer](../../scripts/import-google-snapshot.py) enthält einen Schreibpfad für `crm.discount_rules`. In der Pilotinstanz die geladenen Regeln und die für eine Angebotsrevision maßgebliche Berechnung prüfen. Die vier Grenzwerte aus F02 auch über den lokalen Fachprozess nachweisen. Fehlende Datenversorgung zuerst korrigieren. Rollen im Seed mit tatsächlich auflösbaren Identitäten abgleichen.
- **Stufenweise aktivieren:** In einer isolierten Testinstanz beginnen. Erst nur Regelantworten, dann Volltext, danach bei bestandenem Vergleich Hybrid und optional das lokale Sprachmodell. Je Rolle und Prozess gezielt aktivieren. Vor Freigabe den Runbook- und Decision-Log-Stand mit der tatsächlich gewählten Architektur abgleichen.
- **Überwachen:** Anteil unbelegter Antworten, Ablehnungen, Fehler, Rückfälle, Zeit bis zur Antwort, Alter der Indexgeneration, ausstehende Bereinigungen und Kosten je Lauf beobachten. Betriebsdaten ohne Rohtexte auswerten. Regelmäßige Auswertung durch Administration, fachliche Stichproben durch die jeweiligen Teamleitungen.
- **Störung:** Bei Rechteverletzung oder fehlerhafter Freigabeauskunft betroffenen Zugriff sofort deaktivieren, Belege und Sitzungen entwerten, Vorfall über Korrelations-ID untersuchen und vor Wiederfreigabe die Verbotsproben wiederholen. Bei reinem Suchfehler auf die zuletzt geprüfte und weiter zulässige Variante zurückschalten.
- **Rücknahme:** RAG für die betroffene Rolle oder den ganzen Pilot abschalten. Der alte Chat bleibt nur für nachweislich erlaubte Funktionen erhalten. Keine Umgehung neuer Sperren durch einen Altpfad. Index und Quelldaten getrennt behandeln, Geschäftsdaten und bestehende Volumes erhalten.

## Voraussetzungen für echten Unternehmensbetrieb

| Bereich | Erforderlicher Nachweis |
| --- | --- |
| Identitäten | SSO mit verifizierter Verzeichniszuordnung, Entzug laufender Sitzungen, kurzlebige Dienstidentitäten, dokumentierte Zugriffsreviews |
| Infrastruktur | TLS, getrennte Netze, Secret-Verwaltung, begrenzte Anfrageraten, gepinnte Komponenten, Abhängigkeits- und Image-Prüfungen |
| Daten | Freigegebene Quellen und Nutzungszwecke, Aufbewahrung und Löschung einschließlich Vektoren und Backups, geprüfte Protokollierung |
| Verfügbarkeit | Lasttest mit tatsächlicher Parallelität, vereinbarte Antwortzeit, maximaler Datenverlust und Wiederanlaufzeit, gemessener Wiederherstellungstest |
| Verantwortung | Fachliche Freigabe je Prozess, benannte Betriebsverantwortliche, Notfallweg, abgenommenes Bedrohungsmodell und unabhängige Sicherheitsprüfung |

Die Betriebskosten werden nach dem Benchmark aus Hardwareanteil, Stromverbrauch, Speicher und Backup, Pflegeaufwand und gegebenenfalls Dienstgebühren berechnet. Für die lokale Variante keine externen API-Gebühren voraussetzen. Vor einer belastbaren Kostenzusage sind Nutzungsvolumen, Messwerte und konkrete Infrastruktur nötig.
