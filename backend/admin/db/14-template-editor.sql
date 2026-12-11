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
               ELSE '<!-- NordBrew Demo-Vorlage: Vertragsinhalt, abgeglichen mit Google Drive -->\n<p>NordBrew Coffee GmbH · Chausseestraße 112 · 10115 Berlin-Mitte · 030 5550 1180 · nordbrewvertrieb@gmail.com</p>\n<p>{{status_hinweis}}</p>\n<p>{{kunde_firma}}</p>\n<p>{{kontakt_anrede}} {{kontakt_vorname}} {{kontakt_nachname}}</p>\n<p>{{kunde_strasse}}</p>\n<p>{{kunde_plz}} {{kunde_ort}}</p>\n<h1>Vertrag {{vertrag_id}}</h1>\n<table><tbody><tr><th>Vertragsnummer</th><td>{{vertrag_id}} (Revision {{revision_id}})</td></tr><tr><th>Vertragsart</th><td>{{vertrag_typ}}</td></tr><tr><th>Datum</th><td>{{erstellt_am}}</td></tr><tr><th>Grundlage</th><td>Angebot {{angebot_id}} vom {{angebot_datum}}</td></tr><tr><th>Kundennummer</th><td>{{customer_id}}</td></tr><tr><th>Ihr Ansprechpartner</th><td>{{owner_name}}, {{owner_email}}, {{owner_telefon}}</td></tr></tbody></table>\n<h2>Vertragsparteien</h2>\n<p>Auftragnehmerin: NordBrew Coffee GmbH, Chausseestraße 112, 10115 Berlin-Mitte, vertreten durch die Geschäftsführung, Amtsgericht Berlin-Charlottenburg HRB 000000 B, USt-IdNr. DE000000000.</p>\n<p>Auftraggeberin: {{kunde_firma}}, {{kunde_strasse}}, {{kunde_plz}} {{kunde_ort}}, {{kunde_land}}, Kundennummer {{customer_id}}.</p>\n<h2>§ 1 Vertragsgegenstand</h2>\n<p>Die Auftragnehmerin liefert und betreibt die nachstehend aufgeführten Leistungen. Grundlage ist das freigegebene Angebot {{angebot_id}} in der Revision {{angebot_revision}}.</p>\n<table><thead><tr><th>Pos.</th><th>Produkt</th><th>Menge</th><th>Einheit</th><th>Art</th><th>Laufzeit</th><th>Einzelpreis netto</th><th>Position netto</th></tr></thead><tbody><tr><td>{{pos_nr}}</td><td>{{pos_produkt}}</td><td>{{pos_menge}}</td><td>{{pos_einheit}}</td><td>{{pos_art}}</td><td>{{pos_laufzeit}}</td><td>{{pos_einzelpreis_netto}}</td><td>{{pos_position_netto}}</td></tr></tbody></table>\n<p>Aufstellungsort der Geräte: {{aufstellungsort}}.</p>\n<h2>§ 2 Preise und Zahlungsbedingungen</h2>\n<p>Einmalige Leistungen netto</p><p>{{einmalig_netto}}</p>\n<p>Rabatt ({{rabatt_prozent}})</p><p>− {{rabatt_betrag}}</p>\n<p>Einmalig netto nach Rabatt</p><p>{{einmalig_netto_rabattiert}}</p>\n<p>zzgl. 19 % Mehrwertsteuer auf {{einmalig_netto_19}}</p><p>{{einmalig_mwst_19}}</p>\n<p>zzgl. 7 % Mehrwertsteuer auf {{einmalig_netto_7}}</p><p>{{einmalig_mwst_7}}</p>\n<p>Einmalig brutto</p><p>{{einmalig_brutto}}</p>\n<p>Monatliche Miete netto</p><p>{{miete_monat_netto}}</p>\n<p>Monatlicher Servicebeitrag netto</p><p>{{service_monat_netto}}</p>\n<p>Monatlich netto</p><p>{{monatlich_netto}}</p>\n<p>zzgl. 19 % Mehrwertsteuer</p><p>{{monatlich_mwst_19}}</p>\n<p>Monatlich brutto</p><p>{{monatlich_brutto}}</p>\n<p>Alle Preise in Euro. Einmalige Leistungen sind innerhalb von {{zahlungsziel_tage}} Tagen nach Rechnungseingang ohne Abzug fällig. Monatliche Beträge werden zum dritten Werktag des Monats im Voraus per SEPA-Lastschrift eingezogen; das Mandat ist Anlage dieses Vertrags. Bohnen und Verbrauchsmaterial werden nach Lieferung gesondert abgerechnet und mit 7 % Mehrwertsteuer ausgewiesen.</p>\n<h2>§ 3 Laufzeit, Verlängerung und Kündigung</h2>\n<p>Der Vertrag beginnt am {{vertragsbeginn}} und hat eine Laufzeit von {{laufzeit_monate}} Monaten; er endet damit am {{vertragsende}}. Die Kündigungsfrist beträgt {{kuendigungsfrist_monate}} Monate zum Laufzeitende. Wird nicht fristgerecht gekündigt, verlängert sich der Vertrag um {{verlaengerung}}. Die Kündigung bedarf der Schriftform oder einer E-Mail an nordbrewvertrieb@gmail.com. Bei Kaufpositionen entfällt eine Laufzeit; die Regelungen dieses Abschnitts gelten dann nur für Miete und Servicebeitrag.</p>\n<h2>§ 4 Lieferung, Aufstellung und Eigentum</h2>\n<p>Lieferung und Aufstellung im Gebiet Berlin und Brandenburg sind enthalten. Der voraussichtliche Liefertermin ist {{liefertermin}}. Die Auftraggeberin stellt einen geeigneten Stellplatz mit Strom- und Wasseranschluss bereit. Gekaufte Geräte gehen mit vollständiger Zahlung in das Eigentum der Auftraggeberin über. Mietgeräte bleiben Eigentum der NordBrew Coffee GmbH und sind nach Vertragsende betriebsbereit zurückzugeben.</p>\n<h2>§ 5 Service und Wartung</h2>\n<p>Das gewählte Servicepaket ist {{service_paket}}. Die Wartung erfolgt {{wartungsintervall}}. Bei Störungsmeldungen beträgt die Reaktionszeit {{reaktionszeit}} an Werktagen. Enthalten sind Anfahrt, Arbeitszeit und Verschleißteile nach Herstellervorgabe; Schäden durch unsachgemäße Nutzung sind nicht enthalten. Störungen werden unter 030 5550 1180 oder per E-Mail an nordbrewvertrieb@gmail.com gemeldet.</p>\n<h2>§ 6 Schlussbestimmungen</h2>\n<p>Es gelten die Allgemeinen Geschäftsbedingungen der NordBrew Coffee GmbH in der bei Vertragsschluss gültigen Fassung. Änderungen und Ergänzungen dieses Vertrags bedürfen der Schriftform. Sollte eine Bestimmung unwirksam sein, bleibt der übrige Vertrag wirksam. Gerichtsstand ist Berlin. Die Verarbeitung personenbezogener Daten erfolgt nach der Datenschutzerklärung der NordBrew Coffee GmbH.</p>\n<p>{{zusatzvereinbarungen}}</p>\n<h2>Unterschriften</h2>\n<p>{{unterschriftsort}}, {{unterschriftsdatum}}</p>\n<p>{{unterschriftsort_kunde}}, {{unterschriftsdatum_kunde}}</p>\n<p>_______________________________</p><p>_______________________________</p>\n<p>{{owner_name}}, {{owner_rolle}}</p><p>NordBrew Coffee GmbH</p>\n<p>{{kontakt_vorname}} {{kontakt_nachname}}</p><p>{{kunde_firma}}</p>'
           END
       ),
       updated_at = now();

INSERT INTO crm.template_versions
    (template_id, version_number, content_html, status, change_reason, changed_by)
SELECT template_id, 1, content_html, 'aktiv', 'Initialer lokaler Demo-Inhalt', 'system'
  FROM crm.templates
 WHERE content_html IS NOT NULL
ON CONFLICT (template_id, version_number) DO NOTHING;
