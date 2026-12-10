import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { currentAccount } from "@/lib/session";
import { canReadTemplates, canWriteTemplates, listTemplates } from "@/lib/templates";

export const runtime = "nodejs";

type Context = { params: Promise<{ templateId: string }> };

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

function safeHtml(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const html = value.trim();
  if (!html || html.length > 100_000) return null;
  if (/<\/?script\b|\bon[a-z]+\s*=|javascript\s*:/i.test(html)) return null;
  return html;
}

export async function GET(_request: Request, context: Context) {
  const { templateId } = await context.params;
  const account = await currentAccount().catch(() => null);
  if (!account) return fail("Nicht angemeldet.", 401);
  if (!canReadTemplates(account.role_key)) return fail("Keine Berechtigung für Vorlagen.", 403);
  const template = (await listTemplates()).find((entry) => entry.template_id === templateId);
  return template ? NextResponse.json({ ok: true, template }) : fail("Vorlage nicht gefunden.", 404);
}

export async function POST(request: Request, context: Context) {
  const { templateId } = await context.params;
  const account = await currentAccount().catch(() => null);
  if (!account) return fail("Nicht angemeldet.", 401);
  if (!canWriteTemplates(account.role_key)) {
    return fail("Sales darf Vorlagen lesen und verwenden, aber nicht ändern.", 403);
  }
  const body = await request.json().catch(() => null) as {
    content_html?: unknown;
    reason?: unknown;
    source_version?: unknown;
  } | null;
  const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
  if (!reason || reason.length > 500) return fail("Ein kurzer Änderungsgrund ist erforderlich.", 422);
  const requestedSource = body?.source_version === undefined || body.source_version === null
    ? null : Number(body.source_version);
  if (requestedSource !== null && (!Number.isInteger(requestedSource) || requestedSource < 1)) {
    return fail("source_version muss eine positive Versionsnummer sein.", 422);
  }
  const suppliedHtml = safeHtml(body?.content_html);
  if (requestedSource === null && !suppliedHtml) {
    return fail("content_html ist leer oder enthält nicht erlaubtes HTML.", 422);
  }

  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    const current = await client.query<{
      template_id: string; version: string | null; content_html: string | null;
    }>(
      `SELECT template_id, version, content_html
         FROM crm.templates
        WHERE template_id = $1
        FOR UPDATE`,
      [templateId],
    );
    if (current.rowCount !== 1) {
      await client.query("ROLLBACK");
      return fail("Vorlage nicht gefunden.", 404);
    }
    const currentVersion = Math.max(1, Number(current.rows[0].version) || 1);
    let content = suppliedHtml ?? "";
    let sourceVersion: number | null = currentVersion;
    let action = "template_version_create";
    if (requestedSource !== null) {
      const source = await client.query<{ content_html: string }>(
        `SELECT content_html FROM crm.template_versions
          WHERE template_id = $1 AND version_number = $2`,
        [templateId, requestedSource],
      );
      if (source.rowCount !== 1) {
        await client.query("ROLLBACK");
        return fail("Die Quellversion für den Rollback existiert nicht.", 422);
      }
      content = source.rows[0].content_html;
      sourceVersion = requestedSource;
      action = "template_rollback";
    }
    const nextVersion = currentVersion + 1;
    await client.query(
      `UPDATE crm.template_versions SET status = 'archiviert'
        WHERE template_id = $1 AND status = 'aktiv'`,
      [templateId],
    );
    await client.query(
      `INSERT INTO crm.template_versions
          (template_id, version_number, content_html, status, source_version, change_reason, changed_by)
       VALUES ($1, $2, $3, 'aktiv', $4, $5, $6)`,
      [templateId, nextVersion, content, sourceVersion, reason, account.fixture_key],
    );
    await client.query(
      `UPDATE crm.templates
          SET content_html = $2, version = $3, status = 'aktiv', updated_at = now()
        WHERE template_id = $1`,
      [templateId, content, String(nextVersion)],
    );
    await client.query(
      `INSERT INTO governance.audit_events
          (correlation_id, source, fixture_user, role_key, resource_key, action,
           decision, visible_fields, reason, metadata)
       VALUES (gen_random_uuid(), 'website-template-editor', $1, $2, 'templates', $3,
               'allow', ARRAY['template_id', 'version', 'source_version']::text[], $4,
               jsonb_build_object('template_id', $5::text, 'version', $6::integer, 'source_version', $7::integer))`,
      [account.fixture_key, account.role_key, action, reason, templateId, nextVersion, sourceVersion],
    );
    await client.query("COMMIT");
    const template = (await listTemplates()).find((entry) => entry.template_id === templateId);
    return NextResponse.json({ ok: true, template }, { status: 201 });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => null);
    console.error("[templates] write failed", error);
    return fail("Die Vorlagenänderung konnte nicht gespeichert werden.", 503);
  } finally {
    client.release();
  }
}
