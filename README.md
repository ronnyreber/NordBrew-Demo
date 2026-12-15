# NordBrew Demo

NordBrew is a self-contained, local-first portfolio demonstration of
AI-assisted business automation with n8n. It models a fictional B2B coffee
supplier and shows how knowledge queries, role-aware decisions, approvals,
offer revisions, contract drafts, and local mail drafts can be connected in a
reproducible workflow.

The project is created and maintained by **Ronny Reber** and
**Sebastian Gsänger**. We built it as a concrete business case and as a
reusable starting point for people who want to adapt the same patterns to their
own company, data model, and workflows.

## What this project is

NordBrew is deliberately fictional. Its products, prices, accounts, contacts,
roles, and process data are synthetic. The repository is a technical and
portfolio case study, not a production CRM or a hosted automation service.

The current local demo demonstrates:

- a website and optional Discord adapter as interaction surfaces;
- n8n as the workflow and webhook boundary;
- role-aware knowledge queries over a local PostgreSQL domain model;
- approval-aware offer actions and contract-draft workflows;
- deterministic local responses and document generation;
- Mailpit for visible local email drafts without sending real email;
- reproducible setup without Google, Discord, or production credentials.

The business case is specific to NordBrew, but the technical patterns are
intended to be reusable: local Compose services, versioned workflow exports,
explicit contracts, synthetic fixtures, least-privilege boundaries, and
evidence-based acceptance checks.

## Why we built it

Ronny and Sebastian use this project to explore how AI-assisted business
processes can remain understandable, reviewable, and safe to demonstrate. The
demo keeps the business rules and data boundaries visible instead of hiding
them behind an opaque model call. It also makes the complete local path easy to
rebuild, inspect, and adapt.

## Architecture

```text
Website / optional Discord
            |
            v
          n8n  ----------> local knowledge and workflow API
            |                         |
            v                         v
       PostgreSQL                  Mailpit
```

n8n is the visible automation layer and the channel-neutral workflow contract.
The local provider supplies deterministic demo responses, role filtering,
documents, and drafts. PostgreSQL stores the local structured demo model and
workflow audit data. Mailpit captures drafts locally; it does not send them to
the internet.

The detailed current runtime architecture, data ownership, flows, and security
boundaries are documented in
[`docs/architecture-local-demo.md`](docs/architecture-local-demo.md).

## Run the local demo

The reproducible local release is `v1.1.0` on `main`. The older integration
branch remains available for historical comparison.

Prerequisites: Docker with Compose v2, Git, and `openssl`.

```bash
git clone --branch v1.1.0 https://github.com/ronnyreber/NordBrew-Demo.git
cd NordBrew-Demo
./scripts/start-local-demo.sh
```

The start script creates a local `.env` with fresh random secrets, checks its
permissions, and starts the Compose stack. n8n imports and publishes the seven
local workflows automatically before its server starts. No n8n owner account
and no manual workflow import are required for the website, webhooks, local
offer/contract flows, or the knowledge chat. The optional n8n editor at
[http://localhost:4269](http://localhost:4269) can be initialized once at
`/setup` if the workflow UI itself needs to be inspected. Until then, keep the
local n8n port bound to localhost and do not expose it publicly.

After startup:

| Surface | Address |
| --- | --- |
| Website and chat | [http://localhost:3100/chat](http://localhost:3100/chat) |
| n8n | [http://localhost:4269](http://localhost:4269) |
| Mailpit | [http://localhost:8025](http://localhost:8025) |

The workflow exports are versioned in `backend/n8n/workflows/`. The n8n image
mounts them read-only and `backend/n8n/start-local.sh` imports and publishes
the local workflows before the normal n8n server starts. This bootstrap path
does not depend on the editor login; the owner account is only for managing
n8n itself.

The standard demo path uses synthetic local data. The optional Discord adapter
is started separately and requires local Discord values:

```bash
docker compose --profile discord up -d --build discord-adapter
```

## Verify the demo

The repository includes static contract checks and local environment checks:

```bash
./scripts/check-local-demo-env.sh
./scripts/test-suite.sh
docker compose config --quiet
```

The tests are evidence for the documented contracts and logic. They do not by
themselves prove public production readiness, external email delivery, real
customer authentication, or a hardened internet deployment.

For a visible local run, ask the website chat which products fit a group of 25
to 60 people, then check the selected role, source, and `read_at` timestamp.

## Security and scope boundaries

The standard stack binds ports to `127.0.0.1`, creates local random secrets,
keeps `.env` out of Git, pins container images by digest, disables MCP by
default, and blocks n8n workflow expressions from reading container
environment variables.

The release checks include npm, Python, repository, and image scans. n8n and
Mailpit are clean in the current image scan; the Local Provider upgrades its
OS packages and pip during the build. Trivy still reports upstream or bundled
findings in the official PostgreSQL image and Next's bundled transitive Node
packages. Those images remain localhost-only in this demo and are not a claim
of public-production hardening.

This is a local portfolio demo, not a production deployment. A public
deployment would additionally require real authentication, HTTPS, external
secret management, network segmentation, rate limits, backup and restore tests,
dependency and image scanning in CI, and an approved threat model.

## Built with n8n

This project uses [n8n](https://n8n.io/) for workflow orchestration. n8n is a
separate fair-code/source-available project by n8n GmbH and is licensed
independently under its [Sustainable Use License](https://github.com/n8n-io/n8n-docs/blob/main/docs/n8n-community-license/README.md).
The project does not copy n8n source code, does not include n8n Enterprise
components, and is not affiliated with or endorsed by n8n GmbH.

The Compose file pulls the n8n image as an external dependency. The license for
this repository applies only to original NordBrew material; it does not
relicense n8n, PostgreSQL, Mailpit, or other third-party components.

## Documentation

- [`docs/local-demo.md`](docs/local-demo.md): installation, operation, reset, and troubleshooting
- [`docs/architecture-local-demo.md`](docs/architecture-local-demo.md): current local components, data flows, ownership, and boundaries
- [`docs/agent-instructions.md`](docs/agent-instructions.md): repository and agent working rules
- [`docs/decision-log-local-demo.md`](docs/decision-log-local-demo.md): current local-demo decisions and deviations
- [`docs/specs.md`](docs/specs.md): functional target frame and fictional business case
- [`docs/constitutions.md`](docs/constitutions.md): project principles and acceptance rules
- [`docs/tasks.md`](docs/tasks.md): open work and acceptance criteria
- [`docs/roadmap-sessions.md`](docs/roadmap-sessions.md): eight-session path to the complete local demo
- [`docs/session-prompts/`](docs/session-prompts/): copy-paste prompts for each implementation session
- [`AUTHORS.md`](AUTHORS.md): project authors and maintainers
- [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md): external components and license boundaries

## License

Original NordBrew code, documentation, and workflow artefacts are licensed
under the [Apache License 2.0](LICENSE), unless a file or third-party component
states otherwise. Third-party components remain under their own licenses; see
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
