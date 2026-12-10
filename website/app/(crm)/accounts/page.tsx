import { ListShell } from "@/components/ListShell";
import type { Column } from "@/components/ListTable";
import { listAccounts, type Direction, type AccountRow } from "@/lib/crm";
import { currentAccount } from "@/lib/session";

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
  searchParams: Promise<{ q?: string; sort?: string; dir?: string; page?: string; size?: string }>;
};

export default async function AccountsPage({ searchParams }: Props) {
  const { q = "", sort, dir, page, size } = await searchParams;
  const account = await currentAccount();

  let rows: AccountRow[] | null = null;
  let total: number | null = null;
  let seite = Number(page) || 1;
  let proSeite = Number(size) || 0;
  let seiten = 1;
  let order = sort ?? "";
  let direction: Direction = dir === "desc" ? "desc" : "asc";
  try {
    const result = await listAccounts({ q, sort, dir: direction, page: seite, size: proSeite, account });
    rows = result.rows;
    total = result.total;
    order = result.sort;
    direction = result.dir;
    seite = result.page;
    proSeite = result.size;
    seiten = result.pages;
  } catch {
    rows = null;
    total = null;
  }

  return (
    <ListShell
      entityKey="accounts"
      title="Accounts"
      description="Standortzeilen der Kundenkonten. Mehrere Standorte eines Kunden teilen sich dieselbe Kundennummer."
      columns={columns}
      rows={rows}
      total={total}
      search={q}
      sort={order}
      dir={direction}
      page={seite}
      size={proSeite}
      pages={seiten}
    />
  );
}
