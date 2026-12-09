import { NextResponse } from "next/server";
import { SESSION_COOKIE, findAccount } from "@/lib/session";

export const runtime = "nodejs";

/** Account the "Anmelden" button of the landing page starts with. */
const DEFAULT_ACCOUNT = process.env.NORDBREW_DEFAULT_ACCOUNT ?? "admin-01";

/**
 * Opens the internal area. The demo has no password, so this signs in as the
 * administration account and sends the browser straight to the overview.
 * Any other account is reachable from the account menu.
 */
export async function GET(request: Request) {
  const account = await findAccount(DEFAULT_ACCOUNT).catch(() => null);
  const target = new URL(account ? "/home" : "/?anmeldung=fehlgeschlagen", request.url);
  const response = NextResponse.redirect(target);
  if (account) {
    response.cookies.set(SESSION_COOKIE, account.fixture_key, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
  }
  return response;
}
