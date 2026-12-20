#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
if [[ ! -f .env ]]; then ./scripts/bootstrap-local-demo.sh; fi
if ! grep -q '^NORDBREW_RAG_KEY=' .env; then
  printf '\nNORDBREW_RAG_KEY=%s\n' "$(openssl rand -hex 32)" >> .env
fi
export POSTGRES_PORT=5457 N8N_HOST_PORT=4287 WEBSITE_PORT=3117 LOCAL_PROVIDER_PORT=8117
export MAILPIT_SMTP_PORT=1057 MAILPIT_UI_PORT=8057
if [[ $# == 0 ]]; then set -- up --build -d --wait --wait-timeout 420; fi
exec docker compose -p nordbrew-rag -f docker-compose.yml -f compose.rag.yml --profile self-contained "$@"
