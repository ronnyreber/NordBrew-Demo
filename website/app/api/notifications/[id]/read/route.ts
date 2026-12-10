import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { currentAccount } from "@/lib/session";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

/** Marks one notification read, scoped to the current fixture user. */
export async function POST(request: Request, context: Context) {
  void request;
  const account = await currentAccount().catch(() => null);
  if (!account) return fail("Nicht angemeldet.", 401);

  const { id: rawId } = await context.params;
  const notificationId = Number(rawId);
  if (!Number.isSafeInteger(notificationId) || notificationId < 1) {
    return fail("Ungültige Notification-ID.", 400);
  }

  try {
    const updated = await query<{ notification_id: string; read_at: string | null }>(
      `UPDATE governance.notifications
          SET read_at = COALESCE(read_at, now())
        WHERE notification_id = $1
          AND fixture_user = $2
      RETURNING notification_id, read_at`,
      [notificationId, account.fixture_key],
    );
    if (updated.length === 0) return fail("Notification nicht gefunden.", 404);

    const unread = await query<{ unread_count: string }>(
      `SELECT count(*)::text AS unread_count
         FROM governance.notifications
        WHERE fixture_user = $1 AND read_at IS NULL`,
      [account.fixture_key],
    );

    return NextResponse.json({
      ok: true,
      fixture_user: account.fixture_key,
      notification_id: updated[0].notification_id,
      read_at: updated[0].read_at,
      unread_count: Number(unread[0]?.unread_count ?? 0),
    });
  } catch (error) {
    console.error("[notifications] Als gelesen markieren fehlgeschlagen", error);
    return fail("Die Notification konnte nicht aktualisiert werden.", 503);
  }
}
