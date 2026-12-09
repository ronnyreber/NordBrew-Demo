import { query } from "./db";

/**
 * Read access to a single record and everything hanging off it.
 *
 * Each function returns null when the id does not exist, so the page can
 * answer with a 404 instead of an empty frame. Related lists are capped,
 * because a record can in principle carry many positions.
 */
const RELATED_LIMIT = 200;

export type Fields = Record<string, unknown>;

export type Related = {
  title: string;
  columns: { key: string; label: string; kind?: string }[];
  rows: Fields[];
  /** Where a row links to, if anywhere. */
  hrefBase?: string;
  hrefKey?: string;
};

export type Record_ = {
  id: string;
  /** Which list this belongs to, so the edit button knows its endpoint. */
  entityKey: "accounts" | "pipeline" | "contracts" | "products";
  /** The row as it stands, to prefill the edit form. */
  values: Fields;
  heading: string;
  subheading: string;
  fields: { label: string; value: unknown; kind?: string }[];
  related: Related[];
};

async function one<T extends Fields>(sql: string, id: string): Promise<T | null> {
  const rows = await query<T>(sql, [id]);
  return rows[0] ?? null;
}

export async function accountRecord(id: string): Promise<Record_ | null> {
  const row = await one<Fields>(
    // Der Kunde ist der Hauptstandort: parent_account_id zeigt dorthin, beim
    // Hauptstandort auf sich selbst.
    `SELECT a.*, k.company AS kunde_firma, k.status AS kunde_status
       FROM crm.accounts a
       LEFT JOIN crm.accounts k ON k.account_id = a.parent_account_id
      WHERE a.account_id = $1`,
    id,
  );
  if (!row) return null;

  const [contacts, opportunities, contracts, devices] = await Promise.all([
    query<Fields>(
      `SELECT contact_id, first_name, last_name, role_title, email, phone, is_primary
         FROM crm.contacts WHERE account_id = $1
        ORDER BY is_primary DESC, last_name LIMIT ${RELATED_LIMIT}`,
      [id],
    ),
    query<Fields>(
      `SELECT opportunity_id, title, phase, expected_value, probability_percent, expected_close, owner
         FROM crm.opportunities WHERE account_id = $1
        ORDER BY expected_close NULLS LAST LIMIT ${RELATED_LIMIT}`,
      [id],
    ),
    query<Fields>(
      `SELECT contract_id, contract_type, status, start_date, end_date, monthly_net, owner
         FROM crm.contracts WHERE account_id = $1
        ORDER BY start_date DESC NULLS LAST LIMIT ${RELATED_LIMIT}`,
      [id],
    ),
    query<Fields>(
      `SELECT device_id, model, serial_number, location, installed_at, next_maintenance, status
         FROM crm.devices WHERE account_id = $1
        ORDER BY installed_at DESC NULLS LAST LIMIT ${RELATED_LIMIT}`,
      [id],
    ),
  ]);

  return {
    id,
    entityKey: "accounts",
    values: row,
    heading: String(row.company),
    subheading: `Standort ${id} · Kunde ${row.customer_id}`,
    fields: [
      { label: "Firma", value: row.company },
      { label: "Kundennummer", value: row.customer_id },
      {
        label: "Hauptstandort",
        value: row.parent_account_id === id ? "dieser Standort" : row.parent_account_id,
      },
      { label: "Status", value: row.status },
      { label: "Zuständig", value: row.owner },
      { label: "Straße", value: row.street },
      { label: "PLZ und Ort", value: [row.postal_code, row.city].filter(Boolean).join(" ") || null },
      { label: "Land", value: row.country },
      { label: "Mitarbeitende", value: row.employees, kind: "number" },
      { label: "Branche", value: row.industry },
      { label: "Website", value: row.website },
      { label: "Herkunft", value: row.source },
      { label: "Erstkontakt", value: row.first_contact_date, kind: "date" },
      { label: "Letzte Aktivität", value: row.last_activity_date, kind: "date" },
      { label: "Compliance", value: row.compliance_status },
      { label: "Notizen", value: row.notes },
    ],
    related: [
      {
        title: "Kontakte",
        columns: [
          { key: "contact_id", label: "Nummer", kind: "id" },
          { key: "first_name", label: "Vorname" },
          { key: "last_name", label: "Nachname" },
          { key: "role_title", label: "Funktion" },
          { key: "email", label: "E-Mail" },
          { key: "phone", label: "Telefon" },
          { key: "is_primary", label: "Haupt", kind: "boolean" },
        ],
        rows: contacts,
      },
      {
        title: "Pipeline",
        columns: [
          { key: "opportunity_id", label: "Vorgang", kind: "id" },
          { key: "title", label: "Titel" },
          { key: "phase", label: "Phase" },
          { key: "expected_value", label: "Wert netto", kind: "money" },
          { key: "probability_percent", label: "Chance", kind: "percent" },
          { key: "expected_close", label: "Abschluss", kind: "date" },
          { key: "owner", label: "Zuständig" },
        ],
        rows: opportunities,
        hrefBase: "/pipeline",
        hrefKey: "opportunity_id",
      },
      {
        title: "Verträge",
        columns: [
          { key: "contract_id", label: "Vertrag", kind: "id" },
          { key: "contract_type", label: "Art" },
          { key: "status", label: "Status" },
          { key: "start_date", label: "Beginn", kind: "date" },
          { key: "end_date", label: "Ende", kind: "date" },
          { key: "monthly_net", label: "Monatlich netto", kind: "money" },
          { key: "owner", label: "Zuständig" },
        ],
        rows: contracts,
        hrefBase: "/contracts",
        hrefKey: "contract_id",
      },
      {
        title: "Geräte",
        columns: [
          { key: "device_id", label: "Gerät", kind: "id" },
          { key: "model", label: "Modell" },
          { key: "serial_number", label: "Seriennummer" },
          { key: "location", label: "Standort" },
          { key: "installed_at", label: "Aufgestellt", kind: "date" },
          { key: "next_maintenance", label: "Nächste Wartung", kind: "date" },
          { key: "status", label: "Status" },
        ],
        rows: devices,
      },
    ],
  };
}

