import { ListShell } from "@/components/ListShell";
import type { Column } from "@/components/ListTable";
import { listProducts, type Direction, type ProductRow } from "@/lib/crm";
import { currentAccount } from "@/lib/session";
import { translate, type Locale } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";

const columns = (locale: Locale): Column[] => [
  { key: "product_id", label: translate(locale, "column.number"), kind: "id" },
  { key: "name", label: translate(locale, "column.name") },
  { key: "category", label: translate(locale, "column.category") },
  { key: "unit", label: translate(locale, "column.unit") },
  { key: "purchase_price", label: translate(locale, "column.purchaseNet"), kind: "money" },
  { key: "rental_price", label: translate(locale, "column.rentalNet"), kind: "money" },
  { key: "service_price", label: translate(locale, "column.serviceNet"), kind: "money" },
  { key: "active", label: translate(locale, "column.active"), kind: "boolean" },
];

type Props = {
  searchParams: Promise<{ q?: string; sort?: string; dir?: string; page?: string; size?: string }>;
};

export default async function ProductsPage({ searchParams }: Props) {
  const { q = "", sort, dir, page, size } = await searchParams;
  const account = await currentAccount();
  const locale = await currentLocale();

  let rows: ProductRow[] | null = null;
  let total: number | null = null;
  let seite = Number(page) || 1;
  let proSeite = Number(size) || 0;
  let seiten = 1;
  let order = sort ?? "";
  let direction: Direction = dir === "desc" ? "desc" : "asc";
  try {
    const result = await listProducts({ q, sort, dir: direction, page: seite, size: proSeite, account });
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
      entityKey="products"
      title={translate(locale, "page.products.title")}
      description={translate(locale, "page.products.description")}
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
    />
  );
}
