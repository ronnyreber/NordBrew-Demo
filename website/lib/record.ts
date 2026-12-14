import { genericWritePermissions, ownerReadScope } from "./access";
import { query } from "./db";
import type { Account } from "./session";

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
  /** Which list this belongs to, so actions and links know their endpoint. */
  entityKey: "accounts" | "pipeline" | "contracts" | "products" | "contacts" | "offers" | "approvals";
  /** Read-only records (offers, approvals and contacts) do not show generic editing. */
  editable?: boolean;
  /** The row as it stands, to prefill the edit form. */
  values: Fields;
  heading: string;
  subheading: string;
  fields: { label: string; value: unknown; kind?: string; href?: string }[];
  related: Related[];
  /** Read-only audit footer: created, last updated, and by whom. */
  audit?: { created_at?: unknown; updated_at?: unknown; updated_by?: unknown };
};

export type OpportunityProduct = {
  product_id: string;
  name: string;
  unit: string | null;
  purchase_price: string | number | null;
  rental_price: string | number | null;
  service_price: string | number | null;
  rental_months: number | null;
};

async function one<T extends Fields>(sql: string, parameters: unknown[]): Promise<T | null> {
  const rows = await query<T>(sql, parameters);
  return rows[0] ?? null;
}

/**
 * Offer documents are served locally by the provider under /v1/documents/.
 * A stored value may be that path, a bare file name, or (for older seeded
 * offers) a Google Drive URL. The first two become a download through the
 * website proxy; a Drive URL stays an external link until it is reseeded.
 */
