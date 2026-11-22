# Projektspezifikation – NordBrew Demo

Fachliche Grundlage: Product Requirements Document (PRD) · Version 0.2 · 20. November 2026. Dokumentation neu gegliedert am 22. November 2026; der fachliche Umfang bleibt erhalten.

Konzeptentwurf für ein lokales, modular erweiterbares KI-Automatisierungsportfolio. Alle Unternehmens- und Kundendaten sind fiktiv. Die folgenden Anforderungen beschreiben den geplanten Projektumfang.

Es gelten die [Projektgrundsätze](constitutions.md). [tasks.md](tasks.md) enthält Phasen, Abnahmekriterien, offene Entscheidungen und nächste Aufgaben. [agent-instructions.md](agent-instructions.md) beschreibt die Arbeitsregeln für KI-Agenten.

## 1. Executive Summary

Ziel ist eine lokal betriebene Demonstrationsplattform für KI-gestützte Geschäftsprozesse eines deutschen B2B-Unternehmens. Sie verbindet Lead-to-Contract-Automatisierung, einen internen Wissensassistenten, rollenbasierte Zugriffe, Datenschutzmechanismen und messbare Prozessqualität. Das Portfolio soll sowohl Sales-/Revenue-Operations- als auch AI-Operations-Kompetenzen sichtbar machen.

## 2. Simuliertes Unternehmen und Ausgangslage

- Fiktives B2B-Dienstleistungsunternehmen mit ca. 30 Mitarbeitenden: 20 Sales, 5 Customer Success, 5 Operations/Administration.

- Beispielbestand: 500 Kundenkonten, laufende Leads, Angebote, Verträge, Produkt-/Leistungskatalog und interne Richtlinien.

- Ist-Zustand: manuelle E-Mail-Sichtung, CRM-Pflege, Lead-Bewertung, Angebotserstellung, Follow-ups und Wissensrecherche.

- Alle Demo-Daten synthetisch; keine echten Kunden-, Beschäftigten- oder Vertragsdaten.

### 2.1 Konkretes Geschäftsmodell: NordBrew Coffee GmbH (fiktiv)

NordBrew ist ein fiktiver B2B-Anbieter für Kaffeeversorgung am Arbeitsplatz in Berlin und Brandenburg. Das Unternehmen verkauft und vermietet professionelle Kaffeevollautomaten an Büros, Coworking-Spaces und kleinere Hotels. Ergänzend bietet es Bohnen, Filter, Reinigung, Wartung und Serviceverträge an. Als Orientierung dienen reale Produktkategorien professioneller Kaffeeanbieter wie JURA Professional und WMF Professional; NordBrew, die nachstehenden Produktnamen, Preise, Verfügbarkeiten und Konditionen sind vollständig erfunden.

### 2.2 Beispiel-Produktkatalog (synthetische Demo-Daten)

| Produkt / Service | Beschreibung / Zielgruppe | Kaufpreis netto | Miete / Servicepreis netto | Laufzeit / Verlängerung | Lagerbestand / Lieferzeit |
| --- | --- | --- | --- | --- | --- |
| NB Compact 20 | Kaffeevollautomat für Büros mit ca. 10–25 Mitarbeitenden | 2.490 € | 89 € / Monat | Miete: 36 Monate | 12 Geräte |
| NB Office 50 | Kaffeevollautomat für ca. 25–60 Mitarbeitende | 4.990 € | 169 € / Monat | Miete: 36 Monate | 4 Geräte |
| NB Pro 100 | Gerät für größere Standorte | 8.900 € | 299 € / Monat | Miete: 36 Monate | 0 Geräte; Lieferzeit laut Demo-Daten: 21 Tage |
| NordBrew Espresso Blend | 1-kg-Bohnenpaket | 21,90 € / Packung | — | — | 340 Packungen |
| Service Plus | Wartung und bevorzugter Support | — | 39 € / Monat je Gerät | Jährliche Verlängerung gemäß Mustervertrag | — |

### 2.3 Beispielkunden und konkrete Geschäftssituation

Kunde: SpreeWorks Coworking GmbH (fiktiv), zwei Standorte mit insgesamt 85 Nutzenden. Kontakt: Lea Berger, Office Management (fiktiv). Anfrage: „Wir benötigen bis zum 15. Januar zwei Maschinen für je ca. 40 Personen, inklusive Wartung und Bohnenlieferung. Können Sie 10 % Rabatt anbieten?“

