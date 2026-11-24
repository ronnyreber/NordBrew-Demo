import { euro, katalog } from "@/lib/empfehlung";

export function Geraete() {
  const { wartungsvertrag, mietlaufzeitMonate } = katalog;

  return (
    <section className="sektion" id="vollautomaten">
      <div className="bahn">
        <h2 className="sektion__titel">Unsere Vollautomaten</h2>
        <p className="sektion__unterzeile">
          Drei Geräte für jede Bürogröße — zum Kauf oder zur Miete. Alle Preise netto.
        </p>

        <div className="karten">
          {katalog.automaten.map((automat) => (
            <article className="geraet" key={automat.produktId}>
              <span className="badge">
                {automat.personenVon} – {automat.personenBis} Personen
              </span>
              <h3 className="geraet__name">{automat.name}</h3>
              <p className="geraet__text">{automat.kurzbeschreibung}</p>
              <div className="preiszeile">
                <span>Kauf</span>
                <span>{euro(automat.kaufpreis)}</span>
              </div>
              <div className="preiszeile">
                <span>Miete</span>
                <span>{euro(automat.mieteProMonat)}/Monat</span>
              </div>
            </article>
          ))}
        </div>

        <p className="fussnote">
          Mindestlaufzeit bei Miete {mietlaufzeitMonate} Monate · {wartungsvertrag.name}{" "}
          {euro(wartungsvertrag.preisProGeraetUndMonat)}/Monat je Gerät (Laufzeit{" "}
          {wartungsvertrag.laufzeitMonate} Monate)
        </p>
      </div>
    </section>
  );
}
