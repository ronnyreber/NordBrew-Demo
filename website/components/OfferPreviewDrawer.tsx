"use client";

import { createPortal } from "react-dom";

import { useEffect, useId, useRef, useState } from "react";
import type { Record_ } from "@/lib/record";
import { count, day, money, percent, text } from "@/lib/format";

type Props = {
  offerId: string;
  revision?: number;
  pdfLink?: unknown;
  record?: Record_;
  compact?: boolean;
};

function display(value: unknown, kind?: string): string {
  if (kind === "money") return money(value as string | number | null);
  if (kind === "percent") return percent(value as string | number | null);
  if (kind === "number") return count(value as string | number | null);
  if (kind === "date") return day(value as Date | string | null);
  if (kind === "boolean") return value === null || value === undefined ? "—" : value ? "ja" : "nein";
  if (value === null || value === undefined || value === "") return "—";
  return text(typeof value === "string" ? value : String(value));
}

function pdfHref(offerId: string, revision?: number) {
  const query = revision && revision > 0 ? `?revision=${encodeURIComponent(String(revision))}` : "";
  return `/api/offers/${encodeURIComponent(offerId)}/pdf${query}`;
}

export function OfferPreviewDrawer({ offerId, revision, pdfLink, record: initialRecord, compact = false }: Props) {
  const [open, setOpen] = useState(false);
  const [record, setRecord] = useState<Record_ | null>(initialRecord ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const drawerId = useId();
  const hasPdf = Boolean(pdfLink || record?.values.pdf_link);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function openPreview() {
    setOpen(true);
    if (record || loading) return;
    setLoading(true);
    setError(null);
    try {
      const query = revision && revision > 0 ? `?revision=${encodeURIComponent(String(revision))}` : "";
      const response = await fetch(`/api/offers/${encodeURIComponent(offerId)}${query}`, { cache: "no-store" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.record) {
        setError(result.error ?? "Die Angebotsdetails konnten nicht geladen werden.");
        return;
      }
      setRecord(result.record as Record_);
    } catch {
      setError("Die Angebotsdetails sind momentan nicht erreichbar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={compact ? "knopf knopf--klein knopf--intern" : "knopf knopf--klein"}
        onClick={() => void openPreview()}
        aria-haspopup="dialog"
        aria-controls={drawerId}
      >
        Vorschau
      </button>
      {hasPdf ? (
        <a className="knopf knopf--klein knopf--intern" href={pdfHref(offerId, revision)} target="_blank" rel="noreferrer">
          PDF öffnen
        </a>
      ) : (
        <span className="knopf knopf--klein knopf--intern knopf--deaktiviert" aria-disabled="true">
          PDF nicht verfügbar
        </span>
      )}

      {open ? createPortal(
        <div
          className="angebot-drawer__backdrop"
          role="presentation"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}
        >
          <aside id={drawerId} className="angebot-drawer" role="dialog" aria-modal="true" aria-labelledby={`${drawerId}-title`}>
            <header className="angebot-drawer__kopf">
              <div>
                <p className="angebot-drawer__eyebrow">Angebotsvorschau</p>
                <h2 id={`${drawerId}-title`}>{record?.heading ?? `${offerId} · Übersicht`}</h2>
                {record?.subheading ? <p>{record.subheading}</p> : null}
              </div>
              <button ref={closeRef} type="button" className="angebot-drawer__schliessen" onClick={() => setOpen(false)} aria-label="Vorschau schließen">
                ×
              </button>
            </header>

            <div className="angebot-drawer__aktionen">
              {hasPdf ? <a className="knopf knopf--klein" href={pdfHref(offerId, revision)} target="_blank" rel="noreferrer">PDF öffnen</a> : <span className="angebot-drawer__kein-pdf">Für dieses Angebot liegt kein PDF vor.</span>}
              <a className="knopf knopf--klein knopf--intern" href={`/offers/${encodeURIComponent(offerId)}`}>Großansicht öffnen</a>
            </div>

            {loading ? <p className="angebot-drawer__status">Angebotsdetails werden geladen …</p> : null}
            {error ? <p className="meldung meldung--fehler">{error}</p> : null}
            {record ? (
              <>
                <section className="angebot-drawer__sektion">
                  <h3>Alle Felder</h3>
                  <dl className="angebot-drawer__felder">
                    {record.fields.map((field) => (
                      <div key={field.label}>
                        <dt>{field.label}</dt>
                        <dd>{display(field.value, field.kind)}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
                {record.related.map((block) => (
                  <section className="angebot-drawer__sektion" key={block.title}>
                    <h3>{block.title}</h3>
                    {block.rows.length === 0 ? <p className="angebot-drawer__status">Keine Einträge.</p> : (
                      <div className="angebot-drawer__tabelle">
                        <table className="tabelle">
                          <thead><tr>{block.columns.map((column) => <th key={column.key}>{column.label}</th>)}</tr></thead>
                          <tbody>{block.rows.map((row, index) => <tr key={index}>{block.columns.map((column) => <td key={column.key}>{display(row[column.key], column.kind)}</td>)}</tr>)}</tbody>
                        </table>
                      </div>
                    )}
                  </section>
                ))}
              </>
            ) : null}
          </aside>
        </div>,
        document.body,
      ) : null}
    </>
  );
}
