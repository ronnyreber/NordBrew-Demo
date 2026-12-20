import { NextResponse } from "next/server";
import { currentAccount } from "@/lib/session";
import { delegation } from "@/lib/rag";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const headers = { "Cache-Control": "private, no-store" };
  const unavailable = (status: number) => NextResponse.json({ ok: false }, { status, headers });
  const account = await currentAccount().catch(() => null);
  if (!account) return unavailable(401);
  if (!/^[a-f0-9-]{36}$/.test(ref)) return unavailable(404);
  const proof = await delegation(account, "source", ref);
  if (!proof) return unavailable(404);
  try {
    const base = process.env.NORDBREW_LOCAL_PROVIDER_URL || "http://localhost:8090";
    const response = await fetch(base + "/v1/knowledge/source", {
      method: "POST", cache: "no-store", headers: { "content-type": "application/json" },
      body: JSON.stringify({ ref, delegation: proof.token }), signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return unavailable(404);
    const body = await response.json();
    if (body.correlation_id !== proof.requestId || typeof body.excerpt !== "string") return unavailable(404);
    return NextResponse.json(body, { headers });
  } catch {
    return unavailable(502);
  }
}
