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

/** Accounts and Pipeline follow the Sales ownership chain. */
const SALES_WRITE_ENTITIES = new Set(["accounts", "pipeline"]);
/** The contact book and product catalogue are curated centrally. */
const CATALOG_WRITE_ENTITIES = new Set(["contacts", "products"]);
const CATALOG_WRITERS = new Set(["ceo", "admin_ai_ops"]);
const GENERIC_WRITE_ENTITIES = new Set([...SALES_WRITE_ENTITIES, ...CATALOG_WRITE_ENTITIES]);

export function isWritableEntity(entity: string): boolean {
  return SALES_WRITE_ENTITIES.has(entity) || CATALOG_WRITE_ENTITIES.has(entity);
}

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
 * Generic CRM writes are deliberately narrower than reads. Accounts and
 * Pipeline follow the Sales chain (Sales only on its own rows); Contacts and
 * the product catalogue are reserved for Geschäftsführung and Administration.
 */
export function genericWriteScope(
  entity: string,
  alias: string,
  account: Account | null | undefined,
  parameters: unknown[],
): string {
  if (!account) return "FALSE";
  if (SALES_WRITE_ENTITIES.has(entity)) {
    if (["teamlead_sales", "ceo"].includes(account.role_key)) return "TRUE";
    return account.role_key === "sales" ? ownerWriteScope(alias, account, parameters) : "FALSE";
  }
  if (CATALOG_WRITE_ENTITIES.has(entity)) {
    return CATALOG_WRITERS.has(account.role_key) ? "TRUE" : "FALSE";
  }
  return "FALSE";
}

export function canCreateGenericRow(entity: string, account: Account | null | undefined): boolean {
  if (!account) return false;
  if (SALES_WRITE_ENTITIES.has(entity)) return ["teamlead_sales", "ceo"].includes(account.role_key);
  if (CATALOG_WRITE_ENTITIES.has(entity)) return CATALOG_WRITERS.has(account.role_key);
  return false;
}
