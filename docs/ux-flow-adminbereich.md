# UX-Flow Admin-Bereich

Ordnet die Notizen von Ronny und Basti vom 10. Dezember 2026 zu einem Ablauf, legt die Reihenfolge der Umsetzung fest und teilt die Arbeit so auf, dass wir uns nicht in dieselben Dateien schreiben.

Das Chart dazu liegt im Miro-Board im eigenen Rahmen **UX-Flow Admin-Bereich**, unter dem bestehenden Sales-Prozess: <https://miro.com/app/board/uXjVEG-ElB4=>

## Der tragende Gedanke

Fast jede notierte Funktion ist ein Fall derselben Schleife:

```
Ereignis im Backend
  → Notification entsteht (eine Zeile je Empfänger, bestimmt aus Rolle und Owner)
  → Indicator in der Topbar, Eintrag in der Inbox
  → Der Link führt auf die Detailseite des betroffenen Datensatzes
  → Dort handelt der Mensch (freigeben, ablehnen, ändern, Angebot erstellen)
  → Das Backend reagiert, der Status wandert, die nächste Notification entsteht
```

Daraus folgt die Reihenfolge: **die Schleife zuerst, die Flows danach.** Notifications, Reminder und Eskalationen sind nicht je Feature zu bauen, sondern einmal als Mechanik, auf die alles andere aufsetzt. Wer mit der Freigabenansicht anfängt, baut die Benachrichtigung ein zweites Mal.

## Was schon da ist

Damit die Schätzungen stimmen, der Bestand vom 10. Dezember 2026:

| Vorhanden | Fehlt |
| --- | --- |
| Seiten für Accounts, Pipeline, Verträge, Katalog, je mit Detailseite | Seiten für Angebote, Freigaben, Kontakte, Admin, Dashboards |
| `crm.offers` mit `approval_status`, `approved_by`, `approval_role`, `approval_note`, `net_total`, `discount_percent`, `pdf_link` | Keine Tabelle für Notifications |
| `crm.opportunities.expected_value` (32 von 38 Zeilen belegt) | Keine Tabelle für Fristen und Reminder |
| `governance.audit_events`, `governance.workflow_runs`, `governance.fixture_users` mit acht Rollen | Keine Ansicht auf diese drei Tabellen |
| Chat unter `/chat` mit `/api/chat` und `/api/knowledge` | Kein Widget unten rechts, keine Gruppenchats |
| Mailpit mit Web-UI auf Port 8025 | Keine Einbindung in die Website |
| `crm.templates` als Tabelle | Tabelle ist leer und hat keine Spalte für den Inhalt |
| Owner-Zuweisung im Provider (`lead_owner`, wer am wenigsten Standorte hält) | Keine Behandlung von Accounts ohne Owner |

Zwei Befunde sind wichtig für die Planung:

- **`expected_value` ist eine Zahl von Hand**, keine Summe. Sechs Vorgänge haben keine. Die über das Formular entstandenen Leads setzen sie nicht. Das ist ein kleiner, abgeschlossener Schritt mit sofort sichtbarer Wirkung.
- **`crm.templates` hat keine Spalte für den Inhalt**, nur `source_path` und `format`. Die Vorlagen liegen heute in Google Docs. Der Vorlagen-Editor hängt damit an Punkt 4 des Tagesplans (Google raus) und kommt deshalb spät.

## Reihenfolge

### Stufe 1 — Die Mechanik (ohne sie verdoppelt sich spätere Arbeit)

1. **Notifications als Tabelle und API.** `governance.notifications`: Empfänger als `fixture_key`, Rolle, Art, Titel, Beschreibung, Ziel-Link, `created_at`, `read_at`. Dazu eine Route zum Lesen und zum Als-gelesen-markieren. Der Provider bekommt einen Endpunkt, über den Workflows Notifications erzeugen.
2. **Fristen und Reminder als Tabelle und geplanter Workflow.** `governance.due_items`: woran die Frist hängt, fällig wann, an wen, welche Stufe (Reminder, Eskalation), erledigt wann. Ein Workflow im Zeitplan arbeitet die fälligen ab. So sind alle Reminder und Eskalationen der Notizen ein Datensatz und keine eigene Logik: 24h Freigabe offen, 48h Eskalation, 48h keine Kundenantwort, 24h Vertrag liegt.
3. **Inbox und Indicator in der Topbar.** Punkt mit Anzahl, Liste mit Beschreibung und Link, als gelesen markieren. Das ist die eine Stelle, an der jede spätere Funktion sichtbar wird.
4. **Rollenkontext in der Oberfläche.** Die acht Fixture-Rollen gibt es schon; die Oberfläche muss wissen, wer angemeldet ist, und daraus Sichtbarkeit und Empfängerkreis ableiten. Vorbedingung für Dashboards, Freigaben und die Adminansicht.

