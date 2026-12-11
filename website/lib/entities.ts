/**
 * What the list and detail views may create, change and delete.
 *
 * This file is the single whitelist used by the write endpoint: a table or a
 * column that is not named here cannot be touched from the browser, however
 * the request is formed. Column names therefore never come from user input.
 *
 * Three groups, because they answer different questions:
 *   create - what a new row needs,
 *   edit   - the few fields worth setting on many rows at once,
 *   detail - everything a single record may change.
 * The option lists mirror the values that occur in the migrated data.
 */

export type FieldKind = "text" | "longtext" | "number" | "date" | "select" | "boolean";

export type Field = {
  name: string;
  label: string;
  kind: FieldKind;
  /** Required when creating a row. */
  required?: boolean;
  /** Allowed values for kind "select". */
  options?: string[];
  hint?: string;
};

export type Entity = {
  /** Table in the crm schema. */
  table: string;
  /** Primary key column; also the value of a row checkbox. */
  key: string;
  singular: string;
  plural: string;
  create: Field[];
  edit: Field[];
  detail: Field[];
  /**
   * Shared list metadata only. Writes use a dedicated business endpoint until
   * the entity has an explicit, role-aware write contract.
   */
  readOnly?: boolean;
};

const OWNERS = ["k.dohm", "n.steiner", "r.pawlak", "s.mertens", "t.ebner"];
const ACCOUNT_STATUS = ["Lead", "Opportunity", "Kunde", "verloren"];
const PHASES = [
  "Qualifizierung",
  "Bedarfsanalyse",
  "Angebot",
  "Angebot erstellt",
  "Freigabe ausstehend",
  "Verhandlung",
];
const CONTRACT_STATUS = ["aktiv", "Kündigung eingegangen"];
const CONTRACT_TYPES = ["Kauf", "Miete"];
const CATEGORIES = ["Kaffeevollautomat", "Bohnen", "Zubehör", "Service"];
const UNITS = ["Gerät", "Gerät/Monat", "Packung", "Dose", "Flasche", "Stück", "Set"];

const owner: Field = { name: "owner", label: "Zuständig", kind: "select", options: OWNERS };

