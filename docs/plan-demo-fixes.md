# NordBrew – Plan für die Demo-Abnahme

Ausgangspunkt ist dev bei `b677332`. Jede Zeile erhält einen eigenen Fix-Commit. Die Tabelle nennt die Abnahmekriterien, keine vorweggenommenen Ergebnisse.

| ID | Änderung und Prüfung |
| --- | --- |
| F05 | n8n mit lokaler PostgreSQL-Verbindung starten und die sieben lokalen Workflows ohne externe Connectoren veröffentlichen. |
| F06 | Fehlende Diagnosefelder auch auf bestehenden Volumes ergänzen. Admin-API und wiederholten Start prüfen. |
| F04 | Installiertes Ollama-Chatmodell wählen, fehlende Modelle melden, echte Inferenz und Ausfall unterscheiden. |
| F11 | Drei technische Fehler binnen einer Stunde müssen ohne Collector-Vorlauf eine Adminmeldung erzeugen. |
| F02 | Rabattwechsel 0 → 10 → 2 Prozent auf dieselbe Preisbasis rechnen. |
| F03 | Revisionen auf Rolle und aktuellen Stand prüfen, alte Freigaben und Fristen schließen. |
| F08 | Freigegebene Angebote bleiben nach dem Entwurf für Verträge verfügbar. |
| F09 | Nach Unterschrift keine offene Angebotsantwort mehr anzeigen oder anmahnen. |
| F10 | Vertragskopf und Positionen aus der freigegebenen Revision befüllen. |
| F01 | Vertragsvorlage vollständig befüllen, mehrseitig rendern und Mailpit-Anhang auf Inhalt prüfen. |
| F07 | Offene Angebote, Verkaufschancen und Verträge trennen und mit dem CRM abgleichen. |
| F12 | Öffentliche Produktanfragen zulassen, interne Daten verweigern. |
| F13 | Vorschau samt Schließen-Schalter über Navigation und Chat anzeigen. |
| F14 | Keine Überbreite beim Admin-Konto mit 1366 Pixeln. |
| F15 | Alle CRM-Ziele bei 390 Pixeln über ein Menü erreichen. |
| F16 | Nach Absenden Formularbestätigung fokussieren und einblenden. |
| F17 | Produktempfehlung nach Absenden erhalten. |
| F18 | Leseposition am Anfang langer Antworten setzen. |
| F19 | Einzelne und alle Nachrichten mit eindeutigen Aktionen als gelesen markieren. |
| F20 | PDF aus Mailpit nur nach erneuter Rollenprüfung öffnen. |
| F21 | Englische Statusanzeigen und Zahlen mit deutschem Datenbestand prüfen. |
| F22 | Angebot und Vertrag in beide Richtungen verlinken. |
| F23 | Technische Zeitstempel in lokaler Darstellung ausgeben. |

Browserabnahme ausschließlich mit Chrome DevTools MCP. Die End-to-End-Abnahme verwendet synthetische Daten in einem separaten Compose-Projekt. Abweichungen zwischen CRM, n8n-Ausführungen, PostgreSQL, Mailpit und tatsächlich ausgelieferten PDF-Dateien separat prüfen. Keine echten Nachrichten versenden.

## Abnahme am 14. Dezember 2026

Die Testumgebung verwendete ein eigenes Compose-Projekt mit leeren Volumes, synthetischen CRM-Daten und Mailpit. Die Website lief auf Port 13100. Alle UI-Prüfungen liefen im Chrome DevTools MCP. Die statische Testsuite, TypeScript, der Website-Build und die Laufzeittests für UX, Leads, Angebots- und Vertragsaktionen sowie Admin-Eskalation waren erfolgreich.

| Bereich | Geprüftes Ergebnis |
| --- | --- |
| F01, F10 | Der gemischte Vertrag aus Kauf, Service und Miete enthielt drei Positionen über zwei PDF-Seiten, 4.491,00 € einmalig und 115,20 € monatlich bei 36 Monaten. Im Mailpit-Anhang waren das Angebotsdatum, das Unterschriftsfeld und keine offenen Vorlagenschlüssel enthalten. Nicht vereinbarte Bedingungen bleiben ausdrücklich offen. |
| F02, F03 | Der Rabattwechsel auf 7.480,00 € ergab 6.732,00 € bei 10 % und 7.330,40 € bei 2 %. Der Versuch des Sales-Kontos, die ausstehende Freigabe durch Revision zu umgehen, wurde verweigert. Eine ältere Revision wurde gesperrt. |
| F04, F07, F12 | Das vorhandene Modell `gemma4:e4b` antwortete über n8n bis ins Website-Widget. Die Teamleitung sah vier offene Angebote, einen offenen Vertrag und 40 offene Verkaufschancen. PostgreSQL bestätigte die Zahlen im Testbestand. Der öffentliche Endpunkt lieferte eine Produktempfehlung mit HTTP 200 und verweigerte Vertragsdaten mit HTTP 403. |
| F05, F06, F11 | Beim ersten Start wurden sieben Workflows veröffentlicht. Die Migration ergänzte auf einer alten Testschema-Kopie die vier Diagnosefelder und ließ sich erneut ausführen. Drei absichtliche Provider-Ausfälle lösten die Admin-Eskalation aus. |
| F08, F09, F22 | Die Vertragsaktion blieb nach dem Mailentwurf aktiv. Der Link zurück öffnete Revision 4. Nach Unterschrift zeigte die Pipeline den Abschluss und keine offene Antwort. Die zugehörigen Fristen waren geschlossen. |
| F13–F19 | Die Vorschau ließ sich oben schließen. Keine Seitenüberbreite bei 1366 und 390 Pixeln. Mobil waren elf Admin-Ziele erreichbar. Die Bestätigung erhielt den Fokus, die Empfehlung für 42 Personen blieb sichtbar. Die 778 Pixel lange Chatantwort begann am oberen Rand des 323 Pixel hohen Lesebereichs. Einzel- und Sammelaktion entfernten jeweils die passende Ungelesen-Markierung. |
| F20, F21, F23 | Die Teamleitung erhielt den PDF-Inhalt. Ein anderes Sales-Konto erhielt für dieselbe URL HTTP 404. Englische Beträge, Statuswerte und die lokalisierte Quellenzeit waren sichtbar. |

Die sechs Workflows für Chat, Angebote, Verträge, Fristen, Fehler und Ausführungserfassung liefen mit ihren regulären Auslösern. Für den siebten Workflow wurde in einer isolierten Kopie der Zeittrigger durch einen manuellen Start ersetzt. n8n entfernte den 91 Tage alten Testlauf und behielt den einen Tag alten. Der automatische Start um 03:15 Uhr und externe Connectoren waren nicht Teil der Live-Abnahme.
