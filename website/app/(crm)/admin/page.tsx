import { redirect } from "next/navigation";
import { AdminConsole } from "@/components/AdminConsole";
import { currentAccount } from "@/lib/session";
import { translate } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const account = await currentAccount();
  if (!account) redirect("/");
  if (account.role_key !== "admin_ai_ops") redirect("/home");
  const locale = await currentLocale();
  return <><header className="seitenkopf"><h1>{translate(locale, "page.admin.title")}</h1><p className="seitenkopf__beschreibung">{translate(locale, "page.admin.description")}</p></header><AdminConsole /></>;
}
