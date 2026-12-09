import { ListShell } from "@/components/ListShell";
import { listOpportunities, type OpportunityRow } from "@/lib/crm";
import { day, money, percent, text } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PipelinePage() {
  let rows: OpportunityRow[] | null = null;
  try {
    rows = await listOpportunities();
  } catch {
    rows = null;
  }

  return (
    <ListShell
      title="Pipeline"
      description="Laufende Vorgänge von der Qualifizierung bis zum Abschluss. Ein Vorgang gehört zu einem Standort."
      shown={rows === null ? null : rows.length}
      source="crm.opportunities"
    >
      <table className="tabelle">
        <thead>
          <tr>
            <th>Vorgang</th>
            <th>Titel</th>
            <th>Firma</th>
            <th>Phase</th>
            <th className="tabelle__zahl">Wert netto</th>
            <th className="tabelle__zahl">Chance</th>
            <th>Abschluss erwartet</th>
            <th>Zuständig</th>
          </tr>
        </thead>
        <tbody>
          {(rows ?? []).map((row) => (
            <tr key={row.opportunity_id}>
              <td className="tabelle__kennung">{row.opportunity_id}</td>
              <td>{row.title}</td>
              <td>{text(row.company)}</td>
              <td>{text(row.phase)}</td>
              <td className="tabelle__zahl">{money(row.expected_value)}</td>
              <td className="tabelle__zahl">{percent(row.probability_percent)}</td>
              <td>{day(row.expected_close)}</td>
              <td>{text(row.owner)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ListShell>
  );
}
