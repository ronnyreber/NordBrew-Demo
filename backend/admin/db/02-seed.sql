INSERT INTO governance.roles (role_key, display_name, description) VALUES
    ('ceo', 'Geschäftsführung', 'Unternehmensweite Auswertungen und Freigaben'),
    ('admin_ai_ops', 'Administration Workflows und KI', 'Workflow-, Rollen-, Policy- und Logging-Administration'),
    ('teamlead_sales', 'Teamleitung Sales', 'Steuerung und Freigaben des Sales-Teams'),
    ('teamlead_customer_service', 'Teamleitung Kundendienst und Service', 'Steuerung des Kundendienst- und Service-Teams'),
    ('sales', 'Sales', 'Leads, Accounts, Aufgaben, Angebote und Verträge im eigenen Bereich'),
    ('purchasing', 'Einkauf', 'Lager, Bestellungen, Lieferanten und Einkaufskonditionen'),
    ('customer_service', 'Kundendienst', 'Tickets, Verträge und Geräte von Bestandskunden'),
    ('service_tech', 'Service und Technik', 'Zugewiesene Einsatzaufträge, Geräte und Standorte')
ON CONFLICT (role_key) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    description = EXCLUDED.description;

INSERT INTO governance.fixture_users (fixture_key, display_name, role_key) VALUES
    ('ceo-01', 'Demo Geschäftsführung', 'ceo'),
    ('admin-01', 'Demo AI Operations Admin', 'admin_ai_ops'),
    ('sales-lead-01', 'Demo Teamleitung Sales', 'teamlead_sales'),
    ('service-lead-01', 'Demo Teamleitung Kundendienst und Service', 'teamlead_customer_service'),
    ('sales-01', 'Demo Sales', 'sales'),
    ('sales-02', 'Demo Sales 02', 'sales'),
    ('sales-03', 'Demo Sales 03', 'sales'),
    ('sales-04', 'Demo Sales 04', 'sales'),
    ('sales-05', 'Demo Sales 05', 'sales'),
    ('purchasing-01', 'Demo Einkauf', 'purchasing'),
    ('support-01', 'Demo Kundendienst', 'customer_service'),
    ('service-01', 'Demo Service und Technik', 'service_tech')
ON CONFLICT (fixture_key) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    role_key = EXCLUDED.role_key,
    active = TRUE;


INSERT INTO governance.resources (resource_key, display_name, data_classification) VALUES
    ('role_policies', 'Rollen und Policies', 'technical'),
    ('audit_events', 'Audit-Ereignisse', 'technical'),
    ('team_reports', 'Team-Reports', 'business'),
    ('accounts', 'Kundenkonten', 'personal'),
    ('leads', 'Leads', 'personal'),
    ('offers', 'Angebote', 'business'),
    ('contracts', 'Verträge', 'business'),
    ('product_catalog', 'Produktkatalog', 'business'),
    ('inventory', 'Lagerbestand', 'business'),
    ('purchase_orders', 'Bestellungen Einkauf', 'business'),
    ('tickets', 'Kundendienst-Tickets', 'personal'),
    ('service_orders', 'Service- und Einsatzaufträge', 'personal'),
    ('devices', 'Gerätedaten und Standorte', 'personal')
ON CONFLICT (resource_key) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    data_classification = EXCLUDED.data_classification;

INSERT INTO governance.policies
    (role_key, resource_key, action, decision, scope, visible_fields, reason)
