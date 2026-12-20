CREATE EXTENSION IF NOT EXISTS vector;
ALTER TABLE knowledge.source_registry DROP CONSTRAINT IF EXISTS source_registry_source_kind_check;
ALTER TABLE knowledge.source_registry ADD CONSTRAINT source_registry_source_kind_check
  CHECK (source_kind IN ('sheet','drive_doc','drive_folder','website','local_markdown','crm_view'));

CREATE TABLE IF NOT EXISTS knowledge.rag_sections (
  source_id text REFERENCES knowledge.source_registry ON DELETE CASCADE,
  version text NOT NULL,
  locale text NOT NULL,
  section text NOT NULL,
  heading text NOT NULL,
  content text NOT NULL,
  checksum text NOT NULL,
  search tsvector NOT NULL,
  model text,
  embedding vector,
  PRIMARY KEY (source_id, version, locale, section)
);
CREATE INDEX IF NOT EXISTS rag_search_idx ON knowledge.rag_sections USING gin(search);
CREATE TABLE IF NOT EXISTS knowledge.rag_requests (
  id uuid PRIMARY KEY,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '10 minutes'
);
CREATE TABLE IF NOT EXISTS knowledge.rag_refs (
  ref uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid REFERENCES knowledge.rag_requests ON DELETE CASCADE,
  session_hash text NOT NULL,
  fixture text NOT NULL,
  role_key text NOT NULL,
  lookup jsonb NOT NULL,
  fingerprint text NOT NULL
);
CREATE INDEX IF NOT EXISTS rag_expiry ON knowledge.rag_requests(expires_at);
INSERT INTO knowledge.source_registry
  (source_id, display_name, source_kind, department, classification, allowed_roles, current_version)
VALUES ('discount_rules','Rabattmatrix','crm_view','sales','restricted',ARRAY['sales','teamlead_sales','ceo'],'live'),
       ('rag_tasks','Eigene Aufgaben','crm_view','company','restricted',
        ARRAY['sales','teamlead_sales','customer_service','teamlead_customer_service','service_tech','purchasing','ceo','admin_ai_ops'],'live'),
       ('rag_inbox','Posteingang','crm_view','company','restricted',ARRAY['sales','customer_service','teamlead_sales'],'live'),
       ('rag_contracts','Vertragsprüfung','crm_view','sales','restricted',ARRAY['sales','teamlead_sales'],'live'),
       ('rag_followup','Wiedervorlage','crm_view','sales','restricted',ARRAY['sales'],'live'),
       ('rag_offers','Angebotsrevision','crm_view','sales','restricted',ARRAY['sales','teamlead_sales','ceo'],'live')
ON CONFLICT (source_id) DO NOTHING;

-- Dedicated read projections. Never grant general offer or workflow permissions.
INSERT INTO governance.resources(resource_key, display_name, data_classification) VALUES
  ('rag_guides','RAG · Leitfäden','business'),
  ('rag_tasks','RAG · Eigene Aufgaben','business'),
  ('rag_inbox','RAG · Zugeordnete Eingangsmails','business'),
  ('rag_contracts','RAG · Vertragsprüfung','business'),
  ('rag_followup','RAG · Wiedervorlage','business'),
  ('rag_offers','RAG · Angebotsprüfung','business'),
  ('rag_rules','RAG · Rabattmatrix','business'),
  ('rag_products','RAG · Nettokaufpreis','business')
ON CONFLICT DO NOTHING;
INSERT INTO governance.policies(role_key,resource_key,action,decision,scope,visible_fields,reason,policy_version)
SELECT role_key,resource_key,'read','allow',
  CASE WHEN resource_key IN ('rag_tasks','rag_inbox') THEN 'own'
       WHEN resource_key IN ('rag_offers','rag_contracts','rag_followup') AND role_key='sales' THEN 'own'
       WHEN resource_key IN ('rag_offers','rag_contracts') AND role_key='teamlead_sales' THEN 'team' ELSE 'all' END,
  fields,'RAG pilot with separate source and ownership checks','rag-1'
FROM governance.roles CROSS JOIN (VALUES
  ('rag_guides',ARRAY['heading','content','version']),
  ('rag_tasks',ARRAY['due_id','entity_id','kind','due_at','recipient','status']),
  ('rag_inbox',ARRAY['triage_id','category','account_id','received_at','status','contact_preference','product_id']),
  ('rag_contracts',ARRAY['contract_id','revision','status','service_package','created_at','drafted_at','sent_at','signed_at','offer_id','offer_revision']),
  ('rag_followup',ARRAY['offer_id','revision','status','valid_until','updated_at','drafted_at','sent_at','contact_preference','due_at']),
  ('rag_offers',ARRAY['offer_id','revision','approval_status','positions','purchase_price']),
  ('rag_rules',ARRAY['rule_id','volume','approval_from_percent','max_discount_percent','approval_role']),
  ('rag_products',ARRAY['product_id','name','purchase_price'])
) AS projections(resource_key,fields)
WHERE resource_key IN ('rag_tasks','rag_guides') AND role_key IN
        ('sales','teamlead_sales','customer_service','teamlead_customer_service','service_tech','purchasing','ceo','admin_ai_ops')
   OR resource_key='rag_inbox' AND role_key IN ('sales','customer_service','teamlead_sales')
   OR resource_key IN ('rag_offers','rag_rules','rag_products') AND role_key IN ('sales','teamlead_sales','ceo')
   OR resource_key='rag_contracts' AND role_key IN ('sales','teamlead_sales')
   OR resource_key='rag_followup' AND role_key='sales'
ON CONFLICT DO NOTHING;

CREATE INDEX IF NOT EXISTS rag_mailbox_idx ON intake.email_triage(mailbox, owner, received_at DESC);
