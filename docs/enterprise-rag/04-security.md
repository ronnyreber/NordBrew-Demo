# 04 · Berechtigungen und Bedrohungsmodell

[Übersicht](README.md) · [Prozessmatrix](02-use-case-matrix.md) · [Negativtests](08-evaluation.md)

## Vertrauensgrenzen

Die [Datenbank](../../backend/admin/db/02-seed.sql) beschreibt acht Rollen. Der [Local Provider](../../backend/local-provider/app.py) führt in `ROLES` bislang vier Schlüssel. Die Kontoauswahl ist eine Demo-Identität. Diese Matrix beschreibt die angestrebte Obergrenze des Zugriffs. Eine Rolle im Seed belegt keinen funktionierenden Login oder End-to-End-Zugriff.

| Rollenschlüssel | Erlaubte Sicht im Zielbild | Erlaubte Dokumente | Negativprobe |
| --- | --- | --- | --- |
| `sales` | Eigene Leads, Accounts, Angebote, Verträge und Aufgaben sowie freigegebene Katalog- und Bestandsfelder | Vertrieb und allgemeine Prozesse | Fremdes Angebot und Audit verweigern |
| `teamlead_sales` | Vertriebsdaten und Freigaben des eigenen Teams | Vertriebs- und Freigabeverfahren | Fremdes Team und Supportticket verweigern |
| `ceo` | Genehmigte Unternehmensauswertungen, zugewiesene Entscheidungen und Compliance-Fälle | Management und ausdrücklich freigegebene Fachrichtlinien | Technische Einsatzdetails ohne Zweck verweigern |
| `admin_ai_ops` | Quellenmetadaten, Modellzustand, Richtlinienkonfiguration, bereinigte Betriebsdaten | Technische Betriebsanleitungen | Vertragstext, Kundeninhalte und geschützte Dokumentauszüge verweigern |
| `purchasing` | Bestand, Bestellungen, Lieferdaten, Lieferanten und zugelassene Einkaufskonditionen | Beschaffung und Lager | Verkaufsrabatt und Vertragskonditionen verweigern |
| `customer_service` | Zugewiesene Tickets, Geräte, Vertragsstatus und Leistungsanspruch | Support und Retouren | Fremdes Ticket und Angebotsdetails verweigern |
| `teamlead_customer_service` | Eigene Teamtickets, Einsatzplanung und Teamberichte | Serviceverfahren und Teamsteuerung | Vertriebsangebote und fremde Teamkennzahlen verweigern |
| `service_tech` | Zugewiesener Einsatz, Gerät, Standort, Termin und notwendiger Leistungsumfang | Technische Anleitungen | Unzugewiesenes Gerät, Preise und Vertragskonditionen verweigern |

Eine Richtlinie mit gemischter Sicht wird in getrennte, eigenständig freigegebene Dokumente aufgeteilt. Die Berechtigung für einen allgemeinen Leitfaden erteilt kein Recht auf einen Einzelfall. Technische Administration allein verleiht keine fachliche Leseberechtigung.

## Prüfablauf

1. **Identität auflösen.** Im Pilot wird die serverseitig gebundene Demo-Sitzung verwendet. Der Vorschaumodus mit frei gewähltem Konto bekommt keinen Zugang zu geschütztem RAG. Direkte Aufrufe von Webhook oder Provider benötigen authentifizierte Dienstidentität und eine für diesen Aufruf überprüfbare Delegation. Rollenfelder aus JSON, Browser und Dokumenten genügen nie.
2. **Rechte schneiden.** Für delegierte Aufrufe gelten Nutzerrechte ∩ Dienstrechte ∩ Prozesszweck ∩ Quellenfreigabe. Ein zeitgesteuerter Workflow erhält eine eigene, explizit begrenzte Lesepolicy. Fehlen Identität, Zweck, Owner, Team oder Zuordnung für den erforderlichen Zugriff, wird abgelehnt. Ein ausdrückliches Verbot hat Vorrang.
3. **Daten reduzieren.** Datensätze, zulässige Felder, aktive Dokumentversion und Abschnittsrechte vor Suche und Aggregation einschränken. Der Lesezugang darf keine Geschäftsdaten schreiben. Such- und Modellkomponenten erhalten keine allgemeinen Datenbankzugänge. Verbotene Texte, Titel, IDs, Zähler und Links dürfen keinen Kontext oder Vorschlag erreichen.
4. **Ausgabe absichern.** Belege, Revision und Zugriff vor Antwort, Quellenansicht und erneuter Anzeige überprüfen. Bei zwischenzeitlichem Entzug Ergebnis verwerfen. Für fehlende und fremde konkrete Objekte dieselbe neutrale Antwort verwenden. Rechtefehler dürfen keinen Wechsel zu Snapshots oder öffentlichen Daten auslösen.
5. **Nebenwirkungen isolieren.** Das Gateway besitzt keine Schreib-, Versand- oder Freigabewerkzeuge. Nur Audit- und Betriebsereignisse gehen an getrennte Protokollwege. Der aufrufende Fachworkflow prüft Berechtigung und Revision selbst, auch wenn bereits ein Textvorschlag vorliegt.

