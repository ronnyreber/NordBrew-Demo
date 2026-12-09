import { ListTable, type Column, type Row } from "./ListTable";
import { entities, type EntityKey } from "@/lib/entities";

type Props = {
  entityKey: EntityKey;
  title: string;
  description: string;
  columns: Column[];
  /** The rows, or null when the query failed. */
  rows: Row[] | null;
};

/**
 * Shared frame of a list page: heading, then either the fault notice or the
 * table with its toolbar. An empty list keeps its header row and reads
 * "0 Eintraege"; only an unreachable database replaces the table, because
 * that is a fault and not a result.
 */
export function ListShell({ entityKey, title, description, columns, rows }: Props) {
  return (
    <>
      <header className="seitenkopf">
        <h1>{title}</h1>
        <p className="seitenkopf__beschreibung">{description}</p>
      </header>

      <section className="tafel">
        {rows === null ? (
          <p className="tafel__leer">
            Die Datenbank ist nicht erreichbar. Starte den lokalen Stack mit{" "}
            <code>docker compose up -d postgres</code>.
          </p>
        ) : (
          <ListTable
            entityKey={entityKey}
            entity={entities[entityKey]}
            columns={columns}
            rows={rows}
          />
        )}
      </section>
    </>
  );
}
