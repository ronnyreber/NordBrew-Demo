# Session 01 — gemeinsamer Vertrag

Lies zuerst `docs/agent-instructions.md`, `docs/constitutions.md`,
`docs/roadmap-sessions.md` und diese Prompt-Sammlung.

Arbeite auf einem eigenen Branch aus dem aktuellen `origin/dev`.

Ziel: Schließe den gemeinsamen Notifications-Vertrag ab.

Umsetzen:

- `GET /api/notifications`
- `POST /api/notifications/:id/read`
- aktuellen Fixture-User als Zugriffskontext verwenden
- `unread_count` und Entity-Link zurückgeben
- Angebote, Freigaben und Kontakte als gemeinsame Website-Entitäten vorbereiten
- keine UI-Doppelimplementierung und keine fremden Claims anfassen

Teste Rollen-Isolation, idempotentes Als-gelesen-markieren, Contract-Tests und
TypeScript. Committe, pushe und liefere den standardisierten Übergabebericht.
