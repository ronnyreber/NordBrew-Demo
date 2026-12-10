import { NextResponse } from "next/server";
import { currentAccount } from "@/lib/session";

export const runtime = "nodejs";

const OPERATIONS = new Set(["approve", "reject", "revise", "send", "resend"]);

export async function POST(request: Request) {
  const account = await currentAccount().catch(() => null);
  if (!account) return NextResponse.json({ ok: false, error: "Nicht angemeldet." }, { status: 401 });

  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const operation = typeof body?.operation === "string" ? body.operation : "";
  const offerId = typeof body?.offer_id === "string" ? body.offer_id.trim() : "";
  const revision = Number(body?.revision);
  if (!OPERATIONS.has(operation) || !/^AN-[0-9]+$/.test(offerId) || !Number.isInteger(revision) || revision < 1) {
    return NextResponse.json({ ok: false, error: "Angebotsaktion, Angebot oder Revision ist ungültig." }, { status: 422 });
  }
  const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
  if ((operation === "reject" || operation === "revise") && reason.length < 3) {
    return NextResponse.json({ ok: false, error: "Für Ablehnung und Revision ist eine Begründung erforderlich." }, { status: 422 });
  }
  const discount = body?.discount === undefined ? undefined : Number(body.discount);
  if (discount !== undefined && (!Number.isFinite(discount) || discount < 0 || discount > 100)) {
    return NextResponse.json({ ok: false, error: "Der Rabatt muss zwischen 0 und 100 liegen." }, { status: 422 });
  }

  const target = process.env.NORDBREW_LOCAL_PROVIDER_URL ?? "http://local-provider:8090";
  try {
    const actionKey = typeof body?.action_key === "string" && body.action_key.trim()
      ? body.action_key.trim()
      : crypto.randomUUID();
    const response = await fetch(`${target.replace(/\/$/, "")}/v1/offers/action`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        operation,
        offer_id: offerId,
        revision,
        action_key: actionKey,
        reason: reason || undefined,
        discount,
        principal: { fixture_user: account.fixture_key, role_key: account.role_key },
      }),
      signal: AbortSignal.timeout(10000),
    });
    const result = await response.json().catch(() => ({ status: "connector_unavailable", reason: "Ungültige Provider-Antwort." }));
    return NextResponse.json({ ok: response.ok, ...result }, { status: response.status });
  } catch (error) {
    console.error("[offers] local action provider unavailable", error);
    return NextResponse.json({ ok: false, status: "connector_unavailable", reason: "Der lokale Angebotsdienst ist nicht erreichbar." }, { status: 503 });
  }
}
