"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  catalog,
  formatCount,
  formatEuro,
  headcountLimits,
  needsMultipleMachines,
  parseHeadcount,
  recommendationFor,
} from "@/lib/recommendation";

// The values follow lead-intake.v3; the labels are what the form shows
// and move into the language switch with the website's i18n layer.
const interests = [
  { value: "purchase", label: "Kauf" },
  { value: "rental", label: "Miete" },
  { value: "beans", label: "Bohnen" },
  { value: "service", label: "Regelmäßige Wartung" },
] as const;

type ApiResponse = {
  ok: boolean;
  delivered: boolean;
  hint?: string;
  error?: string;
};

export function RequestForm() {
  const [headcountInput, setHeadcountInput] = useState("");
  const [sending, setSending] = useState(false);
  const [response, setResponse] = useState<ApiResponse | null>(null);

  const confirmation = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!response?.ok) return;
    confirmation.current?.focus({ preventScroll: true });
    confirmation.current?.scrollIntoView({ block: "center" });
  }, [response]);

  const headcount = useMemo(() => parseHeadcount(headcountInput), [headcountInput]);
  const recommendation = useMemo(() => recommendationFor(headcount), [headcount]);
  const multipleMachines = needsMultipleMachines(headcount);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    const request = {
      company: String(data.get("company") ?? "").trim(),
      street: String(data.get("street") ?? "").trim(),
      houseNumber: String(data.get("houseNumber") ?? "").trim(),
      postalCode: String(data.get("postalCode") ?? "").trim(),
      city: String(data.get("city") ?? "").trim(),
      salutation: String(data.get("salutation") ?? ""),
      firstName: String(data.get("firstName") ?? "").trim(),
      lastName: String(data.get("lastName") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      phone: String(data.get("phone") ?? "").trim(),
      employees: headcount,
      website: String(data.get("website") ?? "").trim(),
      interests: data.getAll("interests").map(String),
      message: String(data.get("message") ?? "").trim(),
      consent: data.get("consent") === "on",
      recommendation: recommendation?.productId ?? null,
    };

    if (request.employees === null) {
      setResponse({
        ok: false,
        delivered: false,
        error: `Bitte geben Sie die Anzahl der Mitarbeitenden als ganze Zahl von ${headcountLimits.min} bis ${formatCount(headcountLimits.max)} an.`,
      });
      return;
    }

    setSending(true);
    setResponse(null);
    try {
      const result = await fetch("/api/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(request),
      });
      const body = (await result.json()) as ApiResponse;
      setResponse(body);
      if (body.ok) {
        form.reset();
        setHeadcountInput(String(request.employees));
      }
    } catch {
      setResponse({
        ok: false,
        delivered: false,
        error: "Die Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es erneut.",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="sektion sektion--dunkel" id="anfrage">
      <div className="bahn anfrage__raster">
        <div>
          <p className="anfrage__auge">Anfrage</p>
          <h2 className="anfrage__titel">Welcher Automat passt zu Ihnen?</h2>
          <p className="anfrage__text">
            Wir melden uns innerhalb eines Werktags mit einem konkreten
            Angebot — unverbindlich und kostenfrei.
          </p>

          {response?.ok ? (
            <div ref={confirmation} tabIndex={-1} className="meldung meldung--erfolg" role="status" style={{ marginTop: 28 }}>
              <strong>Vielen Dank, Ihre Anfrage ist eingegangen.</strong>
              <p style={{ marginTop: 6 }}>
                Wir melden uns innerhalb eines Werktags unter der angegebenen E-Mail-Adresse.
              </p>
              {!response.delivered && (
                <p className="meldung--technisch">
                  Technischer Hinweis für die Demo: {response.hint}
                </p>
              )}
            </div>
          ) : (
            <form className="formular" onSubmit={submit}>
              <div className="feld">
                <label htmlFor="company">Name der Firma</label>
                <input id="company" name="company" type="text" placeholder="Muster Handels GmbH" required />
              </div>

              <fieldset className="feldgruppe">
                <legend>Adresse</legend>
                <div className="feldreihe feldreihe--strasse">
                  <div className="feld">
                    <label htmlFor="street">Straße</label>
                    <input id="street" name="street" type="text" placeholder="Torstraße" required />
                  </div>
                  <div className="feld">
                    <label htmlFor="houseNumber">Nr.</label>
                    <input id="houseNumber" name="houseNumber" type="text" placeholder="12a" required />
                  </div>
                </div>
                <div className="feldreihe feldreihe--ort">
                  <div className="feld">
                    <label htmlFor="postalCode">PLZ</label>
                    <input
                      id="postalCode"
                      name="postalCode"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]{5}"
                      placeholder="10119"
                      required
                    />
                  </div>
                  <div className="feld">
                    <label htmlFor="city">Ort</label>
                    <input id="city" name="city" type="text" placeholder="Berlin" required />
                  </div>
                </div>
              </fieldset>

              <fieldset className="feldgruppe">
                <legend>Ansprechpartner</legend>
                <div className="feldreihe feldreihe--person">
                  <div className="feld">
                    <label htmlFor="salutation">Anrede</label>
                    <select id="salutation" name="salutation" defaultValue="Frau">
                      <option>Frau</option>
                      <option>Herr</option>
                      <option>keine Angabe</option>
                    </select>
                  </div>
                  <div className="feld">
                    <label htmlFor="firstName">Vorname</label>
                    <input id="firstName" name="firstName" type="text" placeholder="Lena" required />
                  </div>
                  <div className="feld">
                    <label htmlFor="lastName">Nachname</label>
                    <input id="lastName" name="lastName" type="text" placeholder="Hansen" required />
                  </div>
                </div>
                <div className="feldreihe feldreihe--kontakt">
                  <div className="feld">
                    <label htmlFor="email">E-Mail</label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      placeholder="kontakt@firma.example"
                      required
                    />
                  </div>
                  <div className="feld">
                    <label htmlFor="phone">Telefon (optional)</label>
                    <input id="phone" name="phone" type="tel" placeholder="030 000000" />
                  </div>
                </div>
              </fieldset>

              <div className="feldreihe feldreihe--kontakt">
                <div className="feld">
                  <label htmlFor="employees">Anzahl der Mitarbeiter im Unternehmen</label>
                  <input
                    id="employees"
                    name="employees"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    pattern="[0-9]+"
                    minLength={1}
                    maxLength={6}
                    placeholder="42"
                    aria-describedby="employees-hint"
                    value={headcountInput}
                    // Nur Ziffern: alles andere wird bei der Eingabe verworfen, damit
                    // keine Angabe wie "ca. 40" entsteht, die später geparst werden muss.
                    onChange={(event) =>
                      setHeadcountInput(event.target.value.replace(/[^0-9]/g, "").slice(0, 6))
                    }
                    required
                  />
                  <p className="feld__hinweis" id="employees-hint">
                    Nur ganze Zahlen, {headcountLimits.min} bis {formatCount(headcountLimits.max)}.
                  </p>
                </div>
                <div className="feld">
                  <label htmlFor="website">Website des Unternehmens (optional)</label>
                  <input
                    id="website"
                    name="website"
                    type="text"
                    inputMode="url"
                    autoComplete="url"
                    maxLength={200}
                    placeholder="www.firma.example"
                  />
                </div>
              </div>

              <fieldset className="feldgruppe">
                <legend>Interesse an</legend>
                <div className="auswahl">
                  {interests.map((entry) => (
                    <label className="kaestchen" key={entry.value}>
                      <input type="checkbox" name="interests" value={entry.value} />
                      {entry.label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="feld">
                <label htmlFor="message">Nachricht (optional)</label>
                <textarea
                  id="message"
                  name="message"
                  placeholder="Zwei Standorte, Interesse an einem Wartungsvertrag …"
                />
              </div>

              <label className="kaestchen einwilligung">
                <input type="checkbox" name="consent" required />
                <span>
                  Ich habe die <a href="#datenschutz">Datenschutzhinweise</a> gelesen und bin mit der
                  Verarbeitung meiner Angaben zur Bearbeitung der Anfrage einverstanden.
                </span>
              </label>

              {response && !response.ok && (
                <p className="meldung meldung--fehler" role="alert">
                  {response.error}
                </p>
              )}

              <div className="absenden">
                <button className="knopf" type="submit" disabled={sending}>
                  {sending ? "Wird gesendet …" : "Angebot anfragen"}
                </button>
                <span className="absenden__hinweis">Antwort innerhalb eines Werktags</span>
              </div>
            </form>
          )}
        </div>

        <aside className="empfehlung" aria-live="polite">
          <p className="empfehlung__auge">Unsere Empfehlung</p>
          {recommendation ? (
            <>
              <span className="empfehlung__badge">
                {formatCount(headcount ?? 0)} Mitarbeitende
              </span>
              <h3 className="empfehlung__name">{recommendation.name}</h3>
              <p className="empfehlung__text">{recommendation.summary}</p>
              <div className="preiszeile">
                <span>Kaufpreis</span>
                <span>{formatEuro(recommendation.purchasePrice)}</span>
              </div>
              <div className="preiszeile">
                <span>Miete</span>
                <span>{formatEuro(recommendation.rentPerMonth)}/Monat</span>
              </div>
              <div className="preiszeile">
                <span>Mindestlaufzeit</span>
                <span>{catalog.rentalTermMonths} Monate</span>
              </div>
              {multipleMachines && (
                <p className="empfehlung__text" style={{ marginTop: 12 }}>
                  Bei dieser Größe sind in der Regel mehrere Geräte oder mehrere Standorte im
                  Spiel. Wie viele es werden, klären wir im Gespräch.
                </p>
              )}
              <p className="empfehlung__fussnote">
                Alle Preisangaben sind ohne Ausweisung der Mehrwertsteuer. Optional können Sie beim
                Kauf einen {catalog.serviceContract.name} von{" "}
                {formatEuro(catalog.serviceContract.pricePerMachineAndMonth)}/Monat je Gerät buchen.
                Die endgültige Empfehlung stimmen wir im Gespräch ab.
              </p>
            </>
          ) : (
            <p className="empfehlung__text" style={{ marginTop: 14 }}>
              Tragen Sie die Anzahl Ihrer Mitarbeitenden ein — wir zeigen Ihnen sofort das passende
              Gerät mit Kauf- und Mietpreis.
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}
