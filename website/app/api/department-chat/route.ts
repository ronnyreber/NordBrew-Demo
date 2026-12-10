import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { currentAccount } from "@/lib/session";
import {
  accessibleDepartmentChannels,
  canAccessDepartmentChannel,
  type DepartmentChannelKey,
} from "@/lib/department-chat";

export const runtime = "nodejs";

type MessageRow = {
  message_id: string;
  channel_key: DepartmentChannelKey;
  sender_kind: "user" | "system";
  sender_fixture: string | null;
  sender_role_key: string;
  sender_display_name: string;
  title: string;
  body: string;
  source_kind: "user" | "notification" | "system";
  source_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

function error(message: string, status: number) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

export async function GET(request: Request) {
  const account = await currentAccount().catch(() => null);
  if (!account) return error("Nicht angemeldet.", 401);
  const channels = accessibleDepartmentChannels(account.role_key);
  if (channels.length === 0) return error("Für diese Rolle ist kein Department-Kanal freigegeben.", 403);

  const requested = new URL(request.url).searchParams.get("channel") || channels[0].key;
  if (!canAccessDepartmentChannel(account.role_key, requested)) {
    return error("Dieser Department-Kanal ist für die ausgewählte Rolle nicht freigegeben.", 403);
  }

  try {
    const messages = await query<MessageRow>(
      `SELECT message_id, channel_key, sender_kind, sender_fixture,
              sender_role_key, sender_display_name, title, body,
              source_kind, source_id, metadata, created_at
         FROM governance.department_chat_messages
        WHERE channel_key = $1
        ORDER BY created_at ASC, message_id ASC
        LIMIT 200`,
      [requested],
    );
    return NextResponse.json({
      ok: true,
      current_user: account.fixture_key,
      channels,
      channel: requested,
      messages,
    });
  } catch (reason) {
    console.error("[department-chat] Datenbank nicht erreichbar", reason);
    return error("Der Department-Chat ist momentan nicht erreichbar.", 503);
  }
}

export async function POST(request: Request) {
  const account = await currentAccount().catch(() => null);
  if (!account) return error("Nicht angemeldet.", 401);
  let data: { channel?: unknown; body?: unknown };
  try {
    data = await request.json();
  } catch {
    return error("Ungültige JSON-Anfrage.", 400);
  }

  const channel = typeof data.channel === "string" ? data.channel : "";
  const body = typeof data.body === "string" ? data.body.trim() : "";
  if (!canAccessDepartmentChannel(account.role_key, channel)) {
    return error("Dieser Department-Kanal ist für die ausgewählte Rolle nicht freigegeben.", 403);
  }
  if (body.length < 1 || body.length > 4000) {
    return error("Nachrichten müssen zwischen 1 und 4000 Zeichen lang sein.", 422);
  }

  try {
    const rows = await query<MessageRow>(
      `INSERT INTO governance.department_chat_messages
          (channel_key, sender_kind, sender_fixture, sender_role_key,
           sender_display_name, title, body, source_kind, metadata)
       VALUES ($1, 'user', $2, $3, $4, 'Teamnachricht', $5, 'user', '{}'::jsonb)
       RETURNING message_id, channel_key, sender_kind, sender_fixture,
                 sender_role_key, sender_display_name, title, body,
                 source_kind, source_id, metadata, created_at`,
      [channel, account.fixture_key, account.role_key, account.display_name, body],
    );
    return NextResponse.json({ ok: true, message: rows[0] }, { status: 201 });
  } catch (reason) {
    console.error("[department-chat] Nachricht konnte nicht gespeichert werden", reason);
    return error("Die Nachricht konnte nicht gespeichert werden.", 503);
  }
}
