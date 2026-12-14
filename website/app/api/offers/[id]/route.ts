import { NextResponse } from "next/server";
import { currentAccount } from "@/lib/session";
import { offerRecord } from "@/lib/record";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: Context) {
  const account = await currentAccount().catch(() => null);
  if (!account) return NextResponse.json({ ok: false, error: "Nicht angemeldet." }, { status: 401 });

  const { id } = await context.params;
  const revisionValue = new URL(request.url).searchParams.get("revision");
  const revision = revisionValue ? Number(revisionValue) : undefined;
  if (revisionValue && (revision === undefined || !Number.isInteger(revision) || revision < 1)) {
    return NextResponse.json({ ok: false, error: "Revision ist ungültig." }, { status: 422 });
  }

  const record = await offerRecord(decodeURIComponent(id), account, revision);
  if (!record) return NextResponse.json({ ok: false, error: "Angebot nicht gefunden." }, { status: 404 });
  return NextResponse.json({ ok: true, record });
}
