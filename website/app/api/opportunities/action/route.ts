import { NextResponse } from "next/server";
import { currentAccount } from "@/lib/session";

export const runtime = "nodejs";

const OPERATIONS = new Set(["add_position", "remove_position", "create_offer"]);

function fail(error: string, status: number) {
  return NextResponse.json({ ok: false, error }, { status });
}

export async function POST(request: Request) {
  const account = await currentAccount().catch(() => null);
  if (!account) return fail("Nicht angemeldet.", 401);
  if (!["sales", "teamlead_sales", "ceo"].includes(account.role_key)) {
    return fail("Diese Rolle darf keine Opportunity-Positionen oder Angebote ändern.", 403);
  }
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const operation = typeof body?.operation === "string" ? body.operation : "";
  const opportunityId = typeof body?.opportunity_id === "string" ? body.opportunity_id.trim() : "";
  if (!OPERATIONS.has(operation) || !opportunityId) {
    return fail("operation und opportunity_id sind erforderlich.", 400);
  }

  const base = (process.env.NORDBREW_LOCAL_PROVIDER_URL ?? "http://local-provider:8090").replace(/\/$/, "");
  try {
    const response = await fetch(`${base}/v1/opportunities/action`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...body,
        operation,
        opportunity_id: opportunityId,
        principal: { fixture_user: account.fixture_key, role_key: account.role_key },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json().catch(() => ({ status: "connector_unavailable", reason: "Ungültige Providerantwort." }));
    return NextResponse.json(result, { status: response.status });
  } catch {
    return fail("Der lokale Opportunity-Dienst ist nicht erreichbar.", 503);
  }
}
