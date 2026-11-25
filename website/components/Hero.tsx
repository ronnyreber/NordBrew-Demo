export function Hero() {
  return (
    <section className="hero" id="start">
      <div className="bahn hero__raster">
        <div>
          <p className="hero__auge">Kaffeevollautomaten für Unternehmen</p>
          <h1 className="hero__titel">
            Guter Kaffee
            <br />
            für Ihr Büro
            <br />
            in Berlin.
          </h1>
          <p className="hero__text">
            Kauf oder Miete, frisch geröstete Bohnen und Service vom gleichen Team. Sagen Sie uns,
            wie groß Ihr Unternehmen ist — wir ermitteln den passenden Automaten.
          </p>
          <a className="knopf hero__knopf" href="#anfrage">
            Passendes Produkt ermitteln
          </a>
        </div>
        <div className="hero__kachel">
          <MachineIllustration />
          <p className="hero__bildunterschrift">Beispielbild — hier folgt das Produktfoto</p>
        </div>
      </div>
    </section>
  );
}

function MachineIllustration() {
  return (
    <svg
      viewBox="0 0 200 240"
      width="100%"
      height="240"
      role="img"
      aria-label="Illustration eines Kaffeevollautomaten"
    >
      <ellipse cx="100" cy="226" rx="62" ry="8" fill="#d9d2c4" />
      <rect x="40" y="14" width="120" height="206" rx="14" fill="#233a30" />
      <rect x="66" y="26" width="68" height="12" rx="6" fill="#1a2d25" />
      <circle cx="78" cy="32" r="3" fill="#3c5a4a" />
      <circle cx="90" cy="32" r="3" fill="#3c5a4a" />
      <circle cx="102" cy="32" r="3" fill="#3c5a4a" />
      <rect x="60" y="54" width="80" height="34" rx="8" fill="#1a2d25" />
      <rect x="68" y="64" width="40" height="7" rx="3.5" fill="#a4522a" />
      <circle cx="128" cy="68" r="6" fill="#f7f5f0" />
      <rect x="60" y="104" width="80" height="78" rx="8" fill="#1a2d25" />
      <path
        d="M86 118c0 6 4 7 4 12M100 114c0 6 4 7 4 12M114 118c0 6 4 7 4 12"
        stroke="#f7f5f0"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M84 140h28a4 4 0 0 1-4 14H88a4 4 0 0 1-4-14Z" fill="#f7f5f0" />
      <path d="M112 143h7a5 5 0 0 1 0 10h-5" stroke="#f7f5f0" strokeWidth="2.5" fill="none" />
      <rect x="80" y="160" width="40" height="4" rx="2" fill="#3c5a4a" />
      <rect x="60" y="196" width="80" height="8" rx="4" fill="#1a2d25" />
    </svg>
  );
}