VALUES
    ('ceo', 'team_reports', 'read', 'allow', 'all', ARRAY['team', 'volume', 'status', 'approval_state'], 'Die Geschäftsführung benötigt unternehmensweite Auswertungen.'),
    ('ceo', 'offers', 'approve', 'allow', 'all', ARRAY['account', 'items', 'net_total', 'discount', 'approval_state'], 'Die Geschäftsführung darf Angebote im Rahmen ihrer Zuständigkeit freigeben.'),
    ('ceo', 'service_orders', 'read', 'deny', 'none', ARRAY[]::TEXT[], 'Technische Einsatzdetails gehören nicht zum erforderlichen Standardzugriff der Geschäftsführung.'),

    ('admin_ai_ops', 'role_policies', 'read', 'allow', 'all', ARRAY['role_key', 'resource_key', 'action', 'decision', 'scope', 'visible_fields'], 'Die Administration verwaltet die Governance-Struktur.'),
    ('admin_ai_ops', 'audit_events', 'read', 'allow', 'all', ARRAY['occurred_at', 'correlation_id', 'role_key', 'resource_key', 'action', 'decision', 'reason'], 'Die Administration benötigt technische Nachvollziehbarkeit.'),
    ('admin_ai_ops', 'accounts', 'read', 'deny', 'none', ARRAY[]::TEXT[], 'Technische Administration begründet keinen Vollzugriff auf Kundendaten.'),
    ('admin_ai_ops', 'contracts', 'read', 'deny', 'none', ARRAY[]::TEXT[], 'Vertragsinhalte bleiben fachlich zuständigen Rollen vorbehalten.'),

    ('teamlead_sales', 'team_reports', 'read', 'allow', 'team', ARRAY['team', 'volume', 'status', 'approval_state'], 'Die Teamleitung sieht Kennzahlen des eigenen Teams.'),
    ('teamlead_sales', 'offers', 'approve', 'allow', 'team', ARRAY['account', 'items', 'net_total', 'discount', 'approval_state'], 'Die Teamleitung Sales entscheidet über Freigaben im eigenen Verantwortungsbereich.'),
    ('teamlead_sales', 'tickets', 'read', 'deny', 'none', ARRAY[]::TEXT[], 'Kundendienst-Tickets gehören zum anderen Fachbereich.'),

    ('teamlead_customer_service', 'team_reports', 'read', 'allow', 'team', ARRAY['team', 'volume', 'status', 'approval_state'], 'Die Teamleitung sieht Kennzahlen des eigenen Teams.'),
    ('teamlead_customer_service', 'tickets', 'read', 'allow', 'team', ARRAY['ticket_id', 'account_id', 'status', 'priority', 'summary'], 'Die Teamleitung verantwortet Kundendienst-Tickets des eigenen Teams.'),
    ('teamlead_customer_service', 'offers', 'read', 'deny', 'none', ARRAY[]::TEXT[], 'Sales-Angebote gehören zum anderen Fachbereich.'),

    ('sales', 'leads', 'read', 'allow', 'own', ARRAY['lead_id', 'account_name', 'contact_name', 'need', 'status', 'owner'], 'Sales bearbeitet eigene Leads.'),
    ('sales', 'product_catalog', 'read', 'allow', 'all', ARRAY['product_id', 'name', 'category', 'purchase_price', 'rental_price', 'availability'], 'Sales benötigt Produkt- und Verfügbarkeitsinformationen.'),
    ('sales', 'audit_events', 'read', 'deny', 'none', ARRAY[]::TEXT[], 'Technische Audit-Logs sind kein Standardzugriff für Sales.'),

    ('purchasing', 'inventory', 'read', 'allow', 'all', ARRAY['product_id', 'available', 'minimum_stock', 'reorder_quantity'], 'Einkauf verwaltet Lagerbestände.'),
    ('purchasing', 'purchase_orders', 'read', 'allow', 'all', ARRAY['order_id', 'items', 'quantity', 'supplier', 'delivery_date'], 'Einkauf benötigt Bestell- und Lieferdaten.'),
    ('purchasing', 'offers', 'read', 'deny', 'none', ARRAY[]::TEXT[], 'Angebots- und Vertragskonditionen sind nicht für Einkauf bestimmt.'),

    ('customer_service', 'tickets', 'read', 'allow', 'own', ARRAY['ticket_id', 'account_id', 'status', 'priority', 'summary'], 'Kundendienst bearbeitet zugewiesene Tickets.'),
    ('customer_service', 'contracts', 'read', 'allow', 'own', ARRAY['contract_id', 'account_id', 'service_entitlement', 'status'], 'Kundendienst benötigt Vertrags- und Leistungsanspruchsdaten.'),
    ('customer_service', 'offers', 'read', 'deny', 'none', ARRAY[]::TEXT[], 'Angebote gehören zum Sales-Prozess.'),

    ('service_tech', 'service_orders', 'read', 'allow', 'assigned', ARRAY['order_id', 'appointment', 'location', 'device_id', 'work_scope'], 'Technik benötigt nur zugewiesene Einsatzdaten.'),
    ('service_tech', 'devices', 'read', 'allow', 'assigned', ARRAY['device_id', 'location', 'maintenance_due', 'status'], 'Technik benötigt Gerätedaten für zugewiesene Termine.'),
    ('service_tech', 'offers', 'read', 'deny', 'none', ARRAY[]::TEXT[], 'Preise, Rabatte und Angebote sind für Technik nicht erforderlich.')
ON CONFLICT (role_key, resource_key, action) DO UPDATE SET
    decision = EXCLUDED.decision,
    scope = EXCLUDED.scope,
    visible_fields = EXCLUDED.visible_fields,
    reason = EXCLUDED.reason,
    policy_version = EXCLUDED.policy_version;
