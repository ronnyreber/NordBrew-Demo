const euro = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
});

const plain = new Intl.NumberFormat("de-DE");

/** Netto-Betrag als Text, leer wenn kein Wert vorliegt. */
export function money(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const asNumber = typeof value === "number" ? value : Number(value);
  return Number.isFinite(asNumber) ? euro.format(asNumber) : "—";
}

export function count(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const asNumber = typeof value === "number" ? value : Number(value);
  return Number.isFinite(asNumber) ? plain.format(asNumber) : "—";
}

export function percent(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const asNumber = typeof value === "number" ? value : Number(value);
  return Number.isFinite(asNumber) ? `${plain.format(asNumber)} %` : "—";
}

/** Datum als TT.MM.JJJJ. Die Datenbank liefert ein Date-Objekt. */
export function day(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function text(value: string | null | undefined): string {
  const result = (value ?? "").trim();
  return result === "" ? "—" : result;
}