Der Assistent erkennt den Bedarf und gleicht ihn mit dem Katalog ab: Zwei NB Office 50 sind aus dem simulierten Lagerbestand von vier Stück lieferbar. Listenpreis für zwei Kaufgeräte: 9.980 € netto, zuzüglich optionaler Leistungen. Die Anfrage nach 10 % Rabatt überschreitet die angenommene Freigabegrenze von 5 % für Sales Representatives und erzeugt deshalb eine Genehmigungsaufgabe für den Sales Manager. Erst nach Freigabe wird ein Angebotsentwurf erstellt. Preise, Rabatte, Lieferzeiten und Steuern werden über Regeln und Datenbankwerte berechnet, nicht vom LLM erfunden.

### 2.4 Weitere simulierte Datensätze

Für die Demo werden etwa 500 Accounts, 1.200 Kontakte, 150 offene Leads, 80 Opportunities, 60 Angebote, 35 Verträge, 25 Produkte/Services, 200 Aufgaben und 40 Wissensdokumente generiert. Dazu gehören Preisliste mit Gültigkeitsdatum, Bestandsbewegungen, Rabattmatrix, Servicebedingungen, Datenschutzrichtlinie und Produktdatenblätter. Alle Namen und Kontaktdaten werden synthetisch erzeugt.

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

| Rolle | Beispielzugriff |
| --- | --- |
| Sales Representative | Eigene Leads, Accounts, Aufgaben und Angebote |
| Sales Manager | Teamdaten, Freigaben und Teamkennzahlen |
| Operations Manager | Prozesskonfiguration, berechtigte operative Auswertungen |
| Administrator | Technische Benutzer-/Rollenverwaltung; kein pauschaler fachlicher Datenzugriff |

Autorisierung wird server- bzw. datenbankseitig durchgesetzt, nicht allein per Prompt. Ergänzend werden Datensatzzuordnung, Least Privilege, Zugriffstests und Audit-Logs vorgesehen. PostgreSQL Row-Level Security ist eine mögliche Implementierung.

## 5. Use-Case-Katalog

### UC-01 · E-Mail-Triage

Ablauf: Eingehende Nachricht klassifizieren, Account zuordnen, Zusammenfassung und Antwortentwurf erzeugen.

Kontrolle: Manuelle Freigabe vor Versand; Unsicherheitsfall an Mitarbeitende.

### UC-02 · Lead-Qualifizierung

Ablauf: Lead-Daten extrahieren, definierte Qualifizierungskriterien anwenden, Datensatz und Zuständigkeit anlegen.

Kontrolle: Bewertung begründen; Dublettenprüfung und menschliche Korrektur.

### UC-03 · Account-Anreicherung

Ablauf: Strukturierte Firmeninformationen aus freigegebenen Quellen oder Demo-Daten ergänzen.

Kontrolle: Herkunft und Aktualisierungsdatum dokumentieren; keine erfundenen Fakten.

### UC-04 · Angebotserstellung

Ablauf: Aus freigegebenen Preisen, Produkten und Kundendaten einen Angebotsentwurf erstellen.

Kontrolle: Preis-/Rabattregeln deterministisch prüfen; Freigabe vor Versand.

### UC-05 · Vertragsentwürfe

Ablauf: Genehmigtes Angebot mit geprüfter Vorlage in einen Vertragsentwurf überführen.

Kontrolle: Rechtliche Prüfung und Unterschrift bleiben bei zuständigen Personen.

### UC-06 · Follow-up

Ablauf: Offene Angebote erkennen und nach definierten Fristen Erinnerungsvorschläge erzeugen.

Kontrolle: Kontaktpräferenzen und zulässige Kommunikationswege prüfen; Versandfreigabe.

### UC-07 · Wissensassistent

Ablauf: Fragen zu Produkten, Richtlinien, Kunden und Aufgaben beantworten; Quellen anzeigen.

Kontrolle: RAG für Dokumente; aktuelle Preise und Bestände direkt aus Datenbank.

### UC-08 · Aufgabenmanagement

Ablauf: Aus E-Mails und Statusänderungen Aufgaben mit Frist und Verantwortlichem vorschlagen.

Kontrolle: Dubletten- und Berechtigungsprüfung.

