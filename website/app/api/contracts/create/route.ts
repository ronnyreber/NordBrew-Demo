import { NextResponse } from "next/server";
import { currentAccount } from "@/lib/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const account = await currentAccount().catch(() => null);
  if (!account) return NextResponse.json({ ok: false, error: "Nicht angemeldet." }, { status: 401 });
  if (!["sales", "teamlead_sales", "ceo"].includes(account.role_key)) {
    return NextResponse.json({ ok: false, error: "Diese Rolle darf keine Vertragsentwürfe erzeugen." }, { status: 403 });
  }

  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const offerId = typeof body?.offer_id === "string" ? body.offer_id.trim() : "";
  const revision = Number(body?.revision);
  if (!/^AN-[0-9]+$/.test(offerId) || !Number.isInteger(revision) || revision < 1) {
    return NextResponse.json({ ok: false, error: "Angebot oder Revision ist ungültig." }, { status: 422 });
  }

  const target = process.env.NORDBREW_LOCAL_PROVIDER_URL ?? "http://local-provider:8090";
  try {
    const response = await fetch(`${target.replace(/\/$/, "")}/v1/contracts/create`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        offer_id: offerId,
        revision,
        principal: { fixture_user: account.fixture_key, role_key: account.role_key },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json().catch(() => ({ status: "connector_unavailable", reason: "Ungültige Providerantwort." }));
    return NextResponse.json({ ok: response.ok, ...result }, { status: response.status });
  } catch {
    return NextResponse.json({ ok: false, status: "connector_unavailable", reason: "Der lokale Vertragsdienst ist nicht erreichbar." }, { status: 503 });
  }
}
