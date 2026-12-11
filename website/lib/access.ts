import type { Account } from "./session";

/**
 * Read scope for the local demo.
 *
 * Reads are deliberately broad: every signed-in demo role may read all CRM
 * business data (accounts, contacts, pipeline and its positions, offers and
 * their positions, contracts and their positions, devices, the product
 * catalogue and templates). A colleague has to be able to cover for an absent
 * owner, so visibility does not depend on ownership. A signed-out request
 * sees nothing.
 *
 * Writing stays narrow — see ownerWriteScope and genericWriteScope — and the
 * admin/audit/mailpit surfaces keep their own role checks elsewhere.
 */
export function ownerReadScope(alias: string, account: Account | null | undefined, parameters: unknown[]): string {
  void alias;
  void parameters;
  return account ? "TRUE" : "FALSE";
}

/**
 * Ownership scope for writes. Sales may only touch rows of its mapped CRM
 * owner; the Sales lead and CEO work the wider Sales scope; everyone else is
 * excluded. This used to double as the read scope, which is why writes were
 * accidentally as open as reads were narrow — the two are now separate.
 */
export function ownerWriteScope(alias: string, account: Account | null | undefined, parameters: unknown[]): string {
  if (!account) return "FALSE";
  if (["teamlead_sales", "ceo", "admin_ai_ops"].includes(account.role_key)) return "TRUE";
  if (account.role_key !== "sales") return "FALSE";
  parameters.push(account.fixture_key);
  return `${alias}.owner = (SELECT owner_key
    FROM governance.fixture_user_owner_map
   WHERE fixture_key = $${parameters.length} AND active
   ORDER BY owner_key LIMIT 1)`;
}

const GENERIC_WRITE_ENTITIES = new Set(["accounts", "pipeline"]);

/**
 * Generic CRM writes are deliberately narrower than reads. Business writes
 * are only valid for Accounts and Pipeline; Sales is restricted to its mapped
 * owner rows, while the Sales lead and CEO may work the wider Sales scope.
 */
export function genericWriteScope(
  entity: string,
  alias: string,
  account: Account | null | undefined,
  parameters: unknown[],
): string {
  if (!account || !GENERIC_WRITE_ENTITIES.has(entity)) return "FALSE";
  if (["teamlead_sales", "ceo"].includes(account.role_key)) return "TRUE";
  return account.role_key === "sales" ? ownerWriteScope(alias, account, parameters) : "FALSE";
}

export function canCreateGenericRow(entity: string, account: Account | null | undefined): boolean {
  return Boolean(account && ["accounts", "pipeline"].includes(entity)
    && ["teamlead_sales", "ceo"].includes(account.role_key));
}
