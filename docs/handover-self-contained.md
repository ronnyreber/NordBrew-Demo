# Handover: lokale NordBrew-Demo

## Aktueller Stand

- Branch: `integration/stable-local-demo`
- Lokaler Einstieg: `./scripts/start-local-demo.sh`
- Kanonische Anleitung: [`local-demo.md`](local-demo.md)
- Aktuelle Architektur: [`architecture-local-demo.md`](architecture-local-demo.md)
- Entscheidungslog: [`decision-log-local-demo.md`](decision-log-local-demo.md)
- Alte Fassung: [`archive/2026-12-09/`](archive/2026-12-09/)
- Release: `demo-v1.0.0` auf `integration/stable-local-demo`

## Für den nächsten Agenten

1. `README.md`, `docs/local-demo.md` und `docs/agent-instructions.md` lesen.
2. `./scripts/check-local-demo-env.sh` ausführen.
3. `./scripts/test-suite.sh` ausführen.
4. Für einen sichtbaren Lauf `./scripts/start-local-demo.sh` nutzen.
5. Vor Änderungen prüfen, ob der Auftrag den lokalen Demo-Pfad oder den
   optionalen Discord-/historischen Connector-Pfad betrifft.

Mattermost ist absichtlich entfernt. Nicht wieder als Abhängigkeit ergänzen,
ohne eine neue Architekturentscheidung und ein aktualisiertes Decision Log.
