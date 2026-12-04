# Aufgaben und Umsetzungsplan

Stand: 27. November 2026. Die Dokumentationsstruktur ist angelegt; die technische Umsetzung steht noch aus. Offene Aufgaben sind mit `[ ]` markiert und werden erst nach überprüfter Erfüllung abgehakt. Fachliche Anforderungen stehen in [specs.md](specs.md), übergreifende Grundsätze in [constitutions.md](constitutions.md).

## Mit Basti abzustimmen (vor weiterer Konkretisierung)

- [x] T-00: Compliance-Prüfung möglicher Neukunden (UC-11) inhaltlich festlegen. Zu klären: Prüfkriterien (zum Beispiel Bonität, Sanktions- und Embargolisten, Branchenausschlüsse, Mindestauftragswert), Datenquellen für die Demo, Entscheidungsweg und Wirkung eines negativen Ergebnisses (harte Sperre des Angebots oder Freigabeaufgabe für die Geschäftsführung). Ergebnis anschließend in specs.md UC-11 übernehmen. Entscheidung von Basti und Ronny: Das Thema wird auf später vertagt, weil das ein untergeordnetes Thema ist im Vergleich zu Workflows und Prozessen die das Tagesgeschäft betreffen.
- [x] T-00b: Finale Liste der Use-Cases für die Demo festlegen. Der Katalog in specs.md umfasst nach der Rollenkonkretisierung UC-01 bis UC-20; zu entscheiden ist, welche davon umgesetzt, welche nur dokumentiert und welche gestrichen werden. Entscheidung von Basti und Ronny: Use Cases sind mit High Prio, Mid Prio und Low Prio markiert. Die Use Cases müssen dementsprechend neu sortiert werden. Wir starten erstmal mit dem Grundgerüst Website und Compliance Struktur für Mitarbeiter anzulegen, damit wir die ersten Use Cases umsetzen können. Basti baut für die Audit-Themen eine sichere PostgreSQL Datenbank und die Google Sheet Tabellen behalten wir als Frontend.
- [x] T-00c: Zugriffsumfang der Administration entscheiden. Entschieden am 23. November 2026: kein Vollzugriff auf fachliche Daten. Die Administration legt Datenstruktur und Tabellen fest und arbeitet mit Schema, Metadaten und pseudonymisierten Beispieldaten; Workflows nutzen eigene technische Dienstkonten, weitergehender Zugriff nur als protokollierter Notfallzugriff. Festgehalten in constitutions.md Abschnitt 5 und specs.md Abschnitt 4.2.
- [x] T-00d: Reporting-Ansatz entscheiden. Zu klären: feste Standard-Reports, Self-Service-Auswertungen oder Beantwortung über den Wissensassistenten; Zustellweg und Zeitplan der Reports für UC-19 und UC-20. Entscheidung von Basti und Ronny: Details zu den Reports klären wir später. Tendenz ist aber, dass wir eine fest Dashboard-Übersicht anlegen, die bei Aufruf aktualisiert wird. Genaue Struktur der Reports und Dasboards wird später entschieden.
- [x] T-00e: Designvorlage der Landingpage abstimmen (`website/design-vorlage-landingpage-high-resolution.png`). Zu klären: Freigabe des Entwurfs, Umfang des Formulars (nur Anfrage oder auch Bestellung von Verbrauchsmaterial), Herkunft der Preise auf der Seite sowie Hosting für die Vorführung. Das Ergebnis fließt in T-03 ein.

## Als Nächstes: Konzept und MVP festlegen

