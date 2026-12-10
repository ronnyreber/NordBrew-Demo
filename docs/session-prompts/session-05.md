# Session 05 — Angebot und Statuskette

Ziel: Schließe UC-04 und UC-05 im lokalen Demo-Pfad end-to-end ab.

Umsetzen:

- Angebotserstellung aus einer Opportunity mit Positionen anstoßen;
- immutable Revisionen und Statuskette von `Angebot angefordert` bis `Closed`;
- idempotentes Approve, Reject und Revise mit Pflichtbegründung bei Reject/
  Revise;
- serverseitige Rollen-, Owner-, Policy- und Revisionsprüfung;
- Vertragsnummern im Format `VT-xxxx` und lokale HTML-/DOCX-/PDF-Artefakte;
- Notifications und Due-Events an jedem relevanten Statusübergang;
- lokale Links und Dokumente in der Wissensabfrage auffindbar machen.

Nicht umsetzen: neue externe Credentials oder eine zweite parallele
Statuslogik für Google Sheets.

Abnahme:

- Happy Path erzeugt genau eine gültige Angebotsrevision und danach einen
  Vertrag;
- Reject speichert Begründung und beendet den aktuellen Freigabeschritt;
- Revise setzt den Vorgang kontrolliert zurück und erzeugt eine neue Revision;
- doppelte Approve-/Reject-/Revise-Aufrufe sind idempotent;
- Vertragserstellung vor gültiger Freigabe wird verweigert;
- Audit, Notification, Due Item und lokaler Dokument-Link sind vorhanden.

Erlaubte Dateien: `backend/admin/db/*.sql`, `backend/local-provider/app.py`,
`backend/n8n/workflows/**`, `website/app/(crm)/**`, Website-API und zugehörige
Tests. Überschneidungen vorher claimen.
