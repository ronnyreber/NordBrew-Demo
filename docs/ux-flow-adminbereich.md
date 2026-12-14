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

- **`expected_value` wird aus den Positionen berechnet**, nicht von Hand gepflegt. Bestehende Werte werden aus `opportunity_positions.net_total` nachgezogen; spätere Positionsänderungen halten die Summe automatisch aktuell.
- **`crm.templates` hat keine Spalte für den Inhalt**, nur `source_path` und `format`. Die Vorlagen liegen heute in Google Docs. Der Vorlagen-Editor hängt damit an Punkt 4 des Tagesplans (Google raus) und kommt deshalb spät.

## Reihenfolge

### Stufe 1 — Die Mechanik (ohne sie verdoppelt sich spätere Arbeit)

1. **Notifications als Tabelle und API.** `governance.notifications`: Empfänger als `fixture_key`, Rolle, Art, Titel, Beschreibung, Ziel-Link, `created_at`, `read_at`. **Eine Zeile je Empfänger** (Entscheidung 3): der Indicator ist dann ein `count`, und Als-gelesen-markieren ein Update auf einer Zeile, ohne Zuordnungstabelle und ohne Join. Dazu eine Route zum Lesen und zum Als-gelesen-markieren. Der Provider bekommt einen Endpunkt, über den Workflows Notifications erzeugen.
2. **Fristen und Reminder als Tabelle und geplanter Workflow.** `governance.due_items`: woran die Frist hängt, fällig wann, an wen, welche Stufe (Reminder, Eskalation), erledigt wann. Ein Workflow im Zeitplan arbeitet die fälligen ab. So sind alle Reminder und Eskalationen der Notizen ein Datensatz und keine eigene Logik: 24h Freigabe offen, 48h Eskalation, 48h keine Kundenantwort, 24h Vertrag liegt. **Nach der letzten Stufe meldet der Workflow nicht weiter** (Entscheidung 4): die Frist bleibt offen stehen und wird im Dashboard der Geschäftsführung und des Admins als überfällig geführt, mit Alter. Nichts entscheidet von selbst über ein Kundenangebot.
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

14. **Dashboards je Rolle, vier Zuschnitte** (Entscheidung 1). Sales sieht die eigenen Vorgänge und Fristen, Teamleitung Sales die offenen Freigaben des Teams, Geschäftsführung Pipeline und Eskalationen, Admin die Läufe und Fehler. Die vier Rollen ausserhalb des Sales-Flows — Einkauf, Service, Kundendienst, Teamleitung Kundendienst — bekommen die vorhandene Startseite mit den Listen, ohne Dashboard. Keine Sales-Zahlen bei Rollen, die damit nichts zu tun haben. Das Audit-Log bleibt bei Admin und Geschäftsführung; die Teamleitung sieht die Vorgänge, Angebote und Freigaben ihres Teams, nicht die Audit-Events (Entscheidung 2).
15. **Adminansicht.** `governance.audit_events` und `governance.workflow_runs` als Liste mit Filter, dazu der Mailpit-Viewer. Mailpit hat ein eigenes Web-UI auf 8025; das als Panel einzubinden ist klein. Ein eigener Mail-Viewer wäre es nicht — Bastis Einschränkung „nur wenn Aufwand nicht zu krass" ist damit erfüllt.
16. **Sprachumschaltung.** Sichtbare Texte in die Sprachschicht, Umschalter Deutsch und Englisch. Kommt bewusst spät: je später, desto weniger Texte sind noch in Bewegung. Die Kundendaten bleiben deutsch (Constitutions 8.1).
17. **Chat als Widget unten rechts.** Der Chat existiert als Seite; hier wird er ein Widget mit der Wissensdatenbank. Gruppenchats je Abteilung mit gemeinsamer Historie, in die die Notifications gepostet werden. Der Gruppenchat **ersetzt Discord** (Entscheidung 5), er tritt nicht daneben. Vorbedingung für Schritt 18.

### Stufe 5 — Discord-Ausbau und Vorlagen

