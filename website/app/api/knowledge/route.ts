import { NextResponse } from "next/server";

export const runtime = "nodejs";

type PublicKnowledgeRequest = {
  question?: unknown;
  source_ids?: unknown;
};

function validate(data: PublicKnowledgeRequest): string | null {
  if (!data || typeof data.question !== "string" || data.question.trim().length < 2) {
    return "Bitte stellen Sie eine konkrete Frage.";
  }
  if (data.question.length > 1000) return "Die Frage ist zu lang.";
  if (data.source_ids !== undefined && (!Array.isArray(data.source_ids) || data.source_ids.length !== 1 || data.source_ids[0] !== "product_catalog")) {
    return "Ungültige Quellenangabe.";
  }
  return null;
}

/**
 * Public projection only. The browser never sends a role or Drive credential.
 * The configured gateway resolves the public principal and applies the same
 * source/version rules as the internal knowledge workflow.
 */
export async function POST(request: Request) {
  let data: PublicKnowledgeRequest;
  try {
    data = (await request.json()) as PublicKnowledgeRequest;
  } catch {
    return NextResponse.json({ ok: false, error: "Ungültige JSON-Anfrage." }, { status: 400 });
  }

  const error = validate(data);
  if (error) return NextResponse.json({ ok: false, error }, { status: 422 });

  const target = process.env.NORDBREW_PUBLIC_KNOWLEDGE_URL;
  if (!target) {
    return NextResponse.json(
      { ok: false, error: "Die öffentliche Wissensprojektion ist noch nicht konfiguriert." },
      { status: 503 },
    );
  }

  try {
    const response = await fetch(target, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(process.env.NORDBREW_PUBLIC_KNOWLEDGE_TOKEN
          ? { "x-nordbrew-token": process.env.NORDBREW_PUBLIC_KNOWLEDGE_TOKEN }
          : {}),
      },
      body: JSON.stringify({
        version: "1",
        source: "website-public",
        query: {
          text: data.question,
          source_ids: data.source_ids ?? ["product_catalog"],
        },
      }),
      signal: AbortSignal.timeout(10000),
    });
    const body = await response.json().catch(() => ({ error: "Ungültige Gateway-Antwort." }));
    if (!response.ok) return NextResponse.json({ ok: false, ...body }, { status: 502 });
    if (body.status === "denied") return NextResponse.json({ ok: false, error: body.answer }, { status: 403 });
    if (body.status !== "answered") return NextResponse.json({ ok: false, error: "Keine Antwort verfügbar." }, { status: 502 });
    return NextResponse.json({ ok: true, ...body });
  } catch (cause) {
    console.error("[knowledge] Gateway nicht erreichbar", cause);
    return NextResponse.json({ ok: false, error: "Die Wissensprojektion war nicht erreichbar." }, { status: 502 });
  }
}
