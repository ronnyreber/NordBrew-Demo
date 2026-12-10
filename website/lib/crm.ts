import { query } from "./db";
import type { EntityKey } from "./entities";
import { DEFAULT_SIZE, SIZES } from "./paging";

/**
 * Read access to the business data.
 *
 * Search and sorting run in the database, not in the browser, so a search
 * covers every row and not just the ones that fit under the limit. Column
 * names never come from the request: a sort key is looked up in the spec
 * below and an unknown one falls back to the default order.
 */


/**
 * Lists that exist without being writable.
 *
 * `entities` is the whitelist of the write endpoint. Offers carry the
 * composite key (offer_id, revision), so a WHERE on offer_id alone would
 * hit every revision of an offer and quietly destroy the approval history.
 * Approvals are offers in one state, not a table of their own. Both are
 * therefore listed here and not registered as entities.
 */
export type ListOnlyKey = "offers" | "approvals" | "contacts";

export type ListKey = EntityKey | ListOnlyKey;

const LIST_ONLY: readonly ListOnlyKey[] = ["offers", "approvals", "contacts"];

export function isListOnlyKey(value: string): value is ListOnlyKey {
  return (LIST_ONLY as readonly string[]).includes(value);
}

export type Direction = "asc" | "desc";

export type ListQuery = {
  q?: string;
  sort?: string;
  dir?: Direction;
  /** One-based page number. */
  page?: number;
  /** Rows per page; must be one of SIZES. */
  size?: number;
};

export type ListResult<T> = {
  /** The rows of the current page. */
  rows: T[];
  /** Rows matching the search, across all pages. */
  total: number;
  /** Which order, page and size were actually applied. */
  sort: string;
  dir: Direction;
  page: number;
  size: number;
  pages: number;
};

type ListSpec = {
  select: string;
  from: string;
  /** Sortable column key to SQL expression. This is the whitelist. */
  sort: Record<string, string>;
  defaultSort: string;
  defaultDir: Direction;
  /** Expressions a search term is matched against, case insensitively. */
  search: string[];
  /** Appended to every order, so equal values keep a stable order. */
  tiebreak: string;
  /** The column that identifies a row; the detail link uses it. */
  rowKey: string;
  /**
   * A fixed condition of the list itself, never a value from the request.
   * It is combined with the search term, not replaced by it.
   */
  where?: string;
};

export type AccountRow = {
  account_id: string;
  customer_id: string;
  company: string;
  city: string | null;
  employees: number | null;
  status: string | null;
  owner: string | null;
};

export type OpportunityRow = {
  opportunity_id: string;
  title: string;
  company: string | null;
  phase: string;
  status: string;
  expected_value: string | null;
  probability_percent: string | null;
  expected_close: Date | null;
  owner: string | null;
};

export type ContractRow = {
  contract_id: string;
  company: string | null;
  contract_type: string | null;
  status: string;
  start_date: Date | null;
  end_date: Date | null;
  one_time_net: string | null;
  monthly_net: string | null;
  owner: string | null;
};

export type ProductRow = {
  product_id: string;
  name: string;
  category: string;
  unit: string | null;
  purchase_price: string | null;
  rental_price: string | null;
  service_price: string | null;
  active: boolean;
};

export type OfferRow = {
  offer_id: string;
  revision: number;
  company: string | null;
  title: string | null;
  status: string;
  approval_status: string | null;
  net_total: string | null;
  discount_percent: string | null;
  valid_until: string | null;
  owner: string | null;
};

export type ApprovalRow = {
  offer_id: string;
  revision: number;
  company: string | null;
  approval_role: string | null;
  discount_percent: string | null;
  max_discount_percent: string | null;
  net_total: string | null;
  created_on: string | null;
  owner: string | null;
};

export type ContactRow = {
  contact_id: string;
  company: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  role_title: string | null;
  is_primary: boolean | null;
};

// Only the newest revision of an offer belongs in a list. Without this the
// same offer appears once per revision and offer_id stops identifying a row.
const LATEST_OFFERS =
  "(SELECT DISTINCT ON (src.offer_id) src.* FROM crm.offers src" +
  " ORDER BY src.offer_id, src.revision DESC) o" +
  " LEFT JOIN crm.accounts a ON a.account_id = o.account_id";

