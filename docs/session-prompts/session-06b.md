# Session 06B — Adminsicht, Fehlerpfad und Mailpit

Ziel: Mache technische Betriebsdaten für die Adminrolle sichtbar.

Umsetzen:

- Audit Events, Workflow-Runs, offene Due Items und Eskalationen anzeigen;
- schwere und wiederholte Workflowfehler mit Admin-Rollenbezug darstellen;
- read-only Mailpit-Ansicht mit Draft-Liste und Nachrichtenpreview;
- `admin_ai_ops` darf in der lokalen Demo vollständigen Mailtext und Anhänge
  sehen; diesen Zugriff sichtbar als Demo-/Diagnosefunktion kennzeichnen;
- Mailpit-URL ausschließlich serverseitig konfigurieren;
- kein Senden, Löschen oder Antworten aus dem CRM zulassen.

Rollenregeln: Nur `admin_ai_ops` sieht technische Betriebsdaten. Sales,
Teamleitung und Geschäftsführung erhalten eine serverseitige 403-Antwort.

Abnahme: Admin sieht Counts, Datensätze, Fehler und Drafts; ein nicht
berechtigter Account sieht weder Auditdaten noch Mailinhalte; ein nicht
erreichbares Mailpit wird als kontrollierter Fehler dargestellt.

Erlaubte Dateien: `website/app/(crm)/**`, `website/components/**`,
`website/app/api/admin/**`, `website/lib/**` und zugehörige Tests.
