import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { currentAccount, type Account } from "@/lib/session";
import { entities, isEntityKey, type Entity, type Field } from "@/lib/entities";
import { canCreateGenericRow, genericWriteScope, isWritableEntity } from "@/lib/access";

export const runtime = "nodejs";

type Context = { params: Promise<{ entity: string }> };

/** Rows a single call may change, so a stray request cannot wipe a table. */
const MAX_ROWS = 200;

function fail(message: string, status: number) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

/**
 * Turns a value from the browser into something the column accepts, or throws.
 * An empty value always becomes null, so a cleared field clears the column.
 */
function coerce(field: Field, raw: unknown): unknown {
  if (raw === null || raw === undefined || raw === "") return null;

  switch (field.kind) {
    case "number": {
      const value = typeof raw === "number" ? raw : Number(String(raw).replace(",", "."));
      if (!Number.isFinite(value)) throw new Error(`${field.label}: keine gültige Zahl.`);
      return value;
    }
    case "boolean":
      return raw === true || raw === "true" || raw === "ja";
    case "date": {
      const text = String(raw);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) throw new Error(`${field.label}: Datum erwartet.`);
      return text;
    }
    case "select": {
      const text = String(raw);
      if (field.options && !field.options.includes(text)) {
        throw new Error(`${field.label}: ${text} ist kein zulässiger Wert.`);
      }
      return text;
    }
    default: {
      const text = String(raw).trim();
      return text === "" ? null : text;
    }
  }
}

async function resolve(context: Context): Promise<Entity | null> {
  const { entity: name } = await context.params;
  if (!isEntityKey(name)) return null;
  return entities[name];
}

function rejectReadOnly(entity: { readOnly?: boolean }) {
  return entity.readOnly ? fail("Diese Liste wird über einen eigenen Fachprozess geändert.", 405) : null;
}

function rejectGenericWrite(entityKey: string, account: Account | null) {
  if (!account) return fail("Nicht angemeldet.", 401);
  if (!isWritableEntity(entityKey)) {
    return fail("Diese Liste wird über einen eigenen Fachprozess geändert.", 405);
  }
  return null;
}

function idList(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  const ids = value.filter((entry): entry is string => typeof entry === "string" && entry.trim() !== "");
  if (ids.length === 0 || ids.length > MAX_ROWS) return null;
  return ids;
}

/** Create one row. */
export async function POST(request: Request, context: Context) {
  const account = await currentAccount().catch(() => null);
  if (!account) return fail("Nicht angemeldet.", 401);
  const entity = await resolve(context);
  if (!entity) return fail("Unbekannte Liste.", 404);
  const entityKey = (await context.params).entity;
  const writeError = rejectGenericWrite(entityKey, account);
  if (writeError) return writeError;
  const readOnly = rejectReadOnly(entity);
  if (readOnly) return readOnly;
  if (!canCreateGenericRow(entityKey, account)) {
    return fail("Für diese Liste fehlt dieser Rolle das Recht zum Anlegen.", 403);
  }

  const body = await request.json().catch(() => null);
  const values = body?.values;
  if (!values || typeof values !== "object") return fail("Keine Werte übergeben.", 400);

  const columns: string[] = [];
  const parameters: unknown[] = [];
  try {
    for (const field of entity.create) {
      const value = coerce(field, (values as Record<string, unknown>)[field.name]);
      if (field.required && value === null) return fail(`${field.label} ist ein Pflichtfeld.`, 422);
      if (value === null && !field.required) continue;
      columns.push(field.name);
      parameters.push(value);
    }
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Ungültiger Wert.", 422);
  }

  const placeholders = columns.map((_, index) => `$${index + 1}`).join(", ");
  try {
    await query(
      `INSERT INTO crm.${entity.table} (${columns.join(", ")}) VALUES (${placeholders})`,
      parameters,
    );
  } catch (error) {
    return fail(databaseMessage(error, entity.singular), 409);
  }
  return NextResponse.json({ ok: true, created: 1 });
}

