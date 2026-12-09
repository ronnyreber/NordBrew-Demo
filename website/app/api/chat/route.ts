import { NextResponse } from "next/server";

export const runtime = "nodejs";

const roles = new Set(["sales", "teamlead_sales", "ceo"]);

export async function POST(request: Request) {
  let data: { question?: unknown; role_key?: unknown };
  try {
    data = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Ungültige JSON-Anfrage." }, { status: 400 });
  }
  const question = typeof data.question === "string" ? data.question.trim() : "";
  const roleKey = typeof data.role_key === "string" ? data.role_key : "";
  if (question.length < 2 || question.length > 1000) return NextResponse.json({ ok: false, error: "Bitte stelle eine Frage mit 2 bis 1000 Zeichen." }, { status: 422 });
  if (!roles.has(roleKey)) return NextResponse.json({ ok: false, error: "Bitte melde dich mit einer Demo-Rolle an." }, { status: 401 });

  const target = process.env.NORDBREW_CHAT_URL || "http://localhost:4269/webhook/nordbrew/company-chat-local/";
  try {
    const response = await fetch(target, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        version: "1", source: "website", principal: { provider: "website", external_user_id: `demo-${roleKey}`, role_key: roleKey },
        conversation: { conversation_id: "website-demo", message_id: crypto.randomUUID() },
        request: { intent: "ask", text: question, query_type: "auto" },
      }),
      signal: AbortSignal.timeout(10000),
    });
    const body = await response.json().catch(() => ({ error: "Ungültige Wissensantwort." }));
    if (!response.ok) return NextResponse.json({ ok: false, ...body }, { status: 502 });
    return NextResponse.json({ ok: true, ...body });
  } catch (error) {
    console.error("[chat] local knowledge gateway unavailable", error);
    return NextResponse.json({ ok: false, error: "Der lokale Wissensdienst ist nicht erreichbar. Starte n8n und importiere den lokalen Workflow." }, { status: 502 });
  }
}
