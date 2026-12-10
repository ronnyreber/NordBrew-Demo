import { MailpitViewer } from "@/components/MailpitViewer";

export const dynamic = "force-dynamic";

export default function MailPage() {
  return (
    <>
      <header className="seitenkopf">
        <h1>E-Mail-Drafts</h1>
        <p className="seitenkopf__beschreibung">Lokale Mailpit-Entwürfe im Rollen- und Abteilungsscope. Demo-/Diagnoseansicht, kein Versand.</p>
      </header>
      <MailpitViewer />
    </>
  );
}
