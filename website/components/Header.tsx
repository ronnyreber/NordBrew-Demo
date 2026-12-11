"use client";

import { useState } from "react";

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="kopf">
      <div className="bahn kopf__bahn">
        <a className="marke" href="#start">
          <span className="marke__zeichen" aria-hidden="true">
            ◕
          </span>
          NordBrew
        </a>
        <nav id="nordbrew-hauptnavigation" className={`navigation${menuOpen ? " navigation--offen" : ""}`} aria-label="Hauptnavigation">
          <a href="#vollautomaten">Vollautomaten</a>
          <a href="#angebot">Miete</a>
          <a href="#angebot">Bohnen</a>
          <a href="#angebot">Zubehör</a>
          <a href="#angebot">Service</a>
          <a href="/chat">Wissenschat</a>
          <div className="navigation__mobile-aktionen">
            <a className="knopf knopf--klein" href="#anfrage" onClick={() => setMenuOpen(false)}>Anfrage stellen</a>
            <a className="knopf knopf--klein knopf--intern" href="/api/session/start">Anmelden</a>
          </div>
        </nav>
        <div className="kopf__knoepfe">
          <a className="knopf knopf--klein" href="#anfrage">
            Anfrage stellen
          </a>
          <a className="knopf knopf--klein knopf--intern" href="/api/session/start">
            Anmelden
          </a>
          <button
            type="button"
            className="kopf__menue"
            aria-expanded={menuOpen}
            aria-controls="nordbrew-hauptnavigation"
            aria-label={menuOpen ? "Navigation schließen" : "Navigation öffnen"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span aria-hidden="true">☰</span>
          </button>
        </div>
      </div>
    </header>
  );
}
