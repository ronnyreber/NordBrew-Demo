import { ListShell } from "@/components/ListShell";
import type { Column } from "@/components/ListTable";
import { listProducts, type Direction, type ProductRow } from "@/lib/crm";
import { currentAccount } from "@/lib/session";

export const dynamic = "force-dynamic";

const columns: Column[] = [
  { key: "product_id", label: "Nummer", kind: "id" },
  { key: "name", label: "Bezeichnung" },
  { key: "category", label: "Kategorie" },
  { key: "unit", label: "Einheit" },
  { key: "purchase_price", label: "Kauf netto", kind: "money" },
  { key: "rental_price", label: "Miete netto", kind: "money" },
  { key: "service_price", label: "Service netto", kind: "money" },
  { key: "active", label: "Aktiv", kind: "boolean" },
];

type Props = {
  searchParams: Promise<{ q?: string; sort?: string; dir?: string; page?: string; size?: string }>;
};

export default async function ProductsPage({ searchParams }: Props) {
  const { q = "", sort, dir, page, size } = await searchParams;
  const account = await currentAccount();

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
      title="Katalog"
      description="Geräte, Bohnen, Zubehör und Serviceleistungen mit den gültigen Nettopreisen."
      columns={columns}
      rows={rows}
      total={total}
      search={q}
      sort={order}
      dir={direction}
      page={seite}
      size={proSeite}
      pages={seiten}
    />
  );
}
