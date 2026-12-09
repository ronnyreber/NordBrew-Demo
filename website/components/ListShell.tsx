type Props = {
  title: string;
  description: string;
  /** Number of rows shown, or null when the query failed. */
  shown: number | null;
  children: React.ReactNode;
};

/**
 * Shared frame of a list page: heading, row count and the table. An empty list
 * keeps its header row and reads "0 Eintraege"; only an unreachable database
 * replaces the table, because that is a fault and not a result.
 */
export function ListShell({ title, description, shown, children }: Props) {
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