/** Set the same values on every selected row. */
export async function PATCH(request: Request, context: Context) {
  const account = await currentAccount().catch(() => null);
  if (!account) return fail("Nicht angemeldet.", 401);
  const entity = await resolve(context);
  if (!entity) return fail("Unbekannte Liste.", 404);
  const entityKey = (await context.params).entity;
  const writeError = rejectGenericWrite(entityKey, account);
  if (writeError) return writeError;
  const readOnly = rejectReadOnly(entity);
  if (readOnly) return readOnly;

  const body = await request.json().catch(() => null);
  const ids = idList(body?.ids);
  if (!ids) return fail("Keine oder zu viele Zeilen ausgewählt.", 400);
  const values = body?.values;
  if (!values || typeof values !== "object") return fail("Keine Werte übergeben.", 400);

  // The mass edit offers a deliberately narrow set of fields; editing one
  // record opens the full set. Both are whitelists from lib/entities.
  const single = body?.scope === "detail";
  if (single && ids.length !== 1) return fail("Einzelbearbeitung erwartet genau eine Zeile.", 400);
  const allowed: Field[] = single ? entity.detail : entity.edit;

  const assignments: string[] = [];
  const parameters: unknown[] = [];
  try {
    for (const field of allowed) {
      if (!(field.name in (values as Record<string, unknown>))) continue;
      const value = coerce(field, (values as Record<string, unknown>)[field.name]);
      // Editing one record sends every field, so an emptied required field
      // would reach a NOT NULL column as null.
      if (field.required && value === null) return fail(`${field.label} darf nicht leer sein.`, 422);
      parameters.push(value);
      assignments.push(`${field.name} = $${parameters.length}`);
    }
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Ungültiger Wert.", 422);
  }
  if (assignments.length === 0) return fail("Es wurde kein Feld geändert.", 422);

  const idsParameter = parameters.length + 1;
  parameters.push(ids);
  const writeScope = genericWriteScope(entityKey, "crm_entity", account, parameters);
  try {
    const rows = await query<{ id: string }>(
      `UPDATE crm.${entity.table} AS crm_entity
          SET ${assignments.join(", ")}, updated_at = now()
        WHERE crm_entity.${entity.key} = ANY($${idsParameter})
          AND (${writeScope})
        RETURNING crm_entity.${entity.key} AS id`,
      parameters,
    );
    // A scoped write that matches no row means the selection lay outside this
    // role's reach (e.g. Sales on another owner's record), not success.
    if (rows.length === 0) {
      return fail("Keine Zeile geändert — der Datensatz liegt außerhalb Ihres Zuständigkeitsbereichs.", 403);
    }
    return NextResponse.json({ ok: true, updated: rows.length });
  } catch (error) {
    return fail(databaseMessage(error, entity.singular), 409);
  }
}

/** Delete the selected rows. */
export async function DELETE(request: Request, context: Context) {
  const account = await currentAccount().catch(() => null);
  if (!account) return fail("Nicht angemeldet.", 401);
  const entity = await resolve(context);
  if (!entity) return fail("Unbekannte Liste.", 404);
  const entityKey = (await context.params).entity;
  const writeError = rejectGenericWrite(entityKey, account);
  if (writeError) return writeError;
  const readOnly = rejectReadOnly(entity);
  if (readOnly) return readOnly;

  const body = await request.json().catch(() => null);
  const ids = idList(body?.ids);
  if (!ids) return fail("Keine oder zu viele Zeilen ausgewählt.", 400);

  const parameters: unknown[] = [ids];
  const writeScope = genericWriteScope(entityKey, "crm_entity", account, parameters);
  try {
    const rows = await query<{ id: string }>(
      `DELETE FROM crm.${entity.table} AS crm_entity
        WHERE crm_entity.${entity.key} = ANY($1)
          AND (${writeScope})
        RETURNING crm_entity.${entity.key} AS id`,
      parameters,
    );
    if (rows.length === 0) {
      return fail("Keine Zeile gelöscht — der Datensatz liegt außerhalb Ihres Zuständigkeitsbereichs.", 403);
    }
    return NextResponse.json({ ok: true, deleted: rows.length });
  } catch (error) {
    return fail(databaseMessage(error, entity.singular), 409);
  }
}

/** Turns the common Postgres errors into something a user can act on. */
function databaseMessage(error: unknown, singular: string): string {
  const code = (error as { code?: string })?.code;
  if (code === "23505") return `Diese Nummer gibt es bereits (${singular}).`;
  if (code === "23503") {
    return "Verweis auf einen Datensatz, den es nicht gibt, oder der Eintrag wird noch von anderen Daten benutzt.";
  }
  if (code === "23514") return "Ein Wert verletzt eine Regel der Tabelle.";
  if (code === "23502") return "Ein Pflichtfeld ist leer geblieben.";
  return "Die Datenbank hat die Änderung abgelehnt.";
}
