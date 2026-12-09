import { currentAccount } from "@/lib/session";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

type Permission = {
  resource_key: string;
  display_name: string;
  action: string;
  decision: "allow" | "deny";
  scope: string;
};

const scopeLabels: Record<string, string> = {
  none: "kein Zugriff",
  all: "alle Datensätze",
  own: "eigene Datensätze",
  team: "Datensätze des Teams",
  assigned: "zugewiesene Datensätze",
};

export default async function AdminHome() {
  const account = await currentAccount();
  if (!account) return null;

  let permissions: Permission[] = [];
  let failed = false;
  try {
    permissions = await query<Permission>(
      `SELECT p.resource_key, r.display_name, p.action, p.decision, p.scope
         FROM governance.policies p
         JOIN governance.resources r ON r.resource_key = p.resource_key
        WHERE p.role_key = $1 AND p.decision = 'allow'
        ORDER BY r.display_name, p.action`,
      [account.role_key],
    );
  } catch {
    failed = true;
  }

  return (
    <>
      <header className="seitenkopf">
        <h1>Guten Tag, {account.role_label}</h1>
        <p className="seitenkopf__beschreibung">{account.description}</p>
      </header>

      <section className="tafel">
        <h2>Womit du arbeiten darfst</h2>
        {failed ? (
          <p className="tafel__leer">Die Rechte konnten nicht gelesen werden.</p>
        ) : permissions.length === 0 ? (
          <p className="tafel__leer">
            Für diese Rolle ist bisher kein Zugriff hinterlegt. Die Rechte stehen in{" "}
            <code>governance.policies</code>.
          </p>
        ) : (
          <table className="tabelle">
            <thead>
              <tr>
                <th>Bereich</th>
                <th>Aktion</th>
                <th>Umfang</th>
              </tr>
            </thead>
            <tbody>
              {permissions.map((entry) => (
                <tr key={`${entry.resource_key}-${entry.action}`}>
                  <td>{entry.display_name}</td>
                  <td>{entry.action}</td>
                  <td>{scopeLabels[entry.scope] ?? entry.scope}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
