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
    industry TEXT,
    source TEXT,
    first_contact_date DATE,
    last_activity_date DATE,
    compliance_status TEXT,
    notes TEXT,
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
    is_primary BOOLEAN,
    contact_preference TEXT,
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
    service_price NUMERIC(12,2) CHECK (service_price IS NULL OR service_price >= 0),
    rental_months INTEGER CHECK (rental_months IS NULL OR rental_months > 0),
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
    condition_text TEXT,
    valid_from DATE,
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
    purchase_interest BOOLEAN,
    rental_interest BOOLEAN,
    beans_interest BOOLEAN,
    service_contract_interest BOOLEAN,
    employees INTEGER CHECK (employees IS NULL OR employees >= 0),
    discount_percent NUMERIC(5,2) CHECK (discount_percent IS NULL OR discount_percent BETWEEN 0 AND 100),
    probability_percent NUMERIC(5,2) CHECK (probability_percent IS NULL OR probability_percent BETWEEN 0 AND 100),
    created_on DATE,
    expected_close DATE,
    source TEXT,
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
    net_total NUMERIC(12,2) CHECK (net_total IS NULL OR net_total >= 0),
    source_product_name TEXT,
    valid_from DATE,
    product_type TEXT,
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
    contact_id TEXT,
    created_on DATE,
    valid_until DATE,
    max_discount_percent NUMERIC(5,2),
    approval_role TEXT,
    customer_request TEXT,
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
    source_product_name TEXT,
    valid_from DATE,
    product_type TEXT,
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
    contact_id TEXT REFERENCES crm.contacts(contact_id),
    contract_type TEXT,
    status TEXT NOT NULL DEFAULT 'Entwurf',
    owner TEXT,
    start_date DATE,
    term_months INTEGER CHECK (term_months IS NULL OR term_months >= 0),
    end_date DATE,
    termination_notice_months INTEGER CHECK (termination_notice_months IS NULL OR termination_notice_months >= 0),
    renewal TEXT,
    service_package TEXT,
    one_time_net NUMERIC(12,2) CHECK (one_time_net IS NULL OR one_time_net >= 0),
    monthly_net NUMERIC(12,2) CHECK (monthly_net IS NULL OR monthly_net >= 0),
    discount_percent NUMERIC(5,2) CHECK (discount_percent IS NULL OR discount_percent BETWEEN 0 AND 100),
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
    source_product_name TEXT,
    tax_rate_percent NUMERIC(5,2),
    product_type TEXT,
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
    article_id TEXT,
    stock NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (stock >= 0),
    reserved NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (reserved >= 0),
    available NUMERIC(12,2) CHECK (available IS NULL OR available >= 0),
    reorder_level NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (reorder_level >= 0),
    reorder_quantity NUMERIC(12,2) CHECK (reorder_quantity IS NULL OR reorder_quantity > 0),
    location TEXT,
    supplier_id TEXT REFERENCES crm.suppliers(supplier_id),
    lead_time_days INTEGER CHECK (lead_time_days IS NULL OR lead_time_days >= 0),
    last_movement DATE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS crm.orders (
    order_id TEXT PRIMARY KEY,
    customer_id TEXT REFERENCES crm.customers(customer_id),
    account_id TEXT REFERENCES crm.accounts(account_id),
    contract_id TEXT REFERENCES crm.contracts(contract_id),
    order_date DATE,
    order_type TEXT,
    channel TEXT,
    status TEXT NOT NULL DEFAULT 'offen',
    owner TEXT,
    net_total NUMERIC(12,2) CHECK (net_total IS NULL OR net_total >= 0),
    discount_percent NUMERIC(5,2) CHECK (discount_percent IS NULL OR discount_percent BETWEEN 0 AND 100),
    discount_rule TEXT,
    discount_amount NUMERIC(12,2) CHECK (discount_amount IS NULL OR discount_amount >= 0),
    final_net NUMERIC(12,2) CHECK (final_net IS NULL OR final_net >= 0),
    approval_status TEXT,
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
    device_id TEXT,
    category TEXT,
    title TEXT NOT NULL,
    description TEXT,
    channel TEXT,
    status TEXT NOT NULL DEFAULT 'offen',
    priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('niedrig', 'normal', 'hoch', 'kritisch')),
    owner TEXT,
    received_at DATE,
    due_at DATE,
    closed_at DATE,
    resolution TEXT,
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

