import { ListShell } from "@/components/ListShell";
import type { Column } from "@/components/ListTable";
import { listContracts, type Direction, type ContractRow } from "@/lib/crm";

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

type Props = {
  searchParams: Promise<{ q?: string; sort?: string; dir?: string }>;
};

export default async function ContractsPage({ searchParams }: Props) {
  const { q = "", sort, dir } = await searchParams;

  let rows: ContractRow[] | null = null;
  let total: number | null = null;
  let order = sort ?? "";
  let direction: Direction = dir === "desc" ? "desc" : "asc";
  try {
    const result = await listContracts({ q, sort, dir: direction });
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
      entityKey="contracts"
      title="Verträge"
      description="Kauf-, Miet- und Mischverträge mit ihren Laufzeiten. Die Positionen eines Vertrags stehen in crm.contract_positions."
      columns={columns}
      rows={rows}
      total={total}
      search={q}
      sort={order}
      dir={direction}
    />
  );
}
