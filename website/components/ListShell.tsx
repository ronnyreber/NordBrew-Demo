import { ListTable, type Column, type Row } from "./ListTable";
import { entities, type EntityKey } from "@/lib/entities";
import { sortableKeys, type Direction, type OwnerOption, type ResponseFilter, type ResponseOption, type StatusFilter, type StatusOption } from "@/lib/crm";
import type { Locale } from "@/lib/i18n";
import { translate } from "@/lib/i18n";
import { currentAccount } from "@/lib/session";
import { genericWritePermissions } from "@/lib/access";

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
  /** Adds domain-specific inline actions to each row. */
  rowActions?: "approvals";
  /** Selectable owners for the "Zuständig" filter; empty hides the filter. */
  owners?: OwnerOption[];
  /** The currently active owner filter (CRM owner_key), or "" for all. */
  owner?: string;
  /** Optional domain filter for open responses/follow-up work. */
  responseFilter?: ResponseFilter;
  responseOptions?: ResponseOption[];
  statusFilter?: StatusFilter;
  statusOptions?: StatusOption[];
  locale: Locale;
};

/**
 * Shared frame of a list page: heading, then either the fault notice or the
 * table with its toolbar. An empty list keeps its header row and reads
 * "0 Eintraege"; only an unreachable database replaces the table, because
 * that is a fault and not a result.
 */
export async function ListShell({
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
  rowActions,
  owners = [],
  owner = "",
  responseFilter = "",
  responseOptions = [],
  statusFilter = "",
  statusOptions = [],
  locale,
}: Props) {
  const account = await currentAccount().catch(() => null);
  const permissions = genericWritePermissions(entityKey, account);

  return (
    <>
      <header className="seitenkopf">
        <h1>{title}</h1>
        <p className="seitenkopf__beschreibung">{description}</p>
      </header>

      <section className="tafel">
        {rows === null || total === null ? (
          <p className="tafel__leer">
            {translate(locale, "list.databaseError")} {" "}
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
            owners={owners}
            owner={owner}
            responseFilter={responseFilter}
            responseOptions={responseOptions}
            statusFilter={statusFilter}
            statusOptions={statusOptions}
            locale={locale}
            permissions={permissions}
            rowActions={rowActions}
            roleKey={account?.role_key}
          />
        )}
      </section>
    </>
  );
}
