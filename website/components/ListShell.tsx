type Props = {
  title: string;
  description: string;
  /** Number of rows shown, or null when the query failed. */
  shown: number | null;
  /** Name of the table behind this list, shown in the empty state. */
  source: string;
  children: React.ReactNode;
};

/**
 * Shared frame of a list page: heading, row count and the two states a list
 * can be in besides holding rows — the query failed, or there is no data yet.
 */
export function ListShell({ title, description, shown, source, children }: Props) {
  return (
    <>
      <header className="seitenkopf">
        <h1>{title}</h1>
        <p className="seitenkopf__beschreibung">{description}</p>
      </header>

      <section className="tafel">
        {shown === null ? (
          <p className="tafel__leer">
            Die Datenbank ist nicht erreichbar. Starte den lokalen Stack mit{" "}
            <code>docker compose up -d postgres</code>.
          </p>
        ) : shown === 0 ? (
          <p className="tafel__leer">
            Noch keine Daten. Die Tabelle <code>{source}</code> ist leer, bis der Import der
            Bestandsdaten gelaufen ist.
          </p>
        ) : (
          <>
            <p className="tafel__zahl">
              {shown} {shown === 1 ? "Eintrag" : "Einträge"}
            </p>
            <div className="tafel__rollbereich">{children}</div>
          </>
        )}
      </section>
    </>
  );
}
