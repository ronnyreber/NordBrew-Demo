# NordBrew-Abschlussfahrplan

Stand: 10. Dezember 2026  
Basis: `origin/dev` plus `feature/notifications-contract`  
Ziel: vollständiger lokaler Demo-Betrieb ohne externe Demo-Secrets

## Zielbild

Die lokale Demo startet aus dem Repository mit Docker Compose. Rollen, Daten,
Notifications, Angebots-/Vertragsfluss, Reminder, Dashboards und Fehlerpfad
sind anhand synthetischer Daten reproduzierbar. Google Drive, Gmail und Discord
bleiben optionale Connector-Pfade; der Day-One-Demo-Pfad ist lokal.

## Aktueller Stand

Bereits im Branch `feature/notifications-contract` vorhanden:

- `governance.notifications`, `governance.due_items` und Business-Idempotenz
- versionierte Provider-Routen für Notifications und Due Items
- fünf Sales-Fixture-Accounts mit Owner-Mapping
- rollenabhängige Eskalation `sales → teamlead_sales → ceo`
- lokaler Due-Scheduler in n8n
- lokale Offer-Aktionen und Vertragsentwurf-Erzeugung
- statische Contract- und Logic-Tests

Noch offen sind vor allem die Website-Inbox, die berechneten Opportunity-Werte,
die vollständige Statuskette, die übrigen Reminder, die Admin-/Rollenansichten
und die finale End-to-End-Abnahme.

## Session-Reihenfolge

| Session | Ziel | Verantwortlich | Abhängigkeit |
| --- | --- | --- | --- |
| 01 | Gemeinsamer Vertrag und Website-Notification-API | Basti + Ronny | keine |
| 02 | Nettowert, Positionssummen und Owner-Zuweisung | Basti | 01 |
| 03 | Inbox, Indicator und Rollenfilter | Ronny | 01 |
| 03b | Isoliertes Chat-Widget-Preview | Ronny | 01; parallel zu 02–06 |
| 04 | CRM-Daten, Positionen, Angebote, Freigaben, Parent-Accounts | Ronny | 01, 02 |
| 05 | Angebotserstellung und Statuskette bis Vertrag | Basti + Ronny | 02, 04 |
| 06 | Alle Reminder, Adminsicht und Fehlereskalation | Basti | 01, 05 |
| 07 | Dashboards, Sprachschicht, Chat und Vorlagen | Ronny + Basti | 05, 06 |
| 08 | Finale Abnahme und Merge nach `dev` | Basti + Ronny | 01–07 |

## Session 01 — gemeinsamer Vertrag

- `GET /api/notifications` liefert Notifications des aktuellen Fixture-Users.
- `POST /api/notifications/:id/read` ist idempotent.
- Rollen werden serverseitig aus der Session gelesen.
- Angebote, Freigaben und Kontakte werden als gemeinsame Website-Entitäten
  vorbereitet.
- Keine UI-Doppelimplementierung und keine fremden aktiven Claims anfassen.

Abnahme: Rollen sehen nur ihren Empfängerkreis; Lesen und Als-gelesen-markieren
funktionieren mit Contract- und TypeScript-Tests.

## Session 02 — Datenqualität

- `expected_value` wird ausschließlich als Summe von
  `opportunity_positions.net_total` geführt.
- Bestehende leere Werte werden migriert.
- Positionsänderungen aktualisieren den Opportunity-Wert.
- Manuelle `expected_value`-Schreibpfade verschwinden aus der Website.
- Accounts ohne Owner werden deterministisch verteilt.
- `NORDBREW_OWNER_MAX_ACCOUNTS` begrenzt die Last; Standardwert ist 50.
- Wenn alle Owner voll sind, bleibt der Account bewusst offen und wird
  auditiert.

Abnahme: Mehrfachpositionen, mehrere Standorte, leere Owner und parallele
Zuweisungen liefern reproduzierbare Ergebnisse.

## Session 03 — Website-Inbox

- Topbar-Indicator mit Unread-Zähler.
- Notification-Liste mit Titel, Beschreibung, Zeit, Rolle und Entity-Link.
- Als gelesen markieren, ungelesene Einträge zuerst.
- Leere, unbekannte und nicht mehr erreichbare Entities sicher darstellen.
- Rollenwechsel bleibt an den bestehenden Burger-Menü-/Session-Mechanismus
  gebunden.

Abnahme: Sales, Teamleitung und Geschäftsführung sehen getrennte Inboxen.

## Session 03b — isoliertes Chat-Widget

Das vorhandene Prototype-Fundament liegt in `website/app/chat/page.tsx` und
`website/app/api/chat/route.ts`. Diese Session darf isoliert vorgezogen werden.

