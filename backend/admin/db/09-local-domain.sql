-- Normalized local domain model for the self-contained branch.
--
-- Google Sheets remain the connector-mode source of truth. In local mode this
-- schema is the source of truth for structured business data. The legacy
-- local_knowledge_records table remains as a read-compatible import envelope
-- until all older volumes have been migrated.

CREATE SCHEMA IF NOT EXISTS crm;

CREATE TABLE IF NOT EXISTS crm.customers (
    customer_id TEXT PRIMARY KEY,
    company TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'aktiv',
    owner TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (btrim(customer_id) <> ''),
    CHECK (btrim(company) <> '')
);

CREATE TABLE IF NOT EXISTS crm.accounts (
    account_id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL REFERENCES crm.customers(customer_id),
    company TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'aktiv',
    owner TEXT,
    employees INTEGER CHECK (employees IS NULL OR employees >= 0),
    website TEXT,
    street TEXT,
    postal_code TEXT,
    city TEXT,
    country TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (btrim(account_id) <> ''),
    CHECK (btrim(company) <> '')
);

CREATE INDEX IF NOT EXISTS accounts_customer_idx ON crm.accounts(customer_id);
CREATE INDEX IF NOT EXISTS accounts_owner_idx ON crm.accounts(owner);

CREATE TABLE IF NOT EXISTS crm.contacts (
    contact_id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL REFERENCES crm.customers(customer_id),
    account_id TEXT REFERENCES crm.accounts(account_id),
    first_name TEXT,
    last_name TEXT,
    email TEXT,
    phone TEXT,
    role_title TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (customer_id, email)
);

CREATE INDEX IF NOT EXISTS contacts_account_idx ON crm.contacts(account_id);

CREATE TABLE IF NOT EXISTS crm.products (
    product_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    summary TEXT,
    people_from INTEGER CHECK (people_from IS NULL OR people_from >= 0),
    people_to INTEGER CHECK (people_to IS NULL OR people_to >= people_from),
    purchase_price NUMERIC(12,2) CHECK (purchase_price IS NULL OR purchase_price >= 0),
    rental_price NUMERIC(12,2) CHECK (rental_price IS NULL OR rental_price >= 0),
    availability TEXT,
    unit TEXT,
    tax_rate_percent NUMERIC(5,2) CHECK (tax_rate_percent IS NULL OR tax_rate_percent BETWEEN 0 AND 100),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (btrim(product_id) <> ''),
    CHECK (btrim(name) <> '')
);

CREATE TABLE IF NOT EXISTS crm.discount_rules (
    rule_id TEXT PRIMARY KEY,
    category TEXT NOT NULL,
    volume_from NUMERIC(12,2) NOT NULL CHECK (volume_from >= 0),
    volume_to NUMERIC(12,2) CHECK (volume_to IS NULL OR volume_to >= volume_from),
    approval_from_percent NUMERIC(5,2) NOT NULL CHECK (approval_from_percent BETWEEN 0 AND 100),
    max_discount_percent NUMERIC(5,2) NOT NULL CHECK (max_discount_percent BETWEEN 0 AND 100),
    approval_role TEXT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (category, volume_from, volume_to)
);

