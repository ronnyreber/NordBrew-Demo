import { ListTable, type Column, type Row } from "./ListTable";
import { entities, type EntityKey } from "@/lib/entities";
import { sortableKeys, type Direction } from "@/lib/crm";

type Props = {
  entityKey: EntityKey;
  title: string;
  description: string;
  columns: Column[];
  /** The rows, or null when the query failed. */
  rows: Row[] | null;
  /** Rows matching the search before the limit; null when the query failed. */
  total: number | null;
  search: string;
  sort: string;
  dir: Direction;
  page: number;
  size: number;
  pages: number;
  /** False while the entity has no detail page yet. */
  linkRows?: boolean;
};

/**
 * Shared frame of a list page: heading, then either the fault notice or the
 * table with its toolbar. An empty list keeps its header row and reads
 * "0 Eintraege"; only an unreachable database replaces the table, because
 * that is a fault and not a result.
 */
export function ListShell({
  entityKey,
  title,
  description,
  columns,
  rows,
  total,
  search,
  sort,
  dir,
  page,
  size,
  pages,
  linkRows = true,
}: Props) {
  return (
    <>
      <header className="seitenkopf">
        <h1>{title}</h1>
        <p className="seitenkopf__beschreibung">{description}</p>
      </header>

      <section className="tafel">
        {rows === null || total === null ? (
          <p className="tafel__leer">
            Die Datenbank ist nicht erreichbar. Starte den lokalen Stack mit{" "}
            <code>docker compose up -d postgres</code>.
          </p>
        ) : (
          <ListTable
            entityKey={entityKey}
            entity={entities[entityKey]}
            linkRows={linkRows}
            columns={columns}
            rows={rows}
            total={total}
            sortable={sortableKeys(entityKey)}
            search={search}
            sort={sort}
            dir={dir}
            page={page}
            size={size}
            pages={pages}
          />
        )}
      </section>
    </>
  );
}
