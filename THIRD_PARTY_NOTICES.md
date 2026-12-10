# Third-party notices

The Apache-2.0 license in [`LICENSE`](LICENSE) applies only to original
NordBrew material. The components below are used as separate dependencies and
remain under their respective upstream licenses. This file records the main
runtime components visible in `docker-compose.yml`; package managers and
upstream distributions remain authoritative for transitive dependencies.

## n8n

NordBrew runs n8n as the workflow and webhook runtime through the official
Docker image. The Compose configuration references the image as an external,
digest-pinned dependency; n8n source code is not copied into this repository.

n8n's community source is distributed under its [Sustainable Use
License](https://github.com/n8n-io/n8n/blob/master/LICENSE.md), with separate
terms for Enterprise code. The n8n documentation explains the [community
license boundaries](https://github.com/n8n-io/n8n-docs/blob/main/docs/n8n-community-license/README.md).
NordBrew does not include n8n Enterprise or `.ee` source files and does not
relicense n8n under Apache-2.0.

The name and logos of n8n are trademarks or other protected brand assets of
n8n GmbH. NordBrew uses the name descriptively to identify the integration and
does not claim an official partnership, endorsement, or certification.

## PostgreSQL

PostgreSQL is used as the local structured database and audit store through the
official container image. PostgreSQL is distributed under the
[PostgreSQL License](https://www.postgresql.org/about/licence/).

## Mailpit

Mailpit is used as the local SMTP server and web inbox for draft inspection.
Mailpit is distributed under the [MIT License](https://github.com/axllent/mailpit/blob/develop/LICENSE).

## Website and other dependencies

The website, local provider, scripts, and tests use ecosystem packages whose
licenses remain those published by their respective upstream projects. When a
dependency or container image is added or updated, its license and notice
requirements must be checked before release. Dependency lockfiles and the
upstream package metadata are part of that review.

## No production credentials or data

The repository is intended to contain synthetic demo data only. Local `.env`
files, API keys, OAuth credentials, customer data, and other private material
must remain outside version control.
