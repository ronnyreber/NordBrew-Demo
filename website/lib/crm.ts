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

const specs: Record<EntityKey, ListSpec> = {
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
  },
};

export function sortableKeys(entity: EntityKey): string[] {
  return Object.keys(specs[entity].sort);
}

async function list<T extends Record<string, unknown>>(
  entity: EntityKey,
  request: ListQuery,
): Promise<ListResult<T>> {
  const spec = specs[entity];

  const term = request.q?.trim() ?? "";
  const parameters: unknown[] = [];
  let where = "";
  if (term !== "") {
    parameters.push(`%${term}%`);
    where = `WHERE (${spec.search.map((column) => `${column} ILIKE $1`).join(" OR ")})`;
  }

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
