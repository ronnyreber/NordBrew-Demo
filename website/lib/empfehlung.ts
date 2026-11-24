import katalog from "@/data/products.json";

export type Automat = (typeof katalog.automaten)[number];

/** Auswahlwerte des Formularfelds „Anzahl der Mitarbeiter im Unternehmen“. */
export const mitarbeiterStufen = [
  { wert: "10-25", label: "10 – 25 Mitarbeitende", referenz: 20 },
  { wert: "25-60", label: "25 – 60 Mitarbeitende", referenz: 50 },
  { wert: "60-120", label: "60 – 120 Mitarbeitende", referenz: 100 },
  { wert: "120+", label: "mehr als 120 Mitarbeitende", referenz: 150 },
] as const;

export type MitarbeiterStufe = (typeof mitarbeiterStufen)[number]["wert"];

/**
 * Deterministische Zuordnung Mitarbeiterzahl zu Automat anhand der Kategoriegrenzen
 * aus dem Produktkatalog. Keine Schaetzung, kein Sprachmodell: Oberhalb der groessten
 * Kategorie wird das groesste Geraet empfohlen, die Stueckzahl klaert der Vertrieb.
 */
export function empfehlungFuer(stufe: MitarbeiterStufe | ""): Automat | null {
  const gewaehlt = mitarbeiterStufen.find((s) => s.wert === stufe);
  if (!gewaehlt) return null;

  const passend = katalog.automaten.find(
    (a) => gewaehlt.referenz >= a.personenVon && gewaehlt.referenz <= a.personenBis,
  );
  if (passend) return passend;

  return katalog.automaten.reduce((groesstes, a) =>
    a.personenBis > groesstes.personenBis ? a : groesstes,
  );
}

const euroFormat = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
});

export const euro = (betrag: number) => euroFormat.format(betrag);

export { katalog };
