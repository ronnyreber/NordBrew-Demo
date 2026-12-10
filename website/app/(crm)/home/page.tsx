import { currentAccount } from "@/lib/session";
import { DashboardView } from "@/components/DashboardView";
import { loadDashboard } from "@/lib/dashboard";
import { currentLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";

export default async function CrmHome() {
  const account = await currentAccount();
  if (!account) return null;
  const locale = await currentLocale();

  try {
    return <DashboardView data={await loadDashboard(account, locale)} locale={locale} />;
  } catch (error) {
    console.error("[dashboard] Rollen-Dashboard nicht erreichbar", error);
    return <><header className="seitenkopf"><h1>Guten Tag, {account.role_label}</h1><p className="seitenkopf__beschreibung">{account.description}</p></header><section className="tafel"><p className="tafel__leer">Das Rollen-Dashboard ist momentan nicht erreichbar.</p></section></>;
  }
}