const specs: Record<ListKey, ListSpec> = {
  accounts: {
    select: "a.account_id, a.customer_id, a.company, a.city, a.employees, a.status, a.owner",
    from: "crm.accounts a",
    sort: {
      account_id: "a.account_id",
      customer_id: "a.customer_id",
      company: "a.company",
      city: "a.city",
      employees: "a.employees",
      status: "a.status",
      owner: "a.owner",
    },
    defaultSort: "company",
    defaultDir: "asc",
    search: ["a.account_id", "a.customer_id", "a.company", "a.city", "a.status", "a.owner"],
    tiebreak: "a.account_id",
    rowKey: "account_id",
  },
  pipeline: {
    select:
      "o.opportunity_id, o.title, a.company, o.phase, o.status, o.expected_value, o.probability_percent, o.expected_close, o.owner",
    from: "crm.opportunities o LEFT JOIN crm.accounts a ON a.account_id = o.account_id",
    sort: {
      opportunity_id: "o.opportunity_id",
      title: "o.title",
      company: "a.company",
      phase: "o.phase",
      expected_value: "o.expected_value",
      probability_percent: "o.probability_percent",
      expected_close: "o.expected_close",
      owner: "o.owner",
    },
    defaultSort: "expected_close",
    defaultDir: "asc",
    search: ["o.opportunity_id", "o.title", "a.company", "o.phase", "o.owner"],
    tiebreak: "o.opportunity_id",
    rowKey: "opportunity_id",
  },
  contracts: {
    select:
      "c.contract_id, a.company, c.contract_type, c.status, c.start_date, c.end_date, c.one_time_net, c.monthly_net, c.owner",
    from: "crm.contracts c LEFT JOIN crm.accounts a ON a.account_id = c.account_id",
    sort: {
      contract_id: "c.contract_id",
      company: "a.company",
      contract_type: "c.contract_type",
      status: "c.status",
      start_date: "c.start_date",
      end_date: "c.end_date",
      one_time_net: "c.one_time_net",
      monthly_net: "c.monthly_net",
      owner: "c.owner",
    },
    defaultSort: "start_date",
    defaultDir: "desc",
    search: ["c.contract_id", "a.company", "c.contract_type", "c.status", "c.owner"],
    tiebreak: "c.contract_id",
    rowKey: "contract_id",
  },
  products: {
    select:
      "p.product_id, p.name, p.category, p.unit, p.purchase_price, p.rental_price, p.service_price, p.active",
    from: "crm.products p",
    sort: {
      product_id: "p.product_id",
      name: "p.name",
      category: "p.category",
      unit: "p.unit",
      purchase_price: "p.purchase_price",
      rental_price: "p.rental_price",
      service_price: "p.service_price",
      active: "p.active",
    },
    defaultSort: "category",
    defaultDir: "asc",
    search: ["p.product_id", "p.name", "p.category", "p.unit"],
    tiebreak: "p.product_id",
    rowKey: "product_id",
  },
  offers: {
    select:
      "o.offer_id, o.revision, a.company, o.title, o.status, o.approval_status," +
      " o.net_total, o.discount_percent, o.valid_until, o.owner",
    from: LATEST_OFFERS,
    sort: {
      offer_id: "o.offer_id",
      revision: "o.revision",
      company: "a.company",
      title: "o.title",
      status: "o.status",
      approval_status: "o.approval_status",
      net_total: "o.net_total",
      discount_percent: "o.discount_percent",
      valid_until: "o.valid_until",
      owner: "o.owner",
    },
    defaultSort: "offer_id",
    defaultDir: "desc",
    search: ["o.offer_id", "a.company", "o.title", "o.status", "o.approval_status", "o.owner"],
    tiebreak: "o.offer_id",
    rowKey: "offer_id",
  },
  approvals: {
    select:
      "o.offer_id, o.revision, a.company, o.approval_role, o.discount_percent," +
      " o.max_discount_percent, o.net_total, o.created_on, o.owner",
    from: LATEST_OFFERS,
    sort: {
      offer_id: "o.offer_id",
      revision: "o.revision",
      company: "a.company",
      approval_role: "o.approval_role",
      discount_percent: "o.discount_percent",
      net_total: "o.net_total",
      created_on: "o.created_on",
      owner: "o.owner",
    },
    defaultSort: "created_on",
    defaultDir: "asc",
    search: ["o.offer_id", "a.company", "o.approval_role", "o.owner"],
    tiebreak: "o.offer_id",
    rowKey: "offer_id",
    // The German value list of crm.offers.approval_status; it is customer
    // data and stays German (constitutions 8.1).
    where: "o.approval_status = 'ausstehend'",
  },
  contacts: {
    select:
      "k.contact_id, a.company, k.first_name, k.last_name, k.email, k.phone," +
      " k.role_title, k.is_primary",
    from: "crm.contacts k LEFT JOIN crm.accounts a ON a.account_id = k.account_id",
    sort: {
      contact_id: "k.contact_id",
      company: "a.company",
      last_name: "k.last_name",
      first_name: "k.first_name",
      email: "k.email",
      role_title: "k.role_title",
      is_primary: "k.is_primary",
    },
    defaultSort: "last_name",
    defaultDir: "asc",
    search: ["k.contact_id", "a.company", "k.first_name", "k.last_name", "k.email", "k.role_title"],
    tiebreak: "k.contact_id",
    rowKey: "contact_id",
  },
};

