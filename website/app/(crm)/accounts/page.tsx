import { ListShell } from "@/components/ListShell";
import type { Column } from "@/components/ListTable";
import { listAccounts, type Direction, type AccountRow } from "@/lib/crm";

export const dynamic = "force-dynamic";

const columns: Column[] = [
  { key: "account_id", label: "Standort", kind: "id" },
  { key: "customer_id", label: "Kundennummer", kind: "id" },
  { key: "company", label: "Firma" },
  { key: "city", label: "Ort" },
  { key: "employees", label: "Mitarbeitende", kind: "number" },
  { key: "status", label: "Status" },
  { key: "owner", label: "Zuständig" },
];

type Props = {
  searchParams: Promise<{ q?: string; sort?: string; dir?: string }>;
};

export default async function AccountsPage({ searchParams }: Props) {
  const { q = "", sort, dir } = await searchParams;

  let rows: AccountRow[] | null = null;
  let total: number | null = null;
  let order = sort ?? "";
  let direction: Direction = dir === "desc" ? "desc" : "asc";
  try {
    const result = await listAccounts({ q, sort, dir: direction });
    rows = result.rows;
    total = result.total;
    order = result.sort;
    direction = result.dir;
  } catch {
    rows = null;
    total = null;
  }

  return (
    <ListShell
      entityKey="accounts"
      title="Kunden"
      description="Standortzeilen der Kundenkonten. Mehrere Standorte eines Kunden teilen sich dieselbe Kundennummer."
      columns={columns}
      rows={rows}
      total={total}
      search={q}
      sort={order}
      dir={direction}
    />
  );
}