CREATE TABLE IF NOT EXISTS crm.source_rows (
    source_id TEXT NOT NULL,
    sheet_name TEXT NOT NULL,
    record_key TEXT NOT NULL,
    payload JSONB NOT NULL,
    imported_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (source_id, sheet_name, record_key)
);

CREATE INDEX IF NOT EXISTS source_rows_sheet_idx ON crm.source_rows(source_id, sheet_name);

COMMENT ON SCHEMA crm IS 'Normalized local business data for self-contained mode; connector mode may continue to read Google Sheets.';
COMMENT ON TABLE crm.import_runs IS 'Provenance for local imports; no credentials or document bodies are stored here.';

-- Columns added after the first self-contained demo volume was created. These
-- ALTERs keep the migration safe for existing named volumes.
ALTER TABLE crm.products ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE crm.products ADD COLUMN IF NOT EXISTS target_group TEXT;
ALTER TABLE crm.products ADD COLUMN IF NOT EXISTS valid_from DATE;
ALTER TABLE crm.products ADD COLUMN IF NOT EXISTS service_price NUMERIC(12,2);
ALTER TABLE crm.products ADD COLUMN IF NOT EXISTS rental_months INTEGER;
ALTER TABLE crm.opportunity_positions ADD COLUMN IF NOT EXISTS net_total NUMERIC(12,2);
ALTER TABLE crm.accounts ADD COLUMN IF NOT EXISTS industry TEXT;
ALTER TABLE crm.accounts ADD COLUMN IF NOT EXISTS source TEXT;
ALTER TABLE crm.accounts ADD COLUMN IF NOT EXISTS first_contact_date DATE;
ALTER TABLE crm.accounts ADD COLUMN IF NOT EXISTS last_activity_date DATE;
ALTER TABLE crm.accounts ADD COLUMN IF NOT EXISTS compliance_status TEXT;
ALTER TABLE crm.accounts ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE crm.contacts ADD COLUMN IF NOT EXISTS is_primary BOOLEAN;
ALTER TABLE crm.contacts ADD COLUMN IF NOT EXISTS contact_preference TEXT;
ALTER TABLE crm.opportunities ADD COLUMN IF NOT EXISTS purchase_interest BOOLEAN;
ALTER TABLE crm.opportunities ADD COLUMN IF NOT EXISTS rental_interest BOOLEAN;
ALTER TABLE crm.opportunities ADD COLUMN IF NOT EXISTS beans_interest BOOLEAN;
ALTER TABLE crm.opportunities ADD COLUMN IF NOT EXISTS service_contract_interest BOOLEAN;
ALTER TABLE crm.opportunities ADD COLUMN IF NOT EXISTS employees INTEGER;
ALTER TABLE crm.opportunities ADD COLUMN IF NOT EXISTS discount_percent NUMERIC(5,2);
ALTER TABLE crm.opportunities ADD COLUMN IF NOT EXISTS probability_percent NUMERIC(5,2);
ALTER TABLE crm.opportunities ADD COLUMN IF NOT EXISTS created_on DATE;
ALTER TABLE crm.opportunities ADD COLUMN IF NOT EXISTS expected_close DATE;
ALTER TABLE crm.opportunities ADD COLUMN IF NOT EXISTS source TEXT;
ALTER TABLE crm.opportunity_positions ADD COLUMN IF NOT EXISTS source_product_name TEXT;
ALTER TABLE crm.opportunity_positions ADD COLUMN IF NOT EXISTS valid_from DATE;
ALTER TABLE crm.opportunity_positions ADD COLUMN IF NOT EXISTS product_type TEXT;
ALTER TABLE crm.offers ADD COLUMN IF NOT EXISTS contact_id TEXT;
ALTER TABLE crm.offers ADD COLUMN IF NOT EXISTS created_on DATE;
ALTER TABLE crm.offers ADD COLUMN IF NOT EXISTS valid_until DATE;
ALTER TABLE crm.offers ADD COLUMN IF NOT EXISTS max_discount_percent NUMERIC(5,2);
ALTER TABLE crm.offers ADD COLUMN IF NOT EXISTS approval_role TEXT;
ALTER TABLE crm.offers ADD COLUMN IF NOT EXISTS customer_request TEXT;
ALTER TABLE crm.offer_positions ADD COLUMN IF NOT EXISTS source_product_name TEXT;
ALTER TABLE crm.offer_positions ADD COLUMN IF NOT EXISTS valid_from DATE;
ALTER TABLE crm.offer_positions ADD COLUMN IF NOT EXISTS product_type TEXT;
ALTER TABLE crm.discount_rules ADD COLUMN IF NOT EXISTS condition_text TEXT;
ALTER TABLE crm.discount_rules ADD COLUMN IF NOT EXISTS valid_from DATE;
ALTER TABLE crm.contract_positions ADD COLUMN IF NOT EXISTS source_product_name TEXT;
ALTER TABLE crm.contract_positions ADD COLUMN IF NOT EXISTS tax_rate_percent NUMERIC(5,2);
ALTER TABLE crm.contract_positions ADD COLUMN IF NOT EXISTS product_type TEXT;
ALTER TABLE crm.suppliers ADD COLUMN IF NOT EXISTS company TEXT;
ALTER TABLE crm.suppliers ADD COLUMN IF NOT EXISTS supplier_type TEXT;
ALTER TABLE crm.suppliers ADD COLUMN IF NOT EXISTS contact_name TEXT;
ALTER TABLE crm.suppliers ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE crm.suppliers ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE crm.suppliers ADD COLUMN IF NOT EXISTS street TEXT;
ALTER TABLE crm.suppliers ADD COLUMN IF NOT EXISTS postal_code TEXT;
ALTER TABLE crm.suppliers ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE crm.suppliers ADD COLUMN IF NOT EXISTS country TEXT;
ALTER TABLE crm.suppliers ADD COLUMN IF NOT EXISTS payment_terms_days INTEGER;
ALTER TABLE crm.suppliers ADD COLUMN IF NOT EXISTS discount_percent NUMERIC(5,2);
ALTER TABLE crm.suppliers ADD COLUMN IF NOT EXISTS rating NUMERIC(3,1);
ALTER TABLE crm.suppliers ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE crm.purchase_prices ADD COLUMN IF NOT EXISTS entry_id TEXT;
ALTER TABLE crm.purchase_prices ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE crm.purchase_prices ADD COLUMN IF NOT EXISTS unit TEXT;
ALTER TABLE crm.purchase_prices ADD COLUMN IF NOT EXISTS minimum_quantity NUMERIC(12,2);
ALTER TABLE crm.purchase_prices ADD COLUMN IF NOT EXISTS lead_time_days INTEGER;
ALTER TABLE crm.contracts ADD COLUMN IF NOT EXISTS contact_id TEXT;
ALTER TABLE crm.contracts ADD COLUMN IF NOT EXISTS contract_type TEXT;
ALTER TABLE crm.contracts ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE crm.contracts ADD COLUMN IF NOT EXISTS term_months INTEGER;
ALTER TABLE crm.contracts ADD COLUMN IF NOT EXISTS end_date DATE;
ALTER TABLE crm.contracts ADD COLUMN IF NOT EXISTS termination_notice_months INTEGER;
ALTER TABLE crm.contracts ADD COLUMN IF NOT EXISTS renewal TEXT;
ALTER TABLE crm.contracts ADD COLUMN IF NOT EXISTS service_package TEXT;
ALTER TABLE crm.contracts ADD COLUMN IF NOT EXISTS one_time_net NUMERIC(12,2);
ALTER TABLE crm.contracts ADD COLUMN IF NOT EXISTS monthly_net NUMERIC(12,2);
ALTER TABLE crm.contracts ADD COLUMN IF NOT EXISTS discount_percent NUMERIC(5,2);
ALTER TABLE crm.inventory ADD COLUMN IF NOT EXISTS article_id TEXT;
ALTER TABLE crm.inventory ADD COLUMN IF NOT EXISTS reserved NUMERIC(12,2) NOT NULL DEFAULT 0;
ALTER TABLE crm.inventory ADD COLUMN IF NOT EXISTS available NUMERIC(12,2);
ALTER TABLE crm.inventory ADD COLUMN IF NOT EXISTS location TEXT;
ALTER TABLE crm.inventory ADD COLUMN IF NOT EXISTS supplier_id TEXT;
ALTER TABLE crm.inventory ADD COLUMN IF NOT EXISTS lead_time_days INTEGER;
ALTER TABLE crm.inventory ADD COLUMN IF NOT EXISTS last_movement DATE;
ALTER TABLE crm.orders ADD COLUMN IF NOT EXISTS contract_id TEXT;
ALTER TABLE crm.orders ADD COLUMN IF NOT EXISTS order_date DATE;
ALTER TABLE crm.orders ADD COLUMN IF NOT EXISTS order_type TEXT;
ALTER TABLE crm.orders ADD COLUMN IF NOT EXISTS channel TEXT;
ALTER TABLE crm.orders ADD COLUMN IF NOT EXISTS discount_rule TEXT;
ALTER TABLE crm.orders ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(12,2);
ALTER TABLE crm.orders ADD COLUMN IF NOT EXISTS final_net NUMERIC(12,2);
ALTER TABLE crm.orders ADD COLUMN IF NOT EXISTS approval_status TEXT;
ALTER TABLE crm.tickets ADD COLUMN IF NOT EXISTS device_id TEXT;
ALTER TABLE crm.tickets ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE crm.tickets ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE crm.tickets ADD COLUMN IF NOT EXISTS channel TEXT;
ALTER TABLE crm.tickets ADD COLUMN IF NOT EXISTS received_at DATE;
ALTER TABLE crm.tickets ADD COLUMN IF NOT EXISTS due_at DATE;
ALTER TABLE crm.tickets ADD COLUMN IF NOT EXISTS closed_at DATE;
ALTER TABLE crm.tickets ADD COLUMN IF NOT EXISTS resolution TEXT;

