import { ListShell } from "@/components/ListShell";
import type { Column } from "@/components/ListTable";
import { listContacts, type Direction, type ContactRow } from "@/lib/crm";
import { currentAccount } from "@/lib/session";
import { translate, type Locale } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";

const columns = (locale: Locale): Column[] => [
  { key: "contact_id", label: translate(locale, "column.contact"), kind: "id" },
  { key: "company", label: translate(locale, "column.company"), linkBase: "/accounts", linkIdKey: "account_id" },
  { key: "last_name", label: translate(locale, "column.lastName") },
  { key: "first_name", label: translate(locale, "column.firstName") },
  { key: "role_title", label: translate(locale, "column.function") },
  { key: "email", label: translate(locale, "column.email") },
  { key: "phone", label: translate(locale, "column.phone") },
  { key: "is_primary", label: translate(locale, "column.primary"), kind: "boolean" },
];

type Props = {
  searchParams: Promise<{ q?: string; sort?: string; dir?: string; page?: string; size?: string }>;
};

export default async function ContactsPage({ searchParams }: Props) {
  const { q = "", sort, dir, page, size } = await searchParams;
  const account = await currentAccount();
  const locale = await currentLocale();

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
      title={translate(locale, "page.contacts.title")}
      description={translate(locale, "page.contacts.description")}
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
      linkRows
    />
  );
}