## Bedrohungen und Gegenmaßnahmen

| Situation | Schutz | Prüfung |
| --- | --- | --- |
| Gefälschte Rolle oder direkter Dienstaufruf | Dienst und Sitzung getrennt verifizieren, abgelaufene oder zweckfremde Delegation ablehnen | S01, S04 |
| Manipulierte Anweisung aus Dokument oder E-Mail | Text als Daten abgrenzen, Quellen und Werkzeuge durch Anwendung festlegen, Ausgabe gegen Belege prüfen | S05 |
| Rückschluss auf fremden Vorgang über Suche oder Quellenlink | Vorfilter, neutrale Antwort, keine fremden Trefferzahlen, keine offenen Dateipfade | S02, S06 |
| Veraltete Rechte, falsche Indexversion, Wiederherstellung aus Backup | Autoritatives Register bei jedem Abruf prüfen, bis zum Abgleich sperren | K01, K04, B03 |
| Wechsel des Kontos während einer Anfrage | Anfrage abbrechen, verspätete Antwort verwerfen, UI und lokalen Kontext leeren | S07 |
| Inhalte in Telemetrie, n8n-Ausführung oder Browsercache | Ausführungsdaten minimieren, sensible Vorschau deaktivieren, keine geschützten Inhalte dauerhaft im Browser | B02, S07 |
| Externe Ausgabe interner Belege | Interne Begründung und kundentauglichen Text trennen, eigene Feldfreigabe für Empfänger, menschliche Prüfung | S08 |

## Verlauf, Protokolle und Löschung

Das [Widget](../../website/components/ChatWidget.tsx) speichert heute Verlauf im Browser pro Konto. Geschützte RAG-Antworten, Belege und zugehörige Fragen bleiben im Pilot ausschließlich im flüchtigen Sitzungskontext. Keine Übergabe an `localStorage`, Browsercache oder gemeinsamen Antwortcache. Bei Konto- oder Rechtewechsel, Logout und Sitzungsende den Kontext entfernen. Vor erneutem Anzeigen die Gültigkeit serverseitig prüfen. Bereits gelesene Informationen lassen sich durch einen Widerruf nicht zurückholen.

Für `governance.audit_events` werden Korrelations-ID, pseudonyme Identität, Zweck, Policy-Version, Entscheidung, zulässige technische Quellenreferenzen, Version und Zeitpunkt benötigt. Für `governance.workflow_runs` genügen Laufstatus, Laufzeit, Suchmodus, Modellkennung und bereinigte Fehlerklasse. Kein Fragetext, Prompt, Quellenauszug, Embedding, Mailinhalt oder Token in diesen Ereignissen. Fehler beim vorgeschriebenen Audit sperren die geschützte Ausgabe. Auch n8n-Ausführungsspeicher und HTTP-Fehlerpfade prüfen.

Planungswert für die isolierte Demo sind 30 Tage für minimierte Betriebs- und Auditdaten, danach tägliche Löschung. Vor produktiver Nutzung sind Aufbewahrung, Zugriffsprotokollierung, Löschfristen, Backups und Zuständigkeiten je Datenklasse verbindlich festzulegen. Für Produktionskonten gelten zusätzlich die [Betriebsanforderungen](09-roadmap.md).
