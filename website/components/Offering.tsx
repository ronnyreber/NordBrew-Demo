import { catalog, formatEuro } from "@/lib/recommendation";

export function Offering() {
  const cheapestMachine = Math.min(...catalog.machines.map((machine) => machine.purchasePrice));
  const cheapestRent = Math.min(...catalog.machines.map((machine) => machine.rentPerMonth));
  const cheapestBeans = Math.min(...catalog.beans.map((bean) => bean.pricePerPack));
  const beanNames = catalog.beans.map((bean) => bean.name.replace("NordBrew ", "")).join(", ");
  const accessoryNames = catalog.accessories.map((item) => item.name).join(", ");

  const blocks = [
    {
      icon: "▣",
      name: "Kauf",
      text: "Drei Geräteklassen für Teeküche, Empfang und Kantine. Inklusive Einweisung vor Ort.",
      price: `ab ${formatEuro(cheapestMachine)} netto`,
    },
    {
      icon: "⟳",
      name: "Miete",
      text: `Laufzeit ${catalog.rentalTermMonths} Monate, kein Investitionsbudget nötig. Wartung ist in der Miete enthalten.`,
      price: `ab ${formatEuro(cheapestRent)}/Monat netto`,
    },
    {
      icon: "◎",
      name: "Bohnen",
      text: `${beanNames} — jeweils im 1-kg-Paket.`,
      price: `ab ${formatEuro(cheapestBeans)}/kg netto`,
    },
    {
      icon: "⚙",
      name: "Zubehör & Service",
      text: `${accessoryNames} — plus ${catalog.serviceContract.name}.`,
      price: `Wartung ${formatEuro(catalog.serviceContract.pricePerMachineAndMonth)}/Monat netto`,
    },
  ];

  return (
    <section className="sektion sektion--sand" id="angebot">
      <div className="bahn">
        <h2 className="sektion__titel">Unser Angebot</h2>
        <p className="sektion__unterzeile">Vier Bausteine — einzeln oder als Komplettpaket.</p>

        <div className="bausteine">
          {blocks.map((block) => (
            <article className="baustein" key={block.name}>
              <span className="baustein__icon" aria-hidden="true">
                {block.icon}
              </span>
              <h3 className="baustein__name">{block.name}</h3>
              <p className="baustein__text">{block.text}</p>
              <p className="baustein__preis">{block.price}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
