# Session 06 — Reminder und Adminbetrieb

Ziel: Schließe alle Due Items und die technische Adminsicht ab.

Umsetzen:

- `approval_pending`: 24h zuständige Rolle, danach `sales → teamlead_sales → ceo`
- `offer_no_reply`: 48h nach Versand
- `contract_no_reply`: 48h nach Vertragsversand
- `contract_stale`: 24h nach Vertragsentwurf
- `fired_at` gegen Wiederholungen nutzen
- erfolgreiche Übergänge schließen alle offenen Due-Stufen
- Adminsicht für `audit_events`, `workflow_runs` und offene Due Items
- schwere und dauerhafte Fehler an Admins eskalieren
- Mailpit als Draft-Sicht verlinken

Teste künstlich fällige Due Items, mehrfachen Scheduler-Lauf, fehlende
Rollenauflösung, Providerfehler und Admin-Eskalation.