### Stufe 2 — Die Daten richtigstellen

5. **Nettowert aus den Positionen.** `expected_value` wird berechnet, nicht eingetragen: Summe der Positionen des Vorgangs, inklusive mehrerer Standorte. Die sechs leeren Vorgänge füllen sich dadurch.
6. **Positionen im Vorgang anlegen.** Auf der Pipeline-Detailseite Positionen aus dem Katalog hinzufügen und entfernen, je Standort, mit Menge. Der Nettowert rechnet sofort nach.
7. **Parent-Account verlinken.** Die Accountseite zeigt den Hauptstandort schon als Text; daraus wird ein Link, und der Hauptstandort listet seine Nebenstandorte.
8. **Owner-Zuweisung für Accounts ohne Owner.** Die faire Verteilung gibt es im Provider für neue Leads. Fehlt noch: ein Lauf über Accounts ohne Owner, und eine Last-Grenze, damit niemand überläuft.

### Stufe 3 — Die Flows sichtbar machen

9. **Navigation ergänzen.** Kunden, Pipeline, Angebote, Freigaben, Kontakte, Katalog. Angebote und Kontakte sind Listen über vorhandene Tabellen, also wenig Arbeit und sofort nützlich.
10. **Angebotsdetailseite.** PDF-Vorschau, Download, und die Aktionen: annehmen, ablehnen mit Begründung, ändern mit Parametern und Begründung.
11. **Freigabenansicht.** Liste der offenen Freigaben, Sidebar mit den Iterationen und dem Feedback, Freigeben und Revise. Revise setzt den Status zurück und verlangt einen Kommentar; der Vorgang wird angepasst und das Angebot neu erstellt.
12. **Angebot erstellen aus dem Vorgang.** Knopf auf der Pipeline-Detailseite, der den vorhandenen Workflow anstößt.
13. **Statuskette bis zum Abschluss.** Angebot verschickt, Kunde nimmt an, Vertrag angefordert, Vertrag erstellt, Vertrag versendet, Closed und unterzeichnet. Die Fristen aus Stufe 1 hängen sich an diese Übergänge.

### Stufe 4 — Sichten und Komfort

14. **Dashboards je Rolle.** Sales sieht die eigenen Vorgänge und Fristen, Teamleitung die offenen Freigaben des Teams, Geschäftsführung Pipeline und Eskalationen, Admin die Läufe und Fehler. **Hier sind Rückfragen offen** (siehe unten).
15. **Adminansicht.** `governance.audit_events` und `governance.workflow_runs` als Liste mit Filter, dazu der Mailpit-Viewer. Mailpit hat ein eigenes Web-UI auf 8025; das als Panel einzubinden ist klein. Ein eigener Mail-Viewer wäre es nicht — Bastis Einschränkung „nur wenn Aufwand nicht zu krass" ist damit erfüllt.
16. **Sprachumschaltung.** Sichtbare Texte in die Sprachschicht, Umschalter Deutsch und Englisch. Kommt bewusst spät: je später, desto weniger Texte sind noch in Bewegung. Die Kundendaten bleiben deutsch (Constitutions 8.1).
17. **Chat als Widget unten rechts.** Der Chat existiert als Seite; hier wird er ein Widget mit der Wissensdatenbank. Gruppenchats je Abteilung mit gemeinsamer Historie, in die die Notifications gepostet werden — das ist die Logik, die heute Discord trägt.

### Stufe 5 — Nach dem Google-Ausbau

18. **Vorlagen-Editor.** 3:2-Ansicht, links Vorschau, rechts HTML. Braucht eine Spalte für den Inhalt in `crm.templates` und die aus Google geholten Vorlagen. Geht deshalb erst nach Punkt 4 des Tagesplans.

## Arbeitsteilung

Die Trennlinie ist **Datenschicht gegen Oberfläche**, nicht Feature gegen Feature. So berührt keiner von uns die Dateien des anderen.

