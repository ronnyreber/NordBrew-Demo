-- Local, versioned template content for the self-contained demo.

ALTER TABLE crm.templates ADD COLUMN IF NOT EXISTS content_html TEXT;

CREATE TABLE IF NOT EXISTS crm.template_versions (
    template_id TEXT NOT NULL REFERENCES crm.templates(template_id),
    version_number INTEGER NOT NULL CHECK (version_number > 0),
    content_html TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('aktiv', 'archiviert')),
    source_version INTEGER,
    change_reason TEXT NOT NULL,
    changed_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (template_id, version_number)
);

CREATE INDEX IF NOT EXISTS template_versions_created_idx
    ON crm.template_versions (template_id, created_at DESC);

UPDATE crm.templates
   SET version = COALESCE(NULLIF(btrim(version), ''), '1'),
       content_html = COALESCE(
           NULLIF(content_html, ''),
           CASE kind
               WHEN 'offer' THEN '<!-- NordBrew Demo-Vorlage: Angebotsinhalt -->\n<h1>{{offer_title}}</h1>\n<p>Account: {{company}}</p>\n<p>Vorgang: {{opportunity_id}}</p>\n<h2>Positionen</h2>\n<p>{{positions}}</p>\n<p>Netto gesamt: {{net_total}}</p>'
               ELSE '<!-- NordBrew Demo-Vorlage: Vertragsinhalt -->\n<h1>{{contract_title}}</h1>\n<p>Account: {{company}}</p>\n<p>Quelle: Angebot {{offer_id}}, Revision {{offer_revision}}</p>\n<p>Vertragsbeginn: {{start_date}}</p>\n<p>Konditionen: {{terms}}</p>'
           END
       ),
       updated_at = now();

INSERT INTO crm.template_versions
    (template_id, version_number, content_html, status, change_reason, changed_by)
SELECT template_id, 1, content_html, 'aktiv', 'Initialer lokaler Demo-Inhalt', 'system'
  FROM crm.templates
 WHERE content_html IS NOT NULL
ON CONFLICT (template_id, version_number) DO NOTHING;
