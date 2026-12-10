# Session-Prompts

Die Prompts gehören zum Abschlussfahrplan in
[`docs/roadmap-sessions.md`](../roadmap-sessions.md). Jede Session arbeitet auf
einem eigenen Branch, prüft aktive Claims und liefert den standardisierten
Übergabebericht.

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

Session 03b ist bewusst isoliert und kann parallel zu den Backend-Sessions
gestartet werden. Die Prompts sind absichtlich so formuliert, dass sie jeweils
in einer neuen Agent-Session verwendet werden können.
