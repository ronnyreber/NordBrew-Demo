import { NextResponse } from "next/server";
import { SESSION_COOKIE, findAccount } from "@/lib/session";
import { ragCookie, ragEnabled, startRagSession } from "@/lib/rag";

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
  // The container's internal URL can differ from the browser-facing port
  // (the local demo maps container port 3000 to host port 3100). Keep the
  // redirect on the configured public origin instead of sending the browser
  // to another local application that happens to own port 3000.
  const configuredOrigin = process.env.NORDBREW_PUBLIC_ORIGIN?.replace(/\/$/, "");
  const origin = configuredOrigin || new URL(request.url).origin;
  const target = new URL(account ? "/home" : "/?anmeldung=fehlgeschlagen", origin);
  const response = NextResponse.redirect(target);
  if (account) {
    if (ragEnabled) response.cookies.set(ragCookie, startRagSession(account), {
      httpOnly: true, sameSite: "strict", path: "/", maxAge: 43200,
    });
    response.cookies.set(SESSION_COOKIE, account.fixture_key, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
  }
  return response;
}
