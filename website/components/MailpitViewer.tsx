"use client";

import { timestamp } from "@/lib/format";

import { useEffect, useState } from "react";
import { translate, type Locale } from "@/lib/i18n";

type MailSummary = {
  ID?: string;
  IDString?: string;
  From?: { Address?: string };
  To?: { Address?: string }[];
  Subject?: string;
  Created?: string;
  Snippet?: string;
  Attachments?: number;
};

type MailDetail = Record<string, unknown>;

function attachmentName(attachment: unknown): string {
  if (typeof attachment === "string") return attachment;
  if (!attachment || typeof attachment !== "object") return String(attachment ?? "");
  const record = attachment as Record<string, unknown>;
  for (const key of ["Name", "name", "Filename", "filename", "FileName", "fileName"]) {
    if (typeof record[key] === "string" && record[key]) return record[key] as string;
  }
  return "Anhang";
}

export function MailAttachments({ mail, empty }: { mail: MailDetail; empty: string }) {
  if (!Array.isArray(mail.Attachments) || !mail.Attachments.length) return empty;
  return mail.Attachments.map((entry, index) => {
    const name = attachmentName(entry);
    const url = `/api/mail/${encodeURIComponent(String(mail.ID))}/attachments/${encodeURIComponent(entry?.PartID)}`;
    return <span key={index}>{index > 0 && ", "}{entry?.ContentType === "application/pdf" && entry.PartID
      ? <a href={url} target="_blank" rel="noopener noreferrer">{name}</a> : name}</span>;
  });
}

export function MailpitViewer({ locale }: { locale: Locale }) {
  const [mails, setMails] = useState<MailSummary[]>([]);
  const [selected, setSelected] = useState<MailDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/mail", { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok || !body.ok) throw new Error(body.error ?? translate(locale, "mail.unavailable"));
        setMails(body.messages ?? []);
      })
      .catch((cause) => setError(cause instanceof Error ? cause.message : translate(locale, "mail.unavailable")));
  }, []);

  async function openMail(mail: MailSummary) {
    const id = mail.IDString ?? mail.ID;
    if (!id) return;
    const response = await fetch(`/api/mail/${encodeURIComponent(id)}`, { cache: "no-store" });
    const body = await response.json();
    if (!response.ok || !body.ok) {
      setError(body.error ?? translate(locale, "mail.notFound"));
      return;
    }
    setSelected({ ...body.message, ID: id });
  }

  return (
    <>
      {error ? <p className="meldung meldung--fehler">{error}</p> : null}
      <section className="tafel">
        <h2 className="tafel__titel">{translate(locale, "mail.title")} <span className="tafel__titelzahl">{translate(locale, "mail.readOnlyRole")}</span></h2>
        <p className="tafel__hinweis">{translate(locale, "mail.note")}</p>
        <div className="tafel__rollbereich"><table className="tabelle"><thead><tr><th>{translate(locale, "mail.created")}</th><th>{translate(locale, "mail.from")}</th><th>{translate(locale, "mail.to")}</th><th>{translate(locale, "mail.subject")}</th><th>{translate(locale, "mail.attachment")}</th><th></th></tr></thead><tbody>
          {mails.map((mail) => <tr key={mail.IDString ?? mail.ID}><td>{timestamp(mail.Created, locale)}</td><td>{mail.From?.Address ?? "—"}</td><td>{mail.To?.map((to) => to.Address).join(", ") ?? "—"}</td><td>{mail.Subject ?? "—"}</td><td>{mail.Attachments ?? 0}</td><td><button className="knopf knopf--klein" type="button" onClick={() => void openMail(mail)}>{translate(locale, "mail.open")}</button></td></tr>)}
          {mails.length === 0 ? <tr><td colSpan={6}>{translate(locale, "mail.empty")}</td></tr> : null}
        </tbody></table></div>
      </section>
      {selected ? <section className="tafel"><h2 className="tafel__titel">{translate(locale, "mail.content")} <span className="tafel__titelzahl">read-only</span></h2><pre className="mailpit__inhalt">{String(selected.Text ?? selected.HTML ?? selected.Body ?? JSON.stringify(selected, null, 2))}</pre>{Array.isArray(selected.Attachments) ? <p className="tafel__hinweis">{translate(locale, "mail.attachments")}: <MailAttachments mail={selected} empty={translate(locale, "mail.none")} /></p> : null}</section> : null}
    </>
  );
}