18. **Discord ausbauen** (Entscheidung 5). Sieben Discord-Knoten in fünf Workflows (`angebot-erstellen`, `lead-intake` 2, `offer-approval` 2, `offer-approval-required`, `workflow-fehler`) werden auf den Gruppenchat umgestellt. Dazu fallen weg: der Adapter unter `backend/discord/` mit eigenem Dockerfile, das compose-Profil `discord`, die Tokens, die Guild- und Kanal-IDs. Kommt nach Schritt 17, weil der Gruppenchat vorher die Meldungen aufnehmen muss.
19. **Rollen-Compliance auf den Gruppenchat umstellen** (Entscheidung 6). `governance.external_role_mappings` hält heute acht Zeilen mit `provider = 'discord'` und der echten Guild-ID — das ist die Quelle der externen Rollenabbildung und zugleich einer der privaten Identifier aus Punkt 4 des Tagesplans. Der `provider` wechselt auf `company-chat`, Guild- und Rollen-IDs werden durch Abteilungs- und Rollenschlüssel ersetzt. `governance-check` und `03-role-compliance.sql` folgen. Dabei wird `tests/test_role_matrix.py` grün, der heute an der fehlenden `test-guild`-Zuordnung scheitert.

20. **Vorlagen-Editor.** 3:2-Ansicht, links Vorschau, rechts HTML. Braucht eine Spalte für den Inhalt in `crm.templates` und die aus Google geholten Vorlagen. Geht deshalb erst nach Punkt 4 des Tagesplans.

## Vertrag für Stufe 1

Vorschlag zur Abstimmung mit Basti, bevor einer von uns anfängt. Bastis Hälfte (Tabellen, Provider-Endpunkt) und Ronnys Hälfte (Inbox, Indicator) hängen an genau diesen Feldern. Die Konventionen sind von `governance.audit_events` übernommen: `bigint`-Sequenz, `timestamptz` mit `now()`, `correlation_id uuid`, `fixture_user` und `role_key` als Text, `metadata jsonb`.

### `governance.notifications`

| Spalte | Typ | Bemerkung |
| --- | --- | --- |
| `notification_id` | `bigint` | Sequenz, Primärschlüssel |
| `created_at` | `timestamptz not null default now()` | |
| `correlation_id` | `uuid not null` | bindet die Zeile an den Lauf in `audit_events` und `workflow_runs` |
| `fixture_user` | `text not null` | der Empfänger, ein `fixture_key` aus `governance.fixture_users` |
| `role_key` | `text not null` | die Rolle **zum Zeitpunkt der Meldung**, mitgeschrieben statt nachgeschlagen, damit ein späterer Rollenwechsel die Historie nicht umschreibt |
| `kind` | `text not null` | mit Check-Liste, siehe unten |
| `title` | `text not null` | eine Zeile für die Liste |
| `body` | `text not null` | die Beschreibung aus Bastis Notiz 9 |
| `entity` | `text not null` | `accounts`, `pipeline`, `offers`, `contracts` — ein Schlüssel aus `website/lib/entities.ts`, nicht eine fertige URL |
| `entity_id` | `text not null` | die fachliche ID, etwa `OP-0037` |
| `read_at` | `timestamptz` | `null` heisst ungelesen; der Indicator ist `count(*) where read_at is null` |
| `metadata` | `jsonb not null default '{}'` | |

Eine Zeile **je Empfänger** (Entscheidung 3).

`entity` und `entity_id` statt eines fertigen Links: die Oberfläche baut daraus den Pfad. Sonst zeigen gespeicherte Zeilen ins Leere, sobald sich eine Route ändert — und der Vorlagen- und Navigationsumbau in Stufe 3 ändert Routen.

Vorgeschlagene `kind`-Liste: `lead_assigned`, `approval_requested`, `approval_granted`, `approval_revised`, `offer_sent`, `offer_accepted`, `contract_created`, `contract_signed`, `reminder`, `escalation`. Als `text` mit Check-Constraint, nicht als Enum-Typ: eine Art dazuzunehmen ist dann ein `ALTER ... CHECK` und kein Typwechsel.

### `governance.due_items`

| Spalte | Typ | Bemerkung |
| --- | --- | --- |
| `due_id` | `bigint` | Sequenz, Primärschlüssel |
| `created_at` | `timestamptz not null default now()` | |
| `due_at` | `timestamptz not null` | wann der Workflow sie aufgreift |
| `entity` / `entity_id` | `text not null` | woran die Frist hängt |
| `kind` | `text not null` | `approval_pending`, `offer_no_reply`, `contract_no_reply`, `contract_stale` |
| `stage` | `smallint not null default 1` | 1 Reminder, 2 Teamleitung, 3 Geschäftsführung |
| `fixture_user` / `role_key` | `text not null` | wer auf dieser Stufe erfährt |
| `resolved_at` | `timestamptz` | |
| `resolved_reason` | `text` | `done`, `superseded`, `cancelled` |
| `correlation_id` | `uuid not null` | |
| `metadata` | `jsonb not null default '{}'` | |

