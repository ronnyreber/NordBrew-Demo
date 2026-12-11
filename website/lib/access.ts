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

const GENERIC_WRITE_ENTITIES = new Set(["accounts", "pipeline"]);

export type GenericWritePermissions = {
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
};

/** UI visibility projection of the API's generic write contract. */
export function genericWritePermissions(
  entity: string,
  account: Account | null | undefined,
): GenericWritePermissions {
  if (!account || !GENERIC_WRITE_ENTITIES.has(entity)) {
    return { canCreate: false, canEdit: false, canDelete: false };
  }
  if (["teamlead_sales", "ceo"].includes(account.role_key)) {
    return { canCreate: true, canEdit: true, canDelete: true };
  }
  if (account.role_key === "sales") {
    return { canCreate: false, canEdit: true, canDelete: true };
  }
  return { canCreate: false, canEdit: false, canDelete: false };
}

const APPROVAL_ROLE_ALIASES: Record<string, string> = {
  sales: "sales",
  "teamleitung sales": "teamlead_sales",
  teamlead_sales: "teamlead_sales",
  geschäftsführung: "ceo",
  geschaeftsfuehrung: "ceo",
  ceo: "ceo",
};

const APPROVAL_ROLE_RANK: Record<string, number> = {
  sales: 0,
  teamlead_sales: 1,
  ceo: 2,
};

/** Converts CRM display labels into the role keys used by the API. */
export function approvalRoleKey(value: unknown): string | null {
  const normalized = String(value ?? "").trim().toLowerCase();
  return APPROVAL_ROLE_ALIASES[normalized] ?? null;
}

/** Mirrors the provider's approval hierarchy for button visibility only. */
export function canDecideApproval(currentRole: string, requiredRole: unknown): boolean {
  const required = approvalRoleKey(requiredRole);
  if (!required) return false;
  return (APPROVAL_ROLE_RANK[currentRole] ?? -1) >= (APPROVAL_ROLE_RANK[required] ?? 99);
}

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
  return account.role_key === "sales" ? ownerReadScope(alias, account, parameters) : "FALSE";
}

export function canCreateGenericRow(entity: string, account: Account | null | undefined): boolean {
  return Boolean(account && ["accounts", "pipeline"].includes(entity)
    && ["teamlead_sales", "ceo"].includes(account.role_key));
}
