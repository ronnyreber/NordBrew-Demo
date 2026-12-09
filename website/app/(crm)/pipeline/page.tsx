import { ListShell } from "@/components/ListShell";
import type { Column } from "@/components/ListTable";
import { listOpportunities, type OpportunityRow } from "@/lib/crm";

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

export default async function PipelinePage() {
  let rows: OpportunityRow[] | null = null;
  try {
    rows = await listOpportunities();
  } catch {
    rows = null;
  }

  return (
    <ListShell
      entityKey="pipeline"
      title="Pipeline"
      description="Laufende Vorgänge von der Qualifizierung bis zum Abschluss. Ein Vorgang gehört zu einem Standort."
      columns={columns}
      rows={rows}
    />
  );
}
