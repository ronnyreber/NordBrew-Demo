import { euro, katalog } from "@/lib/empfehlung";

export function Angebot() {
  const guenstigsterAutomat = Math.min(...katalog.automaten.map((a) => a.kaufpreis));
  const guenstigsteMiete = Math.min(...katalog.automaten.map((a) => a.mieteProMonat));
  const guenstigsteBohnen = Math.min(...katalog.bohnen.map((b) => b.preisProPackung));
  const bohnensorten = katalog.bohnen.map((b) => b.name.replace("NordBrew ", "")).join(", ");
  const zubehoer = katalog.zubehoer.map((z) => z.name).join(", ");

  const bausteine = [
    {
      icon: "▣",
      name: "Kauf",
      text: "Drei Geräteklassen für Teeküche, Empfang und Kantine. Inklusive Einweisung vor Ort.",
      preis: `ab ${euro(guenstigsterAutomat)} netto`,
    },
    {
      icon: "⟳",
      name: "Miete",
      text: `Laufzeit ${katalog.mietlaufzeitMonate} Monate, kein Investitionsbudget nötig. Wartung ist in der Miete enthalten.`,
      preis: `ab ${euro(guenstigsteMiete)}/Monat netto`,
    },
    {
      icon: "◎",
      name: "Bohnen",
      text: `${bohnensorten} — jeweils im 1-kg-Paket.`,
      preis: `ab ${euro(guenstigsteBohnen)}/kg netto`,
    },
    {
      icon: "⚙",
      name: "Zubehör & Service",
      text: `${zubehoer} — plus ${katalog.wartungsvertrag.name}.`,
      preis: `Wartung ${euro(katalog.wartungsvertrag.preisProGeraetUndMonat)}/Monat netto`,
    },
  ];

  return (
    <section className="sektion sektion--sand" id="angebot">
      <div className="bahn">
        <h2 className="sektion__titel">Unser Angebot</h2>
        <p className="sektion__unterzeile">Vier Bausteine — einzeln oder als Komplettpaket.</p>

        <div className="bausteine">
          {bausteine.map((baustein) => (
            <article className="baustein" key={baustein.name}>
              <span className="baustein__icon" aria-hidden="true">
                {baustein.icon}
              </span>
              <h3 className="baustein__name">{baustein.name}</h3>
              <p className="baustein__text">{baustein.text}</p>
              <p className="baustein__preis">{baustein.preis}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
