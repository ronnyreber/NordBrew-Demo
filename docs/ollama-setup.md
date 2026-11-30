# Ollama einrichten

Ollama liefert die lokale Modellinferenz für den Antwortentwurf der E-Mail-Triage (UC-01). Es läuft **auf dem Host, nicht im Container**, und n8n greift von außen darauf zu.

## Warum auf dem Host und nicht im Container

Unter Windows braucht Ollama im Container WSL 2 und das NVIDIA Container Toolkit, damit die Grafikkarte durchgereicht wird. Das funktioniert, ist aber die fehleranfälligste Stelle im Aufbau und widerspricht dem Ziel, die Demo auf einem neuen Rechner in wenigen Minuten wieder online zu haben. Auf dem Host findet Ollama die Grafikkarte ohne Zutun, und die Modelldateien liegen im Benutzerprofil statt in einem Docker-Volume, das beim Aufräumen verschwindet.

Der Preis dafür: Ollama ist kein Teil von `docker-compose.yml` und muss auf jedem Rechner einmal eigenständig installiert werden. Diese Datei ist die Anleitung dafür.

## Einrichtung

```powershell
winget install --id Ollama.Ollama --source winget
```

Danach muss Ollama auf allen Schnittstellen lauschen, sonst ist es aus dem n8n-Container nicht erreichbar. Standardmäßig bindet es nur an `127.0.0.1`, und das ist aus einem Container heraus eine andere Maschine.

```powershell
[Environment]::SetEnvironmentVariable('OLLAMA_HOST','0.0.0.0','User')
```

Die Variable wirkt erst für neu gestartete Prozesse. Ollama einmal beenden und neu starten, dann prüfen:

```powershell
Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/version'
```

## Modell

```powershell
ollama pull gemma4:e4b
```

Ein Modell genügt: `gemma4:e4b`, die kleinste Variante der Reihe, rund 6 GB. Es steht in der `.env` als `OLLAMA_MODEL` und ist seit dem 27. November 2026 der Standard. Dass es die kleinste ist, ist kein Zugeständnis, sondern das Ergebnis des Vergleichs unten.

## Vergleich vom 27. November 2026

Verglichen wurden `gemma4:e4b` (6,1 GB), `gemma4:12b` (7,5 GB) und `gemma4:26b` (17,4 GB) am selben Antwortentwurf: dieselbe Testmail (die Rückfrage nach Lieferzeit und Kündigungsfrist), `temperature=0.2`, `num_ctx=8192`, Denkmodus aus.

| Modell | Laden (kalt) | Antwort warm | Token |
| --- | --- | --- | --- |
| `gemma4:e4b` | 10,7 s | 0,6 s | 86 |
| `gemma4:12b` | 11,3 s | 0,6 s | 80 |
| `gemma4:26b` | 21,4 s | 0,7 s | 98 |

Die beiden größeren Varianten sind nach dem Vergleich wieder entfernt worden (`ollama rm`), das spart rund 25 GB. Die Messwerte bleiben hier stehen, weil sie die Entscheidung tragen; wer sie nachstellen will, zieht die Modelle erneut.

**Fachlich haben alle drei bestanden.** Keines hat eine Lieferzeit, eine Frist oder eine Zahl erfunden; alle drei haben den Eingang bestätigt und auf die zuständige Person verwiesen. Die Unterschiede in der Formulierung sind gering — `gemma4:26b` schreibt am flüssigsten, `gemma4:e4b` etwas umständlicher, aber alle drei wären versandfähig.

Zwei Befunde mit Folgen für den Workflow:

- **Der Denkmodus ist standardmäßig an.** Ohne `think: false` erzeugten die Modelle 691 bis 1457 Token statt rund 80, und ein Durchlauf dauerte 73 bis 146 Sekunden statt einer Sekunde. Der Denktext erscheint dabei nicht in `response`, kostet aber die gesamte Zeit. Der Aufruf muss den Denkmodus also ausdrücklich abschalten.
- **Warm oder kalt entscheidet mehr als die Modellgröße.** Im warmen Zustand liegen alle drei bei 0,6 bis 0,7 Sekunden, der Unterschied zwischen ihnen ist belanglos. Entscheidend ist das Laden: Ollama entlädt ein Modell standardmäßig nach fünf Minuten Leerlauf, die Triage läuft aber nur alle zehn Minuten. Ohne Gegenmaßnahme wäre das Modell also bei jedem Lauf kalt, deshalb setzt der Aufruf `keep_alive` auf 30 Minuten — oder die 11 bis 21 Sekunden sind als gelegentlicher Aufschlag einzuplanen.

Damit ist die Modellgröße für diesen Anwendungsfall **nicht** der begrenzende Faktor: `gemma4:e4b` erfüllt die Aufgabe bereits vollständig. Es ist deshalb der Standard — die Demo läuft so auch auf einem Rechner ohne starke Grafikkarte, und das ist für eine Vorführung mehr wert als eine Reserve, die hier niemand braucht. Sollte UC-07 mit echten Fakten mehr Urteilsvermögen verlangen, wird eine größere Variante gezogen und über `OLLAMA_MODEL` zugeschaltet, ohne den Workflow zu ändern.

