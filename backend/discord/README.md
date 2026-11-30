# NordBrew Discord-Adapter

Der Adapter ist nur der Eingang für den Rollen-Test. Er liest Discord-Nutzer- und
Rollen-IDs, ruft den geschützten n8n-Governance-Webhook auf und zeigt die Entscheidung
als ephemere Discord-Antwort an. Fachlogik und Berechtigungsentscheidungen bleiben in
n8n/PostgreSQL.

## Lokaler Start

1. Den Governance-Bot-Token (`DISCORD_GOVERNANCE_BOT_TOKEN`) und die Guild-ID ausschließlich in `.env` oder einer lokalen Secret-Datei setzen.
2. Die acht Discord-Rollen anlegen und das Mapping in `secrets/discord-role-map.json` ablegen.
3. Das Mapping importieren:

```bash
./scripts/configure-discord-roles.sh
```

4. Den Adapter starten:

```bash
docker compose --profile discord up -d --build discord-adapter
```

Der Bot registriert auf dem konfigurierten Testserver den Befehl `/nb-check`.
Discord muss dem Bot mindestens `View Channels` und `Send Messages` im Testkanal
geben. Der Bot muss keine Rollen verwalten.

Die Datei `discord-role-map.example.json` enthält nur Platzhalter. Echte Discord-IDs
und der Bot-Token bleiben vom Repository ausgeschlossen.