CREATE TABLE IF NOT EXISTS crm.opportunities (
    opportunity_id TEXT PRIMARY KEY,
    customer_id TEXT REFERENCES crm.customers(customer_id),
    account_id TEXT REFERENCES crm.accounts(account_id),
    title TEXT NOT NULL,
    phase TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'offen',
    owner TEXT,
    notes TEXT,
    expected_value NUMERIC(12,2) CHECK (expected_value IS NULL OR expected_value >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (btrim(opportunity_id) <> ''),
    CHECK (btrim(title) <> '')
);

CREATE INDEX IF NOT EXISTS opportunities_owner_idx ON crm.opportunities(owner);
CREATE INDEX IF NOT EXISTS opportunities_phase_idx ON crm.opportunities(phase, status);

CREATE TABLE IF NOT EXISTS crm.opportunity_positions (
    position_id TEXT PRIMARY KEY,
    opportunity_id TEXT NOT NULL REFERENCES crm.opportunities(opportunity_id) ON DELETE CASCADE,
    product_id TEXT NOT NULL REFERENCES crm.products(product_id),
    quantity NUMERIC(12,2) NOT NULL CHECK (quantity > 0),
    unit TEXT,
    purchase_price NUMERIC(12,2) CHECK (purchase_price IS NULL OR purchase_price >= 0),
    rental_price NUMERIC(12,2) CHECK (rental_price IS NULL OR rental_price >= 0),
    service_price NUMERIC(12,2) CHECK (service_price IS NULL OR service_price >= 0),
    rental_months INTEGER CHECK (rental_months IS NULL OR rental_months > 0),
    discount_percent NUMERIC(5,2) CHECK (discount_percent IS NULL OR discount_percent BETWEEN 0 AND 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (opportunity_id, position_id)
);

CREATE TABLE IF NOT EXISTS crm.offers (
    offer_id TEXT NOT NULL,
    revision INTEGER NOT NULL CHECK (revision > 0),
    opportunity_id TEXT REFERENCES crm.opportunities(opportunity_id),
    customer_id TEXT REFERENCES crm.customers(customer_id),
    account_id TEXT REFERENCES crm.accounts(account_id),
    status TEXT NOT NULL DEFAULT 'Entwurf',
    approval_status TEXT,
    approved_by TEXT,
    approved_at TIMESTAMPTZ,
    approval_note TEXT,
    owner TEXT,
    title TEXT,
    net_total NUMERIC(12,2) CHECK (net_total IS NULL OR net_total >= 0),
    discount_percent NUMERIC(5,2) CHECK (discount_percent IS NULL OR discount_percent BETWEEN 0 AND 100),
    discount_rule TEXT,
    document_link TEXT,
    pdf_link TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (offer_id, revision),
    CHECK (btrim(offer_id) <> '')
);

CREATE INDEX IF NOT EXISTS offers_owner_idx ON crm.offers(owner);
CREATE INDEX IF NOT EXISTS offers_status_idx ON crm.offers(status, approval_status);

CREATE TABLE IF NOT EXISTS crm.offer_positions (
    position_id TEXT PRIMARY KEY,
    offer_id TEXT NOT NULL,
    revision INTEGER NOT NULL,
    product_id TEXT NOT NULL REFERENCES crm.products(product_id),
    quantity NUMERIC(12,2) NOT NULL CHECK (quantity > 0),
    unit TEXT,
    purchase_price NUMERIC(12,2) CHECK (purchase_price IS NULL OR purchase_price >= 0),
    rental_price NUMERIC(12,2) CHECK (rental_price IS NULL OR rental_price >= 0),
    service_price NUMERIC(12,2) CHECK (service_price IS NULL OR service_price >= 0),
    rental_months INTEGER CHECK (rental_months IS NULL OR rental_months > 0),
    net_total NUMERIC(12,2) CHECK (net_total IS NULL OR net_total >= 0),
    FOREIGN KEY (offer_id, revision) REFERENCES crm.offers(offer_id, revision) ON DELETE CASCADE,
    UNIQUE (offer_id, revision, position_id)
);

CREATE TABLE IF NOT EXISTS crm.contracts (
    contract_id TEXT PRIMARY KEY,
    revision INTEGER NOT NULL DEFAULT 1 CHECK (revision > 0),
    offer_id TEXT,
    offer_revision INTEGER,
    customer_id TEXT NOT NULL REFERENCES crm.customers(customer_id),
    account_id TEXT REFERENCES crm.accounts(account_id),
    status TEXT NOT NULL DEFAULT 'Entwurf',
    owner TEXT,
    maintenance_next DATE,
    document_link TEXT,
    pdf_link TEXT,
    signed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    FOREIGN KEY (offer_id, offer_revision) REFERENCES crm.offers(offer_id, revision),
    CHECK ((offer_id IS NULL AND offer_revision IS NULL) OR (offer_id IS NOT NULL AND offer_revision IS NOT NULL)),
    CHECK (btrim(contract_id) <> '')
);

CREATE TABLE IF NOT EXISTS crm.contract_positions (
    position_id TEXT PRIMARY KEY,
    contract_id TEXT NOT NULL REFERENCES crm.contracts(contract_id) ON DELETE CASCADE,
    product_id TEXT NOT NULL REFERENCES crm.products(product_id),
    quantity NUMERIC(12,2) NOT NULL CHECK (quantity > 0),
    unit TEXT,
    purchase_price NUMERIC(12,2) CHECK (purchase_price IS NULL OR purchase_price >= 0),
    rental_price NUMERIC(12,2) CHECK (rental_price IS NULL OR rental_price >= 0),
    service_price NUMERIC(12,2) CHECK (service_price IS NULL OR service_price >= 0),
    rental_months INTEGER CHECK (rental_months IS NULL OR rental_months > 0),
    net_total NUMERIC(12,2) CHECK (net_total IS NULL OR net_total >= 0),
    UNIQUE (contract_id, position_id)
);

CREATE TABLE IF NOT EXISTS crm.suppliers (
    supplier_id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'aktiv',
    lead_time_days INTEGER CHECK (lead_time_days IS NULL OR lead_time_days >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS crm.purchase_prices (
    supplier_id TEXT NOT NULL REFERENCES crm.suppliers(supplier_id) ON DELETE CASCADE,
    product_id TEXT NOT NULL REFERENCES crm.products(product_id),
    price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
    valid_from DATE,
    valid_until DATE,
    PRIMARY KEY (supplier_id, product_id),
    CHECK (valid_until IS NULL OR valid_from IS NULL OR valid_until >= valid_from)
);

CREATE TABLE IF NOT EXISTS crm.inventory (
    product_id TEXT PRIMARY KEY REFERENCES crm.products(product_id),
    stock NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (stock >= 0),
    reorder_level NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (reorder_level >= 0),
    reorder_quantity NUMERIC(12,2) CHECK (reorder_quantity IS NULL OR reorder_quantity > 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS crm.orders (
    order_id TEXT PRIMARY KEY,
    customer_id TEXT REFERENCES crm.customers(customer_id),
    account_id TEXT REFERENCES crm.accounts(account_id),
    status TEXT NOT NULL DEFAULT 'offen',
    owner TEXT,
    net_total NUMERIC(12,2) CHECK (net_total IS NULL OR net_total >= 0),
    discount_percent NUMERIC(5,2) CHECK (discount_percent IS NULL OR discount_percent BETWEEN 0 AND 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS crm.order_positions (
    position_id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL REFERENCES crm.orders(order_id) ON DELETE CASCADE,
    product_id TEXT NOT NULL REFERENCES crm.products(product_id),
    quantity NUMERIC(12,2) NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(12,2) CHECK (unit_price IS NULL OR unit_price >= 0),
    net_total NUMERIC(12,2) CHECK (net_total IS NULL OR net_total >= 0)
);

CREATE TABLE IF NOT EXISTS crm.tickets (
    ticket_id TEXT PRIMARY KEY,
    customer_id TEXT REFERENCES crm.customers(customer_id),
    account_id TEXT REFERENCES crm.accounts(account_id),
    contact_id TEXT REFERENCES crm.contacts(contact_id),
    contract_id TEXT REFERENCES crm.contracts(contract_id),
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'offen',
    priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('niedrig', 'normal', 'hoch', 'kritisch')),
    owner TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS crm.templates (
    template_id TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('offer', 'contract')),
    name TEXT NOT NULL,
    format TEXT NOT NULL,
    status TEXT NOT NULL,
    source_path TEXT,
    version TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS crm.import_runs (
    import_id BIGSERIAL PRIMARY KEY,
    source_name TEXT NOT NULL,
    source_version TEXT NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('fixture', 'connector_export', 'manual')),
    imported_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    row_counts JSONB NOT NULL DEFAULT '{}'::jsonb,
    UNIQUE (source_name, source_version)
);

COMMENT ON SCHEMA crm IS 'Normalized local business data for self-contained mode; connector mode may continue to read Google Sheets.';
COMMENT ON TABLE crm.import_runs IS 'Provenance for local imports; no credentials or document bodies are stored here.';