**Eine Zeile je Stufe**, nicht eine Zeile, die weiterwandert. Der Workflow ist dann ein `select ... where due_at <= now() and resolved_at is null`, und die Stufen bleiben als Spur erhalten. Preis: wenn die Sache erledigt ist, müssen **alle** offenen Zeilen desselben `entity`, `entity_id` und `kind` geschlossen werden, nicht nur die fällige.

Gegen doppelte Erinnerungen ein Teilindex:

```sql
CREATE UNIQUE INDEX due_items_offen_idx
    ON governance.due_items (entity, entity_id, kind, stage)
    WHERE resolved_at IS NULL;
```

Nach der höchsten Stufe legt der Workflow keine neue Zeile an (Entscheidung 4). Die letzte bleibt offen stehen, und die Dashboards von Geschäftsführung und Admin führen sie mit ihrem Alter als überfällig.

### Der Provider-Endpunkt

`POST /notifications` nimmt ein Ereignis und **einen Empfängerkreis**, nicht eine fertige Zeile — die Auflösung von Rolle und Owner auf `fixture_user` gehört ins Backend, damit nicht jeder Workflow sie nachbaut:

```json
{
  "correlation_id": "...",
  "kind": "approval_requested",
  "title": "Freigabe für AN-0042 angefordert",
  "body": "Rabatt 18 Prozent liegt über der Grenze von 15 Prozent.",
  "entity": "offers",
  "entity_id": "AN-0042",
  "recipients": { "roles": ["teamlead_sales"], "owners": ["AC-0169"] },
  "due": { "kind": "approval_pending", "hours": [24, 48, 72] }
}
```

`recipients.roles` meint alle aktiven Fixture-User dieser Rolle, `recipients.owners` den Owner der genannten Accounts. Der Endpunkt antwortet mit den erzeugten `notification_id` und `due_id`, damit der Workflow sie ins Audit schreiben kann.

### Was Ronny daraus braucht

Nur zwei Routen, beide lesend oder minimal schreibend:

- `GET /api/notifications` — die Zeilen des angemeldeten Fixture-Users, ungelesene zuerst, mit `count` der ungelesenen für den Indicator
- `POST /api/notifications/:id/read` — setzt `read_at`

Mehr nicht. Die Oberfläche erzeugt nie eine Notification.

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
| **Stufe 5** | 20 (Vorlagen-Editor, Oberfläche) | 18 (Discord ausbauen), 19 (Rollen-Compliance umstellen), 20 (Inhalts-Spalte in `crm.templates`) |

### Die gemeinsamen Dateien

Drei Dateien brauchen beide. Dafür gilt: **wer sie anfasst, claimt sie einzeln und kurz**, nach dem Verfahren aus Constitutions Abschnitt 10.

- `website/lib/entities.ts` — neue Entitäten (Angebote, Freigaben, Kontakte, Notifications)
- `website/lib/record.ts` — die Felder der Detailseiten
- `website/app/api/crm/[entity]/route.ts` — die Lese-Route

Vorschlag, um auch das zu entschärfen: Basti legt die Entitäten für Angebote, Freigaben und Kontakte in einem Zug an, bevor Ronny mit Stufe 3 beginnt. Dann ist diese Datei einmal angefasst statt dreimal.

### Warum die Teilung so herum

Stufe 1 ist der Punkt, an dem wir wirklich parallel arbeiten können: die Notifications-Tabelle und die Inbox sind zwei Enden derselben Sache, und der Vertrag dazwischen ist eine Handvoll Felder. Den sollten wir festlegen, bevor beide anfangen — sonst baut einer gegen eine Annahme.

Ab Stufe 3 wird es enger, weil Oberfläche und Workflow am gleichen Statusmodell hängen. Deshalb steht die Statuskette (13) bei Basti und die Ansichten darauf (10, 11) bei Ronny: die Werte kommen aus einer Hand, die Darstellung aus der anderen.

## Entschieden am 10. Dezember 2026

Die sechs Fragen, die der Plan offen gelassen hatte, sind mit Ronny geklärt. Die Schritte oben sind entsprechend angepasst.

