import { NextResponse } from "next/server";
import { currentAccount } from "@/lib/session";

export const runtime = "nodejs";

function apiUrl(path = "") {
  return `${(process.env.NORDBREW_MAILPIT_API_URL ?? "http://mailpit:8025/api/v1").replace(/\/$/, "")}${path}`;
}

async function admin() {
  const account = await currentAccount().catch(() => null);
  return account?.role_key === "admin_ai_ops" ? account : null;
}

export async function GET() {
  if (!(await admin())) return NextResponse.json({ ok: false, error: "Keine Berechtigung." }, { status: 403 });
  try {
    const response = await fetch(`${apiUrl()}/messages?limit=50`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) return NextResponse.json({ ok: false, error: "Mailpit konnte die Drafts nicht liefern." }, { status: 502 });
    return NextResponse.json({ ok: true, ...body });
  } catch {
    return NextResponse.json({ ok: false, error: "Mailpit ist momentan nicht erreichbar." }, { status: 503 });
  }
}
