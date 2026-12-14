import { NextResponse } from "next/server";
import { currentAccount, findAccount, type Account } from "@/lib/session";

export const runtime = "nodejs";

type ChatInput = { question?: unknown; account_key?: unknown; preview?: unknown };

function actor(account: Account) {
  return {
    fixture_key: account.fixture_key,
    display_name: account.display_name,
    role_key: account.role_key,
    role_label: account.role_label,
    description: account.description,
  };
}

export async function POST(request: Request) {
  let data: ChatInput;
  try {
    data = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Ungültige JSON-Anfrage." }, { status: 400 });
  }
  const question = typeof data.question === "string" ? data.question.trim() : "";
  const requestedKey = typeof data.account_key === "string" ? data.account_key : "";
  if (question.length < 2 || question.length > 1000) return NextResponse.json({ ok: false, error: "Bitte stelle eine Frage mit 2 bis 1000 Zeichen." }, { status: 422 });

  const sessionAccount = await currentAccount().catch(() => null);
  const previewAccount = data.preview === true && requestedKey
    ? await findAccount(requestedKey).catch(() => null)
    : null;
  // Preview is an explicit, isolated demo mode. It must not be hijacked by a
  // stale CRM cookie from another tab, while the normal widget remains bound
  // to the server-side session below.
  const user = data.preview === true
    ? previewAccount
    : sessionAccount && (!requestedKey || requestedKey === sessionAccount.fixture_key)
      ? sessionAccount
      : null;
  if (!user) {
    return NextResponse.json({ ok: false, error: "Bitte wähle ein freigegebenes Demo-Testkonto oder melde dich im CRM an." }, { status: 401 });
  }

  const target = process.env.NORDBREW_CHAT_URL || "http://localhost:4269/webhook/nordbrew/company-chat-local/";
  try {
    const response = await fetch(target, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        version: "1", source: "website", principal: { provider: "website", fixture_user: user.fixture_key, external_user_id: user.fixture_key, role_key: user.role_key },
        conversation: { conversation_id: `website-${user.fixture_key}`, message_id: crypto.randomUUID() },
        request: { intent: "ask", text: question, query_type: "auto" },
      }),
      signal: AbortSignal.timeout(170000),
    });
    const raw = await response.text();
    let body: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(raw);
      body = typeof parsed === "object" && parsed !== null ? parsed as Record<string, unknown> : {};
    } catch {
      return NextResponse.json({
        ok: false,
        status: "connector_invalid_response",
        error: "Der lokale Wissensdienst hat keine gültige JSON-Antwort geliefert.",
      }, { status: 502 });
    }
    if (!response.ok) return NextResponse.json({ ok: false, ...body }, { status: 502 });
    if (typeof body.answer !== "string" && body.status !== "denied") {
      return NextResponse.json({
        ok: false,
        status: "connector_invalid_response",
        error: "Der lokale Wissensdienst hat keine verwertbare Antwort geliefert.",
        source_evidence: body.source_evidence ?? null,
      }, { status: 502 });
    }
    return NextResponse.json({ ok: true, actor: actor(user), ...body });
  } catch (error) {
    console.error("[chat] local knowledge gateway unavailable", error);
    return NextResponse.json({ ok: false, error: "Der lokale Wissensdienst ist nicht erreichbar. Starte n8n und importiere den lokalen Workflow." }, { status: 502 });
  }
}