1. **Vier Dashboard-Zuschnitte**, nicht acht. Sales, Teamleitung Sales, Geschäftsführung, Admin. Einkauf, Service, Kundendienst und Teamleitung Kundendienst behalten die vorhandene Startseite mit den Listen. Begründung: Sales-Zahlen bei Rollen zu zeigen, die im Angebotsweg nichts zu tun haben, führt in der Demo in die Irre.
2. **Die Teamleitung sieht keine Audit-Events**, nur die Vorgänge, Angebote und offenen Freigaben ihres Teams. Audit-Log und Workflow-Läufe bleiben bei Admin und Geschäftsführung. Damit ist die fachliche Sicht von der Betriebssicht getrennt, und die Audit-Events brauchen keine Filterung nach Owner, die es noch nicht gibt.
3. **Eine Notification-Zeile je Empfänger**, nicht je Ereignis. Der Indicator wird ein `count`, das Als-gelesen-markieren ein Update auf einer Zeile. Kostet Zeilen, erspart eine Zuordnungstabelle und einen Join in jeder Abfrage.
4. **Nach der letzten Eskalationsstufe wird nicht weiter gemeldet.** Die Frist bleibt offen und erscheint im Dashboard der Geschäftsführung und des Admins als überfällig, mit Alter. Kein automatisches Zurückziehen eines Kundenangebots, und keine Notification-Flut in der Demo.
5. **Discord fällt ganz weg.** Die Gruppenchats ersetzen den Discord-Weg, sie treten nicht daneben. Adapter, Tokens, Guild- und Kanal-IDs verschwinden aus dem Projekt. Das Repo wird kleiner und die Demo startet ohne einen einzigen Token — was Punkt 4 des Tagesplans direkt entgegenkommt. Erhobener Umfang: sieben Discord-Knoten in fünf Workflows, `backend/discord/` samt Dockerfile, das compose-Profil, drei SQL-Dateien, mehrere Contracts, die Docs.
6. **Die Rollen-Compliance bleibt und bekommt den Gruppenchat als Provider.** `governance.external_role_mappings` ist nicht nur eine Meldesenke, sondern die Quelle der externen Rollenabbildung — der Nachweis, dass eine externe Rolle auf eine interne abgebildet wird, bevor etwas passiert. Statt die Schicht mit Discord zu entsorgen, wechselt `provider` auf `company-chat`, und die Guild- und Rollen-IDs werden zu Abteilungs- und Rollenschlüsseln. Der Governance-Nachweis bleibt, die privaten IDs gehen, und `tests/test_role_matrix.py` wird dabei grün.

## Nicht in diesem Plan

- Die acht Workflows, die noch an Google hängen. Sie sind Punkt 7 des Tagesplans und Vorbedingung für den Vorlagen-Editor.
- Das Entfernen privater Identifier und das Public-Schalten. Punkt 4 des Tagesplans, zuletzt.

## Vertragsstand v1.1 — ursprünglich umgesetzt auf `feature/notifications-contract`,
aktueller Stand in `integration/stable-local-demo`

Der ursprüngliche Entwurf oben ist als Entscheidungsprotokoll erhalten. Für die
Implementierung gilt dieser korrigierte Vertrag:

- Provider-Routen sind versioniert: `/v1/notifications`, `/v1/due-items/process`
  und `/v1/due-items/resolve`.
- Notifications tragen einen stabilen `event_key`; die Eindeutigkeit ist
  `(event_key, fixture_user)`. `role_key` bleibt der Snapshot zum Zeitpunkt der
  Erzeugung. `approval_rejected` ist ein gültiger Notification-Typ.
- Due Items speichern `recipient_kind`/`recipient_key` und `fired_at`. Dadurch
  wird die heutige Rolle beim Auslösen aufgelöst und eine fällige, noch offene
  Stufe nicht bei jedem Scheduler-Lauf erneut gemeldet.
- `approval_role` bleibt als deutsches CRM-Label erhalten und wird über
  `governance.roles.display_name` in einen Rollenschlüssel aufgelöst. Die
  Eskalation beginnt bei dieser Rolle und geht nur nach oben: `sales` →
  `teamlead_sales` → `ceo`.
- Die fünf CRM-Owner werden über
  `governance.fixture_user_owner_map` auf `sales-01` bis `sales-05` verteilt.
- Freigabeentscheidungen erhalten zusätzlich einen stabilen `action_key`.
  Wiederholungen überspringen den Geschäftsentscheid und den Drive-Anhang;
  Notifications dürfen unabhängig davon mit demselben `event_key` wiederholt
  werden.
- Mailpit bleibt der E-Mail-Test-Sink und ist kein Notification-Provider.

Die Website-Routen und Inbox bleiben Ronny zugeordnet; dieser Branch enthält
deren Backend-Vertrag, aber keine UI-Doppelimplementierung.
