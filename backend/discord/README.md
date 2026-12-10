# NordBrew Discord-Adapter

Der Adapter ist die erste Chat-Oberfläche des kanalneutralen NordBrew-Workflows. Er liest
Discord-Nutzer- und Rollen-IDs und ruft geschützte n8n-Webhooks auf. Fachlogik,
Datenzugriff und Berechtigungsentscheidungen bleiben in n8n/PostgreSQL.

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

Der Bot registriert auf dem konfigurierten Testserver die Befehle `/commands`, `/nb-check`, `/nb-ask`,
`/nb-revise`, `/nb-approve` und `/nb-reject`. `/commands` zeigt eine ephemere Übersicht aller Befehle.
`/nb-ask` fragt rollenabhängiges Wissen ab, darunter Produktkatalog, offene Opportunitys,
Pipeline- und Angebotsstatus, Konditionen sowie freigegebene PDF-/Dokumentlinks.
In den über `DISCORD_PUBLIC_CHAT_CHANNEL_IDS` freigegebenen Channels antwortet der Bot zusätzlich
auf eine Erwähnung wie `@NordBrew Welche Produkte passen für 25 bis 60 Personen?`.
Dieser öffentliche Pfad ist auf `product_catalog` beschränkt und akzeptiert nur die Rollen aus
`DISCORD_PUBLIC_CHAT_ROLE_IDS`; Kundendaten, Opportunities, Angebote, Verträge und Tickets bleiben dort gesperrt.
`/nb-revise kind reference revision changes [discount]` löst die nächste Entwurfsrevision aus.
Für Angebote geht der Befehl seit dem 8. Dezember 2026 an den Webhook `nordbrew/offer-revise`;
Verträge bleiben beim Sales-Workflow. `discount` ist optional und trägt den neuen Rabattwert in
Prozent: Der Workflow schreibt ihn in die Pipeline-Spalte `rabatt_prozent` und setzt die Phase auf
`Angebot angefordert`, woraufhin UC-04 die neue Revision mit Dokument, PDF und Freigabestatus
erstellt. Ohne `discount` bleibt der Rabatt unverändert. Der Adapter schreibt selbst weder Sheets noch Drive.
Die beiden Sales-Befehle versenden keine externe Nachricht automatisch.
Discord muss dem Bot in den Public-Chat-Channels mindestens `View Channels`, `Read Message History`,
`Send Messages` und die aktivierte privilegierte `Message Content Intent` geben. Zusätzlich muss
`DISCORD_PUBLIC_CHAT_ENABLED=true` gesetzt werden. Der Bot muss keine Rollen verwalten.

Die URLs werden über `N8N_GOVERNANCE_URL`, `N8N_CHAT_URL`, `N8N_SALES_URL`, `N8N_OFFER_APPROVAL_URL` und `N8N_OFFER_REVISE_URL` gesetzt. Freigabe- und Ablehnungsentscheidungen laufen über den separaten Approval-Webhook, Angebotsrevisionen über den Revisions-Webhook; der Sales-Workflow bleibt für Vertragsrevisionen zuständig.
Alle Requests enthalten dieselbe kanalneutrale `company-chat.v1`-Hülle, damit spätere
Slack-, Teams- oder Website-Adapter die Kernworkflows wiederverwenden können.

`/nb-approve` und `/nb-reject` ändern selbst keine Daten. Der n8n-Workflow
`backend/n8n/workflows/offer-approval.json` lädt Angebot, Revision, externe Discord-Rollen
und Policies serverseitig. Erst bei einer erlaubten Entscheidung wird der Status im Blatt
`Angebote` aktualisiert und ein minimiertes Audit-Ereignis geschrieben. Im gehärteten
Self-contained-Profil werden Discord-Ziel-IDs nicht aus `$env` gelesen: Ohne serverseitige
Connector-Zuordnung bleibt die Entscheidung zwar prüfbar, aber jede Benachrichtigung wird
fail-closed unterdrückt. Mentions werden nie aus Benutzereingaben übernommen.

Die Public-Chat-Channel- und Rollen-IDs werden ausschließlich lokal über
`DISCORD_PUBLIC_CHAT_CHANNEL_IDS` und `DISCORD_PUBLIC_CHAT_ROLE_IDS` gesetzt.

Für persönliche `own`- und `assigned`-Scopes muss n8n die Discord-User-ID über eine
serverseitige Zuordnung auf den Owner-/Techniker-Schlüssel in den Tabellen abbilden. Fehlt
diese Zuordnung, verweigert die Wissensabfrage bzw. Sales-Aktion den persönlichen Zugriff.

Die Datei `discord-role-map.example.json` enthält nur Platzhalter. Echte Discord-IDs
und der Bot-Token bleiben vom Repository ausgeschlossen.
