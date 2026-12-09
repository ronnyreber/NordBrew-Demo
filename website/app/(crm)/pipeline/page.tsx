import { ListShell } from "@/components/ListShell";
import type { Column } from "@/components/ListTable";
import { listOpportunities, type Direction, type OpportunityRow } from "@/lib/crm";

export const dynamic = "force-dynamic";

const columns: Column[] = [
  { key: "opportunity_id", label: "Vorgang", kind: "id" },
  { key: "title", label: "Titel" },
  { key: "company", label: "Firma" },
  { key: "phase", label: "Phase" },
  { key: "expected_value", label: "Wert netto", kind: "money" },
  { key: "probability_percent", label: "Chance", kind: "percent" },
  { key: "expected_close", label: "Abschluss erwartet", kind: "date" },
  { key: "owner", label: "Zuständig" },
];

type Props = {
  searchParams: Promise<{ q?: string; sort?: string; dir?: string }>;
};

export default async function PipelinePage({ searchParams }: Props) {
  const { q = "", sort, dir } = await searchParams;

  let rows: OpportunityRow[] | null = null;
  let total: number | null = null;
  let order = sort ?? "";
  let direction: Direction = dir === "desc" ? "desc" : "asc";
  try {
    const result = await listOpportunities({ q, sort, dir: direction });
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
      entityKey="pipeline"
      title="Pipeline"
      description="Laufende Vorgänge von der Qualifizierung bis zum Abschluss. Ein Vorgang gehört zu einem Standort."
      columns={columns}
      rows={rows}
      total={total}
      search={q}
      sort={order}
      dir={direction}
    />
  );
}
