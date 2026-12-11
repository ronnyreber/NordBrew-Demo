"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RecordDialog } from "./RecordDialog";
import { entities, type EntityKey } from "@/lib/entities";
import { canWriteEntity } from "@/lib/permissions";

type Props = {
  entityKey: EntityKey;
  id: string;
  /** The record as it stands, to prefill the form. */
  values: Record<string, unknown>;
  /** Current role, to lock edit/delete when it lacks write rights. */
  roleKey?: string;
  /** Where to go after a delete. */
  backHref: string;
};

/** The edit and delete buttons of a detail page, with their dialogs. */
export function RecordActions({ entityKey, id, values, roleKey, backHref }: Props) {
  const router = useRouter();
  const entity = entities[entityKey];
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "fehler"; text: string } | null>(null);

  const permission = canWriteEntity(entityKey, roleKey);
  const locked = !permission.allowed;
  const lockClass = locked ? " knopf--gesperrt" : "";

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

  async function remove() {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/crm/${entityKey}`, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ids: [id] }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage({ kind: "fehler", text: result.error ?? "Das Löschen ist fehlgeschlagen." });
        return;
      }
      router.push(backHref);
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
        <div className="satzaktionen__zeile">
          <button
            type="button"
            className={`knopf knopf--klein${lockClass}`}
            title={locked ? permission.reason : undefined}
            onClick={() => {
              setMessage(null);
              setOpen(true);
            }}
            disabled={busy || locked}
          >
            Bearbeiten
          </button>
          <button
            type="button"
            className={`knopf knopf--klein knopf--gefahr${lockClass}`}
            title={locked ? permission.reason : undefined}
            onClick={() => {
              setMessage(null);
              setConfirmDelete(true);
            }}
            disabled={busy || locked}
          >
            Löschen
          </button>
        </div>
        {locked ? <p className="satzaktionen__hinweis">🔒 {permission.reason}</p> : null}
        {/* An edit failure shows inside the dialog, which stays open and covers
            this spot; only the confirmation belongs out here. */}
        {message?.kind === "ok" ? <p className="meldung meldung--ok">{message.text}</p> : null}
        {message?.kind === "fehler" && !open ? <p className="meldung meldung--fehler">{message.text}</p> : null}
      </div>

      {confirmDelete ? (
        <div className="satzaktionen__formular">
          <strong>{entity.singular} {id} löschen?</strong>
          <p className="satzaktionen__hinweis">Dieser Datensatz wird dauerhaft entfernt. Das lässt sich nicht rückgängig machen.</p>
          <div className="satzaktionen__zeile">
            <button type="button" className="knopf knopf--klein knopf--gefahr" onClick={() => void remove()} disabled={busy}>
              {busy ? "Wird gelöscht …" : "Endgültig löschen"}
            </button>
            <button type="button" className="knopf knopf--klein knopf--intern" onClick={() => setConfirmDelete(false)} disabled={busy}>
              Abbrechen
            </button>
          </div>
        </div>
      ) : null}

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
