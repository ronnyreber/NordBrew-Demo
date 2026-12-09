import { redirect } from "next/navigation";
import { AccountPicker } from "@/components/AccountPicker";
import { currentAccount, listAccounts } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await currentAccount().catch(() => null)) redirect("/admin");

  let accounts;
  try {
    accounts = await listAccounts();
  } catch {
    return (
      <main className="anmeldung">
        <div className="anmeldung__karte">
          <p className="anmeldung__marke">NordBrew Coffee</p>
          <h1>Interner Bereich</h1>
          <p className="anmeldung__hinweis anmeldung__hinweis--fehler">
            Die Datenbank ist nicht erreichbar. Starte den lokalen Stack mit{" "}
            <code>docker compose up -d postgres</code> und lade die Seite neu.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="anmeldung">
      <div className="anmeldung__karte">
        <p className="anmeldung__marke">NordBrew Coffee</p>
        <h1>Interner Bereich</h1>
        <p className="anmeldung__hinweis">
          Wähle das Konto, mit dem du arbeiten möchtest. Jedes Konto steht für eine Rolle und
          sieht nur die Daten, die dieser Rolle freigegeben sind.
        </p>
        <AccountPicker accounts={accounts} />
      </div>
    </main>
  );
}