export function sortableKeys(entity: ListKey): string[] {
  return Object.keys(specs[entity].sort);
}

/** The column that identifies a row of this list. */
export function rowKeyOf(entity: ListKey): string {
  return specs[entity].rowKey;
}

async function list<T extends Record<string, unknown>>(
  entity: ListKey,
  request: ListQuery,
): Promise<ListResult<T>> {
  const spec = specs[entity];

  const term = request.q?.trim() ?? "";
  const parameters: unknown[] = [];
  // The list condition and the search term are joined with AND, so a search
  // inside the approvals list cannot reach a row of another state.
  const conditions: string[] = [];
  if (spec.where) conditions.push(`(${spec.where})`);
  if (term !== "") {
    parameters.push(`%${term}%`);
    conditions.push(`(${spec.search.map((column) => `${column} ILIKE $1`).join(" OR ")})`);
  }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  // An unknown key silently falls back, so a hand-written URL cannot reach a
  // column that is not listed above.
  const key = request.sort && request.sort in spec.sort ? request.sort : spec.defaultSort;
  const dir: Direction = request.dir === "asc" || request.dir === "desc" ? request.dir : spec.defaultDir;
  const order = `${spec.sort[key]} ${dir === "desc" ? "DESC" : "ASC"} NULLS LAST, ${spec.tiebreak}`;

  const size = (SIZES as readonly number[]).includes(request.size ?? 0)
    ? (request.size as number)
    : DEFAULT_SIZE;

  // Counting first, so a page number past the end lands on the last page
  // instead of an empty table.
  const counted = await query<{ total: string }>(
    `SELECT count(*)::text AS total FROM ${spec.from} ${where}`,
    parameters,
  );
  const total = Number(counted[0]?.total ?? 0);
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(Math.max(1, Math.floor(request.page ?? 1)), pages);

  const rows = await query<T>(
    `SELECT ${spec.select} FROM ${spec.from} ${where}
      ORDER BY ${order} LIMIT ${size} OFFSET ${(page - 1) * size}`,
    parameters,
  );

  return { rows, total, sort: key, dir, page, size, pages };
}

export function listAccounts(request: ListQuery = {}) {
  return list<AccountRow>("accounts", request);
}

export function listOpportunities(request: ListQuery = {}) {
  return list<OpportunityRow>("pipeline", request);
}

export function listContracts(request: ListQuery = {}) {
  return list<ContractRow>("contracts", request);
}

export function listProducts(request: ListQuery = {}) {
  return list<ProductRow>("products", request);
}

export function listOffers(request: ListQuery = {}) {
  return list<OfferRow>("offers", request);
}

/** Offers waiting for a decision, newest revision only. */
export function listApprovals(request: ListQuery = {}) {
  return list<ApprovalRow>("approvals", request);
}

export function listContacts(request: ListQuery = {}) {
  return list<ContactRow>("contacts", request);
}
