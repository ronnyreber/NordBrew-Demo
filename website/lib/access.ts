import type { Account } from "./session";

/**
 * Departments for record visibility. A user sees the records their department
 * colleagues are responsible for, so a teammate can cover during an absence.
 * Geschäftsführung and Administration are exempt and see everything.
 *
 *   1. Sales und Einkauf  → sales, teamlead_sales, purchasing
 *   2. Service und Technik → service_tech, teamlead_customer_service, customer_service
 *
 * The map lists, per department, the roles whose members belong to it. The
 * same list drives the owner subquery: a record is in the department when its
 * owner is held by a fixture user with one of these roles.
 */
export const DEPARTMENTS: Record<string, string[]> = {
  sales: ["sales", "teamlead_sales", "purchasing"],
  service: ["service_tech", "teamlead_customer_service", "customer_service"],
};

/** Roles that see every record regardless of department. */
const SEE_ALL = new Set(["ceo", "admin_ai_ops"]);

export function departmentOf(roleKey: string | null | undefined): string | null {
  if (!roleKey) return null;
  for (const [department, roles] of Object.entries(DEPARTMENTS)) {
    if (roles.includes(roleKey)) return department;
  }
  return null;
}

export function seesAllRecords(account: Account | null | undefined): boolean {
  return Boolean(account && SEE_ALL.has(account.role_key));
}

/**
 * Read scope: department-wide visibility.
 *
 * A signed-out request sees nothing. Geschäftsführung and Administration see
 * everything. Everyone else sees the records whose owner belongs to their
 * department, so colleagues can step in for one another. Products are public
 * to every signed-in role and handled by the caller.
 */
export function ownerReadScope(alias: string, account: Account | null | undefined, parameters: unknown[]): string {
  if (!account) return "FALSE";
  if (seesAllRecords(account)) return "TRUE";
  const department = departmentOf(account.role_key);
  if (!department) return "FALSE";
  parameters.push(DEPARTMENTS[department]);
  return `${alias}.owner IN (
    SELECT m.owner_key
      FROM governance.fixture_user_owner_map m
      JOIN governance.fixture_users f ON f.fixture_key = m.fixture_key
     WHERE m.active AND f.role_key = ANY($${parameters.length}))`;
}

/**
 * Write ownership scope — deliberately narrower than reads. Department-wide
 * visibility lets colleagues read each other's records, but Sales still only
 * writes its own owner's rows; the Sales lead and CEO work the wider scope.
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
