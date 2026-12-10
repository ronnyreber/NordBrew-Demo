# Session 07A — Rollen-Dashboards

Ziel: Ersetze die aktuelle Start-Platzhalterseite durch rollenabhängige
Übersichten.

Kernset:

- Sales: eigene Opportunities, Angebote und Fristen;
- Teamleitung Sales: Team-Pipeline, offene Freigaben und Eskalationen;
- Geschäftsführung: Gesamtpipeline, Werte und Eskalationen;
- Admin: Workflow-Runs, Fehler, Audit Events und Due Items.

Alle Daten werden serverseitig nach Session und Rolle gefiltert. Das Dashboard
darf keine neue Berechtigungslogik und keine Secrets im Browser einführen.

Abnahme: Jede Rolle erhält mindestens eine sichtbare erlaubte Information und
eine verweigerte technische oder fachliche Sicht; leere und fehlerhafte
Datenzustände sind dargestellt.

Erlaubte Dateien: `website/app/(crm)/home/**`, `website/components/**`,
`website/lib/**` und zugehörige Tests.
