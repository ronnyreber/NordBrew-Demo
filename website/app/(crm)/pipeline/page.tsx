import { ListShell } from "@/components/ListShell";
import type { Column } from "@/components/ListTable";
import { listOpportunities, listOwners, type Direction, type OpportunityRow, type OwnerOption, type ResponseFilter, type StatusFilter } from "@/lib/crm";
import { currentAccount } from "@/lib/session";
import { translate, type Locale } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";

const columns = (locale: Locale): Column[] => [
  { key: "opportunity_id", label: translate(locale, "column.opportunity"), kind: "id" },
  { key: "title", label: translate(locale, "column.title") },
  { key: "company", label: translate(locale, "column.company"), linkBase: "/accounts", linkIdKey: "account_id" },
  { key: "phase", label: translate(locale, "column.phase") },
  { key: "status", label: translate(locale, "column.status") },
  { key: "contract_id", label: translate(locale, "column.contract"), kind: "id", linkBase: "/contracts", linkIdKey: "contract_id" },
  { key: "contract_status", label: translate(locale, "column.contractStatus") },
  { key: "contract_draft_age_hours", label: translate(locale, "column.contractDraftAge"), kind: "number" },
  { key: "response_state", label: translate(locale, "column.responseState") },
  { key: "expected_value", label: translate(locale, "column.netValue"), kind: "money" },
  { key: "probability_percent", label: translate(locale, "column.probability"), kind: "percent" },
  { key: "expected_close", label: translate(locale, "column.expectedClose"), kind: "date" },
  { key: "owner", label: translate(locale, "column.owner") },
];

type Props = {
  searchParams: Promise<{ q?: string; sort?: string; dir?: string; page?: string; size?: string; owner?: string; response?: string; status?: string }>;
};

export default async function PipelinePage({ searchParams }: Props) {
  const { q = "", sort, dir, page, size, owner = "", response: responseParam = "", status: statusParam = "" } = await searchParams;
  const response: ResponseFilter = responseParam === "open" || responseParam === "contract_draft" ? responseParam : "";
  const status: StatusFilter = statusParam === "offen" || statusParam === "gewonnen" || statusParam === "verloren" ? statusParam : "";
  const account = await currentAccount();
  const locale = await currentLocale();

  let rows: OpportunityRow[] | null = null;
  let total: number | null = null;
  let seite = Number(page) || 1;
  let proSeite = Number(size) || 0;
  let seiten = 1;
  let order = sort ?? "";
  let direction: Direction = dir === "desc" ? "desc" : "asc";
  let owners: OwnerOption[] = [];
  try {
    owners = await listOwners("pipeline", account);
  } catch {
    owners = [];
  }
  try {
    const result = await listOpportunities({ q, sort, dir: direction, page: seite, size: proSeite, owner, response, status, account });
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
      entityKey="pipeline"
      title={translate(locale, "page.pipeline.title")}
      description={translate(locale, "page.pipeline.description")}
      columns={columns(locale)}
      rows={rows}
      total={total}
      search={q}
      sort={order}
      dir={direction}
      page={seite}
      size={proSeite}
      pages={seiten}
      owners={owners}
      owner={owner}
      responseFilter={response}
      responseOptions={[
        { value: "", label: translate(locale, "list.filterAllResponses") },
        { value: "open", label: translate(locale, "list.filterResponseOpen") },
        { value: "contract_draft", label: translate(locale, "list.filterContractDraft") },
      ]}
      statusFilter={status}
      statusOptions={[
        { value: "", label: translate(locale, "list.filterAllStatuses") },
        { value: "offen", label: translate(locale, "list.statusOpen") },
        { value: "gewonnen", label: translate(locale, "list.statusWon") },
        { value: "verloren", label: translate(locale, "list.statusLost") },
      ]}
      locale={locale}
    />
  );
}