CREATE TABLE IF NOT EXISTS crm.devices (
    device_id TEXT PRIMARY KEY,
    account_id TEXT REFERENCES crm.accounts(account_id),
    contract_id TEXT REFERENCES crm.contracts(contract_id),
    product_id TEXT REFERENCES crm.products(product_id),
    model TEXT,
    serial_number TEXT,
    location TEXT,
    installed_at DATE,
    last_maintenance DATE,
    next_maintenance DATE,
    status TEXT NOT NULL DEFAULT 'in Betrieb',
    UNIQUE (serial_number)
);

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'contracts_contact_id_fkey') THEN
        ALTER TABLE crm.contracts ADD CONSTRAINT contracts_contact_id_fkey FOREIGN KEY (contact_id) REFERENCES crm.contacts(contact_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'inventory_supplier_id_fkey') THEN
        ALTER TABLE crm.inventory ADD CONSTRAINT inventory_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES crm.suppliers(supplier_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'orders_contract_id_fkey') THEN
        ALTER TABLE crm.orders ADD CONSTRAINT orders_contract_id_fkey FOREIGN KEY (contract_id) REFERENCES crm.contracts(contract_id);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'tickets_device_id_fkey') THEN
        ALTER TABLE crm.tickets ADD CONSTRAINT tickets_device_id_fkey FOREIGN KEY (device_id) REFERENCES crm.devices(device_id);
    END IF;
END $$;
