import { ListShell } from "@/components/ListShell";
import type { Column } from "@/components/ListTable";
import { listOffers, type Direction, type OfferRow } from "@/lib/crm";
import { currentAccount } from "@/lib/session";

export const dynamic = "force-dynamic";

const columns: Column[] = [
  { key: "offer_id", label: "Angebot", kind: "id" },
  { key: "revision", label: "Revision", kind: "number" },
  { key: "company", label: "Firma" },
  { key: "title", label: "Titel" },
  { key: "status", label: "Status" },
  { key: "approval_status", label: "Freigabe" },
  { key: "net_total", label: "Wert netto", kind: "money" },
  { key: "discount_percent", label: "Rabatt", kind: "percent" },
  { key: "valid_until", label: "Gültig bis", kind: "date" },
  { key: "owner", label: "Zuständig" },
];

type Props = {
  searchParams: Promise<{ q?: string; sort?: string; dir?: string; page?: string; size?: string }>;
};

export default async function OffersPage({ searchParams }: Props) {
  const { q = "", sort, dir, page, size } = await searchParams;
  const account = await currentAccount();

  let rows: OfferRow[] | null = null;
  let total: number | null = null;
  let seite = Number(page) || 1;
  let proSeite = Number(size) || 0;
  let seiten = 1;
  let order = sort ?? "";
  let direction: Direction = dir === "desc" ? "desc" : "asc";
  try {
    const result = await listOffers({ q, sort, dir: direction, page: seite, size: proSeite, account });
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
      title="Angebote"
      description="Jeweils die neueste Revision eines Angebots. Frühere Revisionen bleiben in der Datenbank und erscheinen mit der Freigabe-Historie."
      columns={columns}
      rows={rows}
      total={total}
      search={q}
      sort={order}
      dir={direction}
      page={seite}
      size={proSeite}
      pages={seiten}
      linkRows
    />
  );
}
