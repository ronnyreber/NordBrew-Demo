import { TemplateEditor } from "@/components/TemplateEditor";
import { currentAccount } from "@/lib/session";
import { canReadTemplates, listTemplates } from "@/lib/templates";
import { translate } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";

export default async function TemplatesPage() {
  const account = await currentAccount();
  if (!account) return null;
  const locale = await currentLocale();
  if (!canReadTemplates(account.role_key)) {
    return <p className="meldung meldung--fehler">{translate(locale, "error.templatesDenied")}</p>;
  }
  const templates = await listTemplates();
  return (
    <>
      <header className="seitenkopf">
        <h1>{translate(locale, "page.templates.title")}</h1>
        <p className="seitenkopf__beschreibung">{translate(locale, "page.templates.description")}</p>
      </header>
      <TemplateEditor templates={templates} roleKey={account.role_key} />
    </>
  );
}
