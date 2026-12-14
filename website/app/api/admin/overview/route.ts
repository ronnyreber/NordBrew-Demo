import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { currentAccount } from "@/lib/session";

export const runtime = "nodejs";

const LIMIT = 100;

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

/** Technical operations view; business data remains outside this endpoint. */
export async function GET() {
  const account = await currentAccount().catch(() => null);
  if (!account) return fail("Nicht angemeldet.", 401);
  if (account.role_key !== "admin_ai_ops") return fail("Keine Berechtigung für die Adminsicht.", 403);

  try {
    const [auditEvents, workflowRuns, dueItems] = await Promise.all([
      query(
        `SELECT audit_id, occurred_at, correlation_id, source, provider,
                fixture_user, role_key, resource_key, action, decision,
                visible_fields, reason, policy_version, workflow_version
           FROM governance.audit_events
          ORDER BY occurred_at DESC, audit_id DESC
          LIMIT ${LIMIT}`,
      ),
      query(
        `SELECT run_id, execution_id, workflow_id, workflow_name, status,
                n8n_status, mode, started_at, stopped_at, duration_ms,
                failure_kind, severity, detail_source, diagnosed_at,
                COALESCE(NULLIF(failed_node, ''),
                  CASE WHEN status = 'failed' THEN 'n8n: Detail nicht erfasst' END
                ) AS failed_node,
                COALESCE(NULLIF(error_message, ''),
                  CASE WHEN status = 'failed'
                    THEN 'n8n meldete einen Fehler; Execution-ID: ' || execution_id::text
                  END
                ) AS error_message,
                error_log, recorded_at, updated_at
           FROM governance.workflow_runs
          ORDER BY COALESCE(started_at, recorded_at) DESC, run_id DESC
          LIMIT ${LIMIT}`,
      ),
      query(
        `SELECT due_id, created_at, due_at, entity, entity_id, kind, stage,
                recipient_kind, recipient_key, fired_at, resolved_at,
                resolved_reason, correlation_id, metadata
           FROM governance.due_items
          WHERE resolved_at IS NULL
          ORDER BY due_at ASC, due_id ASC
          LIMIT ${LIMIT}`,
      ),
    ]);

    return NextResponse.json({
      ok: true,
      actor: account,
      mailpit_url: process.env.NORDBREW_MAILPIT_URL ?? "http://localhost:8025",
      counts: {
        audit_events: auditEvents.length,
        workflow_runs: workflowRuns.length,
        open_due_items: dueItems.length,
      },
      audit_events: auditEvents,
      workflow_runs: workflowRuns,
      open_due_items: dueItems,
    });
  } catch (error) {
    console.error("[admin] Operationssicht nicht erreichbar", error);
    return fail("Die technische Adminsicht ist momentan nicht erreichbar.", 503);
  }
}
