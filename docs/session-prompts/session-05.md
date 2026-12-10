# Session 05 — Angebot und Statuskette

Ziel: Schließe UC-04 und die lokale Vertragsvorstufe end-to-end ab.

Umsetzen:

- Button für Angebotserstellung
- Statuskette von `Angebot angefordert` bis `Closed`
- immutable Angebotsrevisionen
- idempotentes Approve, Reject und Revise
- lokale Dokument- und PDF-Links
- Vertragsnummern `VT-xxxx`
- Statusübergänge als Notifications und Due-Events emittieren

Teste Happy Path, Reject mit Begründung, Revise nach Freigabe, doppelte
Approve-/Reject-Aufrufe und Vertragserstellung erst nach Freigabe.
