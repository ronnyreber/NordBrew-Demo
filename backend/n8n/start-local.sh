#!/bin/sh
set -eu

ensure_workflow() {
  workflow_id="$1"
  workflow_file="$2"

  # n8n's import is idempotent for exported workflow IDs: it replaces the
  # current draft instead of creating a second workflow. Always importing here
  # keeps the self-contained demo in sync after a normal compose restart.
  n8n import:workflow --input="$workflow_file"
  n8n publish:workflow --id="$workflow_id"
}

# Import and publish before the server starts so webhook routes are registered
# during the first normal n8n startup. This keeps the local demo self-contained
# without a separate bootstrap container or a manual import step.
ensure_workflow nordbrew-company-chat-local-v1 /workflows/company-chat-local.json
# The first import initializes n8n's tables and owner project. Only provision
# the local credential when absent. Never replace a configured connection.
umask 077
work="$(mktemp -d)"
trap 'rm -f "$work/db.json" "$work/active"; rmdir "$work"' EXIT
node - "$work" <<'NODE'
const fs = require('node:fs');
const {Client} = require('/usr/local/lib/node_modules/n8n/node_modules/pg');
const dir = process.argv[2];
const env = process.env;
const db = {
  host: env.DB_POSTGRESDB_HOST, port: Number(env.DB_POSTGRESDB_PORT),
  user: env.DB_POSTGRESDB_USER, database: env.DB_POSTGRESDB_DATABASE,
  password: env.DB_POSTGRESDB_PASSWORD
};
async function prepare() {
  const client = new Client(db);
  await client.connect();
  try {
    const id = 'nordbrew-postgres';
    const result = await client.query('SELECT type FROM n8n.credentials_entity WHERE id=$1', [id]);
    if (!result.rowCount) {
      fs.writeFileSync(dir+'/db.json', JSON.stringify([{
        id, name:'NordBrew PostgreSQL', type:'postgres',
        data:{...db, ssl:'disable', allowUnauthorizedCerts:false, connectionTimeout:10000}
      }]), {mode:0o600});
    } else if (result.rows[0].type !== 'postgres') {
      throw new Error('Unexpected credential type for nordbrew-postgres');
    }
    const active = await client.query('SELECT id FROM n8n.workflow_entity WHERE active');
    fs.writeFileSync(dir+'/active', active.rows.map(row => row.id).join('\n'));
  } finally { await client.end(); }
}
prepare().catch(err => { console.error('Local n8n bootstrap failed', err.code); process.exitCode = 1; });
NODE
if [ -f "$work/db.json" ]; then
  n8n import:credentials --input="$work/db.json"
  rm -f "$work/db.json"
fi

ensure_workflow nordbrew-contract-create-local-v1 /workflows/contract-create-local.json
ensure_workflow nordbrew-offer-actions-local-v1 /workflows/offer-actions-local.json
ensure_workflow nordbrew-due-items-process-local-v1 /workflows/due-items-process-local.json
if [ "${NORDBREW_RAG_INBOX:-}" = "1" ]; then
  ensure_workflow nordbrew-rag-inbox-local-v1 /workflows/rag-inbox-local.json
fi
ensure_workflow BoQ0fZWYvmbyz0Pb /workflows/workflow-fehler.json
ensure_workflow o5DOPMtZRpYvZpCF /workflows/ausfuehrungen-erfassen.json
ensure_workflow nordbrew-workflow-runs-cleanup-v1 /workflows/workflow-runs-cleanup.json

# The self-contained demo must not execute connector workflows left in an
# existing n8n volume. They remain available for a later integration profile,
# but are unpublished here so missing Google/Discord credentials cannot create
# misleading operational failures.
disable_connector_workflow() {
  if grep -Fqx "$1" "$work/active"; then
    n8n unpublish:workflow --id="$1"
  fi
}

disable_connector_workflow nordbrew-knowledge-query-v1
if [ "${NORDBREW_RAG_INBOX:-}" != "1" ]; then
  disable_connector_workflow nordbrew-rag-inbox-local-v1
fi
disable_connector_workflow nordbrew-sales-process-v1
disable_connector_workflow FjZv2RL8T2iS9sTm
disable_connector_workflow nordbrew-offer-approval-required-v1
disable_connector_workflow nordbrew-offer-approval-v1
disable_connector_workflow nordbrew-offer-revise-v1
disable_connector_workflow nordbrew-governance-v1
disable_connector_workflow nyeeuYDmeJNFGyJY

disable_connector_workflow IOOQbnmXFEoiWYpH
disable_connector_workflow nordbrew-angebot-revidieren-v1
disable_connector_workflow BiJPut0xk0Ii3ikm

rm -f "$work/active"
rmdir "$work"
trap - EXIT
exec /docker-entrypoint.sh start
