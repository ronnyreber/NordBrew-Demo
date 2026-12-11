import { ListShell } from "@/components/ListShell";
import type { Column } from "@/components/ListTable";
import { listApprovals, type Direction, type ApprovalRow } from "@/lib/crm";
import { currentAccount } from "@/lib/session";
import { translate, type Locale } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";

const columns = (locale: Locale): Column[] => [
  { key: "offer_id", label: translate(locale, "column.offer"), kind: "id" },
  { key: "revision", label: translate(locale, "column.revision"), kind: "number" },
  { key: "company", label: translate(locale, "column.company") },
  { key: "approval_role", label: translate(locale, "column.decides") },
  { key: "discount_percent", label: translate(locale, "column.discount"), kind: "percent" },
  { key: "net_total", label: translate(locale, "column.netValue"), kind: "money" },
  { key: "approval_status", label: translate(locale, "column.status") },
  { key: "valid_until", label: translate(locale, "column.validUntil"), kind: "date" },
  { key: "owner", label: translate(locale, "column.owner") },
];

type Props = {
  searchParams: Promise<{ q?: string; sort?: string; dir?: string; page?: string; size?: string }>;
};

export default async function ApprovalsPage({ searchParams }: Props) {
  const { q = "", sort, dir, page, size } = await searchParams;
  const account = await currentAccount();
  const locale = await currentLocale();

  let rows: ApprovalRow[] | null = null;
  let total: number | null = null;
  let seite = Number(page) || 1;
  let proSeite = Number(size) || 0;
  let seiten = 1;
  let order = sort ?? "";
  let direction: Direction = dir === "desc" ? "desc" : "asc";
  try {
    const result = await listApprovals({ q, sort, dir: direction, page: seite, size: proSeite, account });
    rows = result.rows;
    total = result.total;
    order = result.sort;
    direction = result.dir;
    seite = result.page;
    proSeite = result.size;
    seiten = result.pages;
  } catch {
    rows = null;
    total = null;
  }

  return (
    <ListShell
      entityKey="approvals"
      title={translate(locale, "page.approvals.title")}
      description={translate(locale, "page.approvals.description")}
      columns={columns(locale)}
      rows={rows}
      total={total}
      search={q}
      sort={order}
      dir={direction}
      page={seite}
      size={proSeite}
      pages={seiten}
      locale={locale}
      linkRows
      rowActions="approvals"
    />
  );
}
