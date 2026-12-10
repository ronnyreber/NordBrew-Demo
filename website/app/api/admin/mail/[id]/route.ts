import { NextResponse } from "next/server";
import { currentAccount } from "@/lib/session";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  const account = await currentAccount().catch(() => null);
  if (account?.role_key !== "admin_ai_ops") return NextResponse.json({ ok: false, error: "Keine Berechtigung." }, { status: 403 });
  const { id } = await context.params;
  if (!id || id.length > 200) return NextResponse.json({ ok: false, error: "Ungültige Mail-ID." }, { status: 400 });
  const base = (process.env.NORDBREW_MAILPIT_API_URL ?? "http://mailpit:8025/api/v1").replace(/\/$/, "");
  try {
    const response = await fetch(`${base}/message/${encodeURIComponent(id)}`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return NextResponse.json({ ok: false, error: "Draft nicht gefunden." }, { status: 404 });
    return NextResponse.json({ ok: true, message: body });
  } catch {
    return NextResponse.json({ ok: false, error: "Mailpit ist momentan nicht erreichbar." }, { status: 503 });
  }
}