### UC-09 · Datenschutzanfragen

Ablauf: DSGVO-Auskunfts-/Löschanfragen erkennen und einen überprüfbaren Bearbeitungsprozess anstoßen.

Kontrolle: Identitätsprüfung, Ausnahmen, Fristen und Freigaben; keine ungeprüfte Löschung.

### UC-10 · Genehmigungsworkflow

Ablauf: Rabattgrenzen, Verfügbarkeit und Zuständigkeiten prüfen; Manager-Freigabe anfordern.

Kontrolle: Geschäftsregeln außerhalb des LLM erzwingen.

## 6. End-to-End-Demoszenario

SpreeWorks Coworking fragt per E-Mail zwei NB Office 50 inklusive Wartung und Bohnenversorgung an. Das System erkennt die Anfrage, gleicht den Kunden ab, legt eine Opportunity an und prüft Lagerbestand sowie gültige Preisliste. Der Sales Representative fragt den Assistenten nach Lieferbarkeit und Rabattregeln. Die gewünschten 10 % Rabatt lösen eine Manager-Freigabe aus (eigene Grenze: 5 %). Danach entsteht ein Angebotsentwurf; nach Prüfung ein Vertragsentwurf. Bei ausbleibender Antwort wird ein Follow-up vorgeschlagen. Sämtliche Schritte werden rollenabhängig sichtbar und protokolliert.

## 7. Technische Zielarchitektur

| Baustein | Aufgabe |
| --- | --- |
| Docker Desktop / Compose | Lokaler Betrieb und reproduzierbare Konfiguration |
| n8n | Workflow-Orchestrierung, Trigger, Integrationen und Freigabeschritte |
| Ollama | Lokale LLM-Inferenz für Klassifikation, Extraktion und Formulierung |
| PostgreSQL | CRM-Datensätze, Aufgaben, Rollen, Logs, strukturierte Wissensdaten |
| pgvector (optional) | Vektorsuche für RAG-Dokumente |
| Web-/Chat-Oberfläche | Nutzerinteraktion, Aufgaben, Freigaben, Wissensfragen |
| Autorisierungsschicht | Identität, Rollen, Datensatzfilter und kontrollierte Tool-Zugriffe |

Geplanter Datenfluss: Oberfläche/Trigger → Authentifizierung und Berechtigungsprüfung → n8n/Anwendungslogik → Datenbank oder freigegebene Wissenssuche → Ollama → validierte Ausgabe → Freigabe/Aktion → Audit-Log.

## 8. Persistentes Wissen und Aktualität

- Strukturierte Fakten wie Preis, Bestand und Vertragsstatus aus PostgreSQL abfragen; keine statischen LLM-Antworten als Datenquelle.

- Unstrukturierte Dokumente in einer kuratierten Wissensbasis speichern, indexieren und über RAG mit Quellenverweisen abrufen.

- Versionsstand, Gültigkeitsdatum und Zugriffsrechte pro Dokument berücksichtigen.

- Bei fehlender Evidenz Unsicherheit anzeigen statt Informationen zu erfinden.

## 9. Datenschutz, Sicherheit und Compliance

- Privacy by Design: Datenminimierung, Zweckbindung, Aufbewahrungs-/Löschkonzept und Zugriffskontrolle.

- Lokale Modellinferenz reduziert externe Übermittlungen, ersetzt aber keine DSGVO-Prüfung.

- Keine unkontrollierte Weitergabe von Geheimnissen oder personenbezogenen Daten an externe APIs.

- Rollen-/Datensatzrechte vor Retrieval und vor Tool-Ausführung prüfen; Prompt Injection und unzulässige Anfragen testen.

- Protokollierung mit möglichst wenig personenbezogenen Inhalten; Zugriff auf Logs beschränken.

- Vor produktivem Einsatz: Rechtsgrundlage, Informationspflichten, Auftragsverarbeitung, ggf. DSFA und technische/organisatorische Maßnahmen prüfen.

## 10. Nichtfunktionale Anforderungen

- Lokal und möglichst ohne laufende Lizenz-/API-Kosten für den persönlichen Demo-Einsatz.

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

Dokumentstatus: Arbeitsentwurf. Offene Entscheidungen, Phasen und Umsetzungsschritte werden in [tasks.md](tasks.md) gepflegt.
