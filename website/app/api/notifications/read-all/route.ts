import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { currentAccount } from "@/lib/session";

export const runtime = "nodejs";

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

/**
 * Marks every unread notification of the current fixture user read.
 *
 * One statement instead of one request per row: the browser never learns
 * which rows exist, and the set cannot change between the read and the write.
 */
export async function POST(request: Request) {
  void request;
  const account = await currentAccount().catch(() => null);
  if (!account) return fail("Nicht angemeldet.", 401);

  try {
    const updated = await query<{ notification_id: string; read_at: string | null }>(
      `UPDATE governance.notifications
          SET read_at = now()
        WHERE fixture_user = $1
          AND read_at IS NULL
      RETURNING notification_id, read_at`,
      [account.fixture_key],
    );

    return NextResponse.json({
      ok: true,
      fixture_user: account.fixture_key,
      // Nothing to mark is a normal outcome, not an error: the button may
      // simply have been clicked twice.
      marked: updated.length,
      read_at: updated[0]?.read_at ?? null,
      unread_count: 0,
    });
  } catch (error) {
    console.error("[notifications] Alle als gelesen markieren fehlgeschlagen", error);
    return fail("Die Notifications konnten nicht aktualisiert werden.", 503);
  }
}
