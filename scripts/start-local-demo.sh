#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

./scripts/bootstrap-local-demo.sh
./scripts/check-local-demo-env.sh
docker compose --profile self-contained up -d --build

docker compose exec -T local-provider python -c '
import json, urllib.request
health = json.load(urllib.request.urlopen("http://127.0.0.1:8090/health", timeout=5))
if health["llm_model"]:
    print("Lokales Modell:", health["llm_model"], "– Inferenz im Wissenschat prüfen.")
else:
    print("KI nicht verfügbar:", health["model_status"], "– Ollama prüfen. Falls kein Chatmodell vorhanden ist, ollama pull gemma4:e4b ausführen und den Provider neu starten.")
'

website_binding="$(docker compose port website 3000 2>/dev/null || true)"
if [[ -n "$website_binding" ]]; then
  website_url="http://${website_binding}/chat"
else
  website_url="http://localhost:${WEBSITE_PORT:-3100}/chat"
fi

n8n_binding="$(docker compose port n8n 5678 2>/dev/null || true)"
if [[ -n "$n8n_binding" ]]; then
  n8n_url="http://${n8n_binding}"
else
  n8n_url="http://localhost:${N8N_HOST_PORT:-4269}"
fi

echo "NordBrew local demo is starting. Website: ${website_url}"
echo "Create the local n8n owner account once at ${n8n_url}/setup"
