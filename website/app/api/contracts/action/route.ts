import { NextResponse } from "next/server";
import { currentAccount } from "@/lib/session";

export const runtime = "nodejs";

const OPERATIONS = new Set(["send", "resend", "sign"]);

export async function POST(request: Request) {
  const account = await currentAccount().catch(() => null);
  if (!account) return NextResponse.json({ ok: false, error: "Nicht angemeldet." }, { status: 401 });

  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const operation = typeof body?.operation === "string" ? body.operation : "";
  const contractId = typeof body?.contract_id === "string" ? body.contract_id.trim() : "";
  const revision = Number(body?.revision ?? 1);
  if (!OPERATIONS.has(operation) || !/^VT-[0-9]+$/.test(contractId) || !Number.isInteger(revision) || revision < 1) {
    return NextResponse.json({ ok: false, error: "Vertragsaktion, Vertrag oder Revision ist ungültig." }, { status: 422 });
  }

  const target = process.env.NORDBREW_LOCAL_PROVIDER_URL ?? "http://local-provider:8090";
  try {
    const actionKey = typeof body?.action_key === "string" && body.action_key.trim()
      ? body.action_key.trim()
      : crypto.randomUUID();
    const response = await fetch(`${target.replace(/\/$/, "")}/v1/contracts/action`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        operation,
        contract_id: contractId,
        revision,
        action_key: actionKey,
        principal: { fixture_user: account.fixture_key, role_key: account.role_key },
      }),
      signal: AbortSignal.timeout(10000),
    });
    const result = await response.json().catch(() => ({ status: "connector_unavailable", reason: "Ungültige Provider-Antwort." }));
    return NextResponse.json({ ok: response.ok, ...result }, { status: response.status });
  } catch (error) {
    console.error("[contracts] local action provider unavailable", error);
    return NextResponse.json({ ok: false, status: "connector_unavailable", reason: "Der lokale Vertragsdienst ist nicht erreichbar." }, { status: 503 });
  }
}
