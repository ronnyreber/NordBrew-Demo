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

  const link = record.values.pdf_link;
  if (typeof link !== "string" || link.trim() === "") {
    return NextResponse.json({ ok: false, error: "Für dieses Angebot ist kein PDF verfügbar." }, { status: 404 });
  }

  const provider = (process.env.NORDBREW_LOCAL_PROVIDER_URL ?? "http://local-provider:8090").replace(/\/$/, "");
  let target: URL;
  try {
    target = link.startsWith("/") ? new URL(link, provider) : new URL(link);
  } catch {
    return NextResponse.json({ ok: false, error: "Der PDF-Link ist ungültig." }, { status: 502 });
  }

  if (!link.startsWith("/")) {
    if (!/^https?:$/.test(target.protocol)) {
      return NextResponse.json({ ok: false, error: "Der PDF-Link verwendet ein nicht unterstütztes Protokoll." }, { status: 502 });
    }
    return NextResponse.redirect(target);
  }

  try {
    const response = await fetch(target, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) {
      return NextResponse.json({ ok: false, error: "Das PDF konnte nicht geladen werden." }, { status: response.status === 404 ? 404 : 502 });
    }
    const filename = target.pathname.split("/").pop() || `${record.id}.pdf`;
    return new NextResponse(await response.arrayBuffer(), {
      status: 200,
      headers: {
        "content-type": response.headers.get("content-type") || "application/pdf",
        "content-disposition": `inline; filename="${filename.replace(/"/g, "")}"`,
        "cache-control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("[offers] local PDF provider unavailable", error);
    return NextResponse.json({ ok: false, error: "Der lokale Dokumentendienst ist nicht erreichbar." }, { status: 503 });
  }
}
