import { redirect } from "next/navigation";
import { AccountMenu } from "@/components/AccountMenu";
import { ChatWidget } from "@/components/ChatWidget";
import { CrmNav } from "@/components/CrmNav";
import { LocaleSwitcher } from "@/components/LocaleSwitcher";
import { NotificationInbox } from "@/components/NotificationInbox";
import { currentAccount, listAccounts } from "@/lib/session";
import { currentLocale } from "@/lib/locale-server";
import { ragEnabled } from "@/lib/rag";

export const dynamic = "force-dynamic";

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const account = await currentAccount().catch(() => null);
  if (!account) redirect("/");
  const [accounts, locale] = await Promise.all([
    listAccounts().catch(() => [account]),
    currentLocale(),
  ]);

  return (
    <div className="intern">
      <header className="intern__kopf">
        <div className="intern__kopfbahn">
          <a className="intern__marke" href="/home">
            NordBrew <span>intern</span>
          </a>
          <CrmNav roleKey={account.role_key} locale={locale} />
          <div className="intern__werkzeuge">
            <LocaleSwitcher locale={locale} />
            <NotificationInbox locale={locale} />
            <AccountMenu account={account} accounts={accounts} locale={locale} />
          </div>
        </div>
      </header>
      <main className="intern__inhalt">{children}</main>
      <ChatWidget
        key={account.fixture_key}
        rag={ragEnabled}
        accountKey={account.fixture_key}
        accountName={account.display_name}
        roleLabel={account.role_label}
        locale={locale}
      />
    </div>
  );
}
