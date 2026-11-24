import { NextResponse } from "next/server";

export const runtime = "nodejs";

type Anfrage = {
  firma: string;
  strasse: string;
  hausnummer: string;
  plz: string;
  ort: string;
  anrede: string;
  vorname: string;
  nachname: string;
  email: string;
  telefon: string;
  mitarbeitende: string;
  interesse: string[];
  nachricht: string;
  einwilligung: boolean;
  empfehlung: string | null;
};

const pflichtfelder: (keyof Anfrage)[] = [
  "firma",
  "strasse",
  "hausnummer",
  "plz",
  "ort",
  "vorname",
  "nachname",
  "email",
  "mitarbeitende",
];

/** Serverseitige Pruefung. Die Browser-Validierung ist Komfort, verbindlich ist diese hier. */
function pruefen(daten: Partial<Anfrage>): string | null {
  for (const feld of pflichtfelder) {
    const wert = daten[feld];
    if (typeof wert !== "string" || wert.trim() === "") {
      return `Bitte füllen Sie alle Pflichtfelder aus (fehlt: ${feld}).`;
    }
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(String(daten.email))) {
    return "Bitte geben Sie eine gültige E-Mail-Adresse an.";
  }
  if (!/^[0-9]{5}$/.test(String(daten.plz))) {
    return "Bitte geben Sie eine fünfstellige Postleitzahl an.";
  }
  if (daten.einwilligung !== true) {
    return "Ohne Einwilligung in die Datenverarbeitung können wir die Anfrage nicht bearbeiten.";
  }
  if (String(daten.nachricht ?? "").length > 2000) {
    return "Die Nachricht ist zu lang.";
  }
  return null;
}

export async function POST(anfrage: Request) {
  let daten: Partial<Anfrage>;
  try {
    daten = (await anfrage.json()) as Partial<Anfrage>;
  } catch {
    return NextResponse.json(
      { ok: false, zugestellt: false, fehler: "Ungültige Anfrage." },
      { status: 400 },
    );
  }

  const fehler = pruefen(daten);
  if (fehler) {
    return NextResponse.json({ ok: false, zugestellt: false, fehler }, { status: 422 });
  }

  const ziel = process.env.NORDBREW_LEAD_WEBHOOK_URL;
  const token = process.env.NORDBREW_LEAD_WEBHOOK_TOKEN;

  const nutzlast = {
    version: "1",
    quelle: "website-formular",
    eingegangenAm: new Date().toISOString(),
    anfrage: daten,
  };

  if (!ziel) {
    console.warn(
      "[anfrage] NORDBREW_LEAD_WEBHOOK_URL ist nicht gesetzt. Anfrage wurde angenommen, aber nicht zugestellt.",
      nutzlast,
    );
    return NextResponse.json({
      ok: true,
      zugestellt: false,
      hinweis:
        "Es ist kein Lead-Webhook konfiguriert (NORDBREW_LEAD_WEBHOOK_URL). Die Anfrage wurde nur im Server-Log festgehalten.",
    });
  }

  try {
    const abbruch = AbortSignal.timeout(8000);
    const antwort = await fetch(ziel, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(token ? { "x-nordbrew-token": token } : {}),
      },
      body: JSON.stringify(nutzlast),
      signal: abbruch,
    });

    if (!antwort.ok) {
      console.error("[anfrage] Webhook antwortete mit", antwort.status, nutzlast);
      return NextResponse.json({
        ok: true,
        zugestellt: false,
        hinweis: `Der Lead-Webhook antwortete mit Status ${antwort.status}. Die Anfrage wurde im Server-Log festgehalten.`,
      });
    }

    return NextResponse.json({ ok: true, zugestellt: true });
  } catch (ursache) {
    console.error("[anfrage] Webhook nicht erreichbar", ursache, nutzlast);
    return NextResponse.json({
      ok: true,
      zugestellt: false,
      hinweis:
        "Der Lead-Webhook war nicht erreichbar. Die Anfrage wurde im Server-Log festgehalten.",
    });
  }
}
