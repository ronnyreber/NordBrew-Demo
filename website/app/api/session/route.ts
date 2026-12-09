import { NextResponse } from "next/server";
import { SESSION_COOKIE, findAccount } from "@/lib/session";

export const runtime = "nodejs";

/** Signs in as one of the demo accounts, or switches to another one. */
export async function POST(request: Request) {
  let data: { fixture_key?: unknown };
  try {
    data = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Ungültige Anfrage." }, { status: 400 });
  }

  const key = typeof data.fixture_key === "string" ? data.fixture_key : "";
  const account = await findAccount(key).catch(() => null);
  if (!account) {
    return NextResponse.json(
      { ok: false, error: "Dieses Konto gibt es nicht oder es ist nicht aktiv." },
      { status: 401 },
    );
  }

  const response = NextResponse.json({ ok: true, account });
  response.cookies.set(SESSION_COOKIE, account.fixture_key, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return response;
}

/** Signs out. */
export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