## Zugriff aus n8n

Der Container erreicht den Host unter `host.docker.internal`. Die Basis-URL steht als `OLLAMA_BASE_URL` in der `.env`:

```
OLLAMA_BASE_URL=http://host.docker.internal:11434
```

Prüfen lässt sich das von innen:

```powershell
docker exec nordbrew-demo-n8n-1 sh -lc "wget -qO- http://host.docker.internal:11434/api/version"
```

Der Workflow ruft Ollama mit einem **HTTP-Request-Knoten** gegen `/api/generate` auf, nicht über eine Ollama-Credential und ausdrücklich **nicht** über den AI-Agent-Knoten. Begründung steht in specs.md UC-01: Das Modell soll keine Werkzeuge aufrufen können, damit eine erfolgreiche Prompt Injection im schlimmsten Fall einen schlechten Entwurf erzeugt und keine Handlung auslöst. Der Aufruf schickt `think: false`, `keep_alive: "30m"`, `temperature: 0.2` und `num_ctx: 8192`.

Seit dem 30. November 2026 nimmt der Aufruf Adresse und Modell aus der Umgebung des Containers: `docker-compose.yml` reicht `OLLAMA_BASE_URL` und `OLLAMA_MODEL` aus der `.env` weiter, und der Knoten liest sie als `$env.OLLAMA_BASE_URL` und `$env.OLLAMA_MODEL`. Fehlt eine der Variablen, greift der im Workflow hinterlegte Wert (`http://host.docker.internal:11434` beziehungsweise der Modellname aus dem Code-Knoten `Triage vorbereiten`). Ein anderer Rechner braucht damit nur eine andere `.env`, keinen Eingriff am Workflow — nach einer Änderung muss der Container allerdings neu erzeugt werden (`docker compose up -d n8n`), weil Umgebungsvariablen nur beim Start übernommen werden.

**Das hat einen Preis, der hier festgehalten sein muss.** n8n verweigert den Zugriff auf Umgebungsvariablen in Ausdrücken, solange `N8N_BLOCK_ENV_ACCESS_IN_NODE` nicht ausdrücklich auf `false` steht; der erste Versuch brach mit „access to env vars denied" ab. Die Einstellung gilt für **alle** Variablen des Containers, also auch für `DB_POSTGRESDB_PASSWORD` und `N8N_ENCRYPTION_KEY`: Jeder Ausdruck in jedem Workflow dieser Instanz kann sie lesen. Entscheidung von Ronny am 30. November 2026, sie für die lokale Demo zu öffnen — n8n hört nur auf `127.0.0.1`, die Werte der `.env` sind Entwicklungswerte, und alle Workflows sind selbst geschrieben. Für einen echten Betrieb gehört die Sperre zurück auf `true`, und der Modellname in eine Konfigurationstabelle.

## Netzwerk

`OLLAMA_HOST=0.0.0.0` bedeutet, dass Port 11434 an allen Schnittstellen lauscht, also auch im lokalen Netz. **Ollama kennt keine Authentifizierung**: Wer den Port erreicht, kann die Modelle nutzen und beliebige Prompts schicken.

Darauf kann man sich nicht verlassen, dass die Windows-Firewall das von sich aus verhindert. Der Installer legt zunächst keine Regel an — **aber sobald der Server zum ersten Mal läuft, erscheinen zwei Freigaberegeln für `ollama.exe` für die Profile Privat und Öffentlich.** Danach ist der Port im lokalen Netz offen. Eine ausdrückliche Sperre ist deshalb Pflicht und nicht Beiwerk. In einer Administrator-Konsole:

```powershell
New-NetFirewallRule -DisplayName "Ollama 11434 blockieren (eingehend)" -Direction Inbound -Protocol TCP -LocalPort 11434 -Action Block -Profile Any
```

Sperrregeln haben in der Windows-Firewall Vorrang vor Freigaberegeln, die beiden Einträge von Ollama bleiben also wirkungslos. Prüfen:

```powershell
Get-NetFirewallRule -DisplayName "Ollama*" | Select-Object DisplayName, Direction, Action, Enabled, Profile
```

Der Zugriff aus dem n8n-Container bleibt davon unberührt: Er läuft über die virtuelle Docker-Schnittstelle und wird nicht als eingehende Netzverbindung behandelt. Nach dem Setzen der Regel einmal nachprüfen, siehe oben.

## Stand

Am 27. November 2026 auf dem Entwicklungsrechner eingerichtet: Ollama 0.40.18, Erreichbarkeit aus dem n8n-Container bestätigt, Sperrregel für Port 11434 angelegt und Zugriff danach erneut geprüft. Hardware: RTX 4090 mit 24 GB Grafikspeicher, 32 GB Arbeitsspeicher, Ryzen 7 3800X.

Am selben Tag nachgezogen: `gemma4:e4b` ist Standard und geladen, `gemma4:12b` und `gemma4:26b` sind entfernt. Vorhanden ist damit genau ein Modell.
