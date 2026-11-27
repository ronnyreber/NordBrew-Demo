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

## Modelle

```powershell
ollama pull gemma4:e4b
ollama pull gemma4:12b
ollama pull gemma4:26b
```

| Modell | Größe | Rolle |
| --- | --- | --- |
| `gemma4:e4b` | 6,6 GB | kleinste Variante, für schwächere Rechner |
| `gemma4:12b` | 7,7 GB | Standard, in `.env` als `OLLAMA_MODEL` |
| `gemma4:26b` | 16 GB | Maßstab nach oben für den Qualitätsvergleich |

Für den laufenden Betrieb genügt das Modell aus `OLLAMA_MODEL`. Die anderen beiden sind für den Vergleich in specs.md UC-01 nötig und können danach mit `ollama rm` entfernt werden.

## Zugriff aus n8n

Der Container erreicht den Host unter `host.docker.internal`. Die Basis-URL steht als `OLLAMA_BASE_URL` in der `.env`:

```
OLLAMA_BASE_URL=http://host.docker.internal:11434
```

Prüfen lässt sich das von innen:

```powershell
docker exec nordbrew-demo-n8n-1 sh -lc "wget -qO- http://host.docker.internal:11434/api/version"
```

In n8n wird daraus eine Credential vom Typ **Ollama** mit dieser Basis-URL. Verwendet wird sie von einem **Ollama-Chat-Modell an einer Basic LLM Chain** — ausdrücklich **nicht** vom AI-Agent-Knoten. Begründung steht in specs.md UC-01: Das Modell soll keine Werkzeuge aufrufen können, damit eine erfolgreiche Prompt Injection im schlimmsten Fall einen schlechten Entwurf erzeugt und keine Handlung auslöst.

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

Am 27. November 2026 auf dem Entwicklungsrechner eingerichtet: Ollama 0.40.18, Erreichbarkeit aus dem n8n-Container bestätigt, Sperrregel für Port 11434 angelegt und Zugriff danach erneut geprüft. Hardware: RTX 4090 mit 24 GB Grafikspeicher, 32 GB Arbeitsspeicher, Ryzen 7 3800X. Alle drei Modelle passen damit vollständig in den Grafikspeicher.
