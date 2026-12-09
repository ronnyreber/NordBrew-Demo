import { ListShell } from "@/components/ListShell";
import type { Column } from "@/components/ListTable";
import { listProducts, type ProductRow } from "@/lib/crm";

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

export default async function ProductsPage() {
  let rows: ProductRow[] | null = null;
  try {
    rows = await listProducts();
  } catch {
    rows = null;
  }

  return (
    <ListShell
      entityKey="products"
      title="Katalog"
      description="Geräte, Bohnen, Zubehör und Serviceleistungen mit den gültigen Nettopreisen."
      columns={columns}
      rows={rows}
    />
  );
}
