import { ListShell } from "@/components/ListShell";
import type { Column } from "@/components/ListTable";
import { listAccounts, listOwners, type Direction, type AccountRow, type OwnerOption } from "@/lib/crm";
import { currentAccount } from "@/lib/session";
import { translate, type Locale } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";

const columns = (locale: Locale): Column[] => [
  { key: "account_id", label: translate(locale, "column.accountSite"), kind: "id" },
  { key: "customer_id", label: translate(locale, "column.customerNumber"), kind: "id" },
  { key: "company", label: translate(locale, "column.company") },
  { key: "city", label: translate(locale, "column.city") },
  { key: "employees", label: translate(locale, "column.employees"), kind: "number" },
  { key: "status", label: translate(locale, "column.status") },
  { key: "owner", label: translate(locale, "column.owner") },
  { key: "parent_account_id", label: translate(locale, "column.parentSite"), kind: "id", linkBase: "/accounts", linkIdKey: "parent_account_id" },
];

type Props = {
  searchParams: Promise<{ q?: string; sort?: string; dir?: string; page?: string; size?: string; owner?: string }>;
};

export default async function AccountsPage({ searchParams }: Props) {
  const { q = "", sort, dir, page, size, owner = "" } = await searchParams;
  const account = await currentAccount();
  const locale = await currentLocale();

  let rows: AccountRow[] | null = null;
  let total: number | null = null;
  let seite = Number(page) || 1;
  let proSeite = Number(size) || 0;
  let seiten = 1;
  let order = sort ?? "";
  let direction: Direction = dir === "desc" ? "desc" : "asc";
  let owners: OwnerOption[] = [];
  try {
    owners = await listOwners("accounts", account);
  } catch {
    owners = [];
  }
  try {
    const result = await listAccounts({ q, sort, dir: direction, page: seite, size: proSeite, owner, account });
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
      entityKey="accounts"
      title={translate(locale, "page.accounts.title")}
      description={translate(locale, "page.accounts.description")}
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
