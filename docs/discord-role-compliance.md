# Discord-Rollen- und Compliance-Test

Diese Demo prüft zwei getrennte Grenzen:

1. Discord liefert die externe Identität und die Rollen-IDs.
2. PostgreSQL/n8n entscheidet serverseitig über Rolle, Ressource, Aktion, Scope und sichtbare Felder.

Discord-Kanalrechte sind nur eine zusätzliche Bedienungsschicht. Ein Discord-Text oder
ein selbst gesetztes `role_key` kann keine Berechtigung erzeugen.

## Rollen

| Discord-Rolle | NordBrew-`role_key` |
| --- | --- |
| `NB · Geschäftsführung` | `ceo` |
| `NB · Administration Workflows und KI` | `admin_ai_ops` |
| `NB · Teamleitung Sales` | `teamlead_sales` |
| `NB · Teamleitung Kundendienst und Service` | `teamlead_customer_service` |
| `NB · Sales` | `sales` |
| `NB · Einkauf` | `purchasing` |
| `NB · Kundendienst` | `customer_service` |
| `NB · Service und Technik` | `service_tech` |

Die Namen sind für Menschen. Die Zuordnung erfolgt ausschließlich über Discord-Rollen-ID
und Guild-ID in `governance.external_role_mappings`.

## Setup

```bash
cp .env.example .env
./scripts/bootstrap-phase1.sh
```

Für den automatischen Test wird ein synthetisches Mapping verwendet:

```bash
ROLE_MAP_FILE=tests/fixtures/discord-role-map.test.json \
  ./scripts/smoke-discord-role-test.sh
```

Für Discord werden die Rollen-IDs lokal in `secrets/discord-role-map.json` eingetragen.
Die Datei muss genau die acht internen Rollen enthalten und hat dieselbe Struktur wie
`backend/discord/discord-role-map.example.json`.

```bash
./scripts/configure-discord-roles.sh
docker compose --profile discord up -d --build discord-adapter
```

Der Bot registriert `/nb-check` im konfigurierten Testserver. Der Adapter braucht nur
Zugriff auf den Testkanal zum Lesen und Antworten; er verwaltet keine Discord-Rollen.

## Was der automatische Test nachweist

- alle acht Rollen mit erlaubten und verweigerten Zugriffen
- `own`, `team` und `assigned` anhand synthetischer Datensätze
- Feldprojektion ohne nicht freigegebene Felder
- unbekannte Discord-Rolle wird verweigert
- eine manipulierte Rollenbehauptung wird nicht aus dem Nutzernamen abgeleitet
- jede Entscheidung erzeugt einen Audit-Eintrag mit Correlation-ID
- der v1-Fixture-Vertrag bleibt für die bestehende Phase-1-Smoke-Prüfung verfügbar

## Grenzen

Der aktuelle Test verwendet ausschließlich synthetische Fixtures. Google Sheets, Ollama,
Vektorindex/RAG und echte Kundendaten sind nicht Teil dieses Rollentests. Eine grüne
lokale Matrix beweist die Policy- und Runtime-Integration; die echte Discord-Abnahme muss
zusätzlich manuell mit den auf dem Testserver angelegten Rollen durchgeführt werden.
