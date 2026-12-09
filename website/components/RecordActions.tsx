"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RecordDialog } from "./RecordDialog";
import { entities, type EntityKey } from "@/lib/entities";

type Props = {
  entityKey: EntityKey;
  id: string;
  /** The record as it stands, to prefill the form. */
  values: Record<string, unknown>;
};

/** The edit button of a detail page, with its dialog. */
export function RecordActions({ entityKey, id, values }: Props) {
  const router = useRouter();
  const entity = entities[entityKey];
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "fehler"; text: string } | null>(null);

  async function save(next: Record<string, unknown>) {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/crm/${entityKey}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ids: [id], values: next, scope: "detail" }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage({ kind: "fehler", text: result.error ?? "Die Änderung ist fehlgeschlagen." });
        return;
      }
      setMessage({ kind: "ok", text: "Gespeichert." });
      setOpen(false);
      router.refresh();
    } catch {
      setMessage({ kind: "fehler", text: "Der Server ist nicht erreichbar." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="satzaktionen">
        <button
          type="button"
          className="knopf knopf--klein"
          onClick={() => {
            setMessage(null);
            setOpen(true);
          }}
          disabled={busy}
        >
          Bearbeiten
        </button>
        {/* A failure is shown inside the dialog, which stays open and covers
            this spot; only the confirmation belongs out here. */}
        {message?.kind === "ok" ? <p className="meldung meldung--ok">{message.text}</p> : null}
      </div>

      {open ? (
        <RecordDialog
          title={`${entity.singular} ${id} bearbeiten`}
          intro="Die Felder sind mit dem aktuellen Stand vorbelegt. Ein geleertes Feld wird auch in der Datenbank geleert."
          fields={entity.detail}
          submitLabel="Speichern"
          mode="detail"
          initial={values}
          busy={busy}
          error={message?.kind === "fehler" ? message.text : null}
          onClose={() => setOpen(false)}
          onSubmit={save}
        />
      ) : null}
    </>
  );
}
