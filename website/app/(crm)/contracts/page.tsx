import { ListShell } from "@/components/ListShell";
import { listContracts, type ContractRow } from "@/lib/crm";
import { day, money, text } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ContractsPage() {
  let rows: ContractRow[] | null = null;
  try {
    rows = await listContracts();
  } catch {
    rows = null;
  }

  return (
    <ListShell
      title="Verträge"
      description="Kauf-, Miet- und Mischverträge mit ihren Laufzeiten. Die Positionen eines Vertrags stehen in crm.contract_positions."
      shown={rows === null ? null : rows.length}
      source="crm.contracts"
    >
      <table className="tabelle">
        <thead>
          <tr>
            <th>Vertrag</th>
            <th>Firma</th>
            <th>Art</th>
            <th>Status</th>
            <th>Beginn</th>
            <th>Ende</th>
            <th className="tabelle__zahl">Einmalig netto</th>
            <th className="tabelle__zahl">Monatlich netto</th>
            <th>Zuständig</th>
          </tr>
        </thead>
        <tbody>
          {(rows ?? []).map((row) => (
            <tr key={row.contract_id}>
              <td className="tabelle__kennung">{row.contract_id}</td>
              <td>{text(row.company)}</td>
              <td>{text(row.contract_type)}</td>
              <td>{text(row.status)}</td>
              <td>{day(row.start_date)}</td>
              <td>{day(row.end_date)}</td>
              <td className="tabelle__zahl">{money(row.one_time_net)}</td>
              <td className="tabelle__zahl">{money(row.monthly_net)}</td>
              <td>{text(row.owner)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ListShell>
  );
}
