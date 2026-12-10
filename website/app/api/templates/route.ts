import { NextResponse } from "next/server";
import { currentAccount } from "@/lib/session";
import { canReadTemplates, listTemplates } from "@/lib/templates";

export const runtime = "nodejs";

export async function GET() {
  const account = await currentAccount().catch(() => null);
  if (!account) return NextResponse.json({ ok: false, error: "Nicht angemeldet." }, { status: 401 });
  if (!canReadTemplates(account.role_key)) {
    return NextResponse.json({ ok: false, error: "Keine Berechtigung für Vorlagen." }, { status: 403 });
  }
  try {
    return NextResponse.json({ ok: true, actor: account, templates: await listTemplates() });
  } catch {
    return NextResponse.json({ ok: false, error: "Vorlagen konnten nicht geladen werden." }, { status: 503 });
  }
}
