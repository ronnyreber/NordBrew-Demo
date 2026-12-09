"use client";

import { useEffect, useState } from "react";
import type { Field } from "@/lib/entities";

type Props = {
  title: string;
  intro: string;
  fields: Field[];
  submitLabel: string;
  /** "create" fills an empty row, "edit" leaves untouched fields alone. */
  mode: "create" | "edit";
  busy: boolean;
  onClose: () => void;
  onSubmit: (values: Record<string, unknown>) => void | Promise<void>;
};

/**
 * One dialog for both "Neu" and "Bearbeiten". Fields left empty are left out
 * of the result, so the mass edit only touches what was actually filled in.
 */
export function RecordDialog({ title, intro, fields, submitLabel, mode, busy, onClose, onSubmit }: Props) {
  const blank = mode === "create" ? "— bitte wählen —" : "— unverändert —";
  const [values, setValues] = useState<Record<string, string>>({});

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
    const filled: Record<string, unknown> = {};
    for (const field of fields) {
      const value = values[field.name];
      if (value === undefined || value === "") continue;
      filled[field.name] = value;
    }
    void onSubmit(filled);
  }

  return (
    <div className="dialog" role="dialog" aria-modal="true" aria-label={title}>
      <form className="dialog__karte" onSubmit={submit}>
        <h2>{title}</h2>
        <p className="dialog__text">{intro}</p>

        <div className="dialog__felder">
          {fields.map((field) => {
            const id = `feld-${field.name}`;
            return (
              <label key={field.name} className="feld" htmlFor={id}>
                <span className="feld__beschriftung">
                  {field.label}
                  {field.required ? <span aria-hidden="true"> *</span> : null}
                </span>

                {field.kind === "select" ? (
                  <select
                    id={id}
                    className="feld__eingabe"
                    value={values[field.name] ?? ""}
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
                    className="feld__eingabe"
                    value={values[field.name] ?? ""}
                    onChange={(event) => set(field.name, event.target.value)}
                  >
                    <option value="">{blank}</option>
                    <option value="true">ja</option>
                    <option value="false">nein</option>
                  </select>
                ) : (
                  <input
                    id={id}
                    className="feld__eingabe"
                    type={field.kind === "date" ? "date" : field.kind === "number" ? "number" : "text"}
                    step={field.kind === "number" ? "any" : undefined}
                    value={values[field.name] ?? ""}
                    onChange={(event) => set(field.name, event.target.value)}
                  />
                )}

                {field.hint ? <span className="feld__hinweis">{field.hint}</span> : null}
              </label>
            );
          })}
        </div>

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
