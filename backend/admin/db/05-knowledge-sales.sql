-- Technical metadata for the role-filtered knowledge and document workflows.
-- Business content remains in Google Sheets/Drive; this schema stores no raw
-- customer messages, document bodies, prices, or contract contents.

CREATE SCHEMA IF NOT EXISTS knowledge;

CREATE TABLE IF NOT EXISTS knowledge.source_registry (
    source_id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    source_kind TEXT NOT NULL CHECK (source_kind IN ('sheet', 'drive_doc', 'drive_folder', 'website')),
    drive_file_id TEXT,
    drive_folder_id TEXT,
    sheet_name TEXT,
    department TEXT NOT NULL CHECK (department IN ('sales', 'purchasing', 'customer_service', 'service', 'company')),
    classification TEXT NOT NULL CHECK (classification IN ('public', 'internal', 'restricted')),
    allowed_roles TEXT[] NOT NULL DEFAULT '{}',
    public_fields TEXT[] NOT NULL DEFAULT '{}',
    current_version TEXT,
    valid_from DATE,
    valid_until DATE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS source_registry_department_idx
    ON knowledge.source_registry (department, active);

CREATE TABLE IF NOT EXISTS knowledge.mailbox_routes (
    route_key TEXT PRIMARY KEY,
    department TEXT NOT NULL,
    mailbox TEXT NOT NULL,
    drive_folder_id TEXT,
    drive_folder_path TEXT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO knowledge.source_registry
    (source_id, display_name, source_kind, department, classification, allowed_roles, public_fields, current_version)
VALUES
    ('customer_database', 'NordBrew – Kundendatenbank', 'sheet', 'sales', 'restricted', ARRAY['ceo', 'teamlead_sales', 'sales', 'customer_service'], ARRAY[]::TEXT[], 'sheet-current'),
    ('customer_database_sales', 'NordBrew – Kundendatenbank / Sales-Sicht', 'sheet', 'sales', 'restricted', ARRAY['ceo', 'teamlead_sales', 'sales'], ARRAY['account_id', 'firma', 'status', 'owner', 'opportunity_id', 'phase', 'angebot_id', 'revision', 'freigabe_status', 'dokument_link', 'pdf_link'], 'sheet-current'),
    ('customer_database_support', 'NordBrew – Kundendatenbank / Kundendienst-Sicht', 'sheet', 'customer_service', 'restricted', ARRAY['ceo', 'teamlead_customer_service', 'customer_service'], ARRAY['account_id', 'firma', 'kontakt_id', 'vertrag_id', 'service_paket', 'status', 'ticket_id', 'prioritaet'], 'sheet-current'),
    ('customer_database_service', 'NordBrew – Kundendatenbank / Service-Sicht', 'sheet', 'service', 'restricted', ARRAY['ceo', 'teamlead_customer_service', 'service_tech'], ARRAY['account_id', 'geraet_id', 'vertrag_id', 'modell', 'standort', 'naechste_wartung', 'ticket_id', 'status'], 'sheet-current'),
    ('product_catalog', 'NordBrew – Produktkatalog', 'sheet', 'sales', 'internal', ARRAY['ceo', 'teamlead_sales', 'sales', 'purchasing'], ARRAY['product_id', 'name', 'category', 'rental_price', 'availability'], 'sheet-current'),
    ('inventory', 'NordBrew – Lagerbestand', 'sheet', 'purchasing', 'internal', ARRAY['ceo', 'teamlead_sales', 'purchasing', 'sales'], ARRAY['product_id', 'available'], 'sheet-current'),
    ('supplier_purchase', 'NordBrew – Lieferanten und Einkauf', 'sheet', 'purchasing', 'restricted', ARRAY['ceo', 'purchasing'], ARRAY[]::TEXT[], 'sheet-current'),
    ('order_history', 'NordBrew – Bestellhistorie', 'sheet', 'sales', 'restricted', ARRAY['ceo', 'teamlead_sales', 'sales', 'purchasing'], ARRAY[]::TEXT[], 'sheet-current'),
    ('tickets', 'NordBrew – Tickets', 'sheet', 'customer_service', 'restricted', ARRAY['ceo', 'teamlead_customer_service', 'customer_service', 'service_tech'], ARRAY[]::TEXT[], 'sheet-current'),
    ('sales_offer_templates', 'Sales – Angebotsvorlagen', 'drive_folder', 'sales', 'restricted', ARRAY['ceo', 'teamlead_sales', 'sales'], ARRAY[]::TEXT[], 'folder-current'),
    ('sales_contract_templates', 'Sales – Vertragsvorlagen', 'drive_folder', 'sales', 'restricted', ARRAY['ceo', 'teamlead_sales', 'sales'], ARRAY[]::TEXT[], 'folder-current')
ON CONFLICT (source_id) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    source_kind = EXCLUDED.source_kind,
    department = EXCLUDED.department,
    classification = EXCLUDED.classification,
    allowed_roles = EXCLUDED.allowed_roles,
    public_fields = EXCLUDED.public_fields,
    current_version = EXCLUDED.current_version,
    active = TRUE,
    updated_at = now();

INSERT INTO knowledge.mailbox_routes
    (route_key, department, mailbox, drive_folder_path)
VALUES
    ('sales-draft', 'sales', 'nordbrewvertrieb@gmail.com', 'Sales/Angebote'),
    ('sales-contract-draft', 'sales', 'nordbrewvertrieb@gmail.com', 'Sales/Verträge')
ON CONFLICT (route_key) DO UPDATE SET
    department = EXCLUDED.department,
    mailbox = EXCLUDED.mailbox,
    drive_folder_path = EXCLUDED.drive_folder_path,
    active = TRUE,
    updated_at = now();

CREATE TABLE IF NOT EXISTS knowledge.workflow_draft_runs (
    draft_key TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('offer', 'contract')),
    reference TEXT NOT NULL,
    revision INTEGER NOT NULL CHECK (revision > 0),
    gmail_draft_id TEXT,
    message_id TEXT,
    status TEXT NOT NULL CHECK (status IN ('creating', 'created', 'failed')),
    mailbox TEXT NOT NULL,
    drive_url TEXT,
    pdf_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS workflow_draft_runs_reference_idx
    ON knowledge.workflow_draft_runs (reference, revision);

INSERT INTO governance.resources (resource_key, display_name, data_classification) VALUES
    ('knowledge_sources', 'Wissensquellen-Metadaten', 'technical'),
    ('knowledge_documents', 'Wissensdokumente', 'business'),
    ('workflow_drafts', 'Antwort-, Angebots- und Vertragsentwürfe', 'business'),
    ('approvals', 'Freigaben', 'business'),
    ('tasks', 'Folgeaufgaben und Erinnerungen', 'business')
ON CONFLICT (resource_key) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    data_classification = EXCLUDED.data_classification;

INSERT INTO governance.policies
    (role_key, resource_key, action, decision, scope, visible_fields, reason, policy_version)
VALUES
    ('ceo', 'knowledge_sources', 'read', 'allow', 'all', ARRAY['source_id', 'display_name', 'source_kind', 'department', 'classification', 'current_version'], 'Die Geschäftsführung darf Quellenmetadaten unternehmensweit prüfen.', '2026-11-30'),
    ('admin_ai_ops', 'knowledge_sources', 'read', 'allow', 'all', ARRAY['source_id', 'display_name', 'source_kind', 'department', 'classification', 'current_version'], 'Die Administration benötigt technische Quellenmetadaten, nicht den fachlichen Vollinhalt.', '2026-11-30'),
    ('sales', 'knowledge_sources', 'read', 'allow', 'all', ARRAY['source_id', 'display_name', 'source_kind', 'department', 'classification', 'current_version'], 'Sales darf freigegebene Sales- und Unternehmensquellen abfragen.', '2026-11-30'),
    ('purchasing', 'knowledge_sources', 'read', 'allow', 'all', ARRAY['source_id', 'display_name', 'source_kind', 'department', 'classification', 'current_version'], 'Einkauf darf freigegebene Einkaufs- und Unternehmensquellen abfragen.', '2026-11-30'),
    ('customer_service', 'knowledge_sources', 'read', 'allow', 'all', ARRAY['source_id', 'display_name', 'source_kind', 'department', 'classification', 'current_version'], 'Kundendienst darf freigegebene Service- und Unternehmensquellen abfragen.', '2026-11-30'),
    ('service_tech', 'knowledge_sources', 'read', 'allow', 'all', ARRAY['source_id', 'display_name', 'source_kind', 'department', 'classification', 'current_version'], 'Technik darf freigegebene Servicequellen abfragen.', '2026-11-30'),
    ('teamlead_sales', 'knowledge_documents', 'read', 'allow', 'team', ARRAY['document_id', 'title', 'version', 'valid_from', 'valid_until', 'source'], 'Die Sales-Teamleitung darf Sales-Dokumente ihres Bereichs lesen.', '2026-11-30'),
    ('sales', 'knowledge_documents', 'read', 'allow', 'own', ARRAY['document_id', 'title', 'version', 'valid_from', 'valid_until', 'source'], 'Sales darf freigegebene Sales-Dokumente lesen.', '2026-11-30'),
    ('customer_service', 'knowledge_documents', 'read', 'allow', 'team', ARRAY['document_id', 'title', 'version', 'valid_from', 'valid_until', 'source'], 'Kundendienst darf freigegebene Service-Dokumente lesen.', '2026-11-30'),
    ('purchasing', 'knowledge_documents', 'read', 'allow', 'team', ARRAY['document_id', 'title', 'version', 'valid_from', 'valid_until', 'source'], 'Einkauf darf freigegebene Einkaufs-Dokumente lesen.', '2026-11-30'),
    ('service_tech', 'knowledge_documents', 'read', 'allow', 'assigned', ARRAY['document_id', 'title', 'version', 'valid_from', 'valid_until', 'source'], 'Technik darf zugewiesene Service-Dokumente lesen.', '2026-11-30'),
    ('ceo', 'workflow_drafts', 'read', 'allow', 'all', ARRAY['draft_id', 'kind', 'reference', 'revision', 'status', 'drive_url', 'mailbox'], 'Die Geschäftsführung darf Entwürfe unternehmensweit prüfen.', '2026-11-30'),
    ('teamlead_sales', 'workflow_drafts', 'read', 'allow', 'team', ARRAY['draft_id', 'kind', 'reference', 'revision', 'status', 'drive_url', 'mailbox'], 'Die Sales-Teamleitung prüft Entwürfe ihres Teams.', '2026-11-30'),
    ('sales', 'workflow_drafts', 'create', 'allow', 'own', ARRAY['draft_id', 'kind', 'reference', 'revision', 'status'], 'Sales darf Entwürfe im eigenen Vorgangsbereich vorbereiten.', '2026-11-30'),
    ('sales', 'workflow_drafts', 'read', 'allow', 'own', ARRAY['draft_id', 'kind', 'reference', 'revision', 'status', 'drive_url', 'mailbox'], 'Sales darf eigene Entwürfe und deren Routingstatus prüfen.', '2026-11-30'),
    ('sales', 'workflow_drafts', 'update', 'allow', 'own', ARRAY['draft_id', 'kind', 'reference', 'revision', 'status'], 'Sales darf eigene Entwürfe über validierte Revisionen ändern.', '2026-11-30'),
    ('teamlead_sales', 'approvals', 'approve', 'allow', 'team', ARRAY['approval_id', 'kind', 'reference', 'revision', 'decision', 'decided_at'], 'Die Sales-Teamleitung entscheidet über Freigaben ihres Teams.', '2026-11-30'),
    ('ceo', 'approvals', 'approve', 'allow', 'all', ARRAY['approval_id', 'kind', 'reference', 'revision', 'decision', 'decided_at'], 'Die Geschäftsführung darf Freigaben unternehmensweit erteilen.', '2026-11-30'),
    ('sales', 'approvals', 'approve', 'deny', 'none', ARRAY[]::TEXT[], 'Ersteller dürfen ihre eigenen Angebote nicht freigeben.', '2026-11-30'),
    ('sales', 'contracts', 'create', 'allow', 'own', ARRAY['contract_id', 'account_id', 'offer_id', 'status'], 'Sales darf Verträge aus freigegebenen Angeboten erzeugen.', '2026-11-30'),
    ('teamlead_sales', 'contracts', 'approve', 'allow', 'team', ARRAY['contract_id', 'account_id', 'offer_id', 'status'], 'Die Sales-Teamleitung darf Vertragsentwürfe ihres Teams freigeben.', '2026-11-30'),
    ('ceo', 'contracts', 'approve', 'allow', 'all', ARRAY['contract_id', 'account_id', 'offer_id', 'status'], 'Die Geschäftsführung darf Vertragsentwürfe unternehmensweit freigeben.', '2026-11-30')
ON CONFLICT (role_key, resource_key, action) DO UPDATE SET
    decision = EXCLUDED.decision,
    scope = EXCLUDED.scope,
    visible_fields = EXCLUDED.visible_fields,
    reason = EXCLUDED.reason,
    policy_version = EXCLUDED.policy_version;
