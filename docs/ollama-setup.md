# Ollama einrichten

Ollama liefert optional die lokale Modellinferenz für den NordBrew-Wissenschat.
Der getestete Pfad ist:

`Website → n8n Company Chat Local → local-provider → Ollama`

Der Provider liest und filtert die lokale Wissensbasis serverseitig nach Rolle.
Erst dieser gefilterte Kontext geht an das Modell. Wenn Ollama nicht erreichbar
ist, bleibt der strukturierte `deterministic_fallback` aktiv; der Chat fällt
nicht aus und erfindet keine Daten.

## Warum auf dem Host

Ollama läuft auf dem Host, nicht im Container. So kann es die lokale GPU nutzen,
ohne Modellgewichte in ein Docker-Image oder Repository zu packen. Der
`local-provider` erreicht den Host über `host.docker.internal`; Compose ergänzt
dafür den Host-Gateway-Eintrag.

## Einrichtung

```powershell
winget install --id Ollama.Ollama --source winget
[Environment]::SetEnvironmentVariable('OLLAMA_HOST','0.0.0.0','User')
```

Ollama danach neu starten und prüfen:

```powershell
Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/version'
```

## Modell

Prüfe zuerst `ollama list`. Ein vorhandenes lokales Chatmodell wird
automatisch erkannt. Fehlt eines, ist zum Beispiel `ollama pull gemma4:e4b`
eine Option, bei knappen Ressourcen `ollama pull qwen3:1.7b`. Danach
`docker compose restart local-provider` ausführen. Erst eine freie Frage mit
`response_mode=local_llm` bestätigt Inferenz. Die Auswahl ist über `.env` steuerbar:

```dotenv
OLLAMA_URL=http://host.docker.internal:11434
OLLAMA_MODEL=
OLLAMA_TIMEOUT_SECONDS=45
```

Wenn Ollama oder das Modell fehlen, antwortet der Provider mit der strukturierten
Regellogik. Exakte Katalogabfragen bleiben dabei deterministisch, damit Preise,
Personenbereiche und Quellen unverändert korrekt bleiben. Freie Fragen können
über den lokalen LLM-Pfad formuliert werden.

## Zugriff aus dem lokalen Stack

Verbindung aus dem Provider-Container prüfen:

```powershell
docker exec nordbrew-demo-local-provider-1 python -c "import urllib.request; print(urllib.request.urlopen('http://host.docker.internal:11434/api/tags', timeout=3).read().decode())"
```

Der n8n-Workflow ruft keinen externen Connector und keinen AI-Agenten auf. Er
ruft den internen Provider-Endpunkt `/v1/knowledge/query` auf. Der Provider
sendet den bereits rollen- und quellengefilterten Kontext per Ollama `/api/chat`
an das Modell. Das Modell hat keine Tools und kann keine Geschäftsaktion
auslösen.

`N8N_BLOCK_ENV_ACCESS_IN_NODE=true` bleibt aktiv. Kein importierter
Code-/Expressions-Knoten darf Datenbankpasswörter, Encryption Keys oder andere
Container-Umgebungsvariablen auslesen.

## Connector-Grenze

Der lokale Start importiert nur die connector-freien Demo-Workflows. Discord-,
Drive-, Sheets- und Gmail-Workflows bleiben als Referenz im Repository, werden
aber nicht durch den self-contained Start aktiviert. Sie müssen für eine externe
Aktivierung ausdrücklich separat gestartet und mit Credentials versehen werden.

## Netzwerk und Sicherheit

`OLLAMA_HOST=0.0.0.0` öffnet Port 11434 auf allen Schnittstellen. Ollama kennt
keine Authentifizierung. Für einen gemeinsam genutzten Rechner muss der Port
deshalb per Firewall auf lokale Docker-Kommunikation begrenzt werden. Die lokale
Demo sendet keine API-Keys und keine Google-/Discord-Credentials an Ollama.

## Verifizierter Stand

Am 11. Dezember 2026 wurde der komplette Pfad verifiziert: Ollama ist aus dem
`local-provider`-Container erreichbar, `mistral-nemo:latest` liefert eine
rollen-gefilterte Empfehlung, und die Antwort läuft über n8n bis zum Website-
Chat. Ohne erreichbares Modell bleibt der Fallback aktiv.
