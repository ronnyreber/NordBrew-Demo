"use client";

import { useEffect, useState } from "react";
import type { Field } from "@/lib/entities";

export type DialogMode = "create" | "edit" | "detail";

type Props = {
  title: string;
  intro: string;
  fields: Field[];
  submitLabel: string;
  /**
   * create - a blank form for a new row,
   * edit   - blank, and only filled fields are applied to many rows,
   * detail - prefilled with the record, and every field is sent, so
   *          clearing one really clears the column.
   */
  mode: DialogMode;
  /** Current values, for mode "detail". */
  initial?: Record<string, unknown>;
  busy: boolean;
  /** Why the last attempt failed; shown inside the dialog. */
  error?: string | null;
  onClose: () => void;
  onSubmit: (values: Record<string, unknown>) => void | Promise<void>;
};

/** Turns a value from the database into what the form control expects. */
function asInput(value: unknown, field: Field): string {
  if (value === null || value === undefined) return "";
  if (field.kind === "boolean") return value ? "true" : "false";
  if (field.kind === "date") {
    const date = value instanceof Date ? value : new Date(String(value));
    if (Number.isNaN(date.getTime())) return "";
    // Built from the local parts, because toISOString would shift the day
    // backwards for anyone east of Greenwich.
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
      date.getDate(),
    ).padStart(2, "0")}`;
  }
  return String(value);
}

export function RecordDialog({
  title,
  intro,
  fields,
  submitLabel,
  mode,
  initial,
  busy,
  error,
  onClose,
  onSubmit,
}: Props) {
  const [values, setValues] = useState<Record<string, string>>(() => {
    if (mode !== "detail" || !initial) return {};
    return Object.fromEntries(
      fields.map((field) => [field.name, asInput(initial[field.name], field)]),
    );
  });

  const blank =
    mode === "create" ? "— bitte wählen —" : mode === "edit" ? "— unverändert —" : "— leer —";

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  function set(name: string, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const result: Record<string, unknown> = {};
    for (const field of fields) {
      const value = values[field.name];
      // Only "detail" sends empty fields, because only there does an empty
      // field mean "clear this" rather than "leave it alone".
      if (mode !== "detail" && (value === undefined || value === "")) continue;
      result[field.name] = value ?? "";
    }
    void onSubmit(result);
  }

  return (
    <div className="dialog" role="dialog" aria-modal="true" aria-label={title}>
      <form className="dialog__karte" onSubmit={submit}>
        <h2>{title}</h2>
        <p className="dialog__text">{intro}</p>

        <div className="dialog__felder">
          {fields.map((field) => {
            const id = `feld-${field.name}`;
            const value = values[field.name] ?? "";
            return (
              <label key={field.name} className="dialogfeld" htmlFor={id}>
                <span className="dialogfeld__beschriftung">
                  {field.label}
                  {field.required ? <span aria-hidden="true"> *</span> : null}
                </span>

                {field.kind === "select" ? (
                  <select
                    id={id}
                    className="dialogfeld__eingabe"
                    value={value}
                    onChange={(event) => set(field.name, event.target.value)}
                  >
                    <option value="">{blank}</option>
                    {(field.options ?? []).map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                ) : field.kind === "boolean" ? (
                  <select
                    id={id}
                    className="dialogfeld__eingabe"
                    value={value}
                    onChange={(event) => set(field.name, event.target.value)}
                  >
                    <option value="">{blank}</option>
                    <option value="true">ja</option>
                    <option value="false">nein</option>
                  </select>
                ) : field.kind === "longtext" ? (
                  <textarea
                    id={id}
                    className="dialogfeld__eingabe dialogfeld__eingabe--lang"
                    rows={3}
                    value={value}
                    onChange={(event) => set(field.name, event.target.value)}
                  />
                ) : (
                  <input
                    id={id}
                    className="dialogfeld__eingabe"
                    type={
                      field.kind === "date" ? "date" : field.kind === "number" ? "number" : "text"
                    }
                    step={field.kind === "number" ? "any" : undefined}
                    value={value}
                    onChange={(event) => set(field.name, event.target.value)}
                  />
                )}

                {field.hint ? <span className="dialogfeld__hinweis">{field.hint}</span> : null}
              </label>
            );
          })}
        </div>

        {error ? <p className="meldung meldung--fehler">{error}</p> : null}

        <div className="dialog__knoepfe">
          <button
            type="button"
            className="knopf knopf--klein knopf--intern"
            onClick={onClose}
            disabled={busy}
          >
            Abbrechen
          </button>
          <button type="submit" className="knopf knopf--klein" disabled={busy}>
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