function documentName(value: unknown): string | null {
  if (typeof value !== "string" || value.trim() === "") return null;
  const match = value.match(/\/v1\/documents\/([^/?#]+)$/) ?? value.match(/^([A-Za-z0-9._-]+\.(?:pdf|docx))$/);
  return match ? decodeURIComponent(match[1]) : null;
}

function documentHref(value: unknown): string | undefined {
  const name = documentName(value);
  if (name) return `/api/documents/${encodeURIComponent(name)}`;
  if (typeof value === "string" && /^https?:\/\//.test(value)) return value;
  return undefined;
}

export async function activeOpportunityProducts(): Promise<OpportunityProduct[]> {
  return query<OpportunityProduct>(
    `SELECT product_id, name, unit, purchase_price, rental_price, service_price, rental_months
       FROM crm.products
      WHERE active
      ORDER BY product_id`,
  );
}

export async function accountRecord(id: string, account: Account | null): Promise<Record_ | null> {
  const parameters: unknown[] = [id];
  const scope = ownerReadScope("a", account, parameters);
  const row = await one<Fields>(
    // Der Kunde ist der Hauptstandort: parent_account_id zeigt dorthin, beim
    // Hauptstandort auf sich selbst.
    `SELECT a.*, k.company AS kunde_firma, k.status AS kunde_status
       FROM crm.accounts a
       LEFT JOIN crm.accounts k ON k.account_id = a.parent_account_id
      WHERE a.account_id = $1 AND ${scope}`,
    parameters,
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
    editable: genericWritePermissions("accounts", account).canEdit,
    values: row,
    heading: String(row.company),
    subheading: `Standort ${id} · Kunde ${row.customer_id}`,
    audit: { created_at: row.created_at, updated_at: row.updated_at, updated_by: row.updated_by },
    fields: [
      { label: "Firma", value: row.company },
      { label: "Kundennummer", value: row.customer_id },
      {
        label: "Hauptstandort",
        value: row.parent_account_id === id ? "dieser Standort" : row.parent_account_id,
        href:
          row.parent_account_id && row.parent_account_id !== id
            ? `/accounts/${encodeURIComponent(String(row.parent_account_id))}`
            : undefined,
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
        hrefBase: "/contacts",
        hrefKey: "contact_id",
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

export async function opportunityRecord(id: string, account: Account | null): Promise<Record_ | null> {
  const parameters: unknown[] = [id];
  const scope = ownerReadScope("o", account, parameters);
  const row = await one<Fields>(
    `SELECT o.*, a.company
       FROM crm.opportunities o
       LEFT JOIN crm.accounts a ON a.account_id = o.account_id
      WHERE o.opportunity_id = $1 AND ${scope}`,
    parameters,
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
    editable: genericWritePermissions("pipeline", account).canEdit,
    values: row,
    heading: String(row.title),
    subheading: `Vorgang ${id}${row.company ? ` · ${row.company}` : ""}`,
    audit: { created_at: row.created_at, updated_at: row.updated_at, updated_by: row.updated_by },
    fields: [
      { label: "Titel", value: row.title },
      { label: "Firma", value: row.company, href: row.account_id ? `/accounts/${encodeURIComponent(String(row.account_id))}` : undefined },
      { label: "Standort", value: row.account_id, href: row.account_id ? `/accounts/${encodeURIComponent(String(row.account_id))}` : undefined },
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
        hrefBase: "/offers",
        hrefKey: "offer_id",
      },
    ],
  };
}

export async function contactRecord(id: string, account: Account | null): Promise<Record_ | null> {
  const parameters: unknown[] = [id];
  const scope = ownerReadScope("a", account, parameters);
  const row = await one<Fields>(
    `SELECT c.*, a.company, a.city
       FROM crm.contacts c
       LEFT JOIN crm.accounts a ON a.account_id = c.account_id
      WHERE c.contact_id = $1 AND ${scope}`,
    parameters,
  );
  if (!row) return null;

  const [opportunities, offers] = await Promise.all([
    query<Fields>(
      `SELECT o.opportunity_id, o.title, o.phase, o.status, o.expected_value, o.owner
         FROM crm.opportunities o
        WHERE o.account_id = $1
        ORDER BY o.expected_close NULLS LAST, o.opportunity_id
        LIMIT ${RELATED_LIMIT}`,
      [row.account_id],
    ),
    query<Fields>(
      `SELECT o.offer_id, o.revision, o.status, o.approval_status, o.net_total, o.owner
         FROM crm.offers o
        WHERE o.contact_id = $1
        ORDER BY o.offer_id, o.revision DESC
        LIMIT ${RELATED_LIMIT}`,
      [id],
    ),
  ]);

  return {
    id,
    entityKey: "contacts",
    editable: false,
    values: row,
    heading: `${row.first_name ?? ""} ${row.last_name ?? ""}`.trim() || id,
    subheading: `${row.role_title || "Kontakt"} · ${row.company || row.account_id || "ohne Account"}`,
    audit: { created_at: row.created_at, updated_at: row.updated_at, updated_by: row.updated_by },
    fields: [
      { label: "Kontakt-ID", value: row.contact_id },
      { label: "Account", value: row.company, href: row.account_id ? `/accounts/${encodeURIComponent(String(row.account_id))}` : undefined },
      { label: "Standort", value: row.account_id, href: row.account_id ? `/accounts/${encodeURIComponent(String(row.account_id))}` : undefined },
      { label: "Kundennummer", value: row.customer_id },
      { label: "Vorname", value: row.first_name },
      { label: "Nachname", value: row.last_name },
      { label: "Funktion", value: row.role_title },
      { label: "E-Mail", value: row.email },
      { label: "Telefon", value: row.phone },
      { label: "Hauptkontakt", value: row.is_primary, kind: "boolean" },
      { label: "Kontaktpräferenz", value: row.contact_preference },
    ],
    related: [
      {
        title: "Vorgänge des Accounts",
        columns: [
          { key: "opportunity_id", label: "Vorgang", kind: "id" },
          { key: "title", label: "Titel" },
          { key: "phase", label: "Phase" },
          { key: "status", label: "Status" },
          { key: "expected_value", label: "Wert netto", kind: "money" },
          { key: "owner", label: "Zuständig" },
        ],
        rows: opportunities,
        hrefBase: "/pipeline",
        hrefKey: "opportunity_id",
      },
      {
        title: "Angebote an diesen Kontakt",
        columns: [
          { key: "offer_id", label: "Angebot", kind: "id" },
          { key: "revision", label: "Revision", kind: "number" },
          { key: "status", label: "Status" },
          { key: "approval_status", label: "Freigabe" },
          { key: "net_total", label: "Wert netto", kind: "money" },
          { key: "owner", label: "Zuständig" },
        ],
        rows: offers,
        hrefBase: "/offers",
        hrefKey: "offer_id",
      },
    ],
  };
}

export async function offerRecord(id: string, account: Account | null, requestedRevision?: number): Promise<Record_ | null> {
  const parameters: unknown[] = [id];
  const scope = ownerReadScope("o", account, parameters);
  const contractScope = ownerReadScope("ct", account, parameters);
  // No revision given → the current (latest) one; a revision picks that exact
  // one, so the revision-history detail page can show an earlier state.
  let revisionFilter = "";
  if (requestedRevision !== undefined) {
    parameters.push(requestedRevision);
    revisionFilter = `AND o.revision = $${parameters.length}`;
  }
  const row = await one<Fields>(
    `SELECT o.*, a.company, c.first_name, c.last_name, c.email,
            (SELECT ct.contract_id FROM crm.contracts ct WHERE ct.offer_id = o.offer_id
               AND ct.offer_revision = o.revision AND ${contractScope}
             ORDER BY ct.revision DESC LIMIT 1) AS contract_id
       FROM crm.offers o
       LEFT JOIN crm.accounts a ON a.account_id = o.account_id
       LEFT JOIN crm.contacts c ON c.contact_id = o.contact_id
      WHERE o.offer_id = $1 AND ${scope} ${revisionFilter}
      ORDER BY o.revision DESC
      LIMIT 1`,
    parameters,
  );
  if (!row) return null;

  const [positions, revisions] = await Promise.all([
    query<Fields>(
      `SELECT op.position_id, op.product_id, op.source_product_name, op.quantity,
              op.unit, op.purchase_price, op.rental_price, op.service_price,
              op.rental_months, op.net_total
         FROM crm.offer_positions op
        WHERE op.offer_id = $1 AND op.revision = $2
        ORDER BY op.position_id
        LIMIT ${RELATED_LIMIT}`,
      [id, row.revision],
    ),
    query<Fields>(
      `SELECT offer_id, revision, status, approval_status, approval_note,
              discount_percent, net_total, created_at, updated_at
         FROM crm.offers
        WHERE offer_id = $1
        ORDER BY revision DESC
        LIMIT ${RELATED_LIMIT}`,
      [id],
    ),
  ]);

  const revision = Number(row.revision);
  return {
    id,
    entityKey: "offers",
    editable: false,
    values: row,
    heading: `${id} · Revision ${revision}`,
    subheading: `${row.company || "Unbekannter Account"} · ${row.status || "Entwurf"}`,
    audit: { created_at: row.created_at, updated_at: row.updated_at, updated_by: row.updated_by },
    fields: [
      { label: "Angebot", value: row.offer_id },
      { label: "Vertrag", value: row.contract_id, href: row.contract_id ? `/contracts/${encodeURIComponent(String(row.contract_id))}` : undefined },
      { label: "Revision", value: row.revision, kind: "number" },
      { label: "Account", value: row.company, href: row.account_id ? `/accounts/${encodeURIComponent(String(row.account_id))}` : undefined },
      { label: "Vorgang", value: row.opportunity_id, href: row.opportunity_id ? `/pipeline/${encodeURIComponent(String(row.opportunity_id))}` : undefined },
      { label: "Kontakt", value: [row.first_name, row.last_name].filter(Boolean).join(" ") || row.contact_id, href: row.contact_id ? `/contacts/${encodeURIComponent(String(row.contact_id))}` : undefined },
      { label: "Kontakt-E-Mail", value: row.email },
      { label: "Status", value: row.status },
      { label: "Freigabe", value: row.approval_status },
      { label: "Freigaberolle", value: row.approval_role },
      { label: "Freigegeben von", value: row.approved_by },
      { label: "Freigegeben am", value: row.approved_at, kind: "date" },
      { label: "Freigabehinweis", value: row.approval_note },
      { label: "Zuständig", value: row.owner },
      { label: "Wert netto", value: row.net_total, kind: "money" },
      { label: "Rabatt", value: row.discount_percent, kind: "percent" },
      { label: "Gültig bis", value: row.valid_until, kind: "date" },
      { label: "Draft vorbereitet am", value: row.drafted_at, kind: "date" },
      { label: "Versendet am", value: row.sent_at, kind: "date" },
      { label: "Versandanzahl", value: row.dispatch_count, kind: "number" },
      { label: "Letzter Draft", value: row.last_draft_id },
      { label: "Dokument", value: documentName(row.document_link) ?? row.document_link, href: documentHref(row.document_link) },
      { label: "PDF", value: documentName(row.pdf_link) ?? row.pdf_link, href: documentHref(row.pdf_link) },
    ],
    related: [
      {
        title: "Positionen dieser Revision",
        columns: [
          { key: "position_id", label: "Position", kind: "id" },
          { key: "product_id", label: "Produkt", kind: "id" },
          { key: "source_product_name", label: "Bezeichnung" },
          { key: "quantity", label: "Menge", kind: "number" },
          { key: "unit", label: "Einheit" },
          { key: "net_total", label: "Summe netto", kind: "money" },
        ],
        rows: positions,
        hrefBase: "/products",
        hrefKey: "product_id",
      },
      {
        title: "Revisionshistorie",
        columns: [
          { key: "offer_id", label: "Angebot", kind: "id" },
          { key: "revision", label: "Revision", kind: "number" },
          { key: "status", label: "Status" },
          { key: "approval_status", label: "Freigabe" },
          { key: "approval_note", label: "Feedback" },
          { key: "discount_percent", label: "Rabatt", kind: "percent" },
          { key: "net_total", label: "Wert netto", kind: "money" },
          { key: "updated_at", label: "Aktualisiert", kind: "date" },
        ],
        rows: revisions,
        hrefBase: `/offers/${encodeURIComponent(id)}/revisions`,
        hrefKey: "revision",
      },
    ],
  };
}

export async function contractRecord(id: string, account: Account | null): Promise<Record_ | null> {
  const parameters: unknown[] = [id];
  const scope = ownerReadScope("c", account, parameters);
  const row = await one<Fields>(
    `SELECT c.*, a.company
       FROM crm.contracts c
       LEFT JOIN crm.accounts a ON a.account_id = c.account_id
      WHERE c.contract_id = $1 AND ${scope}`,
    parameters,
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
    audit: { created_at: row.created_at, updated_at: row.updated_at, updated_by: row.updated_by },
    fields: [
      { label: "Firma", value: row.company, href: row.account_id ? `/accounts/${encodeURIComponent(String(row.account_id))}` : undefined },
      { label: "Kundennummer", value: row.customer_id },
      { label: "Standort", value: row.account_id, href: row.account_id ? `/accounts/${encodeURIComponent(String(row.account_id))}` : undefined },
      { label: "Angebot", value: row.offer_id ? `${row.offer_id} · Revision ${row.offer_revision}` : null,
        href: row.offer_id && row.offer_revision ? `/offers/${encodeURIComponent(String(row.offer_id))}/revisions/${row.offer_revision}` : undefined },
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
      { label: "Versendet am", value: row.sent_at, kind: "date" },
      { label: "Drafts", value: row.dispatch_count, kind: "number" },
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
        hrefBase: `/contracts/${encodeURIComponent(id)}/positions`,
        hrefKey: "position_id",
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

export async function contractPositionRecord(
  contractId: string,
  positionId: string,
): Promise<Record_ | null> {
  const row = await one<Fields>(
    `SELECT cp.*, a.company, c.status AS contract_status
       FROM crm.contract_positions cp
       JOIN crm.contracts c ON c.contract_id = cp.contract_id
       LEFT JOIN crm.accounts a ON a.account_id = c.account_id
      WHERE cp.contract_id = $1 AND cp.position_id = $2`,
    [contractId, positionId],
  );
  if (!row) return null;

  return {
    id: positionId,
    entityKey: "contracts",
    values: row,
    editable: false,
    heading: `Position ${positionId}`,
    subheading: `Vertrag ${contractId}${row.company ? ` · ${row.company}` : ""}`,
    audit: { created_at: row.created_at, updated_at: row.updated_at, updated_by: row.updated_by },
    fields: [
      { label: "Vertrag", value: contractId, href: `/contracts/${encodeURIComponent(contractId)}` },
      { label: "Produkt", value: row.product_id, href: row.product_id ? `/products/${encodeURIComponent(String(row.product_id))}` : undefined },
      { label: "Bezeichnung", value: row.source_product_name },
      { label: "Menge", value: row.quantity, kind: "number" },
      { label: "Einheit", value: row.unit },
      { label: "Kauf netto", value: row.purchase_price, kind: "money" },
      { label: "Miete netto", value: row.rental_price, kind: "money" },
      { label: "Service netto", value: row.service_price, kind: "money" },
      { label: "Mietdauer in Monaten", value: row.rental_months, kind: "number" },
      { label: "Summe netto", value: row.net_total, kind: "money" },
    ],
    related: [],
  };
}

export async function productRecord(id: string): Promise<Record_ | null> {
  const row = await one<Fields>(`SELECT * FROM crm.products WHERE product_id = $1`, [id]);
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
    audit: { created_at: row.created_at, updated_at: row.updated_at, updated_by: row.updated_by },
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
