# Offer approval via Discord

> **Dokumentstatus:** Historische/optionale Connector-Referenz. Die lokalen
> Approve-, Reject- und Revise-Pfade sind im Local Provider und im lokalen
> Workflowpfad umgesetzt; dieses Dokument beschreibt die externe Discord-/
> Google-Anbindung und ist kein Nachweis für den Standardstart.

This is a newly developed technical demonstration dated December 2026. NordBrew is a
fictional demo company; the offer data and approval policy are synthetic. Coding-agent
support is documented here transparently: the workflow and contract checks were generated
and reviewed in the repository, while no production Discord, Google, Gmail, or n8n action
was executed during this change.

## Flow

```text
Offer creation/revision event
        |
        v
Offer Approval Required Webhook -> rule/account lookup -> dedupe -> #management notice

Discord /nb-approve or /nb-reject
        |
        v
company-chat.v1 -> n8n Offer Approval Webhook
        |
        +-> PostgreSQL external Discord-role mapping
        +-> PostgreSQL approval policies
        +-> Google Sheets: Angebote
        +-> Google Sheets: Rabatte
        |
        v
deterministic policy evaluation
        |
        +-- denied: audit + HTTP 403, no sheet update, no Discord send
        +-- allowed: sheet update + audit + management mention
                         + sales notification for approved discounts
```

The gate distinguishes two resources:

* `discounts`: a discount at or above the configured approval threshold. `sales` is
  explicitly denied; `teamlead_sales` may decide for the team; `ceo` may decide globally.
  An allowlisted notification mentions both roles in `#management`; one eligible
  decision-maker is sufficient.
* `offer_dispatch`: a rabattfreies or already discount-approved offer. `sales` may decide
  only for its own owner key; teamlead and CEO scopes remain policy-controlled.

The submitted Discord role IDs are only evidence. The workflow resolves them through
`governance.external_role_mappings` and checks `governance.policies`; a user cannot submit
`role_key` or a mention to self-escalate.

## Current hardened local profile

The self-contained demo runs n8n with `N8N_BLOCK_ENV_ACCESS_IN_NODE=true`. The approval
workflows therefore do not read Discord target IDs or owner aliases from `$env`. They still
evaluate approval and authorization, but without a persisted connector mapping they fail
closed: no Discord notification is sent and a Sales `own` decision is denied.

The external role mapping used for authorization belongs in
`governance.external_role_mappings`, not in the request body. A future connector activation
must add a server-side, guild-scoped notification-target mapping for channels and roles; it
must never accept arbitrary mention IDs from a Discord request. The workflow never allows
`@everyone` or `@here`.

For an approved discount, the workflow additionally resolves the account name from the
existing `Accounts` sheet and includes the offer reference, revision, customer, creation
date, validity date, and discount in a separate `#sales` notification. The Contacts sheet
is intentionally not read by this gate to keep the approval path within the Sheets quota
budget.

The upstream offer process can call the separate webhook
`/webhook/nordbrew/offer-approval-required` with `version: "1"`, `source: "offer-created"`
or `"offer-updated"`, and an `offer` object. The workflow re-evaluates the discount rule
against the synthetic `Rabatte` sheet, resolves the customer from `Accounts`, and sends a
management notice only when approval is required. The table
`governance.approval_notifications` deduplicates by `(offer_id, revision_id)`; the workflow
creates it idempotently on first use so the isolated stack does not require a manual
container migration step. The current local profile deliberately stops before the Discord
send when no server-side notification target is configured.

Repository note: Ronny's UC-04 offer creator is present in the shared history (`e1b5aa4`,
later runtime fixes `b0287e3` and `b43210f`, currently visible on `origin/dev`). That
workflow intentionally creates the initial offer with `0 %` and
`freigabe_status = nicht erforderlich`; it therefore must not notify management. The
approval-required webhook is the integration seam for the subsequent discount-revision
workflow described in `docs/angebotsfreigabe.md`, after that workflow writes a revision
with an actual approval requirement. The current `feature/open-chatbot` checkout and
isolated n8n instance do not yet contain that revision workflow.

## Activation gate

Import the workflow into the isolated demo n8n instance, attach the existing header-auth,
PostgreSQL, Google Sheets, and Discord credentials, and use the active export only in that
isolated test instance. Run the following checks with synthetic rows:

1. `sales` tries a discount approval: denied and audited.
2. `teamlead_sales` approves a pending discount: status becomes `freigegeben`.
3. `ceo` rejects a pending discount: status becomes `abgelehnt`.
4. A sales user approves a rabattfreies offer owned by another user: denied.
5. Missing role mapping, wrong revision, malformed request, and missing mention config fail closed.

The live synthetic `Angebote` sheet contains two isolated approval fixtures created on
2026-12-08:

* `AN-9001` revision 1: 0% discount, `nicht erforderlich`, owner `s.mertens`; use for
  the Sales own-scope dispatch path.
* `AN-9002` revision 1: 6% discount, `ausstehend`, rule `RM-02`, owner `s.mertens`; use
  for the leadership discount path and the dual-role notification.

Both rows are explicitly marked `SYNTHETIC TEST` and do not replace existing offer rows.

After the leadership approval of a discount, the workflow sends a second, separate
allowlisted Discord message to `#sales`. It mentions the Sales role and contains the
offer reference, revision, resolved customer name, creation date, validity date, and
discount. Replaying an approval for an already `freigegeben` row is notification-idempotent:
the approval notices are suppressed rather than duplicated; the current workflow still
records the repeated decision and performs the harmless matching sheet write.

## Runtime evidence

On 2026-12-08 the workflow was imported and published in the isolated demo n8n instance as
`nordbrew-offer-approval-v1`. The active version was subsequently refreshed to include the Sales
notification and idempotency guard; the active workflow has 17 nodes, an Accounts lookup,
and the `Send Sales Approval Notification` node. A live negative request completed
successfully after the Accounts-only change and returned `authorized: false`, `decision: deny`,
and the resolved customer/date fields without changing the sheet.

The contract and evaluator tests pass (`offer approval contract: PASS` and
`offer approval logic: PASS (5 cases)`, plus `approval required contract: PASS` and
`approval required logic: PASS (4 cases)`). A live synthetic approval-required request
returned HTTP 200 with `needs_approval: true`, resolved `SpreeWorks Coworking GmbH`, both
management role IDs, and the configured management channel; the Discord send branch completed.
The authorized Discord decision success path has not been
replayed after the notification change because both synthetic fixtures are already marked
`freigegeben`; the idempotency guard correctly prevents a duplicate notification. A clean
pending revision is still required for final visible confirmation of both the management and
Sales posts.

A prior isolated denial run (`429`) with a synthetic `sales` role also completed successfully:
the evaluator returned `authorized: false`, `decision: deny`, and the denied response branch
was reached. The later live denial run (`440`) additionally verified the Accounts-based customer
name and offer dates. The earlier audit-decision mismatch found in run `428` was corrected before
these runs.
