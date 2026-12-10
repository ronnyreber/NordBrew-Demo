import { NextResponse } from "next/server";
import { currentAccount } from "@/lib/session";
import { visibleMail } from "@/lib/mailpit";

export const runtime = "nodejs";

const MAIL_ROLES = new Set(["sales", "teamlead_sales", "ceo", "admin_ai_ops"]);

export async function GET() {
  const account = await currentAccount().catch(() => null);
  if (!account || !MAIL_ROLES.has(account.role_key)) {
    return NextResponse.json({ ok: false, error: "Keine Berechtigung für Drafts." }, { status: 403 });
  }
  try {
    return NextResponse.json({ ok: true, actor: account, ...(await visibleMail(account)) });
  } catch {
    return NextResponse.json({ ok: false, error: "Mailpit ist momentan nicht erreichbar." }, { status: 503 });
  }
}
