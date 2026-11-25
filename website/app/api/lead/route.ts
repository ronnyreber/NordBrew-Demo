import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Field names follow the published contract lead-intake.v1 and the column names of
 * the customer database, which are German. See docs/constitutions.md section 8.1.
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
  mitarbeitende: string;
  interesse: string[];
  nachricht: string;
  einwilligung: boolean;
  empfehlung: string | null;
};

const requiredFields: (keyof LeadRequest)[] = [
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

/** Server-side check. The browser validation is convenience; this one is binding. */
function validate(data: Partial<LeadRequest>): string | null {
  for (const field of requiredFields) {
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
    version: "1",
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