- [x] T-01: NordBrew-Geschäftsmodell und Produktkatalog validieren. Bestätigt am 23. November 2026: Produktkatalog mit Kauf-, Miet- und Servicepreisen, Lagerbestände mit Mindestbestand, Einkaufspreise je Lieferant sowie die Rabattmatrix mit Wert- und Mengengrenzen. Die Höchstrabatte bleiben über alle Kategorien oberhalb der Einkaufspreise. Am selben Tag nachgezogen: Leistungsinhalt des Wartungsvertrags, Wartung als Bestandteil der Miete, Rabattmatrix durchgängig auf das Auftragsvolumen umgestellt und die Bestellhistorie als eigenes Spreadsheet angelegt. Offen bleibt die Bestätigung der angenommenen internen Wartungskosten von 70 € je Termin, von denen die Rentabilitätsrechnung des NB Compact 20 abhängt.
- [x] T-02: MVP-Umfang und Reihenfolge der Use-Cases festlegen. Ausgangspunkt ist Phase 2 mit UC-01, UC-02 und UC-08; spätere Erweiterungen gesondert einplanen.
- [x] T-03: Website mit Anfrage- beziehungsweise Bestellformular aufsetzen. Von Ronny am 30. November 2026 als erledigt bestätigt; die Seite liegt im Unterordner `website`, das Formular übergibt an den Lead-Eingang (docs/lead-intake.md). Sie ist die Eingangsquelle der Demo: eine abgeschickte Anfrage löst die Lead-Verarbeitung aus und macht den Ablauf vorführbar, ohne eine E-Mail erfinden zu müssen. Zu klären: Umfang des Formulars (nur Anfrage oder auch Bestellung von Verbrauchsmaterial), Übergabe an n8n, Hosting für die Vorführung, Schutz gegen automatisierte Einsendungen sowie Pflichtangaben und Einwilligung nach DSGVO. Der Code liegt im Unterordner `website`. @Ronny
- [ ] T-04: Anmeldeverfahren und technische Durchsetzung der Rollen- und Datensatzrechte entscheiden. Rollenmatrix mit erlaubten und verweigerten Zugriffen dokumentieren. @Basti
- [ ] T-05: Datenmodell für Accounts, Kontakte, Leads, Opportunities, Angebote, Verträge, Produkte, Aufgaben, Wissensdokumente und Freigaben entwerfen. Datensatzzuordnung, Preisgültigkeit und Bestandsbewegungen berücksichtigen. @Basti @Ronny

- [x] T-06: Dublettenprüfung des Lead-Eingangs testen. Geprüft am 26. November 2026 mit vier Anfragen; alle vier Fälle bestätigt, Ergebnis in docs/lead-intake.md. Offen ist daraus nur die fachliche Entscheidung, wie mit einer bereits bekannten E-Mail-Adresse bei einer neuen Firma umzugehen ist. Der erste Durchlauf am 25. November 2026 deckte nur den Fall ab, dass Firma und Kontakt neu sind. Zu prüfen sind die drei übrigen Fälle: bekannte Firma mit neuem Ansprechpartner, bekannte Firma mit bekanntem Ansprechpartner, sowie neue Firma mit bereits bekannter E-Mail-Adresse. Erwartet wird jeweils, dass nur die fehlenden Datensätze angelegt werden und der Vorgang immer entsteht. Auch die Normalisierung gehört dazu: abweichende Schreibweise von Rechtsform, „Straße“ gegen „Str.“ und Groß- und Kleinschreibung. @Ronny @Claude
- [x] T-07: Visualisierung der Datenbank abgeschlossen. DBeaver ist am 26. November 2026 mit der lokalen Datenbank auf Port 5433 verbunden und geprüft. Offen bleibt die Entscheidung, ob Basti denselben Zugang über pgAdmin im Container bekommt.
- [x] T-08: E-Mail-Triage des Sales-Postfachs nach UC-01 bauen. Am 27. November 2026 abgeschlossen und gegen 14 Testmails geprüft, darunter sieben Prompt-Injection-Versuche; Ergebnis in docs/sales-triage.md, Testbestand in docs/testmails.md. Ollama läuft dafür auf dem Host mit Gemma 4, siehe docs/ollama-setup.md. Am 30. November 2026 nachgezogen: `OLLAMA_BASE_URL` und `OLLAMA_MODEL` werden in `docker-compose.yml` an den n8n-Container durchgereicht, der Aufruf liest sie aus der Umgebung. Offen: Aufräumlauf für das Triageprotokoll, und der Workflow ist in n8n noch nicht aktiviert. @Ronny @Claude
- [x] T-09: Modell für den Antwortentwurf festgelegt. Am 27. November 2026 entschieden: `gemma4:e4b` ist Standard, die beiden größeren Varianten sind vom Entwicklungsrechner und aus der Dokumentation entfernt (Begründung in docs/ollama-setup.md). Die Temperatur bleibt bei 0,2 statt der von Google empfohlenen 1,0; Ronny hat den Vergleich am 30. November 2026 als für die Demo nicht relevant eingestuft. Der niedrigere Wert ist ohnehin der vorsichtigere, weil eine höhere Temperatur erfundene Angaben begünstigt. @Ronny

