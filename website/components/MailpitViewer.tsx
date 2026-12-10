"use client";

import { useEffect, useState } from "react";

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

export function MailpitViewer() {
  const [mails, setMails] = useState<MailSummary[]>([]);
  const [selected, setSelected] = useState<MailDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/mail", { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok || !body.ok) throw new Error(body.error ?? "Drafts nicht erreichbar.");
        setMails(body.messages ?? []);
      })
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Drafts nicht erreichbar."));
  }, []);

  async function openMail(mail: MailSummary) {
    const id = mail.IDString ?? mail.ID;
    if (!id) return;
    const response = await fetch(`/api/mail/${encodeURIComponent(id)}`, { cache: "no-store" });
    const body = await response.json();
    if (!response.ok || !body.ok) {
      setError(body.error ?? "Draft nicht gefunden.");
      return;
    }
    setSelected(body.message);
  }

  return (
    <>
      {error ? <p className="meldung meldung--fehler">{error}</p> : null}
      <section className="tafel">
        <h2 className="tafel__titel">E-Mail-Drafts <span className="tafel__titelzahl">read-only · rollenbezogen</span></h2>
        <p className="tafel__hinweis">Die Liste enthält nur lokale Entwürfe, die für den ausgewählten Rollenaccount sichtbar sind. Senden, Löschen und Antworten sind nicht verfügbar.</p>
        <div className="tafel__rollbereich"><table className="tabelle"><thead><tr><th>Erstellt</th><th>Von</th><th>An</th><th>Betreff</th><th>Anhang</th><th></th></tr></thead><tbody>
          {mails.map((mail) => <tr key={mail.IDString ?? mail.ID}><td>{String(mail.Created ?? "—")}</td><td>{mail.From?.Address ?? "—"}</td><td>{mail.To?.map((to) => to.Address).join(", ") ?? "—"}</td><td>{mail.Subject ?? "—"}</td><td>{mail.Attachments ?? 0}</td><td><button className="knopf knopf--klein" type="button" onClick={() => void openMail(mail)}>Öffnen</button></td></tr>)}
          {mails.length === 0 ? <tr><td colSpan={6}>Keine sichtbaren Drafts vorhanden.</td></tr> : null}
        </tbody></table></div>
      </section>
      {selected ? <section className="tafel"><h2 className="tafel__titel">Draft-Inhalt <span className="tafel__titelzahl">read-only</span></h2><pre className="mailpit__inhalt">{String(selected.Text ?? selected.HTML ?? selected.Body ?? JSON.stringify(selected, null, 2))}</pre>{Array.isArray(selected.Attachments) ? <p className="tafel__hinweis">Anhänge: {selected.Attachments.map((attachment) => typeof attachment === "object" && attachment !== null && "Name" in attachment ? String((attachment as { Name?: unknown }).Name) : String(attachment)).join(", ") || "keine"}</p> : null}</section> : null}
    </>
  );
}
