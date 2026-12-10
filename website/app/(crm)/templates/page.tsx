import { TemplateEditor } from "@/components/TemplateEditor";
import { currentAccount } from "@/lib/session";
import { canReadTemplates, listTemplates } from "@/lib/templates";

export const dynamic = "force-dynamic";

export default async function TemplatesPage() {
  const account = await currentAccount();
  if (!account) return null;
  if (!canReadTemplates(account.role_key)) {
    return <p className="meldung meldung--fehler">Für diese Rolle sind keine Vorlagen freigegeben.</p>;
  }
  const templates = await listTemplates();
  return (
    <>
      <header className="seitenkopf">
        <h1>Vorlagen</h1>
        <p className="seitenkopf__beschreibung">
          Lokale Angebots- und Vertragsvorlagen. Versionen bleiben unveränderlich; ein Rollback erzeugt eine neue Version.
        </p>
      </header>
      <TemplateEditor templates={templates} roleKey={account.role_key} />
    </>
  );
}
