import { ListShell } from "@/components/ListShell";
import type { Column } from "@/components/ListTable";
import { listAccounts, type AccountRow } from "@/lib/crm";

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

export default async function AccountsPage() {
  let rows: AccountRow[] | null = null;
  try {
    rows = await listAccounts();
  } catch {
    rows = null;
  }

  return (
    <ListShell
      entityKey="accounts"
      title="Kunden"
      description="Standortzeilen der Kundenkonten. Mehrere Standorte eines Kunden teilen sich dieselbe Kundennummer."
      columns={columns}
      rows={rows}
    />
  );
}
