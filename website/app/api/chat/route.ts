import { NextResponse } from "next/server";
import demoUsers from "@/data/demo-users.json";

export const runtime = "nodejs";

type DemoUser = (typeof demoUsers)[number];

function findUser(accountKey: string, legacyRoleKey: string): DemoUser | undefined {
  return demoUsers.find((user) => user.fixture_key === accountKey) ?? demoUsers.find((user) => user.role_key === legacyRoleKey);
}

export async function POST(request: Request) {
  let data: { question?: unknown; account_key?: unknown; role_key?: unknown };
  try {
    data = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Ungültige JSON-Anfrage." }, { status: 400 });
  }
  const question = typeof data.question === "string" ? data.question.trim() : "";
  const accountKey = typeof data.account_key === "string" ? data.account_key : "";
  const legacyRoleKey = typeof data.role_key === "string" ? data.role_key : "";
  const user = findUser(accountKey, legacyRoleKey);
  if (question.length < 2 || question.length > 1000) return NextResponse.json({ ok: false, error: "Bitte stelle eine Frage mit 2 bis 1000 Zeichen." }, { status: 422 });
  if (!user) return NextResponse.json({ ok: false, error: "Bitte wähle ein freigegebenes Demo-Testkonto." }, { status: 401 });

  const target = process.env.NORDBREW_CHAT_URL || "http://localhost:4269/webhook/nordbrew/company-chat-local/";
  try {
    const response = await fetch(target, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        version: "1", source: "website", principal: { provider: "website", external_user_id: user.fixture_key, fixture_user: user.fixture_key, display_name: user.display_name, role_key: user.role_key },
        conversation: { conversation_id: `website-${user.fixture_key}`, message_id: crypto.randomUUID() },
        request: { intent: "ask", text: question, query_type: "auto" },
      }),
      signal: AbortSignal.timeout(10000),
    });
    const body = await response.json().catch(() => ({ error: "Ungültige Wissensantwort." }));
    if (!response.ok) return NextResponse.json({ ok: false, ...body }, { status: 502 });
    return NextResponse.json({ ok: true, actor: user, ...body });
  } catch (error) {
    console.error("[chat] local knowledge gateway unavailable", error);
    return NextResponse.json({ ok: false, error: "Der lokale Wissensdienst ist nicht erreichbar. Starte n8n und importiere den lokalen Workflow." }, { status: 502 });
  }
}
