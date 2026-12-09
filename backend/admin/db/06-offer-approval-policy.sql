-- Policy rows for the Discord offer-approval gate.
-- Discord IDs and user mappings stay outside the repository.

INSERT INTO governance.resources (resource_key, display_name, data_classification)
VALUES
    ('discounts', 'Rabattentscheidungen', 'business'),
    ('offer_dispatch', 'Versandfreigabe von Angeboten', 'business')
ON CONFLICT (resource_key) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    data_classification = EXCLUDED.data_classification;

INSERT INTO governance.policies
    (role_key, resource_key, action, decision, scope, visible_fields, reason, policy_version)
VALUES
    ('sales', 'offers', 'create', 'allow', 'own', ARRAY['offer_id', 'account_id', 'opportunity_id', 'revision', 'status'],
        'Sales darf eigene Angebotsentwürfe anlegen.', '2026-12-09'),
    ('sales', 'offers', 'read', 'allow', 'own', ARRAY['offer_id', 'account_id', 'opportunity_id', 'revision', 'status', 'document_link', 'pdf_link'],
        'Sales darf eigene Angebote und deren Dokumente lesen.', '2026-12-09'),
    ('sales', 'offers', 'update', 'allow', 'own', ARRAY['offer_id', 'revision', 'discount_percent', 'approval_status', 'document_link', 'pdf_link'],
        'Sales darf eigene Angebotsrevisionen über den Revisionsworkflow aktualisieren.', '2026-12-09'),
    ('teamlead_sales', 'offers', 'read', 'allow', 'team', ARRAY['offer_id', 'account_id', 'opportunity_id', 'revision', 'status', 'document_link', 'pdf_link'],
        'Die Sales-Teamleitung darf Angebote ihres Teams prüfen.', '2026-12-09'),
    ('ceo', 'offers', 'read', 'allow', 'all', ARRAY['offer_id', 'account_id', 'opportunity_id', 'revision', 'status', 'document_link', 'pdf_link'],
        'Die Geschäftsführung darf Angebote unternehmensweit prüfen.', '2026-12-09'),
    ('sales', 'discounts', 'approve', 'deny', 'none', ARRAY[]::TEXT[],
        'Sales darf keine Rabattfreigabe erteilen.', '2026-12-08'),
    ('teamlead_sales', 'discounts', 'approve', 'allow', 'team',
        ARRAY['offer_id', 'revision', 'discount_percent', 'decision', 'decided_at'],
        'Die Teamleitung Sales entscheidet über Rabattfreigaben im eigenen Team.', '2026-12-08'),
    ('ceo', 'discounts', 'approve', 'allow', 'all',
        ARRAY['offer_id', 'revision', 'discount_percent', 'decision', 'decided_at'],
        'Die Geschäftsführung entscheidet über Rabattfreigaben unternehmensweit.', '2026-12-08'),
    ('sales', 'offer_dispatch', 'approve', 'allow', 'own',
        ARRAY['offer_id', 'revision', 'decision', 'decided_at'],
        'Sales darf eigene rabattfreie oder freigegebene Angebote versandseitig freigeben.', '2026-12-08'),
    ('teamlead_sales', 'offer_dispatch', 'approve', 'allow', 'team',
        ARRAY['offer_id', 'revision', 'decision', 'decided_at'],
        'Die Teamleitung Sales darf Versandfreigaben im Team erteilen.', '2026-12-08'),
    ('ceo', 'offer_dispatch', 'approve', 'allow', 'all',
        ARRAY['offer_id', 'revision', 'decision', 'decided_at'],
        'Die Geschäftsführung darf Versandfreigaben unternehmensweit erteilen.', '2026-12-08')
ON CONFLICT (role_key, resource_key, action) DO UPDATE SET
    decision = EXCLUDED.decision,
    scope = EXCLUDED.scope,
    visible_fields = EXCLUDED.visible_fields,
    reason = EXCLUDED.reason,
    policy_version = EXCLUDED.policy_version;
