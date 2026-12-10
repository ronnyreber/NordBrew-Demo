import { query } from "./db";
import type { Account } from "./session";
import { translate, type Locale } from "./i18n";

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

export async function loadDashboard(account: Account, locale: Locale = "de"): Promise<DashboardData> {
  const t = (key: Parameters<typeof translate>[1], values?: Record<string, string | number>) => translate(locale, key, values);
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
      title: t("dashboard.sales.title"),
      intro: t("dashboard.sales.intro"),
      cards: [
        { label: t("dashboard.sales.open"), value: opportunities[0]?.count ?? "0", detail: owner ?? t("dashboard.sales.ownerMissing") },
        { label: t("dashboard.sales.approvals"), value: offers[0]?.count ?? "0", detail: t("dashboard.sales.ownOffers") },
        { label: t("dashboard.sales.due"), value: due[0]?.count ?? "0", detail: t("dashboard.sales.openDue") },
      ],
      sections: [{ title: t("dashboard.sales.section"), columns: [{ key: "opportunity_id", label: t("dashboard.column.opportunity") }, { key: "title", label: t("dashboard.column.title") }, { key: "company", label: t("dashboard.column.account") }, { key: "phase", label: t("dashboard.column.phase") }, { key: "expected_value", label: t("dashboard.column.value") }], rows }],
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
      title: t("dashboard.teamlead.title"),
      intro: t("dashboard.teamlead.intro"),
      cards: [
        { label: t("dashboard.teamlead.opportunities"), value: opportunities[0]?.count ?? "0", detail: t("dashboard.teamlead.open") },
        { label: t("dashboard.teamlead.approvals"), value: approvals[0]?.count ?? "0", detail: t("dashboard.teamlead.role") },
        { label: t("dashboard.teamlead.escalations"), value: escalations[0]?.count ?? "0", detail: t("dashboard.teamlead.stages") },
      ],
      sections: [{ title: t("dashboard.teamlead.section"), columns: [{ key: "offer_id", label: t("dashboard.column.offer") }, { key: "revision", label: t("dashboard.column.revision") }, { key: "company", label: t("dashboard.column.account") }, { key: "discount_percent", label: t("dashboard.column.discount") }, { key: "approval_role", label: t("dashboard.column.decides") }], rows }],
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
      title: t("dashboard.ceo.title"),
      intro: t("dashboard.ceo.intro"),
      cards: [
        { label: t("dashboard.ceo.pipeline"), value: opportunities[0]?.count ?? "0", detail: t("dashboard.ceo.openOpps") },
        { label: t("dashboard.ceo.value"), value: `${value[0]?.value ?? "0"} €`, detail: t("dashboard.ceo.netPositions") },
        { label: t("dashboard.ceo.approvals"), value: approvals[0]?.count ?? "0", detail: t("dashboard.ceo.open") },
        { label: t("dashboard.ceo.escalations"), value: escalations[0]?.count ?? "0", detail: t("dashboard.ceo.fromTeamlead") },
      ],
      sections: [{ title: t("dashboard.ceo.section"), columns: [{ key: "phase", label: t("dashboard.column.phase") }, { key: "count", label: t("dashboard.column.count") }, { key: "value", label: t("dashboard.column.value") }], rows }],
    };
  }

  if (account.role_key !== "admin_ai_ops") {
    return {
      title: t("dashboard.generic.title"),
      intro: t("dashboard.generic.intro"),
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
    title: t("dashboard.admin.title"),
    intro: t("dashboard.admin.intro"),
    cards: [
      { label: t("dashboard.admin.failed"), value: runs[0]?.count ?? "0", detail: t("dashboard.admin.total") },
      { label: t("dashboard.admin.audit"), value: audits[0]?.count ?? "0", detail: t("dashboard.admin.last24") },
      { label: t("dashboard.admin.due"), value: due[0]?.count ?? "0", detail: t("dashboard.admin.including") },
    ],
    sections: [{ title: t("dashboard.admin.section"), columns: [{ key: "workflow_name", label: t("dashboard.column.workflow") }, { key: "status", label: t("dashboard.column.status") }, { key: "failed_node", label: t("dashboard.column.failedNode") }, { key: "error_message", label: t("dashboard.column.message") }], rows }],
  };
}
