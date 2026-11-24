export function Fusszeile() {
  return (
    <footer className="fuss" id="datenschutz">
      <div className="bahn">
        <div className="fuss__raster">
          <div>
            <p className="fuss__titel">NordBrew Coffee GmbH</p>
            <p>Chausseestraße 112</p>
            <p>10115 Berlin-Mitte</p>
            <p>030 5550 1180 · anfrage@nordbrew-coffee.de</p>
          </div>
          <div>
            <p className="fuss__titel">Öffnungszeiten Showroom</p>
            <p>Mo – Fr 9 – 17 Uhr</p>
            <p>Termine nach Absprache</p>
          </div>
          <div>
            <p className="fuss__titel">Rechtliches</p>
            <ul>
              <li>Impressum</li>
              <li>Datenschutz</li>
              <li>AGB</li>
            </ul>
          </div>
        </div>
        <p className="fuss__demo">
          Demo-Projekt: NordBrew Coffee GmbH ist ein fiktives Unternehmen. Alle Firmen-, Kunden- und
          Preisangaben sind synthetisch. Rechtstexte sind Platzhalter ohne Inhalt.
        </p>
      </div>
    </footer>
  );
}
