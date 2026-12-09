/**
 * What the list views may create, change and delete.
 *
 * This file is the single whitelist used by the write endpoint: a table or a
 * column that is not named here cannot be touched from the browser, however
 * the request is formed. Column names therefore never come from user input.
 */

export type FieldKind = "text" | "number" | "date" | "select" | "boolean";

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
  /** Fields of the "Neu" dialog, in order. */
  create: Field[];
  /** Fields the "Bearbeiten" dialog may set on every selected row. */
  edit: Field[];
};

const owner: Field = {
  name: "owner",
  label: "Zuständig",
  kind: "select",
  options: ["k.dohm", "n.steiner", "r.pawlak", "s.mertens", "t.ebner"],
};

export const entities = {
  accounts: {
    table: "accounts",
    key: "account_id",
    singular: "Kunde",
    plural: "Kunden",
    create: [
      { name: "account_id", label: "Standortnummer", kind: "text", required: true, hint: "Muster AC-0001" },
      { name: "customer_id", label: "Kundennummer", kind: "text", required: true, hint: "Muster KD-0001, muss es bereits geben" },
      { name: "company", label: "Firma", kind: "text", required: true },
      { name: "street", label: "Straße", kind: "text" },
      { name: "postal_code", label: "PLZ", kind: "text" },
      { name: "city", label: "Ort", kind: "text" },
      { name: "employees", label: "Mitarbeitende", kind: "number" },
      { name: "status", label: "Status", kind: "select", required: true, options: ["Lead", "Opportunity", "Kunde", "verloren"] },
      owner,
    ],
    edit: [
      { name: "status", label: "Status", kind: "select", options: ["Lead", "Opportunity", "Kunde", "verloren"] },
      owner,
      { name: "city", label: "Ort", kind: "text" },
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
      { name: "phase", label: "Phase", kind: "select", required: true, options: ["Qualifizierung", "Bedarfsanalyse", "Angebot", "Angebot erstellt", "Freigabe ausstehend", "Verhandlung"] },
      { name: "expected_value", label: "Wert netto", kind: "number" },
      { name: "probability_percent", label: "Chance in Prozent", kind: "number" },
      { name: "expected_close", label: "Abschluss erwartet", kind: "date" },
      owner,
    ],
    edit: [
      { name: "phase", label: "Phase", kind: "select", options: ["Qualifizierung", "Bedarfsanalyse", "Angebot", "Angebot erstellt", "Freigabe ausstehend", "Verhandlung"] },
      owner,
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
      { name: "contract_type", label: "Art", kind: "select", options: ["Kauf", "Miete"] },
      { name: "status", label: "Status", kind: "select", required: true, options: ["aktiv", "Kündigung eingegangen"] },
      { name: "start_date", label: "Beginn", kind: "date" },
      { name: "term_months", label: "Laufzeit in Monaten", kind: "number" },
      { name: "end_date", label: "Ende", kind: "date" },
      { name: "one_time_net", label: "Einmalig netto", kind: "number" },
      { name: "monthly_net", label: "Monatlich netto", kind: "number" },
      owner,
    ],
    edit: [
      { name: "status", label: "Status", kind: "select", options: ["aktiv", "Kündigung eingegangen"] },
      owner,
      { name: "end_date", label: "Ende", kind: "date" },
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
      { name: "category", label: "Kategorie", kind: "select", required: true, options: ["Kaffeevollautomat", "Bohnen", "Zubehör", "Service"] },
      { name: "unit", label: "Einheit", kind: "select", options: ["Gerät", "Gerät/Monat", "Packung", "Dose", "Flasche", "Stück", "Set"] },
      { name: "purchase_price", label: "Kauf netto", kind: "number" },
      { name: "rental_price", label: "Miete netto", kind: "number" },
      { name: "service_price", label: "Service netto", kind: "number" },
      { name: "active", label: "Aktiv", kind: "boolean" },
    ],
    edit: [
      { name: "active", label: "Aktiv", kind: "boolean" },
      { name: "category", label: "Kategorie", kind: "select", options: ["Kaffeevollautomat", "Bohnen", "Zubehör", "Service"] },
      { name: "availability", label: "Verfügbarkeit", kind: "text" },
    ],
  },
} satisfies Record<string, Entity>;

export type EntityKey = keyof typeof entities;

export function isEntityKey(value: string): value is EntityKey {
  return Object.prototype.hasOwnProperty.call(entities, value);
}
