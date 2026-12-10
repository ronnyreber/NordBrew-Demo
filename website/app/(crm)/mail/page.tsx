import { MailpitViewer } from "@/components/MailpitViewer";
import { translate } from "@/lib/i18n";
import { currentLocale } from "@/lib/locale-server";

export const dynamic = "force-dynamic";

export default async function MailPage() {
  const locale = await currentLocale();
  return (
    <>
      <header className="seitenkopf">
        <h1>{translate(locale, "mail.title")}</h1>
        <p className="seitenkopf__beschreibung">{translate(locale, "mail.note")}</p>
      </header>
      <MailpitViewer locale={locale} />
    </>
  );
}
