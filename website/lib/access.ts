import type { Account } from "./session";

/**
 * Read scope for the local demo. Sales sees only CRM rows owned by its
 * mapped CRM owner; teamlead/CEO/admin see the wider Sales scope. Products
 * are intentionally public to every signed-in demo role because they are the
 * generic catalogue knowledge source.
 */
export function ownerReadScope(alias: string, account: Account | null | undefined, parameters: unknown[]): string {
  if (!account) return "FALSE";
  if (["teamlead_sales", "ceo", "admin_ai_ops"].includes(account.role_key)) return "TRUE";
  if (account.role_key !== "sales") return "FALSE";
  parameters.push(account.fixture_key);
  return `${alias}.owner = (SELECT owner_key
    FROM governance.fixture_user_owner_map
   WHERE fixture_key = $${parameters.length} AND active
   ORDER BY owner_key LIMIT 1)`;
}
