"use client";

import { useRouter } from "next/navigation";
import { translate, type Locale } from "@/lib/i18n";

export function LocaleSwitcher({ locale }: { locale: Locale }) {
  const router = useRouter();
  const next = locale === "de" ? "en" : "de";

  async function switchLocale() {
    await fetch("/api/locale", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale: next }),
    }).catch(() => null);
    router.refresh();
  }

  return (
    <button
      type="button"
      className="sprachumschalter"
      onClick={() => void switchLocale()}
      aria-label={`${translate(locale, "locale.label")}: ${next.toUpperCase()}`}
      title={`${translate(locale, "locale.label")}: ${next.toUpperCase()}`}
    >
      {locale.toUpperCase()}
    </button>
  );
}
