import { ListShell } from "@/components/ListShell";
import type { Column } from "@/components/ListTable";
import { listContracts, listOwners, type Direction, type ContractRow, type OwnerOption } from "@/lib/crm";
import { currentAccount } from "@/lib/session";
import { translate, type Locale } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";

const columns = (locale: Locale): Column[] => [
  { key: "contract_id", label: translate(locale, "column.contract"), kind: "id" },
  { key: "company", label: translate(locale, "column.company"), linkBase: "/accounts", linkIdKey: "account_id" },
  { key: "contract_type", label: translate(locale, "column.type") },
  { key: "status", label: translate(locale, "column.status") },
  { key: "start_date", label: translate(locale, "column.start"), kind: "date" },
  { key: "end_date", label: translate(locale, "column.end"), kind: "date" },
  { key: "one_time_net", label: translate(locale, "column.oneTimeNet"), kind: "money" },
  { key: "monthly_net", label: translate(locale, "column.monthlyNet"), kind: "money" },
  { key: "owner", label: translate(locale, "column.owner") },
];

type Props = {
  searchParams: Promise<{ q?: string; sort?: string; dir?: string; page?: string; size?: string; owner?: string }>;
};

export default async function ContractsPage({ searchParams }: Props) {
  const { q = "", sort, dir, page, size, owner = "" } = await searchParams;
  const account = await currentAccount();
  const locale = await currentLocale();

  let rows: ContractRow[] | null = null;
  let total: number | null = null;
  let seite = Number(page) || 1;
  let proSeite = Number(size) || 0;
  let seiten = 1;
  let order = sort ?? "";
  let direction: Direction = dir === "desc" ? "desc" : "asc";
  let owners: OwnerOption[] = [];
  try {
    owners = await listOwners("contracts", account);
  } catch {
    owners = [];
  }
  try {
    const result = await listContracts({ q, sort, dir: direction, page: seite, size: proSeite, owner, account });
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
      entityKey="contracts"
      title={translate(locale, "page.contracts.title")}
      description={translate(locale, "page.contracts.description")}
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
      locale={locale}
    />
  );
}
