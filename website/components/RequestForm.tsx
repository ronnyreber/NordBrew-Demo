"use client";

import { useMemo, useState } from "react";
import {
  catalog,
  formatCount,
  formatEuro,
  headcountLimits,
  needsMultipleMachines,
  parseHeadcount,
  recommendationFor,
} from "@/lib/recommendation";

const interests = [
  { value: "kauf", label: "Kauf" },
  { value: "miete", label: "Miete" },
  { value: "bohnen", label: "Bohnen" },
  { value: "wartung", label: "Regelmäßige Wartung" },
] as const;

type ApiResponse = {
  ok: boolean;
  zugestellt: boolean;
  hinweis?: string;
  fehler?: string;
};

export function RequestForm() {
  const [headcountInput, setHeadcountInput] = useState("");
  const [sending, setSending] = useState(false);
  const [response, setResponse] = useState<ApiResponse | null>(null);

  const headcount = useMemo(() => parseHeadcount(headcountInput), [headcountInput]);
  const recommendation = useMemo(() => recommendationFor(headcount), [headcount]);
  const mehrereGeraete = needsMultipleMachines(headcount);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    const request = {
      firma: String(data.get("firma") ?? "").trim(),
      strasse: String(data.get("strasse") ?? "").trim(),
      hausnummer: String(data.get("hausnummer") ?? "").trim(),
      plz: String(data.get("plz") ?? "").trim(),
      ort: String(data.get("ort") ?? "").trim(),
      anrede: String(data.get("anrede") ?? ""),
      vorname: String(data.get("vorname") ?? "").trim(),
      nachname: String(data.get("nachname") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      telefon: String(data.get("telefon") ?? "").trim(),
      mitarbeitende: headcount,
      webseite: String(data.get("webseite") ?? "").trim(),
      interesse: data.getAll("interesse").map(String),
      nachricht: String(data.get("nachricht") ?? "").trim(),
      einwilligung: data.get("einwilligung") === "on",
      empfehlung: recommendation?.productId ?? null,
    };

    if (request.mitarbeitende === null) {
      setResponse({
        ok: false,
        zugestellt: false,
        fehler: `Bitte geben Sie die Anzahl der Mitarbeitenden als ganze Zahl von ${headcountLimits.min} bis ${formatCount(headcountLimits.max)} an.`,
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
        setHeadcountInput("");
      }
    } catch {
      setResponse({
        ok: false,
        zugestellt: false,
        fehler: "Die Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es erneut.",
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
            Vier Angaben genügen. Wir melden uns innerhalb eines Werktags mit einem konkreten
            Angebot — unverbindlich und kostenfrei.
          </p>

          {response?.ok ? (
            <div className="meldung meldung--erfolg" role="status" style={{ marginTop: 28 }}>
              <strong>Vielen Dank, Ihre Anfrage ist eingegangen.</strong>
              <p style={{ marginTop: 6 }}>
                Wir melden uns innerhalb eines Werktags unter der angegebenen E-Mail-Adresse.
              </p>
              {!response.zugestellt && (
                <p className="meldung--technisch">
                  Technischer Hinweis für die Demo: {response.hinweis}
                </p>
              )}
            </div>
          ) : (
            <form className="formular" onSubmit={submit}>
              <div className="feld">
                <label htmlFor="firma">Name der Firma</label>
                <input id="firma" name="firma" type="text" placeholder="Muster Handels GmbH" required />
              </div>

              <fieldset className="feldgruppe">
                <legend>Adresse</legend>
                <div className="feldreihe feldreihe--strasse">
                  <div className="feld">
                    <label htmlFor="strasse">Straße</label>
                    <input id="strasse" name="strasse" type="text" placeholder="Torstraße" required />
                  </div>
                  <div className="feld">
                    <label htmlFor="hausnummer">Nr.</label>
                    <input id="hausnummer" name="hausnummer" type="text" placeholder="12a" required />
                  </div>
                </div>
                <div className="feldreihe feldreihe--ort">
                  <div className="feld">
                    <label htmlFor="plz">PLZ</label>
                    <input
                      id="plz"
                      name="plz"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]{5}"
                      placeholder="10119"
                      required
                    />
                  </div>
                  <div className="feld">
                    <label htmlFor="ort">Ort</label>
                    <input id="ort" name="ort" type="text" placeholder="Berlin" required />
                  </div>
                </div>
              </fieldset>

              <fieldset className="feldgruppe">
                <legend>Ansprechpartner</legend>
                <div className="feldreihe feldreihe--person">
                  <div className="feld">
                    <label htmlFor="anrede">Anrede</label>
                    <select id="anrede" name="anrede" defaultValue="Frau">
                      <option>Frau</option>
                      <option>Herr</option>
                      <option>keine Angabe</option>
                    </select>
                  </div>
                  <div className="feld">
                    <label htmlFor="vorname">Vorname</label>
                    <input id="vorname" name="vorname" type="text" placeholder="Lena" required />
                  </div>
                  <div className="feld">
                    <label htmlFor="nachname">Nachname</label>
                    <input id="nachname" name="nachname" type="text" placeholder="Hansen" required />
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
                    <label htmlFor="telefon">Telefon (optional)</label>
                    <input id="telefon" name="telefon" type="tel" placeholder="030 000000" />
                  </div>
                </div>
              </fieldset>

              <div className="feldreihe feldreihe--kontakt">
                <div className="feld">
                  <label htmlFor="mitarbeitende">Anzahl der Mitarbeiter im Unternehmen</label>
                  <input
                    id="mitarbeitende"
                    name="mitarbeitende"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    pattern="[0-9]+"
                    minLength={1}
                    maxLength={6}
                    placeholder="42"
                    aria-describedby="mitarbeitende-hinweis"
                    value={headcountInput}
                    // Nur Ziffern: alles andere wird bei der Eingabe verworfen, damit
                    // keine Angabe wie "ca. 40" entsteht, die später geparst werden muss.
                    onChange={(event) =>
                      setHeadcountInput(event.target.value.replace(/[^0-9]/g, "").slice(0, 6))
                    }
                    required
                  />
                  <p className="feld__hinweis" id="mitarbeitende-hinweis">
                    Nur ganze Zahlen, {headcountLimits.min} bis {formatCount(headcountLimits.max)}.
                  </p>
                </div>
                <div className="feld">
                  <label htmlFor="webseite">Website des Unternehmens (optional)</label>
                  <input
                    id="webseite"
                    name="webseite"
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
                      <input type="checkbox" name="interesse" value={entry.value} />
                      {entry.label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="feld">
                <label htmlFor="nachricht">Nachricht (optional)</label>
                <textarea
                  id="nachricht"
                  name="nachricht"
                  placeholder="Zwei Standorte, Interesse an einem Wartungsvertrag …"
                />
              </div>

              <label className="kaestchen einwilligung">
                <input type="checkbox" name="einwilligung" required />
                <span>
                  Ich habe die <a href="#datenschutz">Datenschutzhinweise</a> gelesen und bin mit der
                  Verarbeitung meiner Angaben zur Bearbeitung der Anfrage einverstanden.
                </span>
              </label>

              {response && !response.ok && (
                <p className="meldung meldung--fehler" role="alert">
                  {response.fehler}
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
              {mehrereGeraete && (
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
