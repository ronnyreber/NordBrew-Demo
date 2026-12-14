"use client";

import { useEffect, useState } from "react";

type Overview = {
  counts: { audit_events: number; workflow_runs: number; open_due_items: number };
  audit_events: Record<string, unknown>[];
  workflow_runs: Record<string, unknown>[];
  open_due_items: Record<string, unknown>[];
  mailpit_url: string;
};

type MailSummary = { ID?: string; IDString?: string; From?: { Address?: string }; To?: { Address?: string }[]; Subject?: string; Created?: string; Snippet?: string };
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

function displayValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function workflowError(run: Record<string, unknown>) {
  const direct = run.error_message ?? run.error ?? run.message;
  if (direct !== null && direct !== undefined && String(direct).trim() !== "") return String(direct);
  const log = run.error_log;
  if (log && typeof log === "object") {
    const detail = log as Record<string, unknown>;
    const message = detail.message ?? detail.error_message ?? detail.description;
    if (message) return String(message);
  }
  if (run.status === "failed") {
    const executionId = run.execution_id ? ` (Execution-ID: ${run.execution_id})` : "";
    return `n8n meldete einen Fehler; Detail nicht erfasst${executionId}.`;
  }
  return "—";
}

export function AdminConsole() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [mails, setMails] = useState<MailSummary[]>([]);
  const [selected, setSelected] = useState<MailDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void Promise.all([
      fetch("/api/admin/overview", { cache: "no-store" }).then((response) => response.json()),
      fetch("/api/admin/mail", { cache: "no-store" }).then((response) => response.json()),
    ]).then(([operations, mail]) => {
      if (!operations.ok) throw new Error(operations.error);
      setOverview(operations);
      if (mail.ok) setMails(mail.messages ?? []);
      else setError(mail.error);
    }).catch((cause) => setError(cause instanceof Error ? cause.message : "Die Adminsicht ist nicht erreichbar."));
  }, []);

  async function openMail(mail: MailSummary) {
    const id = mail.IDString ?? mail.ID;
    if (!id) return;
    const response = await fetch(`/api/admin/mail/${encodeURIComponent(id)}`, { cache: "no-store" });
    const body = await response.json();
    setSelected(body.ok ? body.message : null);
    if (!body.ok) setError(body.error);
  }

  return (
    <>
      {error ? <p className="meldung meldung--fehler">{error}</p> : null}
      <section className="dashboard-karten" aria-label="Admin-Kennzahlen">
        <article className="dashboard-karte"><p>Audit Events</p><strong>{overview?.counts.audit_events ?? "—"}</strong><span>letzte Abfrage</span></article>
        <article className="dashboard-karte"><p>Workflow-Läufe</p><strong>{overview?.counts.workflow_runs ?? "—"}</strong><span>letzte Abfrage</span></article>
        <article className="dashboard-karte"><p>Offene Due Items</p><strong>{overview?.counts.open_due_items ?? "—"}</strong><span>inklusive Eskalationen</span></article>
      </section>
      <section className="tafel">
        <h2 className="tafel__titel">Mailpit-Drafts <span className="tafel__titelzahl">lokale Demo · read-only</span></h2>
        <p className="tafel__hinweis">Die Adminrolle darf hier vollständige Inhalte und Anhänge sehen. Senden, Löschen und Antworten sind nicht verfügbar.</p>
        <div className="tafel__rollbereich"><table className="tabelle"><thead><tr><th>Erstellt</th><th>Von</th><th>An</th><th>Betreff</th><th></th></tr></thead><tbody>
          {mails.map((mail) => <tr key={mail.IDString ?? mail.ID}><td>{String(mail.Created ?? "—")}</td><td>{mail.From?.Address ?? "—"}</td><td>{mail.To?.map((to) => to.Address).join(", ") ?? "—"}</td><td>{mail.Subject ?? "—"}</td><td><button className="knopf knopf--klein" type="button" onClick={() => void openMail(mail)}>Öffnen</button></td></tr>)}
          {mails.length === 0 ? <tr><td colSpan={5}>Keine Drafts vorhanden.</td></tr> : null}
        </tbody></table></div>
      </section>
      {selected ? <section className="tafel"><h2 className="tafel__titel">Draft-Inhalt <span className="tafel__titelzahl">Demo-/Diagnosezugriff</span></h2><pre className="mailpit__inhalt">{String(selected.Text ?? selected.HTML ?? selected.Body ?? JSON.stringify(selected, null, 2))}</pre>{Array.isArray(selected.Attachments) ? <p className="tafel__hinweis">Anhänge: {selected.Attachments.map(attachmentName).join(", ") || "keine"}</p> : null}</section> : null}
      <section className="tafel"><h2 className="tafel__titel">Workflow-Läufe und Fehler</h2><p className="tafel__hinweis">Technische Fehler werden mit Knoten, Klassifikation, Schweregrad und Execution-ID angezeigt. Geschäftliche Ablehnungen bleiben nachvollziehbar, eskalieren aber nicht als Betriebsfehler.</p><div className="tafel__rollbereich"><table className="tabelle"><thead><tr><th>Workflow</th><th>Status</th><th>Fehlerknoten</th><th>Fehlerart</th><th>Schwere</th><th>Quelle</th><th>Meldung</th><th>Execution</th></tr></thead><tbody>{overview?.workflow_runs.map((run, index) => <tr key={index}><td>{displayValue(run.workflow_name)}</td><td>{displayValue(run.status)}</td><td>{displayValue(run.failed_node ?? run.node_name)}</td><td>{displayValue(run.failure_kind)}</td><td>{displayValue(run.severity)}</td><td>{displayValue(run.detail_source)}</td><td>{workflowError(run)}</td><td>{displayValue(run.execution_id)}</td></tr>)}</tbody></table></div></section>
      <section className="tafel"><h2 className="tafel__titel">Audit-Log <span className="tafel__titelzahl">{overview?.audit_events.length ?? 0} Einträge</span></h2><div className="tafel__rollbereich"><table className="tabelle"><thead><tr><th>Zeit</th><th>Rolle</th><th>Ressource</th><th>Aktion</th><th>Entscheidung</th><th>Grund</th></tr></thead><tbody>{overview?.audit_events.slice(0, 20).map((event, index) => <tr key={index}><td>{displayValue(event.occurred_at)}</td><td>{displayValue(event.role_key)}</td><td>{displayValue(event.resource_key)}</td><td>{displayValue(event.action)}</td><td>{displayValue(event.decision)}</td><td>{displayValue(event.reason)}</td></tr>)}</tbody></table></div></section>
      <section className="tafel"><h2 className="tafel__titel">Offene Fristen <span className="tafel__titelzahl">{overview?.open_due_items.length ?? 0} Einträge</span></h2><div className="tafel__rollbereich"><table className="tabelle"><thead><tr><th>Fällig</th><th>Objekt</th><th>Art</th><th>Stufe</th><th>Empfänger</th><th>Gefeuert</th></tr></thead><tbody>{overview?.open_due_items.map((item, index) => <tr key={index}><td>{displayValue(item.due_at)}</td><td>{`${displayValue(item.entity)} / ${displayValue(item.entity_id)}`}</td><td>{displayValue(item.kind)}</td><td>{displayValue(item.stage)}</td><td>{`${displayValue(item.recipient_kind)} / ${displayValue(item.recipient_key)}`}</td><td>{displayValue(item.fired_at)}</td></tr>)}</tbody></table></div></section>
      <p className="admin__mailpit-link"><a href={overview?.mailpit_url ?? "http://localhost:8025"} target="_blank" rel="noreferrer">Mailpit-Weboberfläche öffnen</a></p>
    </>
  );
}