| | Ronny | Basti |
| --- | --- | --- |
| **Gebiet** | Oberfläche: Seiten, Komponenten, Navigation, Formulare | Datenschicht: Schemata, Provider-Endpunkte, Workflows |
| **Dateien** | `website/app/(crm)/**`, `website/components/**`, `website/app/globals.css` | `backend/admin/db/*.sql`, `backend/local-provider/app.py`, `backend/n8n/workflows/*` |
| **Stufe 1** | 3 (Inbox und Indicator), 4 (Rollenkontext in der Oberfläche) | 1 (Notifications-Tabelle und API), 2 (Fristen und Reminder-Workflow) |
| **Stufe 2** | 6 (Positionen anlegen, Oberfläche), 7 (Parent-Account verlinken) | 5 (Nettowert berechnen), 8 (Owner-Zuweisung) |
| **Stufe 3** | 9 (Navigation), 10 (Angebotsdetailseite), 11 (Freigabenansicht) | 12 (Angebot erstellen anstoßen), 13 (Statuskette in den Workflows) |
| **Stufe 4** | 14 (Dashboards), 16 (Sprachumschaltung), 17 (Chat-Widget) | 15 (Adminansicht: Abfragen und Mailpit-Einbindung) |

### Die gemeinsamen Dateien

Drei Dateien brauchen beide. Dafür gilt: **wer sie anfasst, claimt sie einzeln und kurz**, nach dem Verfahren aus Constitutions Abschnitt 10.

- `website/lib/entities.ts` — neue Entitäten (Angebote, Freigaben, Kontakte, Notifications)
- `website/lib/record.ts` — die Felder der Detailseiten
- `website/app/api/crm/[entity]/route.ts` — die Lese-Route

Vorschlag, um auch das zu entschärfen: Basti legt die Entitäten für Angebote, Freigaben und Kontakte in einem Zug an, bevor Ronny mit Stufe 3 beginnt. Dann ist diese Datei einmal angefasst statt dreimal.

### Warum die Teilung so herum

Stufe 1 ist der Punkt, an dem wir wirklich parallel arbeiten können: die Notifications-Tabelle und die Inbox sind zwei Enden derselben Sache, und der Vertrag dazwischen ist eine Handvoll Felder. Den sollten wir festlegen, bevor beide anfangen — sonst baut einer gegen eine Annahme.

Ab Stufe 3 wird es enger, weil Oberfläche und Workflow am gleichen Statusmodell hängen. Deshalb steht die Statuskette (13) bei Basti und die Ansichten darauf (10, 11) bei Ronny: die Werte kommen aus einer Hand, die Darstellung aus der anderen.

## Offene Rückfragen

Basti hat bei den Dashboards selbst „Rückfragen stellen" notiert. Die Fragen, die wir vor Stufe 4 klären müssen:

1. **Was sieht welche Rolle?** Acht Fixture-Rollen sind viel für vier Dashboards. Reichen vier Zuschnitte (Sales, Teamleitung, Geschäftsführung, Admin), und die übrigen vier Rollen bekommen den Sales-Zuschnitt?
2. **Dürfen Teamleitungen die Logs sehen oder nur die Freigaben ihres Teams?** Bastis Notiz 14 sagt, Opportunities und Logs seien für Geschäftsführung und Teamleitung sichtbar, Admin sieht alles inklusive Eskalation. Die Abgrenzung zwischen „Vorgänge des Teams" und „Audit-Log" ist noch nicht scharf.
3. **Zählt eine Notification je Empfänger oder je Ereignis?** Je Empfänger ist für den Indicator und das Als-gelesen-markieren das Richtige, kostet aber mehr Zeilen. Ich würde je Empfänger nehmen.
4. **Wohin eskaliert nach der Geschäftsführung?** Bastis Notiz 15 nennt 24h, dann 48h Teamleitung, dann wieder 24h Geschäftsführung. Danach bleibt die Frist offen stehen, oder sie wiederholt sich. Das sollten wir festlegen, bevor der Reminder-Workflow gebaut wird.
5. **Gruppenchats: Ersatz für Discord oder zusätzlich?** Notiz 11 sagt, alles was Discord in der Logik übernommen hat, soll im Gruppenchat landen. Wenn das ein Ersatz ist, fällt der Discord-Adapter weg und das Repo wird kleiner — was zu Punkt 4 des Tagesplans passt. Wenn es zusätzlich ist, schreiben die Workflows an zwei Stellen.

## Nicht in diesem Plan

- Die acht Workflows, die noch an Google hängen. Sie sind Punkt 7 des Tagesplans und Vorbedingung für den Vorlagen-Editor.
- Das Entfernen privater Identifier und das Public-Schalten. Punkt 4 des Tagesplans, zuletzt.
