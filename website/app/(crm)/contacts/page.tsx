import { ListShell } from "@/components/ListShell";
import type { Column } from "@/components/ListTable";
import { listContacts, type Direction, type ContactRow } from "@/lib/crm";
import { currentAccount } from "@/lib/session";

export const dynamic = "force-dynamic";

const columns: Column[] = [
  { key: "contact_id", label: "Kontakt", kind: "id" },
  { key: "company", label: "Firma" },
  { key: "last_name", label: "Nachname" },
  { key: "first_name", label: "Vorname" },
  { key: "role_title", label: "Funktion" },
  { key: "email", label: "E-Mail" },
  { key: "phone", label: "Telefon" },
  { key: "is_primary", label: "Haupt", kind: "boolean" },
];

type Props = {
  searchParams: Promise<{ q?: string; sort?: string; dir?: string; page?: string; size?: string }>;
};

export default async function ContactsPage({ searchParams }: Props) {
  const { q = "", sort, dir, page, size } = await searchParams;
  const account = await currentAccount();

  let rows: ContactRow[] | null = null;
  let total: number | null = null;
  let seite = Number(page) || 1;
  let proSeite = Number(size) || 0;
  let seiten = 1;
  let order = sort ?? "";
  let direction: Direction = dir === "desc" ? "desc" : "asc";
  try {
    const result = await listContacts({ q, sort, dir: direction, page: seite, size: proSeite, account });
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
      entityKey="contacts"
      title="Kontakte"
      description="Ansprechpartner der Standorte. Ein Kontakt hängt am Standort, nicht am Kunden, damit mehrere Standorte eigene Ansprechpartner haben."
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