export async function opportunityRecord(id: string): Promise<Record_ | null> {
  const row = await one<Fields>(
    `SELECT o.*, a.company
       FROM crm.opportunities o
       LEFT JOIN crm.accounts a ON a.account_id = o.account_id
      WHERE o.opportunity_id = $1`,
    id,
  );
  if (!row) return null;

  const [positions, offers] = await Promise.all([
    query<Fields>(
      `SELECT position_id, product_id, source_product_name, quantity, unit,
              purchase_price, rental_price, service_price, rental_months, net_total
         FROM crm.opportunity_positions WHERE opportunity_id = $1
        ORDER BY position_id LIMIT ${RELATED_LIMIT}`,
      [id],
    ),
    query<Fields>(
      `SELECT offer_id, revision, status, approval_status, net_total, discount_percent, valid_until
         FROM crm.offers WHERE opportunity_id = $1
        ORDER BY offer_id, revision LIMIT ${RELATED_LIMIT}`,
      [id],
    ),
  ]);

  return {
    id,
    entityKey: "pipeline",
    values: row,
    heading: String(row.title),
    subheading: `Vorgang ${id}${row.company ? ` · ${row.company}` : ""}`,
    fields: [
      { label: "Titel", value: row.title },
      { label: "Firma", value: row.company },
      { label: "Standort", value: row.account_id },
      { label: "Phase", value: row.phase },
      { label: "Status", value: row.status },
      { label: "Zuständig", value: row.owner },
      { label: "Wert netto", value: row.expected_value, kind: "money" },
      { label: "Chance", value: row.probability_percent, kind: "percent" },
      { label: "Rabatt", value: row.discount_percent, kind: "percent" },
      { label: "Angelegt am", value: row.created_on, kind: "date" },
      { label: "Abschluss erwartet", value: row.expected_close, kind: "date" },
      { label: "Mitarbeitende", value: row.employees, kind: "number" },
      { label: "Herkunft", value: row.source },
      { label: "Notizen", value: row.notes },
    ],
    related: [
      {
        title: "Positionen",
        columns: [
          { key: "position_id", label: "Position", kind: "id" },
          { key: "product_id", label: "Produkt", kind: "id" },
          { key: "source_product_name", label: "Bezeichnung" },
          { key: "quantity", label: "Menge", kind: "number" },
          { key: "unit", label: "Einheit" },
          { key: "purchase_price", label: "Kauf netto", kind: "money" },
          { key: "rental_price", label: "Miete netto", kind: "money" },
          { key: "service_price", label: "Service netto", kind: "money" },
          { key: "net_total", label: "Summe netto", kind: "money" },
        ],
        rows: positions,
        hrefBase: "/products",
        hrefKey: "product_id",
      },
      {
        title: "Angebote",
        columns: [
          { key: "offer_id", label: "Angebot", kind: "id" },
          { key: "revision", label: "Revision", kind: "number" },
          { key: "status", label: "Status" },
          { key: "approval_status", label: "Freigabe" },
          { key: "net_total", label: "Summe netto", kind: "money" },
          { key: "discount_percent", label: "Rabatt", kind: "percent" },
          { key: "valid_until", label: "Gültig bis", kind: "date" },
        ],
        rows: offers,
      },
    ],
  };
}

