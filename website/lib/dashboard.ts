import { query } from "./db";
import type { Account } from "./session";

export type DashboardCard = { label: string; value: string; detail: string };
export type DashboardSection = {
  title: string;
  columns: { key: string; label: string }[];
  rows: Record<string, unknown>[];
};
export type DashboardData = {
  title: string;
  intro: string;
  cards: DashboardCard[];
  sections: DashboardSection[];
};

const ownerFor = async (fixtureKey: string): Promise<string | null> => {
  const rows = await query<{ owner_key: string }>(
    `SELECT owner_key FROM governance.fixture_user_owner_map
      WHERE fixture_key = $1 AND active ORDER BY owner_key LIMIT 1`,
    [fixtureKey],
  );
  return rows[0]?.owner_key ?? null;
};

export async function loadDashboard(account: Account): Promise<DashboardData> {
  if (account.role_key === "sales") {
    const owner = await ownerFor(account.fixture_key);
    const [opportunities, offers, due, rows] = await Promise.all([
      query<{ count: string }>(`SELECT count(*)::text AS count FROM crm.opportunities WHERE owner = $1 AND status NOT IN ('gewonnen', 'verloren')`, [owner ?? ""]),
      query<{ count: string }>(`SELECT count(*)::text AS count FROM crm.offers WHERE owner = $1 AND approval_status = 'ausstehend'`, [owner ?? ""]),
      query<{ count: string }>(`SELECT count(*)::text AS count FROM governance.due_items WHERE resolved_at IS NULL AND (recipient_key = $1 OR (recipient_kind = 'account_owner' AND recipient_key = $2))`, [account.fixture_key, owner ?? ""]),
      query<Record<string, unknown>>(
        `SELECT o.opportunity_id, o.title, a.company, o.phase, o.expected_value, o.expected_close
           FROM crm.opportunities o LEFT JOIN crm.accounts a ON a.account_id = o.account_id
          WHERE o.owner = $1 AND o.status NOT IN ('gewonnen', 'verloren')
          ORDER BY o.expected_close NULLS LAST, o.opportunity_id LIMIT 8`,
        [owner ?? ""],
      ),
    ]);
    return {
      title: "Sales-Dashboard",
      intro: "Eigene Vorgänge, ausstehende Freigaben und fällige Aufgaben.",
      cards: [
        { label: "Offene Vorgänge", value: opportunities[0]?.count ?? "0", detail: owner ?? "Kein Owner-Mapping" },
        { label: "Freigaben", value: offers[0]?.count ?? "0", detail: "eigene Angebote" },
        { label: "Fällige Aufgaben", value: due[0]?.count ?? "0", detail: "offene Due Items" },
      ],
      sections: [{ title: "Meine Vorgänge", columns: [{ key: "opportunity_id", label: "Vorgang" }, { key: "title", label: "Titel" }, { key: "company", label: "Account" }, { key: "phase", label: "Phase" }, { key: "expected_value", label: "Wert netto" }], rows }],
    };
  }

  if (account.role_key === "teamlead_sales") {
    const [opportunities, approvals, escalations, rows] = await Promise.all([
      query<{ count: string }>(`SELECT count(*)::text AS count FROM crm.opportunities WHERE owner IN (SELECT owner_key FROM governance.fixture_user_owner_map m JOIN governance.fixture_users u ON u.fixture_key = m.fixture_key WHERE u.role_key = 'sales' AND m.active)`),
      query<{ count: string }>(`SELECT count(*)::text AS count FROM crm.offers WHERE approval_status = 'ausstehend' AND approval_role IN ('Teamleitung Sales', 'teamlead_sales')`),
      query<{ count: string }>(`SELECT count(*)::text AS count FROM governance.due_items WHERE resolved_at IS NULL AND kind = 'approval_pending' AND stage > 1`),
      query<Record<string, unknown>>(
        `SELECT o.offer_id, o.revision, a.company, o.discount_percent, o.approval_role, o.approval_status
           FROM crm.offers o LEFT JOIN crm.accounts a ON a.account_id = o.account_id
          WHERE o.approval_status = 'ausstehend' AND o.approval_role IN ('Teamleitung Sales', 'teamlead_sales')
          ORDER BY o.updated_at DESC LIMIT 8`,
      ),
    ]);
    return {
      title: "Teamleitung Sales",
      intro: "Team-Pipeline, offene Freigaben und Eskalationen im Sales-Prozess.",
      cards: [
        { label: "Team-Vorgänge", value: opportunities[0]?.count ?? "0", detail: "nicht abgeschlossen" },
        { label: "Offene Freigaben", value: approvals[0]?.count ?? "0", detail: "Teamleitung" },
        { label: "Eskalationen", value: escalations[0]?.count ?? "0", detail: "offene Stufen" },
      ],
      sections: [{ title: "Freigaben meines Teams", columns: [{ key: "offer_id", label: "Angebot" }, { key: "revision", label: "Revision" }, { key: "company", label: "Account" }, { key: "discount_percent", label: "Rabatt" }, { key: "approval_role", label: "Entscheidet" }], rows }],
    };
  }

  if (account.role_key === "ceo") {
    const [opportunities, value, approvals, escalations, rows] = await Promise.all([
      query<{ count: string }>(`SELECT count(*)::text AS count FROM crm.opportunities WHERE status NOT IN ('gewonnen', 'verloren')`),
      query<{ value: string | null }>(`SELECT COALESCE(SUM(expected_value), 0)::text AS value FROM crm.opportunities WHERE status NOT IN ('gewonnen', 'verloren')`),
      query<{ count: string }>(`SELECT count(*)::text AS count FROM crm.offers WHERE approval_status = 'ausstehend'`),
      query<{ count: string }>(`SELECT count(*)::text AS count FROM governance.due_items WHERE resolved_at IS NULL AND kind = 'approval_pending' AND stage >= 2`),
      query<Record<string, unknown>>(`SELECT phase, count(*)::text AS count, COALESCE(SUM(expected_value), 0)::text AS value FROM crm.opportunities WHERE status NOT IN ('gewonnen', 'verloren') GROUP BY phase ORDER BY count(*) DESC`),
    ]);
    return {
      title: "Geschäftsführungs-Dashboard",
      intro: "Gesamtpipeline, Werte, Freigaben und eskalierte Vorgänge.",
      cards: [
        { label: "Pipeline", value: opportunities[0]?.count ?? "0", detail: "offene Vorgänge" },
        { label: "Pipelinewert", value: `${value[0]?.value ?? "0"} €`, detail: "netto aus Positionen" },
        { label: "Freigaben", value: approvals[0]?.count ?? "0", detail: "offen" },
        { label: "Eskalationen", value: escalations[0]?.count ?? "0", detail: "ab Teamleitung" },
      ],
      sections: [{ title: "Pipeline nach Phase", columns: [{ key: "phase", label: "Phase" }, { key: "count", label: "Vorgänge" }, { key: "value", label: "Wert netto" }], rows }],
    };
  }

  if (account.role_key !== "admin_ai_ops") {
    return {
      title: "NordBrew intern",
      intro: "Für diese Rolle ist das fachliche Dashboard noch nicht Teil des Demo-Scopes.",
      cards: [],
      sections: [],
    };
  }

  const [runs, audits, due, rows] = await Promise.all([
    query<{ count: string }>(`SELECT count(*)::text AS count FROM governance.workflow_runs WHERE status = 'failed'`),
    query<{ count: string }>(`SELECT count(*)::text AS count FROM governance.audit_events WHERE occurred_at >= now() - interval '24 hours'`),
    query<{ count: string }>(`SELECT count(*)::text AS count FROM governance.due_items WHERE resolved_at IS NULL`),
    query<Record<string, unknown>>(`SELECT workflow_name, status, failed_node, error_message, started_at FROM governance.workflow_runs ORDER BY COALESCE(started_at, recorded_at) DESC LIMIT 8`),
  ]);
  return {
    title: "Admin-Dashboard",
    intro: "Betrieb, Audit, Fristen und Fehlereskalation der lokalen Demo.",
    cards: [
      { label: "Fehlgeschlagene Läufe", value: runs[0]?.count ?? "0", detail: "gesamt erfasst" },
      { label: "Audit Events", value: audits[0]?.count ?? "0", detail: "letzte 24 Stunden" },
      { label: "Offene Due Items", value: due[0]?.count ?? "0", detail: "inklusive Eskalationen" },
    ],
    sections: [{ title: "Letzte Workflow-Läufe", columns: [{ key: "workflow_name", label: "Workflow" }, { key: "status", label: "Status" }, { key: "failed_node", label: "Fehlerknoten" }, { key: "error_message", label: "Meldung" }], rows }],
  };
}
