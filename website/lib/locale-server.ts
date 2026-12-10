import { cookies } from "next/headers";
import { LOCALE_COOKIE, normalizeLocale } from "./i18n";

/** Server-only request locale lookup. Keep cookie access out of client-safe i18n imports. */
export async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}
