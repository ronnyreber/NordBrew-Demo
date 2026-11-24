"use client";

import { useMemo, useState } from "react";
import {
  euro,
  empfehlungFuer,
  katalog,
  mitarbeiterStufen,
  type MitarbeiterStufe,
} from "@/lib/empfehlung";

const interessen = [
  { wert: "kauf", label: "Kauf" },
  { wert: "miete", label: "Miete" },
  { wert: "bohnen", label: "Bohnen" },
  { wert: "wartung", label: "Regelmäßige Wartung" },
] as const;

type Antwort = {
  ok: boolean;
  zugestellt: boolean;
  hinweis?: string;
  fehler?: string;
};

export function AnfrageFormular() {
  const [stufe, setStufe] = useState<MitarbeiterStufe | "">("");
  const [laeuft, setLaeuft] = useState(false);
  const [antwort, setAntwort] = useState<Antwort | null>(null);

  const empfehlung = useMemo(() => empfehlungFuer(stufe), [stufe]);

  async function absenden(ereignis: React.FormEvent<HTMLFormElement>) {
    ereignis.preventDefault();
    const formular = ereignis.currentTarget;
    const daten = new FormData(formular);

    const anfrage = {
      firma: String(daten.get("firma") ?? "").trim(),
      strasse: String(daten.get("strasse") ?? "").trim(),
      hausnummer: String(daten.get("hausnummer") ?? "").trim(),
      plz: String(daten.get("plz") ?? "").trim(),
      ort: String(daten.get("ort") ?? "").trim(),
      anrede: String(daten.get("anrede") ?? ""),
      vorname: String(daten.get("vorname") ?? "").trim(),
      nachname: String(daten.get("nachname") ?? "").trim(),
      email: String(daten.get("email") ?? "").trim(),
      telefon: String(daten.get("telefon") ?? "").trim(),
      mitarbeitende: String(daten.get("mitarbeitende") ?? ""),
      interesse: daten.getAll("interesse").map(String),
      nachricht: String(daten.get("nachricht") ?? "").trim(),
      einwilligung: daten.get("einwilligung") === "on",
      empfehlung: empfehlung?.produktId ?? null,
    };

    setLaeuft(true);
    setAntwort(null);
    try {
      const ergebnis = await fetch("/api/anfrage", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(anfrage),
      });
      const inhalt = (await ergebnis.json()) as Antwort;
      setAntwort(inhalt);
      if (inhalt.ok) {
        formular.reset();
        setStufe("");
      }
    } catch {
      setAntwort({
        ok: false,
        zugestellt: false,
        fehler: "Die Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es erneut.",
      });
    } finally {
      setLaeuft(false);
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

          {antwort?.ok ? (
            <div className="meldung meldung--erfolg" role="status" style={{ marginTop: 28 }}>
              <strong>Vielen Dank, Ihre Anfrage ist eingegangen.</strong>
              <p style={{ marginTop: 6 }}>
                Wir melden uns innerhalb eines Werktags unter der angegebenen E-Mail-Adresse.
              </p>
              {!antwort.zugestellt && (
                <p className="meldung--technisch">
                  Technischer Hinweis für die Demo: {antwort.hinweis}
                </p>
              )}
            </div>
          ) : (
            <form className="formular" onSubmit={absenden} noValidate={false}>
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

              <div className="feld">
                <label htmlFor="mitarbeitende">Anzahl der Mitarbeiter im Unternehmen</label>
                <select
                  id="mitarbeitende"
                  name="mitarbeitende"
                  value={stufe}
                  onChange={(e) => setStufe(e.target.value as MitarbeiterStufe | "")}
                  required
                >
                  <option value="">Bitte wählen</option>
                  {mitarbeiterStufen.map((s) => (
                    <option key={s.wert} value={s.wert}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <fieldset className="feldgruppe">
                <legend>Interesse an</legend>
                <div className="auswahl">
                  {interessen.map((eintrag) => (
                    <label className="kaestchen" key={eintrag.wert}>
                      <input type="checkbox" name="interesse" value={eintrag.wert} />
                      {eintrag.label}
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

              {antwort && !antwort.ok && (
                <p className="meldung meldung--fehler" role="alert">
                  {antwort.fehler}
                </p>
              )}

              <div className="absenden">
                <button className="knopf" type="submit" disabled={laeuft}>
                  {laeuft ? "Wird gesendet …" : "Angebot anfragen"}
                </button>
                <span className="absenden__hinweis">Antwort innerhalb eines Werktags</span>
              </div>
            </form>
          )}
        </div>

        <aside className="empfehlung" aria-live="polite">
          <p className="empfehlung__auge">Unsere Empfehlung</p>
          {empfehlung ? (
            <>
              <span className="empfehlung__badge">
                {mitarbeiterStufen.find((s) => s.wert === stufe)?.label}
              </span>
              <h3 className="empfehlung__name">{empfehlung.name}</h3>
              <p className="empfehlung__text">{empfehlung.kurzbeschreibung}</p>
              <div className="preiszeile">
                <span>Kaufpreis</span>
                <span>{euro(empfehlung.kaufpreis)}</span>
              </div>
              <div className="preiszeile">
                <span>Miete</span>
                <span>{euro(empfehlung.mieteProMonat)}/Monat</span>
              </div>
              <div className="preiszeile">
                <span>Mindestlaufzeit</span>
                <span>{katalog.mietlaufzeitMonate} Monate</span>
              </div>
              <p className="empfehlung__fussnote">
                Alle Preisangaben sind ohne Ausweisung der Mehrwertsteuer. Optional können Sie beim
                Kauf einen {katalog.wartungsvertrag.name} von{" "}
                {euro(katalog.wartungsvertrag.preisProGeraetUndMonat)}/Monat je Gerät buchen. Die
                endgültige Empfehlung stimmen wir im Gespräch ab.
              </p>
            </>
          ) : (
            <p className="empfehlung__text" style={{ marginTop: 14 }}>
              Wählen Sie die Anzahl Ihrer Mitarbeitenden aus — wir zeigen Ihnen sofort das passende
              Gerät mit Kauf- und Mietpreis.
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}
