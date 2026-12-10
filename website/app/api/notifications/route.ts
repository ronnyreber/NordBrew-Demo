import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { currentAccount } from "@/lib/session";

export const runtime = "nodejs";

type NotificationRow = {
  notification_id: string;
  created_at: string;
  correlation_id: string;
  fixture_user: string;
  role_key: string;
  kind: string;
  title: string;
  body: string;
  entity: "accounts" | "pipeline" | "offers" | "contracts";
  entity_id: string;
  read_at: string | null;
  metadata: Record<string, unknown>;
};

const entityPaths: Record<NotificationRow["entity"], string> = {
  accounts: "/accounts",
  pipeline: "/pipeline",
  offers: "/offers",
  contracts: "/contracts",
};

function withHref(row: NotificationRow) {
  return {
    ...row,
    href: `${entityPaths[row.entity]}/${encodeURIComponent(row.entity_id)}`,
  };
}

/** Returns only notifications belonging to the server-resolved fixture user. */
export async function GET() {
  const account = await currentAccount().catch(() => null);
  if (!account) return NextResponse.json({ ok: false, error: "Nicht angemeldet." }, { status: 401 });

  try {
    const rows = await query<NotificationRow>(
      `SELECT notification_id, created_at, correlation_id, fixture_user, role_key,
              kind, title, body, entity, entity_id, read_at, metadata
         FROM governance.notifications
        WHERE fixture_user = $1
        ORDER BY read_at NULLS FIRST, created_at DESC, notification_id DESC`,
      [account.fixture_key],
    );

    return NextResponse.json({
      ok: true,
      fixture_user: account.fixture_key,
      role_key: account.role_key,
      unread_count: rows.filter((row) => row.read_at === null).length,
      notifications: rows.map(withHref),
    });
  } catch (error) {
    console.error("[notifications] Datenbank nicht erreichbar", error);
    return NextResponse.json(
      { ok: false, error: "Die Notifications sind momentan nicht erreichbar." },
      { status: 503 },
    );
  }
}
