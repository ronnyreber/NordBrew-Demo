# Lokale Zugangsdaten

Die lokale Demo benötigt in diesem Ordner keine Dateien. Für Start und Betrieb
werden `POSTGRES_PASSWORD` und `N8N_ENCRYPTION_KEY` aus der nicht versionierten
`.env` verwendet. Bei einem separaten Website-Start verweist `website/.env.local`
auf dieselbe PostgreSQL-Datenbank. Die n8n-Verbindung zu PostgreSQL wird beim
ersten Start verschlüsselt angelegt.

Die früheren Connectoren sind archiviert. Die JSON-Dateien unter
`backend/n8n/workflows/` für Google und Discord sind inaktive Vorlagen.
Die enthaltenen Beispielkennungen dienen der Zuordnung von Quellen und
enthalten keine Anmeldedaten. Für eine erneute Integration müssen die
Ressourcen und Rechte neu eingerichtet werden.

- Zugangsdaten weder in Git noch in Workflow-Exporte, Logs oder Chats aufnehmen.
- Für den Austausch einen Passwortmanager benutzen.
- Lokales Entfernen widerruft keine bereits ausgestellten Berechtigungen bei
  Google oder Discord. Den Widerruf beim jeweiligen Anbieter separat prüfen.
