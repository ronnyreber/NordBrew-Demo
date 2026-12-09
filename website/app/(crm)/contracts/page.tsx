import { ListShell } from "@/components/ListShell";
import type { Column } from "@/components/ListTable";
import { listContracts, type ContractRow } from "@/lib/crm";

export const dynamic = "force-dynamic";

const columns: Column[] = [
  { key: "contract_id", label: "Vertrag", kind: "id" },
  { key: "company", label: "Firma" },
  { key: "contract_type", label: "Art" },
  { key: "status", label: "Status" },
  { key: "start_date", label: "Beginn", kind: "date" },
  { key: "end_date", label: "Ende", kind: "date" },
  { key: "one_time_net", label: "Einmalig netto", kind: "money" },
  { key: "monthly_net", label: "Monatlich netto", kind: "money" },
  { key: "owner", label: "Zuständig" },
];

export default async function ContractsPage() {
  let rows: ContractRow[] | null = null;
  try {
    rows = await listContracts();
  } catch {
    rows = null;
  }

  return (
    <ListShell
      entityKey="contracts"
      title="Verträge"
      description="Kauf-, Miet- und Mischverträge mit ihren Laufzeiten. Die Positionen eines Vertrags stehen in crm.contract_positions."
      columns={columns}
      rows={rows}
    />
  );
}
