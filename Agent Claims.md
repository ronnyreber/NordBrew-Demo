# Agent Claims

Dieses Dokument verhindert, dass mehrere Personen oder Agenten gleichzeitig dieselben
Dateien im gemeinsamen NordBrew-Repository bearbeiten.

## Verbindlicher Ablauf

1. **Synchronisieren:** Vor einer Claim-Anfrage `git fetch --all --prune` ausführen und
   den aktuellen Stand von `main` sowie aktive Remote-Branches prüfen.
2. **Arbeitszweig anlegen:** Jede Änderung bekommt einen eigenen Branch.
   - Feature: `feature/<work-item-in-kebab-case>`
   - Testfall: `test/<test-case-id>-<kurzbeschreibung>`
3. **Dateien exakt claimen:** Vor dem ersten funktionalen Edit werden die konkreten
   Repository-Pfade in dieser Datei als `active` eingetragen. Keine pauschalen Claims
   wie `admin/` oder `*.md`.
4. **Claim zuerst committen:** Der erste Commit des Branches enthält nur den Claim.
   Empfohlenes Format: `chore(claim): claim <work-item-or-test-case> files`.
5. **Claim sichtbar machen:** Den Branch pushen, bevor die funktionale Arbeit beginnt.
   Andere Agenten prüfen aktive Claims auf `main` und allen aktuellen Remote-Branches.
6. **Nur innerhalb des Claims arbeiten:** Neue oder zusätzliche Dateien müssen vor der
   Bearbeitung in einem weiteren Claim-Commit ergänzt werden.
7. **Vor Übergabe prüfen:** Tests, `git diff --check` und der Vergleich mit `main` sind
   Pflicht. Ungeplante Änderungen an fremden Claims werden zurückgenommen oder separat
   abgestimmt.
8. **Claim freigeben:** Nach Abschluss wird der Status auf `released` oder `merged`
   gesetzt. Ein freigegebener Pfad darf erst danach neu geclaimt werden.

## Konfliktregeln

- Ein aktiver Claim auf einem Pfad blockiert parallele Änderungen an diesem Pfad.
- Bei überlappenden Claims wird nicht geraten und nicht parallel weitergearbeitet. Die
  betroffenen Personen stimmen eine Aufteilung oder Reihenfolge ab.
- Gemeinsame Dateien wie `Agent Claims.md`, `constitutions.md`, `specs.md` und `tasks.md`
  werden besonders sparsam geändert und möglichst in kleinen, isolierten Commits gepflegt.
- Ein Claim ist kein Eigentumsrecht an fachlichen Entscheidungen. Er reserviert nur die
  Bearbeitung der genannten Dateien für den angegebenen Arbeitszweig.
- Die Claims-Datei selbst ist die Koordinationsquelle. Ihr Inhalt wird nicht durch lokale
  Annahmen, uncommittete Änderungen oder eine Frontend-Rolle ersetzt.

## Claim-Ledger

| Status | Work Item / Test Case | Branch | Agent / Person | Dateien | Erstellt (UTC) | Hinweis |
| --- | --- | --- | --- | --- | --- | --- |
| active | shared-agent-claims-exception | `feature/shared-agent-claims-exception` | Codex | `constitutions.md` | 2026-11-24 | Constitution um die gemeinsam bearbeitbare Ausnahme für `Agent Claims.md` ergänzen |
| released | agent-claims-protocol | `feature/agent-claims-protocol` | Codex | `Agent Claims.md`, `constitutions.md` | 2026-11-24 | Bootstrap der gemeinsamen Claim-Regel abgeschlossen |
| released | governance-demo-foundation | `feature/governance-demo-foundation` | Codex | `.env.example`, `.gitignore`, `docker-compose.yml`, `admin/README.md`, `admin/db/01-schema.sql`, `admin/db/02-seed.sql`, `docs/shared-foundation.md`, `n8n/contracts/governance-check.v1.schema.json`, `n8n/contracts/governance-check.v1.examples.json`, `n8n/workflows/governance-check.json`, `tests/test_policy_matrix.sql`, `tests/test_contract.py` | 2026-11-24 | Gemeinsamer PostgreSQL-/n8n-/Test-Demo-Pack abgeschlossen |
| released | phase-1-runtime-smoke | `feature/phase-1-runtime-smoke` | Codex | `Agent Claims.md`, `admin/README.md`, `docs/shared-foundation.md`, `n8n/workflows/governance-check.json`, `scripts/bootstrap-phase1.sh`, `scripts/smoke-phase1.sh`, `tests/test_contract.py` | 2026-11-24 | Reproduzierbarer n8n-Import und echter Governance-Smoke-Test in `cca8a30` verifiziert |
| merged | website-landingpage | `feature/website-landingpage` | Claude | `website/README.md`, `website/package.json`, `website/package-lock.json`, `website/next.config.mjs`, `website/tsconfig.json`, `website/.gitignore`, `website/.env.example`, `website/app/layout.tsx`, `website/app/page.tsx`, `website/app/globals.css`, `website/app/api/anfrage/route.ts`, `website/components/Kopfzeile.tsx`, `website/components/Hero.tsx`, `website/components/Geraete.tsx`, `website/components/Angebot.tsx`, `website/components/AnfrageFormular.tsx`, `website/components/Ablauf.tsx`, `website/components/Fusszeile.tsx`, `website/data/products.json`, `website/lib/empfehlung.ts` | 2026-11-24 | Landingpage mit Anfrageformular nach T-03 abgeschlossen; zusaetzlich n8n-Host-Port auf 4269 geaendert |

## Statuswerte

- `active`: Dateien sind reserviert und dürfen nicht parallel bearbeitet werden.
- `blocked`: Arbeit wartet auf Abstimmung oder eine externe Voraussetzung.
- `released`: Arbeit ist beendet, Dateien sind wieder frei.
- `merged`: Branch wurde integriert, Claim ist historisch abgeschlossen.
