import { currentAccount } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function CrmHome() {
  const account = await currentAccount();
  if (!account) return null;

  return (
    <>
      <header className="seitenkopf">
        <h1>Guten Tag, {account.role_label}</h1>
        <p className="seitenkopf__beschreibung">{account.description}</p>
      </header>

      <section className="tafel">
        <h2>Start</h2>
        <p className="tafel__leer">
          Hier entstehen die Auswertungen für diese Rolle. Bis dahin führt die Navigation oben zu
          den Accounts, der Pipeline, den Verträgen und dem Katalog.
        </p>
      </section>
    </>
  );
}
