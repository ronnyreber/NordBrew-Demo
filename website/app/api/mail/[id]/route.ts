import { NextResponse } from "next/server";
import { currentAccount } from "@/lib/session";
import { visibleMailMessage } from "@/lib/mailpit";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  const account = await currentAccount().catch(() => null);
  if (!account) return NextResponse.json({ ok: false, error: "Nicht angemeldet." }, { status: 401 });
  const { id } = await context.params;
  if (!id || id.length > 200) return NextResponse.json({ ok: false, error: "Ungültige Mail-ID." }, { status: 400 });
  try {
    const message = await visibleMailMessage(account, id);
    if (!message) return NextResponse.json({ ok: false, error: "Draft nicht gefunden oder nicht freigegeben." }, { status: 404 });
    return NextResponse.json({ ok: true, message });
  } catch {
    return NextResponse.json({ ok: false, error: "Mailpit ist momentan nicht erreichbar." }, { status: 503 });
  }
}
