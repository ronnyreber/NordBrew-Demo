import { query } from "./db";

/**
 * Read access to the business data. Every list is limited, because the demo
 * data set holds several hundred rows and the lists have no paging yet.
 */
const LIMIT = 500;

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

export function listAccounts() {
  return query<AccountRow>(
    `SELECT a.account_id, a.customer_id, a.company, a.city, a.employees, a.status, a.owner
       FROM crm.accounts a
      ORDER BY a.company, a.account_id
      LIMIT ${LIMIT}`,
  );
}

export function listOpportunities() {
  return query<OpportunityRow>(
    `SELECT o.opportunity_id, o.title, a.company, o.phase, o.status,
            o.expected_value, o.probability_percent, o.expected_close, o.owner
       FROM crm.opportunities o
       LEFT JOIN crm.accounts a ON a.account_id = o.account_id
      ORDER BY o.expected_close NULLS LAST, o.opportunity_id
      LIMIT ${LIMIT}`,
  );
}

export function listContracts() {
  return query<ContractRow>(
    `SELECT c.contract_id, a.company, c.contract_type, c.status,
            c.start_date, c.end_date, c.one_time_net, c.monthly_net, c.owner
       FROM crm.contracts c
       LEFT JOIN crm.accounts a ON a.account_id = c.account_id
      ORDER BY c.start_date DESC NULLS LAST, c.contract_id
      LIMIT ${LIMIT}`,
  );
}

export function listProducts() {
  return query<ProductRow>(
    `SELECT p.product_id, p.name, p.category, p.unit,
            p.purchase_price, p.rental_price, p.service_price, p.active
       FROM crm.products p
      ORDER BY p.category, p.product_id
      LIMIT ${LIMIT}`,
  );
}
