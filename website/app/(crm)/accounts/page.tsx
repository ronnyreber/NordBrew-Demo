import { ListShell } from "@/components/ListShell";
import { listAccounts, type AccountRow } from "@/lib/crm";
import { count, text } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AccountsPage() {
  let rows: AccountRow[] | null = null;
  try {
    rows = await listAccounts();
  } catch {
    rows = null;
  }

  return (
    <ListShell
      title="Kunden"
      description="Standortzeilen der Kundenkonten. Mehrere Standorte eines Kunden teilen sich dieselbe Kundennummer."
      shown={rows === null ? null : rows.length}
      source="crm.accounts"
    >
      <table className="tabelle">
        <thead>
          <tr>
            <th>Standort</th>
            <th>Kundennummer</th>
            <th>Firma</th>
            <th>Ort</th>
            <th className="tabelle__zahl">Mitarbeitende</th>
            <th>Status</th>
            <th>Zuständig</th>
          </tr>
        </thead>
        <tbody>
          {(rows ?? []).map((row) => (
            <tr key={row.account_id}>
              <td className="tabelle__kennung">{row.account_id}</td>
              <td className="tabelle__kennung">{text(row.customer_id)}</td>
              <td>{row.company}</td>
              <td>{text(row.city)}</td>
              <td className="tabelle__zahl">{count(row.employees)}</td>
              <td>{text(row.status)}</td>
              <td>{text(row.owner)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ListShell>
  );
}
