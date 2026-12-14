import { query } from "./db";
import type { EntityKey } from "./entities";
import { DEFAULT_SIZE, SIZES } from "./paging";
import { ownerReadScope } from "./access";
import type { Account } from "./session";

/**
 * Read access to the business data.
 *
 * Search and sorting run in the database, not in the browser, so a search
 * covers every row and not just the ones that fit under the limit. Column
 * names never come from the request: a sort key is looked up in the spec
 * below and an unknown one falls back to the default order.
 */


export type Direction = "asc" | "desc";
export type ResponseFilter = "" | "open" | "contract_draft";
export type ResponseOption = { value: ResponseFilter; label: string };
export type StatusFilter = "" | "offen" | "gewonnen" | "verloren";
export type StatusOption = { value: StatusFilter; label: string };

export type ListQuery = {
  /** Server-side session context; never populated from query-string input. */
  account?: Account | null;
  q?: string;
  sort?: string;
  dir?: Direction;
  /** One-based page number. */
  page?: number;
  /** Rows per page; must be one of SIZES. */
  size?: number;
  /** Filter to a single owner (CRM owner_key). Still bounded by the read scope. */
  owner?: string;
  /** Pipeline follow-up filter, evaluated server-side. */
  response?: ResponseFilter;
  /** Pipeline status filter, evaluated server-side. */
  status?: StatusFilter;
};

/** One selectable owner for the list filter, with its demo display name. */
export type OwnerOption = { owner_key: string; display_name: string };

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
  /**
   * A fixed condition of the list itself, never a value from the request.
   * It is combined with the search term, not replaced by it.
   */
  where?: string;
  responseFilters?: Partial<Record<Exclude<ResponseFilter, "">, string>>;
  statusFilters?: Partial<Record<Exclude<StatusFilter, "">, string>>;
};

export type AccountRow = {
  account_id: string;
  parent_account_id: string | null;
  customer_id: string;
  company: string;
  city: string | null;
  employees: number | null;
  status: string | null;
  owner: string | null;
};

export type OpportunityRow = {
  opportunity_id: string;
  account_id: string | null;
  title: string;
  company: string | null;
  phase: string;
  status: string;
  expected_value: string | null;
  probability_percent: string | null;
  expected_close: Date | null;
  owner: string | null;
  contract_id: string | null;
  contract_status: string | null;
  contract_draft_age_hours: number | null;
  response_state: string | null;
};

