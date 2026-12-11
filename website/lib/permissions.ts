/**
 * UI permission flags for the "disable, don't hide" rule.
 *
 * These helpers decide only whether an action's button is enabled and, when
 * it is not, why. They are not a security boundary: the real checks live in
 * the write endpoints (lib/access.ts) and the local provider. Both client and
 * server components may import this file, so it must stay free of secrets and
 * of server-only imports.
 */

export type Permission = { allowed: boolean; reason: string };

const ALLOWED: Permission = { allowed: true, reason: "" };

/** Approval seniority, mirrored from the provider's APPROVAL_ROLE_RANK. */
const RANK: Record<string, number> = { sales: 0, teamlead_sales: 1, ceo: 2 };

const SALES_CHAIN = new Set(["sales", "teamlead_sales", "ceo"]);
const DECIDERS = new Set(["teamlead_sales", "ceo"]);
const CATALOG_WRITERS = new Set(["ceo", "admin_ai_ops"]);

function deny(reason: string): Permission {
  return { allowed: false, reason };
}

const ROLE_LABELS: Record<string, string> = {
  sales: "Vertrieb",
  teamlead_sales: "Teamleitung Sales",
  ceo: "Geschäftsführung",
  admin_ai_ops: "Administration",
  purchasing: "Einkauf",
};

// The approval_role column stores German labels ("Geschäftsführung"), while the
// session carries role keys ("ceo"). Accept either and reduce to the key, so
// the rank check and the reason text line up.
const LABEL_TO_KEY: Record<string, string> = {
  "vertrieb": "sales",
  "sales": "sales",
  "teamleitung sales": "teamlead_sales",
  "teamleitung vertrieb": "teamlead_sales",
  "geschäftsführung": "ceo",
  "geschaeftsfuehrung": "ceo",
  "administration": "admin_ai_ops",
  "einkauf": "purchasing",
};

export function normalizeRole(role: string | null | undefined): string | null {
  if (!role) return null;
  if (role in RANK || role in ROLE_LABELS) return role;
  return LABEL_TO_KEY[role.trim().toLowerCase()] ?? null;
}

export function roleLabel(role: string | null | undefined): string {
  const key = normalizeRole(role);
  return (key && ROLE_LABELS[key]) || "diese Rolle";
}

/**
 * Generic CRM writes (create/edit/delete). Accounts and Pipeline follow the
 * Sales chain (Sales only on its own rows, enforced server-side); Contacts and
 * the product catalogue are reserved for Administration and Geschäftsführung.
 */
export function canWriteEntity(entity: string, role: string | null | undefined): Permission {
  if (!role) return deny("Bitte zuerst anmelden.");
  if (entity === "contacts" || entity === "products") {
    return CATALOG_WRITERS.has(role)
      ? ALLOWED
      : deny("Nur Geschäftsführung und Administration dürfen hier anlegen, ändern oder löschen.");
  }
  if (entity === "accounts" || entity === "pipeline") {
    return SALES_CHAIN.has(role)
      ? ALLOWED
      : deny(`${roleLabel(role)} darf diese Datensätze nur lesen.`);
  }
  return deny("Für diesen Bereich ist keine Bearbeitung vorgesehen.");
}

/** Deciding an approval: Freigeben/Ablehnen on a pending offer. */
export function canDecideApproval(role: string | null | undefined, requiredRole?: string | null): Permission {
  if (!role) return deny("Bitte zuerst anmelden.");
  if (!DECIDERS.has(role)) return deny("Nur Teamleitung oder Geschäftsführung können freigeben.");
  const required = normalizeRole(requiredRole);
  if (required && (RANK[role] ?? -1) < (RANK[required] ?? 99)) {
    return deny(`Diese Freigabe liegt bei der ${roleLabel(required)}.`);
  }
  return ALLOWED;
}

/**
 * Requesting a revision. On a pending offer this needs at least the seniority
 * the approval is waiting on — a Teamlead must not override a decision that is
 * the Geschäftsführung's. On a draft (no pending approval) the Sales chain may
 * revise freely.
 */
export function canReviseOffer(role: string | null | undefined, requiredRole?: string | null): Permission {
  if (!role) return deny("Bitte zuerst anmelden.");
  if (!SALES_CHAIN.has(role)) return deny(`${roleLabel(role)} darf keine Revision anfordern.`);
  const required = normalizeRole(requiredRole);
  if (required && (RANK[role] ?? -1) < (RANK[required] ?? 99)) {
    return deny(`Solange die ${roleLabel(required)} entscheidet, kann die ${roleLabel(role)} keine Revision anstoßen.`);
  }
  return ALLOWED;
}

/** Dispatching / status changes on offers and contracts (Sales chain). */
export function canActOnSalesDoc(role: string | null | undefined): Permission {
  if (!role) return deny("Bitte zuerst anmelden.");
  return SALES_CHAIN.has(role) ? ALLOWED : deny(`${roleLabel(role)} kann diesen Vorgang nur ansehen.`);
}
