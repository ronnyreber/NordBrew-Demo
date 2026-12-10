"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pagination } from "./Pagination";
import { RecordDialog } from "./RecordDialog";
import type { Entity } from "@/lib/entities";
import { count, day, money, percent, text } from "@/lib/format";

export type ColumnKind = "id" | "text" | "number" | "money" | "percent" | "date" | "boolean";

export type Column = {
  key: string;
  label: string;
  kind?: ColumnKind;
};

export type Row = Record<string, unknown>;

type Props = {
  /** Which list this is; matches the key in lib/entities. */
  entityKey: string;
  /**
   * The entity when this list may be written to, otherwise null. A list
   * without an entity shows no selection, no buttons and no detail link,
   * because there is nothing behind them yet.
   */
  entity: Entity | null;
  /** The column that identifies a row. */
  rowKey: string;
  columns: Column[];
  rows: Row[];
  /** Rows matching the search before the limit. */
  total: number;
  /** Column keys the database can order by. */
  sortable: string[];
  search: string;
  sort: string;
  dir: "asc" | "desc";
  page: number;
  size: number;
  pages: number;
};

function cell(value: unknown, kind: ColumnKind | undefined) {
  switch (kind) {
    case "money":
      return money(value as string | number | null);
    case "percent":
      return percent(value as string | number | null);
    case "number":
      return count(value as string | number | null);
    case "date":
      return day(value as Date | string | null);
    case "boolean":
      return value ? "ja" : "nein";
    default:
      return text(value as string | null);
  }
}

function cellClass(kind: ColumnKind | undefined) {
  if (kind === "id") return "tabelle__kennung";
  if (kind === "money" || kind === "percent" || kind === "number") return "tabelle__zahl";
  return undefined;
}

