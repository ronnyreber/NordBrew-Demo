import { ListShell } from "@/components/ListShell";
import type { Column } from "@/components/ListTable";
import { listOffers, listOwners, type Direction, type OfferRow, type OwnerOption } from "@/lib/crm";
import { currentAccount } from "@/lib/session";
import { translate, type Locale } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";

const columns = (locale: Locale): Column[] => [
  { key: "offer_id", label: translate(locale, "column.offer"), kind: "id" },
  { key: "revision", label: translate(locale, "column.revision"), kind: "number" },
  { key: "company", label: translate(locale, "column.company"), linkBase: "/accounts", linkIdKey: "account_id" },
  { key: "title", label: translate(locale, "column.title") },
  { key: "status", label: translate(locale, "column.status") },
  { key: "approval_status", label: translate(locale, "column.approval") },
  { key: "net_total", label: translate(locale, "column.netValue"), kind: "money" },
  { key: "discount_percent", label: translate(locale, "column.discount"), kind: "percent" },
  { key: "valid_until", label: translate(locale, "column.validUntil"), kind: "date" },
  { key: "owner", label: translate(locale, "column.owner") },
];

type Props = {
  searchParams: Promise<{ q?: string; sort?: string; dir?: string; page?: string; size?: string; owner?: string }>;
};

export default async function OffersPage({ searchParams }: Props) {
  const { q = "", sort, dir, page, size, owner = "" } = await searchParams;
  const account = await currentAccount();
  const locale = await currentLocale();

  let rows: OfferRow[] | null = null;
  let total: number | null = null;
  let seite = Number(page) || 1;
  let proSeite = Number(size) || 0;
  let seiten = 1;
  let order = sort ?? "";
  let direction: Direction = dir === "desc" ? "desc" : "asc";
  let owners: OwnerOption[] = [];
  try {
    owners = await listOwners("offers", account);
  } catch {
    owners = [];
  }
  try {
    const result = await listOffers({ q, sort, dir: direction, page: seite, size: proSeite, owner, account });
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
      entityKey="offers"
      title={translate(locale, "page.offers.title")}
      description={translate(locale, "page.offers.description")}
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
      linkRows
    />
  );
}
