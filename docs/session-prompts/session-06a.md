# Session 06A — Reminder und Due Items

Lies zuerst `docs/agent-instructions.md`, `docs/constitutions.md`,
`docs/roadmap-sessions.md`, `docs/tasks.md` und diesen Prompt.

Ziel: Schließe die fachliche Reminder-Kette nach Session 05 ab.

Umsetzen:

- `approval_pending`: zuständige Rolle nach 24 Stunden, Eskalation nach oben;
- `offer_no_reply`: 48 Stunden nach Angebotsversand;
- `contract_no_reply`: 48 Stunden nach Vertragsversand;
- `contract_stale`: 24 Stunden nach Vertragsentwurf;
- `fired_at`, Empfängerauflösung und Event-Keys idempotent verwenden;
- erfolgreiche Statusübergänge schließen alle offenen Stufen derselben Sache.

Nicht ändern: Website-Dashboard, Mailpit-Oberfläche oder Department-Chat.

Abnahme: künstlich fällige Due Items erzeugen genau eine Notification je
Empfänger und Stufe; ein zweiter Scheduler-Lauf feuert nichts doppelt; fehlende
Rollenauflösung bleibt fail-closed und wird auditiert.

Erlaubte Dateien: `backend/admin/db/*.sql`, `backend/local-provider/app.py`,
`backend/n8n/workflows/**` und zugehörige Contract-/Logic-Tests.

Übergabeformat:

```text
Status:
Erledigt:
Offen:
Tests:
Commit:
Branch:
Nächster Schritt:
```
