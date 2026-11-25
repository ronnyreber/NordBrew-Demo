import { catalog, formatEuro } from "@/lib/recommendation";

export function Machines() {
  const { serviceContract, rentalTermMonths } = catalog;

  return (
    <section className="sektion" id="vollautomaten">
      <div className="bahn">
        <h2 className="sektion__titel">Unsere Vollautomaten</h2>
        <p className="sektion__unterzeile">
          Drei Geräte für jede Bürogröße — zum Kauf oder zur Miete. Alle Preise netto.
        </p>

        <div className="karten">
          {catalog.machines.map((machine) => (
            <article className="geraet" key={machine.productId}>
              <span className="badge">
                {machine.peopleFrom} – {machine.peopleTo} Personen
              </span>
              <h3 className="geraet__name">{machine.name}</h3>
              <p className="geraet__text">{machine.summary}</p>
              <div className="preiszeile">
                <span>Kauf</span>
                <span>{formatEuro(machine.purchasePrice)}</span>
              </div>
              <div className="preiszeile">
                <span>Miete</span>
                <span>{formatEuro(machine.rentPerMonth)}/Monat</span>
              </div>
            </article>
          ))}
        </div>

        <p className="fussnote">
          Mindestlaufzeit bei Miete {rentalTermMonths} Monate · {serviceContract.name}{" "}
          {formatEuro(serviceContract.pricePerMachineAndMonth)}/Monat je Gerät (Laufzeit{" "}
          {serviceContract.termMonths} Monate)
        </p>
      </div>
    </section>
  );
}
