# Session-Prompts

Die Prompts gehören zum kanonischen Abschlussfahrplan in
[`docs/roadmap-sessions.md`](../roadmap-sessions.md). Jede Session arbeitet auf
einem eigenen Branch, prüft aktive Claims und liefert den standardisierten
Übergabebericht. Dokumentation und Claim-Ledger werden vor dem jeweiligen
Code-Claim aktualisiert.

## Gemeinsame Regeln

Jede Session beginnt mit:

1. `README.md`, `docs/agent-instructions.md`, `docs/constitutions.md`,
   `docs/specs.md` und den relevanten Abschnitt des Fahrplans lesen.
2. Branch und Arbeitsbaum prüfen.
3. aktive Claims in `docs/Agent Claims.md` prüfen.
4. nur den im Prompt genannten Umfang bearbeiten.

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

## Aktuelle Session-Reihenfolge

- 01–03 und 03b: integriert.
- 04: CRM-Daten und Navigation vervollständigen.
- 05: UC-04/UC-05 und lokale Angebots-/Vertragskette.
- 06A: Reminder und Due Items vollständig machen.
- 06B: Adminsicht, Fehlerpfad und Mailpit-Ansicht.
- 07A: Rollen-Dashboards.
- 07B: DE/EN-Sprachschicht.
- 07C: lokaler Template-Editor.
- 07D: separater Department-Gruppenchat.
- 08: finale Abnahme und Vorbereitung des Dev-Merges.

Session 03b bleibt als abgeschlossene isolierte Widget-Session dokumentiert.
Die Prompts sind absichtlich so formuliert, dass sie jeweils in einer neuen
Agent-Session verwendet werden können.
