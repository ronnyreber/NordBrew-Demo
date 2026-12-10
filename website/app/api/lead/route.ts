import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Field names follow the published contract lead-intake.v3. Since v3 the whole
 * backend speaks English; the messages below stay German because the form shows
 * them, and they move into the language switch with the website's i18n layer.
 * See docs/constitutions.md section 8.1.
 */
type LeadRequest = {
  company: string;
  street: string;
  houseNumber: string;
  postalCode: string;
  city: string;
  salutation: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  website: string;
  employees: number;
  interests: string[];
  message: string;
  consent: boolean;
  recommendation: string | null;
};

const requiredTextFields: (keyof LeadRequest)[] = [
  "company",
  "street",
  "houseNumber",
  "postalCode",
  "city",
  "firstName",
  "lastName",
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
  if (!/^[0-9]{5}$/.test(String(data.postalCode))) {
    return "Bitte geben Sie eine fünfstellige Postleitzahl an.";
  }
  if (
    typeof data.employees !== "number" ||
    !Number.isInteger(data.employees) ||
    data.employees < headcountLimits.min ||
    data.employees > headcountLimits.max
  ) {
    return `Bitte geben Sie die Anzahl der Mitarbeitenden als ganze Zahl von ${headcountLimits.min} bis ${headcountLimits.max} an.`;
  }
  const website = String(data.website ?? "").trim();
  if (website !== "" && !websitePattern.test(website)) {
    return "Bitte geben Sie die Website in der Form www.firma.de an.";
  }
  if (data.consent !== true) {
    return "Ohne Einwilligung in die Datenverarbeitung können wir die Anfrage nicht bearbeiten.";
  }
  if (String(data.message ?? "").length > 2000) {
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
      { ok: false, delivered: false, error: "Ungültige Anfrage." },
      { status: 400 },
    );
  }

  const error = validate(data);
  if (error) {
    return NextResponse.json({ ok: false, delivered: false, error }, { status: 422 });
  }

  const target = process.env.NORDBREW_LEAD_WEBHOOK_URL;
  const token = process.env.NORDBREW_LEAD_WEBHOOK_TOKEN;

  const payload = {
    version: "3",
    source: "website-form",
    receivedAt: new Date().toISOString(),
    request: data,
  };

  if (!target) {
    console.warn(
      "[lead] NORDBREW_LEAD_WEBHOOK_URL is not set. Request accepted, but not delivered.",
      payload,
    );
    return NextResponse.json({
      ok: true,
      delivered: false,
      hint:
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
      // The workflow now answers after the local provider has written, which
      // takes well under a second. The old limit covered the Google Sheets
      // path; it stays generous so a cold container cannot cut a lead off.
      signal: AbortSignal.timeout(25000),
    });

    if (!response.ok) {
      console.error("[lead] Webhook answered with", response.status, payload);
      return NextResponse.json({
        ok: true,
        delivered: false,
        hint: `Der Lead-Webhook antwortete mit Status ${response.status}. Die Anfrage wurde im Server-Log festgehalten.`,
      });
    }

    return NextResponse.json({ ok: true, delivered: true });
  } catch (cause) {
    console.error("[lead] Webhook not reachable", cause, payload);
    return NextResponse.json({
      ok: true,
      delivered: false,
      hint:
        "Der Lead-Webhook war nicht erreichbar. Die Anfrage wurde im Server-Log festgehalten.",
    });
  }
}
