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
