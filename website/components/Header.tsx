export function Header() {
  return (
    <header className="kopf">
      <div className="bahn kopf__bahn">
        <a className="marke" href="#start">
          <span className="marke__zeichen" aria-hidden="true">
            ◕
          </span>
          NordBrew
        </a>
        <nav className="navigation" aria-label="Hauptnavigation">
          <a href="#vollautomaten">Vollautomaten</a>
          <a href="#angebot">Miete</a>
          <a href="#angebot">Bohnen</a>
          <a href="#angebot">Zubehör</a>
          <a href="#angebot">Service</a>
          <a href="/chat">Wissenschat</a>
        </nav>
        <div className="kopf__knoepfe">
          <a className="knopf knopf--klein" href="#anfrage">
            Anfrage stellen
          </a>
          <a className="knopf knopf--klein knopf--intern" href="/api/session/start">
            Anmelden
          </a>
        </div>
      </div>
    </header>
  );
}
