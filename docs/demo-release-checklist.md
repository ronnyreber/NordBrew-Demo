# Local Demo Release Checklist

Stand: 15. Dezember 2026
Branch: `main`
Releasebasis: `v1.1.0`
Status: Releasekandidat; Dokumentation aktualisiert, verbleibende Image-Funde dokumentiert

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
- Der Repository-Scan ist grün; der separate Image-Scan wurde nach den
  Basis-Image-Updates erneut ausgeführt.
- n8n 2.50.12 und Mailpit melden im aktuellen Trivy-Scan keine HIGH-/CRITICAL-
  Funde. Der Provider wurde zusätzlich auf aktuelle OS-Pakete und pip 26.3.1
  gehärtet.
- Website und PostgreSQL behalten verbleibende Upstream-/gebündelte Trivy-
  Funde: Next bündelt transitive Node-Pakete, PostgreSQL bringt die gemeldete
  Go-Standardbibliothek im offiziellen Image mit. Dafür gibt es im aktuellen
  Release-Stand keinen kompatiblen, risikofreien Patch im Repository. Das ist
  für die lokale Demo dokumentiert, aber kein Freibrief für eine öffentliche
  Produktionsexponierung.
- Ein frischer isolierter E2E-Lauf nach `71d87d8` ist grün: UX-Runtime,
  UX-Acceptance, Lead-Intake und Admin-Eskalation.
- Der Desktop-Viewport-Smoke zeigt Pipeline, Accounts, Angebote, Freigaben,
  Verträge, Kontakte, Katalog, Vorlagen, Drafts und Wissenschat.

## Nach dem Demo-Tag

1. Den Security-Gate-Lauf mit lokalem npm-Cache und den dokumentierten
   `uvx`-/Docker-Fallbacks wiederholen:
   `NORDBREW_SECURITY_OFFLINE=1 NORDBREW_PIP_AUDIT_UVX=1
   NORDBREW_TRIVY_DOCKER=1 ./scripts/security-audit.sh`.
   Ohne Scanner oder Fallbacks endet der Lauf absichtlich mit Status 2.
2. Falls der bestehende lokale Stack weiterverwendet wird, dessen alte `.env`
   bewusst ersetzen oder den Demo-Stack kontrolliert mit frischen Volumes
   starten. Eine bestehende `.env` wird vom Bootstrap nicht überschrieben.
3. Für eine neue Release-Version dieselben Gates erneut ausführen und einen
   neuen annotierten Tag setzen.

Der vollständige Security-Gate-Lauf, der Desktop-Smoke und das Release-Tag
`v1.1.0` sind für den bisherigen Stand grün. Eine bestehende lokale `.env` wird weiterhin nicht
automatisch überschrieben; für einen reproduzierbaren Reset ist ein frischer
Stack mit neuen Volumes vorgesehen.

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