export const entities = {
  accounts: {
    table: "accounts",
    key: "account_id",
    singular: "Account",
    plural: "Accounts",
    create: [
      { name: "account_id", label: "Standortnummer", kind: "text", required: true, hint: "Muster AC-0001" },
      { name: "customer_id", label: "Kundennummer", kind: "text", required: true, hint: "Muster KD-0001, muss es bereits geben" },
      { name: "company", label: "Firma", kind: "text", required: true },
      { name: "street", label: "Straße", kind: "text" },
      { name: "postal_code", label: "PLZ", kind: "text" },
      { name: "city", label: "Ort", kind: "text" },
      { name: "employees", label: "Mitarbeitende", kind: "number" },
      { name: "status", label: "Status", kind: "select", required: true, options: ACCOUNT_STATUS },
      owner,
    ],
    edit: [
      { name: "status", label: "Status", kind: "select", options: ACCOUNT_STATUS },
      owner,
      { name: "city", label: "Ort", kind: "text" },
    ],
    detail: [
      { name: "company", label: "Firma", kind: "text", required: true },
      { name: "status", label: "Status", kind: "select", required: true, options: ACCOUNT_STATUS },
      owner,
      { name: "street", label: "Straße", kind: "text" },
      { name: "postal_code", label: "PLZ", kind: "text" },
      { name: "city", label: "Ort", kind: "text" },
      { name: "country", label: "Land", kind: "text" },
      { name: "employees", label: "Mitarbeitende", kind: "number" },
      { name: "industry", label: "Branche", kind: "text" },
      { name: "website", label: "Website", kind: "text" },
      { name: "source", label: "Herkunft", kind: "text" },
      { name: "first_contact_date", label: "Erstkontakt", kind: "date" },
      { name: "last_activity_date", label: "Letzte Aktivität", kind: "date" },
      { name: "compliance_status", label: "Compliance", kind: "text" },
      { name: "notes", label: "Notizen", kind: "longtext" },
    ],
  },
  pipeline: {
    table: "opportunities",
    key: "opportunity_id",
    singular: "Vorgang",
    plural: "Vorgänge",
    create: [
      { name: "opportunity_id", label: "Vorgangsnummer", kind: "text", required: true, hint: "Muster OP-0001" },
      { name: "account_id", label: "Standort", kind: "text", hint: "Muster AC-0001" },
      { name: "title", label: "Titel", kind: "text", required: true },
      { name: "phase", label: "Phase", kind: "select", required: true, options: PHASES },
      { name: "probability_percent", label: "Chance in Prozent", kind: "number" },
      { name: "expected_close", label: "Abschluss erwartet", kind: "date" },
      owner,
    ],
    edit: [
      { name: "phase", label: "Phase", kind: "select", options: PHASES },
      owner,
    ],
    detail: [
      { name: "title", label: "Titel", kind: "text", required: true },
      { name: "phase", label: "Phase", kind: "select", required: true, options: PHASES },
      owner,
      { name: "probability_percent", label: "Chance in Prozent", kind: "number" },
      { name: "discount_percent", label: "Rabatt in Prozent", kind: "number" },
      { name: "expected_close", label: "Abschluss erwartet", kind: "date" },
      { name: "employees", label: "Mitarbeitende", kind: "number" },
      { name: "source", label: "Herkunft", kind: "text" },
      { name: "notes", label: "Notizen", kind: "longtext" },
    ],
  },
  contracts: {
    table: "contracts",
    key: "contract_id",
    singular: "Vertrag",
    plural: "Verträge",
    create: [
      { name: "contract_id", label: "Vertragsnummer", kind: "text", required: true, hint: "Muster VT-0001" },
      { name: "customer_id", label: "Kundennummer", kind: "text", required: true, hint: "Muster KD-0001, muss es bereits geben" },
      { name: "account_id", label: "Standort", kind: "text", hint: "Muster AC-0001" },
      { name: "contract_type", label: "Art", kind: "select", options: CONTRACT_TYPES },
      { name: "status", label: "Status", kind: "select", required: true, options: CONTRACT_STATUS },
      { name: "start_date", label: "Beginn", kind: "date" },
      { name: "term_months", label: "Laufzeit in Monaten", kind: "number" },
      { name: "end_date", label: "Ende", kind: "date" },
      { name: "one_time_net", label: "Einmalig netto", kind: "number" },
      { name: "monthly_net", label: "Monatlich netto", kind: "number" },
      owner,
    ],
    edit: [
      { name: "status", label: "Status", kind: "select", options: CONTRACT_STATUS },
      owner,
      { name: "end_date", label: "Ende", kind: "date" },
    ],
    detail: [
      { name: "contract_type", label: "Art", kind: "select", options: CONTRACT_TYPES },
      { name: "status", label: "Status", kind: "select", required: true, options: CONTRACT_STATUS },
      owner,
      { name: "start_date", label: "Beginn", kind: "date" },
      { name: "term_months", label: "Laufzeit in Monaten", kind: "number" },
      { name: "end_date", label: "Ende", kind: "date" },
      { name: "termination_notice_months", label: "Kündigungsfrist in Monaten", kind: "number" },
      { name: "renewal", label: "Verlängerung", kind: "text" },
      { name: "service_package", label: "Servicepaket", kind: "text" },
      { name: "one_time_net", label: "Einmalig netto", kind: "number" },
      { name: "monthly_net", label: "Monatlich netto", kind: "number" },
      { name: "discount_percent", label: "Rabatt in Prozent", kind: "number" },
      { name: "maintenance_next", label: "Nächste Wartung", kind: "date" },
    ],
  },
  products: {
    table: "products",
    key: "product_id",
    singular: "Produkt",
    plural: "Produkte",
    create: [
      { name: "product_id", label: "Produktnummer", kind: "text", required: true, hint: "Muster PR-001" },
      { name: "name", label: "Bezeichnung", kind: "text", required: true },
      { name: "category", label: "Kategorie", kind: "select", required: true, options: CATEGORIES },
      { name: "unit", label: "Einheit", kind: "select", options: UNITS },
      { name: "purchase_price", label: "Kauf netto", kind: "number" },
      { name: "rental_price", label: "Miete netto", kind: "number" },
      { name: "service_price", label: "Service netto", kind: "number" },
      { name: "active", label: "Aktiv", kind: "boolean" },
    ],
    edit: [
      { name: "active", label: "Aktiv", kind: "boolean" },
      { name: "category", label: "Kategorie", kind: "select", options: CATEGORIES },
      { name: "availability", label: "Verfügbarkeit", kind: "text" },
    ],
    detail: [
      { name: "name", label: "Bezeichnung", kind: "text", required: true },
      { name: "category", label: "Kategorie", kind: "select", required: true, options: CATEGORIES },
      { name: "unit", label: "Einheit", kind: "select", options: UNITS },
      { name: "active", label: "Aktiv", kind: "boolean" },
      { name: "availability", label: "Verfügbarkeit", kind: "text" },
      { name: "purchase_price", label: "Kauf netto", kind: "number" },
      { name: "rental_price", label: "Miete netto", kind: "number" },
      { name: "service_price", label: "Service netto", kind: "number" },
      { name: "rental_months", label: "Mietdauer in Monaten", kind: "number" },
      { name: "tax_rate_percent", label: "Steuersatz in Prozent", kind: "number" },
      { name: "people_from", label: "Geeignet ab Personen", kind: "number" },
      { name: "people_to", label: "Geeignet bis Personen", kind: "number" },
      { name: "target_group", label: "Zielgruppe", kind: "text" },
      { name: "valid_from", label: "Gültig ab", kind: "date" },
      { name: "summary", label: "Kurzbeschreibung", kind: "text" },
      { name: "description", label: "Beschreibung", kind: "longtext" },
    ],
  },
  contacts: {
    table: "contacts",
    key: "contact_id",
    singular: "Kontakt",
    plural: "Kontakte",
    create: [
      { name: "contact_id", label: "Kontakt-ID", kind: "text", required: true, hint: "Muster KT-001" },
      { name: "customer_id", label: "Kundennummer", kind: "text", required: true, hint: "z. B. KD-001" },
      { name: "account_id", label: "Standort", kind: "text", hint: "Account-ID, z. B. AC-001 (für die Verknüpfung)" },
      { name: "first_name", label: "Vorname", kind: "text" },
      { name: "last_name", label: "Nachname", kind: "text", required: true },
      { name: "email", label: "E-Mail", kind: "text" },
      { name: "phone", label: "Telefon", kind: "text" },
      { name: "role_title", label: "Funktion", kind: "text" },
      { name: "is_primary", label: "Hauptkontakt", kind: "boolean" },
      { name: "contact_preference", label: "Kontaktpräferenz", kind: "text" },
    ],
    edit: [
      { name: "role_title", label: "Funktion", kind: "text" },
      { name: "is_primary", label: "Hauptkontakt", kind: "boolean" },
      { name: "contact_preference", label: "Kontaktpräferenz", kind: "text" },
    ],
    detail: [
      { name: "contact_id", label: "Kontakt-ID", kind: "text" },
      { name: "customer_id", label: "Kundennummer", kind: "text" },
      { name: "account_id", label: "Standort", kind: "text" },
      { name: "first_name", label: "Vorname", kind: "text" },
      { name: "last_name", label: "Nachname", kind: "text" },
      { name: "email", label: "E-Mail", kind: "text" },
      { name: "phone", label: "Telefon", kind: "text" },
      { name: "role_title", label: "Funktion", kind: "text" },
      { name: "is_primary", label: "Hauptkontakt", kind: "boolean" },
      { name: "contact_preference", label: "Kontaktpräferenz", kind: "text" },
    ],
  },
  offers: {
    table: "offers",
    key: "offer_id",
    singular: "Angebot",
    plural: "Angebote",
    readOnly: true,
    create: [],
    edit: [],
    detail: [
      { name: "offer_id", label: "Angebotsnummer", kind: "text" },
      { name: "revision", label: "Revision", kind: "number" },
      { name: "opportunity_id", label: "Vorgang", kind: "text" },
      { name: "customer_id", label: "Kundennummer", kind: "text" },
      { name: "account_id", label: "Standort", kind: "text" },
      { name: "status", label: "Status", kind: "text" },
      { name: "approval_status", label: "Freigabe", kind: "text" },
      { name: "approved_by", label: "Freigegeben von", kind: "text" },
      { name: "approved_at", label: "Freigegeben am", kind: "date" },
      { name: "approval_note", label: "Freigabehinweis", kind: "longtext" },
      { name: "owner", label: "Zuständig", kind: "text" },
      { name: "title", label: "Titel", kind: "text" },
      { name: "contact_id", label: "Kontakt", kind: "text" },
      { name: "created_on", label: "Erstellt am", kind: "date" },
      { name: "valid_until", label: "Gültig bis", kind: "date" },
      { name: "approval_role", label: "Freigaberolle", kind: "text" },
      { name: "customer_request", label: "Kundenwunsch", kind: "longtext" },
      { name: "net_total", label: "Netto gesamt", kind: "number" },
      { name: "discount_percent", label: "Rabatt in Prozent", kind: "number" },
      { name: "document_link", label: "Dokument", kind: "text" },
      { name: "pdf_link", label: "PDF", kind: "text" },
    ],
  },
  approvals: {
    table: "offers",
    key: "offer_id",
    singular: "Freigabe",
    plural: "Freigaben",
    readOnly: true,
    create: [],
    edit: [],
    detail: [
      { name: "offer_id", label: "Angebotsnummer", kind: "text" },
      { name: "revision", label: "Revision", kind: "number" },
      { name: "opportunity_id", label: "Vorgang", kind: "text" },
      { name: "owner", label: "Zuständig", kind: "text" },
      { name: "approval_status", label: "Freigabe", kind: "text" },
      { name: "approval_role", label: "Freigaberolle", kind: "text" },
      { name: "approval_note", label: "Freigabehinweis", kind: "longtext" },
      { name: "approved_by", label: "Entschieden von", kind: "text" },
      { name: "approved_at", label: "Entschieden am", kind: "date" },
      { name: "discount_percent", label: "Rabatt in Prozent", kind: "number" },
      { name: "pdf_link", label: "PDF", kind: "text" },
    ],
  },
} satisfies Record<string, Entity>;

export type EntityKey = keyof typeof entities;

export function isEntityKey(value: string): value is EntityKey {
  return Object.prototype.hasOwnProperty.call(entities, value);
}
