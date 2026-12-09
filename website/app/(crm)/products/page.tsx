import { ListShell } from "@/components/ListShell";
import { listProducts, type ProductRow } from "@/lib/crm";
import { money, text } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  let rows: ProductRow[] | null = null;
  try {
    rows = await listProducts();
  } catch {
    rows = null;
  }

  return (
    <ListShell
      title="Katalog"
      description="Geräte, Bohnen, Zubehör und Serviceleistungen mit den gültigen Nettopreisen."
      shown={rows === null ? null : rows.length}
      source="crm.products"
    >
      <table className="tabelle">
        <thead>
          <tr>
            <th>Nummer</th>
            <th>Bezeichnung</th>
            <th>Kategorie</th>
            <th>Einheit</th>
            <th className="tabelle__zahl">Kauf netto</th>
            <th className="tabelle__zahl">Miete netto</th>
            <th className="tabelle__zahl">Service netto</th>
            <th>Aktiv</th>
          </tr>
        </thead>
        <tbody>
          {(rows ?? []).map((row) => (
            <tr key={row.product_id}>
              <td className="tabelle__kennung">{row.product_id}</td>
              <td>{row.name}</td>
              <td>{text(row.category)}</td>
              <td>{text(row.unit)}</td>
              <td className="tabelle__zahl">{money(row.purchase_price)}</td>
              <td className="tabelle__zahl">{money(row.rental_price)}</td>
              <td className="tabelle__zahl">{money(row.service_price)}</td>
              <td>{row.active ? "ja" : "nein"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </ListShell>
  );
}
