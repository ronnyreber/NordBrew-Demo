import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Field names follow the published contract lead-intake.v2 and the column names of
 * the customer database, which are German. See docs/constitutions.md section 8.1.
 * v2 replaced the headcount tier with a plain number and added `webseite`.
 */
type LeadRequest = {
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
  webseite: string;
  mitarbeitende: number;
  interesse: string[];
  nachricht: string;
  einwilligung: boolean;
  empfehlung: string | null;
};

const requiredTextFields: (keyof LeadRequest)[] = [
  "firma",
  "strasse",
  "hausnummer",
  "plz",
  "ort",
  "vorname",
  "nachname",
  "email",
];

/** Same limits as the form helper in website/lib/recommendation.ts. */
const headcountLimits = { min: 1, max: 100000 } as const;

/**
 * A website is accepted with or without a scheme, because people type "firma.de".
 * The check is deliberately loose: it rejects obvious nonsense, it does not try to
 * decide whether the domain exists.
 */
const websitePattern = /^(https?:\/\/)?([a-z0-9](-?[a-z0-9])*\.)+[a-z]{2,}(\/[^\s]*)?$/i;

/** Server-side check. The browser validation is convenience; this one is binding. */
function validate(data: Partial<LeadRequest>): string | null {
  for (const field of requiredTextFields) {
    const value = data[field];
    if (typeof value !== "string" || value.trim() === "") {
      return `Bitte füllen Sie alle Pflichtfelder aus (fehlt: ${field}).`;
    }
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(String(data.email))) {
    return "Bitte geben Sie eine gültige E-Mail-Adresse an.";
  }
  if (!/^[0-9]{5}$/.test(String(data.plz))) {
    return "Bitte geben Sie eine fünfstellige Postleitzahl an.";
  }
  if (
    typeof data.mitarbeitende !== "number" ||
    !Number.isInteger(data.mitarbeitende) ||
    data.mitarbeitende < headcountLimits.min ||
    data.mitarbeitende > headcountLimits.max
  ) {
    return `Bitte geben Sie die Anzahl der Mitarbeitenden als ganze Zahl von ${headcountLimits.min} bis ${headcountLimits.max} an.`;
  }
  const webseite = String(data.webseite ?? "").trim();
  if (webseite !== "" && !websitePattern.test(webseite)) {
    return "Bitte geben Sie die Website in der Form www.firma.de an.";
  }
  if (data.einwilligung !== true) {
    return "Ohne Einwilligung in die Datenverarbeitung können wir die Anfrage nicht bearbeiten.";
  }
  if (String(data.nachricht ?? "").length > 2000) {
    return "Die Nachricht ist zu lang.";
  }
  return null;
}

export async function POST(request: Request) {
  let data: Partial<LeadRequest>;
  try {
    data = (await request.json()) as Partial<LeadRequest>;
  } catch {
    return NextResponse.json(
      { ok: false, zugestellt: false, fehler: "Ungültige Anfrage." },
      { status: 400 },
    );
  }

  const error = validate(data);
  if (error) {
    return NextResponse.json({ ok: false, zugestellt: false, fehler: error }, { status: 422 });
  }

  const target = process.env.NORDBREW_LEAD_WEBHOOK_URL;
  const token = process.env.NORDBREW_LEAD_WEBHOOK_TOKEN;

  const payload = {
    version: "2",
    quelle: "website-formular",
    eingegangenAm: new Date().toISOString(),
    anfrage: data,
  };

  if (!target) {
    console.warn(
      "[lead] NORDBREW_LEAD_WEBHOOK_URL ist nicht gesetzt. Anfrage wurde angenommen, aber nicht zugestellt.",
      payload,
    );
    return NextResponse.json({
      ok: true,
      zugestellt: false,
      hinweis:
        "Es ist kein Lead-Webhook konfiguriert (NORDBREW_LEAD_WEBHOOK_URL). Die Anfrage wurde nur im Server-Log festgehalten.",
    });
  }

  try {
    const response = await fetch(target, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(token ? { "x-nordbrew-token": token } : {}),
      },
      body: JSON.stringify(payload),
      // Der Workflow liest und schreibt mehrere Google-Tabellen; ein Durchlauf
      // dauerte im ersten Test rund neun Sekunden. Das Limit liegt deshalb darüber.
      signal: AbortSignal.timeout(25000),
    });

    if (!response.ok) {
      console.error("[lead] Webhook antwortete mit", response.status, payload);
      return NextResponse.json({
        ok: true,
        zugestellt: false,
        hinweis: `Der Lead-Webhook antwortete mit Status ${response.status}. Die Anfrage wurde im Server-Log festgehalten.`,
      });
    }

    return NextResponse.json({ ok: true, zugestellt: true });
  } catch (cause) {
    console.error("[lead] Webhook nicht erreichbar", cause, payload);
    return NextResponse.json({
      ok: true,
      zugestellt: false,
      hinweis:
        "Der Lead-Webhook war nicht erreichbar. Die Anfrage wurde im Server-Log festgehalten.",
    });
  }
}
