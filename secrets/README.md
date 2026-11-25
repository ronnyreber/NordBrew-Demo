# Secrets

Ablage für lokale Zugangsdaten: Schlüsseldateien von Dienstkonten, Tokens, exportierte Credentials. **Alles in diesem Ordner außer dieser Datei bleibt außerhalb der Versionsverwaltung** (siehe `.gitignore`).

Hier hinein gehören Dateien, zum Beispiel die JSON-Datei des Google-Dienstkontos, mit der n8n auf die Kundendatenbank schreibt. Einzelne Werte wie Tokens stehen stattdessen in der lokalen `.env` im Wurzelverzeichnis; die zugehörigen Schlüssel ohne Werte sind in `.env.example` dokumentiert.

Zwei Regeln:

- Nichts von hier wird committet, weitergeleitet oder in einen Chat kopiert. Austausch zwischen Ronny und Basti läuft über den Passwortmanager.
- Jede Person nutzt einen eigenen Schlüssel desselben Dienstkontos, damit ein Schlüssel einzeln widerrufen werden kann.

Die laufende Konfiguration steht nicht hier, sondern in `.env` im Wurzelverzeichnis; `.env.example` ist die Vorlage dafür.