export type ContractRow = {
  contract_id: string;
  account_id: string | null;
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

export type ContactRow = {
  contact_id: string;
  customer_id: string;
  account_id: string | null;
  company: string | null;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  role_title: string | null;
  is_primary: boolean | null;
};

export type OfferRow = {
  offer_id: string;
  revision: number;
  account_id: string | null;
  opportunity_id: string | null;
  company: string | null;
  title: string | null;
  status: string;
  approval_status: string | null;
  owner: string | null;
  net_total: string | null;
  discount_percent: string | null;
  valid_until: Date | null;
  pdf_link: string | null;
};

export type ApprovalRow = OfferRow & {
  approval_role: string | null;
  approval_note: string | null;
};

// Only the newest revision of an offer belongs in a list. Without this the
// same offer appears once per revision and offer_id stops identifying a row:
// AN-0002 alone has eight.
const LATEST_OFFERS =
  "(SELECT DISTINCT ON (src.offer_id) src.* FROM crm.offers src" +
  " ORDER BY src.offer_id, src.revision DESC) o" +
  " LEFT JOIN crm.accounts a ON a.account_id = o.account_id";

const PIPELINE_RESPONSE_OPEN = `(lower(COALESCE(o.status,'')) NOT IN ('gewonnen','verloren') AND (
  EXISTS (
    SELECT 1 FROM governance.due_items d
    WHERE d.resolved_at IS NULL
      AND d.kind IN ('offer_no_reply', 'contract_no_reply')
      AND (
        (d.entity = 'pipeline' AND d.entity_id = o.opportunity_id)
        OR (
          d.entity = 'offers'
          AND d.entity_id = (
            SELECT latest.offer_id
            FROM crm.offers latest
            WHERE latest.opportunity_id = o.opportunity_id
            ORDER BY latest.revision DESC
            LIMIT 1
          )
        )
        OR (d.entity = 'contracts' AND d.entity_id = contract.contract_id)
      )
  )
  OR EXISTS (
    SELECT 1 FROM intake.lead_requests l
    WHERE l.opportunity_id = o.opportunity_id
      AND l.status IN ('received', 'failed')
  )
))`;

const PIPELINE_CONTRACT_DRAFT = `(
  contract.contract_id IS NOT NULL
  AND lower(COALESCE(contract.contract_status, '')) IN
      ('entwurf', 'versand vorbereitet', 'draft', 'draft erstellt')
)`;

const specs: Record<EntityKey, ListSpec> = {
  accounts: {
    select: "a.account_id, a.parent_account_id, a.customer_id, a.company, a.city, a.employees, a.status, a.owner",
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
      `o.opportunity_id, o.account_id, o.title, a.company, o.phase, o.status, o.expected_value, o.probability_percent, o.expected_close, o.owner, contract.contract_id, contract.contract_status, contract.contract_draft_age_hours,
       CASE WHEN ${PIPELINE_RESPONSE_OPEN} THEN 'Antwort offen'
            WHEN ${PIPELINE_CONTRACT_DRAFT} THEN 'Vertragsentwurf offen'
            ELSE NULL END AS response_state`,
    from: "crm.opportunities o LEFT JOIN crm.accounts a ON a.account_id = o.account_id LEFT JOIN LATERAL (SELECT c.contract_id, c.status AS contract_status, CASE WHEN c.signed_at IS NULL THEN EXTRACT(EPOCH FROM (now() - COALESCE(c.drafted_at, c.created_at))) / 3600 END AS contract_draft_age_hours FROM crm.contracts c JOIN crm.offers co ON co.offer_id = c.offer_id AND co.revision = c.offer_revision WHERE co.opportunity_id = o.opportunity_id ORDER BY c.created_at DESC LIMIT 1) contract ON TRUE",
    sort: {
      opportunity_id: "o.opportunity_id",
      title: "o.title",
      company: "a.company",
      phase: "o.phase",
      status: "o.status",
      expected_value: "o.expected_value",
      probability_percent: "o.probability_percent",
      expected_close: "o.expected_close",
      owner: "o.owner",
      contract_status: "contract.contract_status",
      contract_draft_age_hours: "contract.contract_draft_age_hours",
      response_state: "response_state",
    },
    defaultSort: "expected_close",
    defaultDir: "asc",
    search: ["o.opportunity_id", "o.title", "a.company", "o.phase", "o.owner", "contract.contract_id", "contract.contract_status"],
    tiebreak: "o.opportunity_id",
    responseFilters: {
      open: PIPELINE_RESPONSE_OPEN,
      contract_draft: PIPELINE_CONTRACT_DRAFT,
    },
    statusFilters: {
      offen: "o.status = 'offen'",
      gewonnen: "o.status = 'gewonnen'",
      verloren: "o.status = 'verloren'",
    },
  },
  contracts: {
    select:
      "c.contract_id, c.account_id, a.company, c.contract_type, c.status, c.start_date, c.end_date, c.one_time_net, c.monthly_net, c.owner",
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
  contacts: {
    select:
      "c.contact_id, c.customer_id, c.account_id, a.company, c.first_name, c.last_name," +
      " c.email, c.phone, c.role_title, c.is_primary",
    from: "crm.contacts c LEFT JOIN crm.accounts a ON a.account_id = c.account_id",
    sort: {
      contact_id: "c.contact_id",
      customer_id: "c.customer_id",
      company: "a.company",
      first_name: "c.first_name",
      last_name: "c.last_name",
      email: "c.email",
      role_title: "c.role_title",
      is_primary: "c.is_primary",
    },
    defaultSort: "last_name",
    defaultDir: "asc",
    search: ["c.contact_id", "c.customer_id", "a.company", "c.first_name", "c.last_name", "c.email", "c.role_title"],
    tiebreak: "c.contact_id",
  },
  offers: {
    select:
      "o.offer_id, o.revision, o.account_id, o.opportunity_id, a.company, o.title, o.status, o.approval_status, o.owner, o.net_total, o.discount_percent, o.valid_until, o.pdf_link",
    from: LATEST_OFFERS,
    sort: {
      offer_id: "o.offer_id",
      revision: "o.revision",
      company: "a.company",
      status: "o.status",
      approval_status: "o.approval_status",
      owner: "o.owner",
      net_total: "o.net_total",
      valid_until: "o.valid_until",
    },
    defaultSort: "valid_until",
    defaultDir: "desc",
    search: ["o.offer_id", "o.opportunity_id", "a.company", "o.title", "o.status", "o.approval_status", "o.owner"],
    tiebreak: "o.offer_id, o.revision",
  },
  approvals: {
    select:
      "o.offer_id, o.revision, o.account_id, o.opportunity_id, a.company, o.title, o.status, o.approval_status, o.owner, o.net_total, o.discount_percent, o.valid_until, o.pdf_link, o.approval_role, o.approval_note",
    from: LATEST_OFFERS,
    sort: {
      offer_id: "o.offer_id",
      revision: "o.revision",
      company: "a.company",
      approval_status: "o.approval_status",
      approval_role: "o.approval_role",
      owner: "o.owner",
      discount_percent: "o.discount_percent",
      valid_until: "o.valid_until",
    },
    defaultSort: "valid_until",
    defaultDir: "asc",
    search: ["o.offer_id", "o.opportunity_id", "a.company", "o.title", "o.approval_status", "o.approval_role", "o.owner"],
    tiebreak: "o.offer_id, o.revision",
    // The German value list of crm.offers.approval_status; it is customer
    // data and stays German (constitutions 8.1). A list of approvals is the
    // ones still waiting, not every offer that ever carried a state.
    where: "o.approval_status = 'ausstehend'",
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
  // The list condition and the search term are joined with AND, so a search
  // inside the approvals list cannot reach an offer of another state.
  const conditions: string[] = [];
  if (spec.where) conditions.push(`(${spec.where})`);
  if (term !== "") {
    parameters.push(`%${term}%`);
    conditions.push(`(${spec.search.map((column) => `${column} ILIKE $1`).join(" OR ")})`);
  }
  const scope = entity === "products"
    ? "TRUE"
    : ownerReadScope(
      entity === "contacts" || entity === "accounts" ? "a" : entity === "contracts" ? "c" : "o",
      request.account,
      parameters,
    );
  conditions.push(`(${scope})`);
  // The owner filter narrows within the read scope; it can never widen it.
  if (request.owner && spec.sort.owner) {
    parameters.push(request.owner);
    conditions.push(`${spec.sort.owner} = $${parameters.length}`);
  }
  const responseWhere = request.response && spec.responseFilters?.[request.response];
  if (responseWhere) conditions.push(responseWhere);
  const statusWhere = request.status && spec.statusFilters?.[request.status];
  if (statusWhere) conditions.push(statusWhere);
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

export function listContacts(request: ListQuery = {}) {
  return list<ContactRow>("contacts", request);
}

export function listOffers(request: ListQuery = {}) {
  return list<OfferRow>("offers", request);
}

export function listApprovals(request: ListQuery = {}) {
  return list<ApprovalRow>("approvals", request);
}

/**
 * The owners the current account may filter a list by: the distinct owners
 * that fall within its read scope, each with its demo display name. Returns an
 * empty list for entities without an owner column, so the filter is hidden.
 */
export async function listOwners(
  entity: EntityKey,
  account: Account | null | undefined,
): Promise<OwnerOption[]> {
  const spec = specs[entity];
  const ownerExpr = spec.sort.owner;
  if (!ownerExpr) return [];
  const parameters: unknown[] = [];
  const scope = ownerReadScope(
    entity === "contacts" || entity === "accounts" ? "a" : entity === "contracts" ? "c" : "o",
    account,
    parameters,
  );
  return query<OwnerOption>(
    `SELECT DISTINCT ${ownerExpr} AS owner_key,
            COALESCE(f.display_name, ${ownerExpr}) AS display_name
       FROM ${spec.from}
       LEFT JOIN governance.fixture_user_owner_map m ON m.owner_key = ${ownerExpr} AND m.active
       LEFT JOIN governance.fixture_users f ON f.fixture_key = m.fixture_key
      WHERE ${ownerExpr} IS NOT NULL AND (${scope})
      ORDER BY display_name`,
    parameters,
  );
}
