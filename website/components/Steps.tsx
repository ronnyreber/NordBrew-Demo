const steps = [
  {
    name: "Anfrage",
    text: "Sie schicken uns Firma, Adresse, Ansprechpartner und Mitarbeiterzahl.",
  },
  {
    name: "Angebot",
    text: "Wir melden uns mit Gerät, Bohnen und Preis — zum Kauf und zur Miete.",
  },
  {
    name: "Aufstellung",
    text: "Lieferung, Anschluss und Einweisung im Haus. Service bleibt bei uns.",
  },
];

export function Steps() {
  return (
    <section className="sektion">
      <div className="bahn">
        <h2 className="sektion__titel">So geht es weiter</h2>
        <div className="schritte">
          {steps.map((step, index) => (
            <article key={step.name}>
              <span className="schritt__zahl">{index + 1}</span>
              <h3 className="schritt__name">{step.name}</h3>
              <p className="schritt__text">{step.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