export async function contractRecord(id: string): Promise<Record_ | null> {
  const row = await one<Fields>(
    `SELECT c.*, a.company
       FROM crm.contracts c
       LEFT JOIN crm.accounts a ON a.account_id = c.account_id
      WHERE c.contract_id = $1`,
    id,
  );
  if (!row) return null;

  const [positions, devices] = await Promise.all([
    query<Fields>(
      `SELECT position_id, product_id, source_product_name, quantity, unit,
              purchase_price, rental_price, service_price, rental_months, net_total
         FROM crm.contract_positions WHERE contract_id = $1
        ORDER BY position_id LIMIT ${RELATED_LIMIT}`,
      [id],
    ),
    query<Fields>(
      `SELECT device_id, model, serial_number, location, installed_at, next_maintenance, status
         FROM crm.devices WHERE contract_id = $1
        ORDER BY installed_at DESC NULLS LAST LIMIT ${RELATED_LIMIT}`,
      [id],
    ),
  ]);

  return {
    id,
    entityKey: "contracts",
    values: row,
    heading: `Vertrag ${id}`,
    subheading: row.company ? String(row.company) : `Kunde ${row.customer_id}`,
    fields: [
      { label: "Firma", value: row.company },
      { label: "Kundennummer", value: row.customer_id },
      { label: "Standort", value: row.account_id },
      { label: "Art", value: row.contract_type },
      { label: "Status", value: row.status },
      { label: "Zuständig", value: row.owner },
      { label: "Beginn", value: row.start_date, kind: "date" },
      { label: "Laufzeit in Monaten", value: row.term_months, kind: "number" },
      { label: "Ende", value: row.end_date, kind: "date" },
      { label: "Kündigungsfrist in Monaten", value: row.termination_notice_months, kind: "number" },
      { label: "Verlängerung", value: row.renewal },
      { label: "Servicepaket", value: row.service_package },
      { label: "Einmalig netto", value: row.one_time_net, kind: "money" },
      { label: "Monatlich netto", value: row.monthly_net, kind: "money" },
      { label: "Rabatt", value: row.discount_percent, kind: "percent" },
      { label: "Nächste Wartung", value: row.maintenance_next, kind: "date" },
      { label: "Aus Angebot", value: row.offer_id },
      { label: "Unterschrieben am", value: row.signed_at, kind: "date" },
    ],
    related: [
      {
        title: "Positionen",
        columns: [
          { key: "position_id", label: "Position", kind: "id" },
          { key: "product_id", label: "Produkt", kind: "id" },
          { key: "source_product_name", label: "Bezeichnung" },
          { key: "quantity", label: "Menge", kind: "number" },
          { key: "unit", label: "Einheit" },
          { key: "purchase_price", label: "Kauf netto", kind: "money" },
          { key: "rental_price", label: "Miete netto", kind: "money" },
          { key: "service_price", label: "Service netto", kind: "money" },
          { key: "net_total", label: "Summe netto", kind: "money" },
        ],
        rows: positions,
        hrefBase: "/products",
        hrefKey: "product_id",
      },
      {
        title: "Geräte",
        columns: [
          { key: "device_id", label: "Gerät", kind: "id" },
          { key: "model", label: "Modell" },
          { key: "serial_number", label: "Seriennummer" },
          { key: "location", label: "Standort" },
          { key: "installed_at", label: "Aufgestellt", kind: "date" },
          { key: "next_maintenance", label: "Nächste Wartung", kind: "date" },
          { key: "status", label: "Status" },
        ],
        rows: devices,
      },
    ],
  };
}

