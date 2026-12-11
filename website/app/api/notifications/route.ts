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
  role_label: string | null;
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

// Notifications that ask the recipient to grant an approval must lead to the
// approval detail page, where they can decide. Every other offer notification
// (granted, rejected, revised, escalated — the recipient is only informed)
// leads to the offer itself.
const DECISION_KINDS = new Set(["approval_requested"]);

function hrefFor(row: NotificationRow): string {
  const id = encodeURIComponent(row.entity_id);
  if (row.entity === "offers" && DECISION_KINDS.has(row.kind)) {
    return `/approvals/${id}`;
  }
  return `${entityPaths[row.entity]}/${id}`;
}

function withHref(row: NotificationRow) {
  return { ...row, href: hrefFor(row) };
}

/** Returns only notifications belonging to the server-resolved fixture user. */
export async function GET() {
  const account = await currentAccount().catch(() => null);
  if (!account) return NextResponse.json({ ok: false, error: "Nicht angemeldet." }, { status: 401 });

  try {
    const rows = await query<NotificationRow>(
      `SELECT n.notification_id, n.created_at, n.correlation_id, n.fixture_user, n.role_key,
              r.display_name AS role_label,
              n.kind, n.title, n.body, n.entity, n.entity_id, n.read_at, n.metadata
         FROM governance.notifications n
         LEFT JOIN governance.roles r ON r.role_key = n.role_key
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