## Für den 28. November 2026 verabredet

- [x] T-10: Wissensspeicher spezifizieren. Entscheidung: Hybrid aus aktuellen Google Sheets und kuratierten Google-Drive-Dokumenten; PostgreSQL hält nur Quellenmetadaten und Audit-Daten. Der erste Connector arbeitet direkt und quellenbelegt; Vektorindex/RAG bleibt ein späterer Retrieval-Adapter. @Basti @Ronny
- [x] T-11: Governance-Grundlage mit den neuen Wissens- und Sales-Workflows verbinden. `knowledge-query.v1` und `sales-process.v1` prüfen externe Rollen, Policies und Audit-Ereignisse vor jeder Aktion. Lead-Eingang und bestehende Triage behalten ihre nachgelagerte Audit-Absicherung; eine vollständige Rechteprüfung vor jedem bestehenden Tabellenabruf bleibt offen. @Basti @Ronny
- [x] T-12: Chat-Schnittstelle definieren und als Discord-first Adapter umsetzen. `/nb-ask`, `/nb-revise` und `/nb-approve` nutzen den kanalneutralen Vertrag `company-chat.v1`; Slack, Teams und interne Website können später denselben Vertrag verwenden. Die öffentliche Website-Projektion akzeptiert keine Rollen oder Drive-Credentials aus dem Browser. @Ronny @Basti
- [ ] T-13: Restliche Google-Sheets-/Drive-/Gmail-Connectoren aktivieren und mit Dienstkonto, Ordner-IDs, Vorlagen und Mailbox-Routing verbinden. Der Produktkatalog ist als direkter Google-Sheets-Lesepfad umgesetzt; live zu verifizieren bleiben Credential, Sheet-Freigabe sowie weitere Quellen wie Kundendatenbank, Lager, Drive und Mailbox. @Basti @Ronny
- [ ] T-14: Google-Docs-Platzhaltervertrag, PDF-Export, Gmail-Draft-Anhang und idempotente Angebots-/Vertragsrevisionen gegen synthetische Drive-Daten live abnehmen. @Basti @Ronny
- [ ] T-15: Discord-/Drive-/Gmail-End-to-End-Abnahme durchführen: sichtbare Chat-Benachrichtigung, korrekte Mailbox, korrekter PDF-Anhang, Rollen-Denials, Freigabe und Folgeaufgaben. @Basti @Ronny
- [ ] T-16: Vier Punkte aus dem Import der Wissens-Workflows auf Ronnys Rechner am 3. Dezember 2026 nachziehen. @Basti
  1. **Credential-ID.** Der Google-Sheets-Knoten von `knowledge-query.json` verwies auf eine Credential-ID aus Bastis Umgebung. Dadurch scheiterte `n8n publish:workflow` nach jedem Import an der Credential-Prüfung. Die Referenz lautet jetzt `nordbrew-google-sheets`, passend zu `nordbrew-postgres` und `nordbrew-discord-adapter`. In jeder Umgebung muss ein `googleApi`-Credential unter dieser ID liegen, mit Leserecht des Dienstkontos auf den Produktkatalog.
  2. **Reihenfolge im Bootstrap.** `scripts/bootstrap-phase1.sh` veröffentlicht die Workflows und startet n8n erst danach neu. Ein Credential, das n8n beim Import noch nicht aufgelöst hat, lässt die Veröffentlichung fehlschlagen; ein Neustart vor dem Veröffentlichen behebt das.
  3. **Rechteprüfung je Quelle** (behoben in `923f98b`). Die SQL-Abfrage in `Load Authorized Knowledge Sources` filtert korrekt nach `allowed_roles`, der Code-Knoten danach hat das Ergebnis aber nicht ausgewertet: `readProductCatalog` war wahr, sobald überhaupt eine Quelle erlaubt war und keine `source_ids` angefragt wurden. Die Rolle `service_tech`, die nur `tickets` lesen darf, erhielt deshalb den vollständigen Produktkatalog mit Kauf- und Mietpreisen, entgegen `knowledge.source_registry` und der Kontrollanforderung von UC-16. Das Audit-Ereignis schrieb dabei `allow`. Für `tests/test_knowledge_contract.py` fehlt der Fall „Rolle ohne Katalogrecht fragt ohne `source_ids`".
  4. **Python auf dem Entwicklungsrechner.** `python3` zeigt dort auf den Platzhalter aus dem Microsoft Store, nicht auf einen Interpreter; `pytest` ist nicht installiert. Die Skripte brauchen deshalb einen Verweis auf das vorhandene `pythoncore-3.14`, und die Testsuite ist auf diesem Rechner noch nie gelaufen.
