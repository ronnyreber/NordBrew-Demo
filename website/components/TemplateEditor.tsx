"use client";

import { useMemo, useState } from "react";
import type { Template } from "@/lib/templates";

type Props = { templates: Template[]; roleKey: string };

function safePreview(html: string): string {
  return html
    .replace(/<\/?script\b[^>]*>/gi, "")
    .replace(/\bon[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript\s*:/gi, "");
}

function formatUpdatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    timeZone: "Europe/Berlin",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.day}.${values.month}.${values.year}, ${values.hour}:${values.minute}:${values.second}`;
}

export function TemplateEditor({ templates: initial, roleKey }: Props) {
  const [templates, setTemplates] = useState(initial);
  const [selectedId, setSelectedId] = useState(initial[0]?.template_id ?? "");
  const [draft, setDraft] = useState(initial[0]?.content_html ?? "");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const canWrite = ["teamlead_sales", "ceo", "admin_ai_ops"].includes(roleKey);
  const selected = useMemo(
    () => templates.find((template) => template.template_id === selectedId) ?? templates[0],
    [selectedId, templates],
  );

  function choose(id: string) {
    const next = templates.find((template) => template.template_id === id);
    if (!next) return;
    setSelectedId(id);
    setDraft(next.content_html);
    setReason("");
    setMessage(null);
  }

  async function save(sourceVersion?: number) {
    if (!selected || !reason.trim()) {
      setMessage("Bitte einen Änderungsgrund eintragen.");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/templates/${encodeURIComponent(selected.template_id)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ content_html: sourceVersion ? undefined : draft, reason, source_version: sourceVersion }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.template) {
        setMessage(result.error ?? "Die Vorlagenänderung ist fehlgeschlagen.");
        return;
      }
      setTemplates((current) => current.map((entry) => entry.template_id === result.template.template_id ? result.template : entry));
      setDraft(result.template.content_html);
      setReason("");
      setMessage(sourceVersion ? `Rollback als Version ${result.template.version} gespeichert.` : `Version ${result.template.version} gespeichert.`);
    } catch {
      setMessage("Der Server ist nicht erreichbar.");
    } finally {
      setBusy(false);
    }
  }

  if (!selected) return <p className="meldung">Noch keine lokale Vorlage vorhanden.</p>;

  return (
    <section className="template-editor" aria-label="Vorlageneditor">
      <aside className="template-editor__liste">
        <h2>Vorlagen</h2>
        {templates.map((template) => (
          <button key={template.template_id} type="button" aria-pressed={template.template_id === selected.template_id} className={template.template_id === selected.template_id ? "template-editor__vorlage template-editor__vorlage--aktiv" : "template-editor__vorlage"} onClick={() => choose(template.template_id)}>
            <strong>{template.name}</strong>
            <span>{template.kind === "offer" ? "Angebot" : "Vertrag"} · v{template.version}</span>
          </button>
        ))}
      </aside>
      <div className="template-editor__arbeitsflaeche">
        <div className="template-editor__kopf">
          <div>
            <h2>{selected.name}</h2>
            <p>Aktive Version {selected.version} · zuletzt geändert {formatUpdatedAt(selected.updated_at)}</p>
          </div>
          <span className="badge">{canWrite ? "Bearbeitung erlaubt" : "Nur Lesen"}</span>
        </div>
        <div className="template-editor__spalten">
          <div className="template-editor__vorschau">
            <div className="template-editor__section-heading">
              <div>
                <h3>Vorschau</h3>
                <p>So wird die Vorlage im generierten Dokument aufgebaut.</p>
              </div>
              <span className="template-editor__format">{selected.kind === "offer" ? "ANGEBOT" : "VERTRAG"}</span>
            </div>
            <div className="template-preview">
              <div className="template-preview__brand">
                <strong>NORDBREW</strong>
                <span>Demo-Dokument</span>
              </div>
              <div className="template-preview__meta">
                <span>{selected.name}</span>
                <span>Version {selected.version}</span>
              </div>
              <article
                className={`template-preview__paper template-preview__paper--${selected.kind}`}
                dangerouslySetInnerHTML={{ __html: safePreview(draft) }}
              />
              <p className="template-preview__note">Platzhalter werden beim Erzeugen des Angebots oder Vertrags befüllt.</p>
            </div>
          </div>
          <div className="template-editor__code">
            <div className="template-editor__section-heading">
              <div>
                <h3>HTML-Inhalt</h3>
                <p>Versionierter Inhalt für die lokale Demo.</p>
              </div>
              <span className="template-editor__format">{canWrite ? "BEARBEITBAR" : "NUR LESEN"}</span>
            </div>
            <label className="visually-hidden" htmlFor="template-html">HTML-Inhalt</label>
            <textarea id="template-html" value={draft} onChange={(event) => setDraft(event.target.value)} readOnly={!canWrite} spellCheck={false} />
            {canWrite ? (
              <>
                <label htmlFor="template-reason">Änderungsgrund</label>
                <input id="template-reason" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="z. B. Platzhalter ergänzt" />
                <button type="button" className="knopf" onClick={() => void save()} disabled={busy}>Neue Version speichern</button>
              </>
            ) : null}
          </div>
        </div>
        <div className="template-editor__historie">
          <h3>Versionen und Rollback</h3>
          {selected.versions.map((version) => (
            <div className="template-editor__version" key={version.version_number}>
              <span>v{version.version_number} · {version.status} · {version.changed_by}</span>
              <span>{version.change_reason}</span>
              {canWrite && version.version_number !== Number(selected.version) ? <button type="button" className="knopf knopf--klein knopf--intern" onClick={() => void save(version.version_number)} disabled={busy}>Als neue Version zurückholen</button> : null}
            </div>
          ))}
        </div>
        {message ? <p className="meldung meldung--ok">{message}</p> : null}
      </div>
    </section>
  );
}
