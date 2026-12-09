import { redirect } from "next/navigation";
import { AccountMenu } from "@/components/AccountMenu";
import { AdminNav } from "@/components/AdminNav";
import { currentAccount, listAccounts } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const account = await currentAccount().catch(() => null);
  if (!account) redirect("/login");
  const accounts = await listAccounts().catch(() => [account]);

  return (
    <div className="intern">
      <header className="intern__kopf">
        <div className="intern__kopfbahn">
          <a className="intern__marke" href="/admin">
            NordBrew <span>intern</span>
          </a>
          <AdminNav />
          <AccountMenu account={account} accounts={accounts} />
        </div>
      </header>
      <main className="intern__inhalt">{children}</main>
    </div>
  );
}