export async function productRecord(id: string): Promise<Record_ | null> {
  const row = await one<Fields>(`SELECT * FROM crm.products WHERE product_id = $1`, id);
  if (!row) return null;

  const [stock, prices, used] = await Promise.all([
    query<Fields>(
      `SELECT i.article_id, i.stock, i.reserved, i.available, i.reorder_level,
              i.reorder_quantity, i.location, s.name AS supplier, i.lead_time_days
         FROM crm.inventory i
         LEFT JOIN crm.suppliers s ON s.supplier_id = i.supplier_id
        WHERE i.product_id = $1
        ORDER BY i.article_id LIMIT ${RELATED_LIMIT}`,
      [id],
    ),
    query<Fields>(
      `SELECT p.entry_id, s.name AS supplier, p.price, p.unit, p.minimum_quantity,
              p.lead_time_days, p.valid_from, p.valid_until
         FROM crm.purchase_prices p
         LEFT JOIN crm.suppliers s ON s.supplier_id = p.supplier_id
        WHERE p.product_id = $1
        ORDER BY p.valid_from DESC NULLS LAST LIMIT ${RELATED_LIMIT}`,
      [id],
    ),
    query<Fields>(
      `SELECT cp.contract_id, a.company, cp.quantity, cp.unit, cp.net_total, c.status
         FROM crm.contract_positions cp
         JOIN crm.contracts c ON c.contract_id = cp.contract_id
         LEFT JOIN crm.accounts a ON a.account_id = c.account_id
        WHERE cp.product_id = $1
        ORDER BY cp.contract_id LIMIT ${RELATED_LIMIT}`,
      [id],
    ),
  ]);

  return {
    id,
    entityKey: "products",
    values: row,
    heading: String(row.name),
    subheading: `${row.category} · ${id}`,
    fields: [
      { label: "Bezeichnung", value: row.name },
      { label: "Kategorie", value: row.category },
      { label: "Einheit", value: row.unit },
      { label: "Aktiv", value: row.active, kind: "boolean" },
      { label: "Verfügbarkeit", value: row.availability },
      { label: "Kauf netto", value: row.purchase_price, kind: "money" },
      { label: "Miete netto", value: row.rental_price, kind: "money" },
      { label: "Service netto", value: row.service_price, kind: "money" },
      { label: "Mietdauer in Monaten", value: row.rental_months, kind: "number" },
      { label: "Steuersatz", value: row.tax_rate_percent, kind: "percent" },
      { label: "Geeignet ab Personen", value: row.people_from, kind: "number" },
      { label: "Geeignet bis Personen", value: row.people_to, kind: "number" },
      { label: "Zielgruppe", value: row.target_group },
      { label: "Gültig ab", value: row.valid_from, kind: "date" },
      { label: "Kurzbeschreibung", value: row.summary },
      { label: "Beschreibung", value: row.description },
    ],
    related: [
      {
        title: "Bestand",
        columns: [
          { key: "article_id", label: "Artikel", kind: "id" },
          { key: "stock", label: "Bestand", kind: "number" },
          { key: "reserved", label: "Reserviert", kind: "number" },
          { key: "available", label: "Verfügbar", kind: "number" },
          { key: "reorder_level", label: "Meldebestand", kind: "number" },
          { key: "reorder_quantity", label: "Nachbestellmenge", kind: "number" },
          { key: "location", label: "Lagerort" },
          { key: "supplier", label: "Lieferant" },
          { key: "lead_time_days", label: "Lieferzeit in Tagen", kind: "number" },
        ],
        rows: stock,
      },
      {
        title: "Einkaufspreise",
        columns: [
          { key: "entry_id", label: "Eintrag", kind: "id" },
          { key: "supplier", label: "Lieferant" },
          { key: "price", label: "Preis netto", kind: "money" },
          { key: "unit", label: "Einheit" },
          { key: "minimum_quantity", label: "Mindestmenge", kind: "number" },
          { key: "lead_time_days", label: "Lieferzeit in Tagen", kind: "number" },
          { key: "valid_from", label: "Gültig ab", kind: "date" },
          { key: "valid_until", label: "Gültig bis", kind: "date" },
        ],
        rows: prices,
      },
      {
        title: "In Verträgen",
        columns: [
          { key: "contract_id", label: "Vertrag", kind: "id" },
          { key: "company", label: "Firma" },
          { key: "status", label: "Status" },
          { key: "quantity", label: "Menge", kind: "number" },
          { key: "unit", label: "Einheit" },
          { key: "net_total", label: "Summe netto", kind: "money" },
        ],
        rows: used,
        hrefBase: "/contracts",
        hrefKey: "contract_id",
      },
    ],
  };
}
