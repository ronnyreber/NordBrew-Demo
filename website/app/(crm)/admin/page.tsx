import { redirect } from "next/navigation";
import { AdminConsole } from "@/components/AdminConsole";
import { currentAccount } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const account = await currentAccount();
  if (!account) redirect("/");
  if (account.role_key !== "admin_ai_ops") redirect("/home");
  return <><header className="seitenkopf"><h1>Admin-Betrieb</h1><p className="seitenkopf__beschreibung">Audit, Workflow-Läufe, Due Items, Fehler und lokale Draft-Mails.</p></header><AdminConsole /></>;
}
