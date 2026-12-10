import Link from "next/link";

/**
 * Shown when a detail page is called with an id that does not exist.
 * Inside the CRM group, so it keeps the header and the navigation.
 */
export default function NotFound() {
  return (
    <>
      <header className="seitenkopf">
        <h1>Nicht gefunden</h1>
        <p className="seitenkopf__beschreibung">
          Diesen Datensatz gibt es nicht. Vielleicht wurde er gelöscht, oder die Nummer in der
          Adresse stimmt nicht.
        </p>
      </header>

      <section className="tafel">
        <p className="tafel__leer">
          Zurück zu <Link href="/accounts">Accounts</Link>, <Link href="/pipeline">Pipeline</Link>,{" "}
          <Link href="/contracts">Verträgen</Link> oder <Link href="/products">Katalog</Link>.
        </p>
      </section>
    </>
  );
}
