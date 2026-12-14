# Local Demo Release Checklist

Stand: 14. Dezember 2026  
Branch: `integration/stable-local-demo`  
Commit: `71d87d8`
Status: Release Candidate, Security-Gates grün; Tag `demo-v1.0.0` steht noch aus

## Nachgewiesen

- Frischer Git-Worktree mit neuen lokalen Secrets erstellt.
- `.env` bleibt ungetrackt und erhält Modus `600`.
- `docker compose config --quiet` ist grün.
- Frischer Compose-Stack mit leeren Volumes startet reproduzierbar.
- n8n importiert die lokalen Workflows automatisch und wird gesund.
- Website, Local Provider, Postgres und Mailpit werden gesund.
- Live-Smoke für Session und Wissenschat ist grün.
- UC-04/UC-05 inklusive Lead, Angebot, Draft, Vertragsentwurf und PDF-Anhang ist grün.
- Lead-Intake schreibt Opportunity, Positionen und Audit-Eintrag.
- Nicht auflösbare Due-Empfänger erzeugen eine interne Admin-Notification.
- Wegwerf-Testdaten und isolierte Volumes werden nach dem Test entfernt.
- `scripts/test-suite.sh`, TypeScript und `git diff --check` sind grün.
- Website- und Discord-NPM-Abhängigkeiten melden offline `0 vulnerabilities`.
- `pip-audit` meldet für den Local Provider keine bekannten Schwachstellen.
- Trivy meldet für Repository und Demo-Images keine Findings; die verbleibenden
  Trivy-internen Rego-Warnungen betreffen die Scanner-Regeln, nicht dieses Repo.
- Ein frischer isolierter E2E-Lauf nach `71d87d8` ist grün: UX-Runtime,
  UX-Acceptance, Lead-Intake und Admin-Eskalation.
- Der Desktop-Viewport-Smoke zeigt Pipeline, Accounts, Angebote, Freigaben,
  Verträge, Kontakte, Katalog, Vorlagen, Drafts und Wissenschat.

## Vor dem finalen Demo-Tag

1. Den Security-Gate-Lauf mit lokalem npm-Cache und den dokumentierten
   `uvx`-/Docker-Fallbacks wiederholen:
   `NORDBREW_SECURITY_OFFLINE=1 NORDBREW_PIP_AUDIT_UVX=1
   NORDBREW_TRIVY_DOCKER=1 ./scripts/security-audit.sh`.
   Ohne Scanner oder Fallbacks endet der Lauf absichtlich mit Status 2.
2. Falls der bestehende lokale Stack weiterverwendet wird, dessen alte `.env`
   bewusst ersetzen oder den Demo-Stack kontrolliert mit frischen Volumes
   starten. Eine bestehende `.env` wird vom Bootstrap nicht überschrieben.
3. Erst bei grünen Security-Gates den Commit als `demo-v1.0.0` taggen und den
   Tag pushen.

Der vollständige Security-Gate-Lauf und der Desktop-Smoke sind bereits grün.
Offen sind damit nur die bewusste Entscheidung zum bestehenden lokalen `.env`
und das Anlegen des finalen Demo-Tags.

## Bewusst nicht release-blockierend

Google Drive, Gmail und Discord bleiben optionale Connector-Gates. Ebenfalls
außerhalb dieses lokalen Portfolio-Releases liegen Produktionsauthentifizierung,
Internet-Härtung und der Department-Gruppenchat.

## Standardlauf

```bash
./scripts/start-local-demo.sh
./scripts/check-local-demo-env.sh
docker compose config --quiet
./scripts/test-suite.sh
./scripts/test-ux-runtime.sh
./scripts/test-ux-acceptance.sh
./scripts/test-lead-intake-runtime.sh
./scripts/test-admin-escalation.sh
NORDBREW_SECURITY_OFFLINE=1 ./scripts/security-audit.sh
```
