import { redirect } from "next/navigation";
import { AccountMenu } from "@/components/AccountMenu";
import { ChatWidget } from "@/components/ChatWidget";
import { CrmNav } from "@/components/CrmNav";
import { NotificationInbox } from "@/components/NotificationInbox";
import { currentAccount, listAccounts } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const account = await currentAccount().catch(() => null);
  if (!account) redirect("/");
  const accounts = await listAccounts().catch(() => [account]);

  return (
    <div className="intern">
      <header className="intern__kopf">
        <div className="intern__kopfbahn">
          <a className="intern__marke" href="/home">
            NordBrew <span>intern</span>
          </a>
          <CrmNav roleKey={account.role_key} />
          <div className="intern__werkzeuge">
            <NotificationInbox />
            <AccountMenu account={account} accounts={accounts} />
          </div>
        </div>
      </header>
      <main className="intern__inhalt">{children}</main>
      <ChatWidget
        accountKey={account.fixture_key}
        accountName={account.display_name}
        roleLabel={account.role_label}
      />
    </div>
  );
}