- [ ] T-17: UC-04 Angebotserstellung umsetzen. Die Fachplanung steht seit dem 3. Dezember 2026 in [specs.md](specs.md) UC-04; offen ist die Umsetzung in dieser Reihenfolge: @Ronny @Claude
  1. ~~Blätter `Angebote` und `Angebotspositionen` anlegen.~~ Erledigt am 3. Dezember 2026 in der Kundendatenbank statt in einem eigenen Spreadsheet, mit Nummernkreis `AN-0001`, Auswahllisten auf `status`, `freigabe_status`, `freigabe_rolle`, `owner`, `art` und `einheit` sowie dem Beispielangebot AN-0001 zu OP-0001.
  2. ~~Phase `Angebot angefordert` in die Auswahlliste des Blattes `Pipeline` aufnehmen.~~ Erledigt am 3. Dezember 2026; der Wert steht vor `Angebot erstellt` und ist der Auslöser des Workflows.
  3. ~~Angebotsvorlage als Google Doc mit Platzhaltern ablegen und ihre Version im Dokument selbst führen.~~ Erledigt am 3. Dezember 2026 im Ordner `Sales/Angebote`, Version `v1.0`; die Platzhalter stehen in specs.md UC-04.
  4. Policy-Zeilen für `sales` auf `offers` ergänzen (`create`, `read`, `update`, Scope `own`) sowie die getrennten Rechte für Versandfreigabe und Rabattfreigabe. Bisher fehlt `sales` auf `offers` vollständig und `approvals/approve` steht auf `deny`, womit weder das Anlegen noch die Freigabe möglich ist. @Basti
  5. Workflow bauen: Zeitplan, Positions- und Preisermittlung nach Regeln, Rabattregel aus dem Blatt `Rabatte`, Dokument aus der Vorlage, PDF-Export nach `Sales/Angebote`, Zeilen in `Angebote` und `Angebotspositionen`, Pipeline-Phase von `Angebot angefordert` auf `Angebot erstellt` nachziehen, Audit-Ereignis, Idempotenz über `opportunity_id` und Positionsstand.
  6. Discord-Benachrichtigung der Freigabe ergänzen: Steht ein Angebot auf `Freigabe ausstehend`, geht eine Nachricht an die Teamleitung Sales oder die Geschäftsführung, mit Angebotsnummer, Revision, Rabatt und Regel. Ohne diesen Schritt wartet die Freigabe in der Tabelle, bis jemand nachsieht. Der Kanal und der Adapter existieren bereits für die Lead-Benachrichtigung. @Basti
  7. Gegen das Szenario SpreeWorks abnehmen: zwei NB Office 50, Rabattwunsch 10 %, erwartet werden Auftragsvolumen in RM-02, Rabatt 0 im Entwurf, der Wunsch wörtlich im Feld `kundenwunsch` und eine Freigabeaufgabe erst, wenn Sales den Rabatt einträgt.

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
