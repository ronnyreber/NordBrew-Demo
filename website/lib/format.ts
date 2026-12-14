import type { Locale } from "./i18n";

const numbers = { de: new Intl.NumberFormat("de-DE"), en: new Intl.NumberFormat("en-GB") };
const currency = { style: "currency", currency: "EUR" } as const;
const euro = { de: new Intl.NumberFormat("de-DE", currency), en: new Intl.NumberFormat("en-GB", currency) };

/** Netto-Betrag als Text, leer wenn kein Wert vorliegt. */
export function money(value: string | number | null | undefined, locale: Locale = "de"): string {
  if (value === null || value === undefined || value === "") return "—";
  const asNumber = typeof value === "number" ? value : Number(value);
  return Number.isFinite(asNumber) ? euro[locale].format(asNumber) : "—";
}

export function count(value: string | number | null | undefined, locale: Locale = "de"): string {
  if (value === null || value === undefined || value === "") return "—";
  const asNumber = typeof value === "number" ? value : Number(value);
  return Number.isFinite(asNumber) ? numbers[locale].format(asNumber) : "—";
}

export function percent(value: string | number | null | undefined, locale: Locale = "de"): string {
  if (value === null || value === undefined || value === "") return "—";
  const asNumber = typeof value === "number" ? value : Number(value);
  return Number.isFinite(asNumber) ? `${numbers[locale].format(asNumber)}${locale === "en" ? "%" : " %"}` : "—";
}

/** Datum als TT.MM.JJJJ. Die Datenbank liefert ein Date-Objekt. */
export function day(value: Date | string | null | undefined, locale: Locale = "de"): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(locale === "en" ? "en-GB" : "de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function text(value: string | null | undefined): string {
  const result = (value ?? "").trim();
  return result === "" ? "—" : result;
}

export function timestamp(value: unknown, locale: Locale = "de"): string {
  if (typeof value !== "string" || !value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString(locale === "en" ? "en-GB" : "de-DE", {
    dateStyle: "medium", timeStyle: "short",
  });
}