export function ListTable({
  entityKey,
  entity,
  rowKey,
  columns,
  rows,
  total,
  sortable,
  search,
  sort,
  dir,
  page,
  size,
  pages,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [term, setTerm] = useState(search);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dialog, setDialog] = useState<"create" | "edit" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "fehler"; text: string } | null>(null);
  const allBox = useRef<HTMLInputElement>(null);

  const ids = useMemo(() => rows.map((row) => String(row[rowKey])), [rows, rowKey]);
  const allSelected = ids.length > 0 && selected.size === ids.length;
  const someSelected = selected.size > 0 && !allSelected;

  // The mixed state of the header box has no HTML attribute; it must be set
  // on the element itself.
  useEffect(() => {
    if (allBox.current) allBox.current.indeterminate = someSelected;
  }, [someSelected]);

  // A refreshed list may no longer contain rows that were selected.
  useEffect(() => {
    setSelected((current) => {
      const kept = new Set([...current].filter((id) => ids.includes(id)));
      return kept.size === current.size ? current : kept;
    });
  }, [ids]);

  /** Writes search, order and page into the URL, so a view can be shared. */
  function go(next: { q?: string; sort?: string; dir?: string; page?: number; size?: number }) {
    const params = new URLSearchParams();
    const q = next.q ?? search;
    const key = next.sort ?? sort;
    const direction = next.dir ?? dir;
    const rows = next.size ?? size;
    // Searching, reordering or resizing makes the old page number
    // meaningless, so anything but an explicit page jump goes back to one.
    const target = next.page ?? 1;
    if (q.trim() !== "") params.set("q", q.trim());
    params.set("sort", key);
    params.set("dir", direction);
    params.set("size", String(rows));
    if (target > 1) params.set("page", String(target));
    router.replace(`${pathname}?${params}`, { scroll: false });
  }

  /** Reorders by a column; clicking the active one turns the order around. */
  function reorder(key: string) {
    go({ sort: key, dir: sort === key && dir === "asc" ? "desc" : "asc" });
  }

  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(ids));
  }

  // Without the delay every keystroke would hit the database.
  useEffect(() => {
    if (term === search) return;
    const timer = setTimeout(() => go({ q: term }), 300);
    return () => clearTimeout(timer);
    // go reads search, sort and dir from the props; term is the trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term, search]);

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function send(method: "POST" | "PATCH" | "DELETE", body: Record<string, unknown>) {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/crm/${entityKey}`, {
        method,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage({ kind: "fehler", text: result.error ?? "Die Änderung ist fehlgeschlagen." });
        return false;
      }
      const done = result.created ?? result.updated ?? result.deleted ?? 0;
      const verb = method === "POST" ? "angelegt" : method === "PATCH" ? "geändert" : "gelöscht";
      setMessage({
        kind: "ok",
        text: `${done} ${done === 1 ? "Eintrag" : "Einträge"} ${verb}.`,
      });
      setSelected(new Set());
      router.refresh();
      return true;
    } catch {
      setMessage({ kind: "fehler", text: "Der Server ist nicht erreichbar." });
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="werkzeuge">
        <p className="tafel__zahl">
          {total} {total === 1 ? "Eintrag" : "Einträge"}
          {search.trim() !== "" ? ` für „${search.trim()}“` : ""}
          {selected.size > 0 ? ` · ${selected.size} auf dieser Seite ausgewählt` : ""}
        </p>
        <div className="werkzeuge__knoepfe">
          <label className="suche">
            <span className="suche__beschriftung">Liste durchsuchen</span>
            <input
              type="search"
              className="suche__feld"
              placeholder="Liste durchsuchen …"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
            />
          </label>
          {entity ? (
            <>
              <button
                type="button"
                className="knopf knopf--klein"
                onClick={() => setDialog("create")}
                disabled={busy}
              >
                Neu
              </button>
              <button
                type="button"
                className="knopf knopf--klein knopf--intern"
                onClick={() => setDialog("edit")}
                disabled={busy || selected.size === 0}
              >
                Bearbeiten
              </button>
              <button
                type="button"
                className="knopf knopf--klein knopf--gefahr"
                onClick={() => setConfirming(true)}
                disabled={busy || selected.size === 0}
              >
                Löschen
              </button>
            </>
          ) : null}
        </div>
      </div>

      {/* While a dialog is open it shows the failure itself, because it
          covers this spot. Deleting has no such dialog afterwards, so its
          failure has to land here. */}
      {message && !dialog ? (
        <p className={message.kind === "ok" ? "meldung meldung--ok" : "meldung meldung--fehler"}>
          {message.text}
        </p>
      ) : null}

      <div className="tafel__rollbereich">
        <table className="tabelle">
          <thead>
            <tr>
              {entity ? (
                <th className="tabelle__wahl">
                  <input
                    ref={allBox}
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    disabled={ids.length === 0}
                    aria-label="Alle Einträge auswählen"
                  />
                </th>
              ) : null}
              {columns.map((column) => {
                const canSort = sortable.includes(column.key);
                const active = sort === column.key;
                return (
                  <th
                    key={column.key}
                    className={cellClass(column.kind)}
                    aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : undefined}
                  >
                    {canSort ? (
                      <button
                        type="button"
                        className={active ? "spalte spalte--aktiv" : "spalte"}
                        onClick={() => reorder(column.key)}
                        title={`Nach ${column.label} sortieren`}
                      >
                        {column.label}
                        <span aria-hidden="true" className="spalte__pfeil">
                          {active ? (dir === "asc" ? "↑" : "↓") : ""}
                        </span>
                      </button>
                    ) : (
                      column.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const id = String(row[rowKey]);
              const picked = selected.has(id);
              return (
                <tr key={id} className={picked ? "tabelle__zeile--gewaehlt" : undefined}>
                  {entity ? (
                    <td className="tabelle__wahl">
                      <input
                        type="checkbox"
                        checked={picked}
                        onChange={() => toggle(id)}
                        aria-label={`${id} auswählen`}
                      />
                    </td>
                  ) : null}
                  {columns.map((column) => (
                    <td key={column.key} className={cellClass(column.kind)}>
                      {entity && column.key === rowKey ? (
                        <Link href={`/${entityKey}/${encodeURIComponent(id)}`}>
                          {cell(row[column.key], column.kind)}
                        </Link>
                      ) : (
                        cell(row[column.key], column.kind)
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Pagination
        page={page}
        pages={pages}
        size={size}
        total={total}
        shown={rows.length}
        onPage={(target) => go({ page: target })}
        onSize={(rows) => go({ size: rows })}
        disabled={busy}
      />

      {entity && dialog === "create" ? (
        <RecordDialog
          title={`Neuer ${entity.singular}`}
          intro="Pflichtfelder sind mit einem Stern markiert."
          fields={entity.create}
          submitLabel="Anlegen"
          mode="create"
          busy={busy}
          error={message?.kind === "fehler" ? message.text : null}
          onClose={() => setDialog(null)}
          onSubmit={async (values) => {
            if (await send("POST", { values })) setDialog(null);
          }}
        />
      ) : null}

      {entity && dialog === "edit" ? (
        <RecordDialog
          title={`${selected.size} ${selected.size === 1 ? "Eintrag" : "Einträge"} bearbeiten`}
          intro="Nur ausgefüllte Felder werden übernommen. Alle übrigen bleiben, wie sie sind."
          fields={entity.edit}
          submitLabel="Übernehmen"
          mode="edit"
          busy={busy}
          error={message?.kind === "fehler" ? message.text : null}
          onClose={() => setDialog(null)}
          onSubmit={async (values) => {
            if (Object.keys(values).length === 0) return;
            if (await send("PATCH", { ids: [...selected], values })) setDialog(null);
          }}
        />
      ) : null}

      {entity && confirming ? (
        <div className="dialog" role="dialog" aria-modal="true" aria-label="Löschen bestätigen">
          <div className="dialog__karte">
            <h2>
              {selected.size} {selected.size === 1 ? "Eintrag" : "Einträge"} löschen?
            </h2>
            <p className="dialog__text">
              Das lässt sich nicht rückgängig machen. Einträge, an denen noch andere Daten hängen,
              bleiben stehen und werden gemeldet.
            </p>
            <ul className="dialog__liste">
              {[...selected].slice(0, 8).map((id) => (
                <li key={id}>{id}</li>
              ))}
              {selected.size > 8 ? <li>… und {selected.size - 8} weitere</li> : null}
            </ul>
            <div className="dialog__knoepfe">
              <button
                type="button"
                className="knopf knopf--klein knopf--intern"
                onClick={() => setConfirming(false)}
                disabled={busy}
              >
                Abbrechen
              </button>
              <button
                type="button"
                className="knopf knopf--klein knopf--gefahr"
                onClick={async () => {
                  await send("DELETE", { ids: [...selected] });
                  setConfirming(false);
                }}
                disabled={busy}
              >
                Endgültig löschen
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
