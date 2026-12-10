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
          <button key={template.template_id} type="button" className={template.template_id === selected.template_id ? "template-editor__vorlage template-editor__vorlage--aktiv" : "template-editor__vorlage"} onClick={() => choose(template.template_id)}>
            <strong>{template.name}</strong>
            <span>{template.kind === "offer" ? "Angebot" : "Vertrag"} · v{template.version}</span>
          </button>
        ))}
      </aside>
      <div className="template-editor__arbeitsflaeche">
        <div className="template-editor__kopf">
          <div>
            <h2>{selected.name}</h2>
            <p>Aktive Version {selected.version} · zuletzt geändert {new Date(selected.updated_at).toLocaleString("de-DE")}</p>
          </div>
          <span className="badge">{canWrite ? "Bearbeitung erlaubt" : "Nur Lesen"}</span>
        </div>
        <div className="template-editor__spalten">
          <div className="template-editor__vorschau">
            <h3>Vorschau</h3>
            <article dangerouslySetInnerHTML={{ __html: safePreview(draft) }} />
          </div>
          <div className="template-editor__code">
            <label htmlFor="template-html"><h3>HTML-Inhalt</h3></label>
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