- wiederverwendbare `ChatWidget`-Komponente bauen
- Preview-Route für das Widget anlegen, ohne die CRM-Navigation zu verändern
- bestehende `/api/chat`-Schnittstelle verwenden
- Nachrichtenverlauf, Ladezustand, Fehlerzustand und Quellen-/Standanzeige
  darstellen
- keine neue Rollenprüfung und keinen zweiten Wissensdatenbankpfad bauen
- keine n8n- oder Provider-Änderung in dieser Session

Abnahme: Das Widget kann lokal geöffnet werden, beantwortet eine generische
Produktkatalogfrage und zeigt Antwort, Quelle und Aktualisierungszeit. Die
Integration in die eigentliche CRM-Topbar folgt erst nach der Inbox-Session.

## Session 04 — Website-Daten und Navigation

- Listen und Entitäten für Kontakte, Angebote und Freigaben.
- Pipeline-Detailseite: Position hinzufügen, ändern und entfernen.
- `expected_value` nur lesend anzeigen.
- Hauptstandort und Nebenstandorte verlinken.
- Navigation für Kunden, Kontakte, Pipeline, Angebote, Freigaben, Verträge und
  Produktkatalog.

Abnahme: Ein Vorgang führt nachvollziehbar zu seinen Positionen, Angeboten,
Freigaben und Accounts.

## Session 05 — Angebots-/Vertragsfluss

Verbindliche Statuskette:

```text
Angebot angefordert
→ Angebot erstellt
→ Freigabe ausstehend
→ Freigegeben
→ Versendet
→ Kunde nimmt an
→ Vertrag angefordert
→ Vertrag erstellt
→ Vertrag versendet
→ Unterzeichnet
→ Closed
```

- Angebotserstellung über lokalen Endpunkt und Website-Aktion.
- Immutable Angebotsrevisionen.
- Idempotentes Approve, Reject und Revise.
- Vertragsnummern im Format `VT-xxxx`.
- Lokale Dokument- und PDF-Links.
- Statusübergänge erzeugen Notifications und lösen alte Due Items auf.

Abnahme: Der vollständige Happy Path und Reject/Revise funktionieren ohne
Google Drive, Gmail oder Discord.

## Session 06 — Reminder und Adminbetrieb

- `approval_pending`: 24h zuständige Rolle, danach Eskalation nach oben.
- `offer_no_reply`: 48h nach Angebotsversand.
- `contract_no_reply`: 48h nach Vertragsversand.
- `contract_stale`: 24h nach Vertragsentwurf ohne Versand.
- `fired_at` verhindert Wiederholungen.
- Erfolgreiche Übergänge schließen alle offenen Due-Stufen.
- Adminsicht für `audit_events`, `workflow_runs` und offene Due Items.
- Schwere und dauerhafte Workflowfehler pingen die Admins.
- Mailpit bleibt die lokale Draft-Sicht, nicht der Notification-Provider.

Abnahme: Due Items können im Test fällig gesetzt werden und erzeugen genau eine
Notification je Empfänger.

## Session 07 — Dashboards, Sprache und Vorlagen

- Rollen-Dashboards für Sales, Teamleitung, Geschäftsführung und Admin.
- DE/EN-Sprachschicht für sichtbare Website-Texte.
- NB Ask bleibt über das bestehende Widget-/Chat-Backend erreichbar.
- Inhaltsfeld und Editor für lokale Templates.
- Neue Dokument-/PDF-Versionen werden in die lokale Wissensstruktur übernommen.
- Browser erhält keine Secrets und kann keine Rolle selbst erhöhen.

Abnahme: Jede Rolle erhält mindestens eine erlaubte und eine verweigerte
Abfrage.

## Session 08 — finale Abnahme

1. Frische Installation aus dem Repository.
2. Upgrade eines bestehenden named volume.
3. Alle fünf Sales-Accounts auswählen.
4. Lead, Owner-Notification und Opportunity prüfen.
5. Positionen und berechneten Nettowert prüfen.
6. Angebot, Freigabe, Reject und Revise prüfen.
7. Reminder künstlich fällig setzen.
8. Vertrag und lokales PDF erzeugen.
9. Dokument über NB Ask abrufen.
10. Mail-Draft in Mailpit prüfen.
11. Schweren Workflowfehler erzeugen und Admin-Eskalation prüfen.
12. Rollenmatrix und Zugriffstrennung durchlaufen.
13. Secret-, Dependency- und Image-Checks ausführen.
14. PR nach `dev` erstellen.

## Übergabeformat

Jede Session endet mit:

```text
Status:
Erledigt:
Offen:
Tests:
Commit:
Branch:
Nächster Schritt:
```

Die vollständige Definition of Done ist erreicht, wenn alle Backend-Punkte
1, 2, 5, 8, 12, 13 und 15 sowie Website-Punkte 3, 4, 6, 7, 9, 10, 11, 14,
16 und 17 abgenommen sind und die Demo frisch ohne externe Demo-Secrets
startet.
