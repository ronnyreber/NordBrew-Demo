"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pagination } from "./Pagination";
import { RecordDialog } from "./RecordDialog";
import type { Entity } from "@/lib/entities";
import type { OwnerOption } from "@/lib/crm";
import { count, day, money, percent, text } from "@/lib/format";
import { translate, type Locale } from "@/lib/i18n";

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
  entity: Entity;
  /**
   * Whether a row links to its detail page. False while the entity has none:
   * a link into a 404 is worse than plain text.
   */
  linkRows: boolean;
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
  /** Selectable owners for the "Zuständig" filter; empty hides it. */
  owners: OwnerOption[];
  /** Active owner filter (CRM owner_key), or "" for all. */
  owner: string;
  locale: Locale;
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
  linkRows,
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
  owners,
  owner,
  locale,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [term, setTerm] = useState(search);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dialog, setDialog] = useState<"create" | "edit" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "fehler"; text: string } | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const allBox = useRef<HTMLInputElement>(null);
  const filterBox = useRef<HTMLDivElement>(null);

  // The owner filter is only useful when there is more than one owner to
  // choose from; a single-owner scope hides it.
  const canFilterOwner = owners.length > 1;
  const activeOwner = owners.find((entry) => entry.owner_key === owner) ?? null;

  useEffect(() => {
    if (!filterOpen) return;
    function onPointerDown(event: MouseEvent) {
      if (filterBox.current && !filterBox.current.contains(event.target as Node)) setFilterOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setFilterOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [filterOpen]);

  const ids = useMemo(() => rows.map((row) => String(row[entity.key])), [rows, entity.key]);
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

  /** Writes search, order, owner and page into the URL, so a view can be shared. */
  function go(next: { q?: string; sort?: string; dir?: string; page?: number; size?: number; owner?: string }) {
    const params = new URLSearchParams();
    const q = next.q ?? search;
    const key = next.sort ?? sort;
    const direction = next.dir ?? dir;
    const rows = next.size ?? size;
    const ownerFilter = next.owner ?? owner;
    // Searching, reordering, filtering or resizing makes the old page number
    // meaningless, so anything but an explicit page jump goes back to one.
    const target = next.page ?? 1;
    if (q.trim() !== "") params.set("q", q.trim());
    params.set("sort", key);
    params.set("dir", direction);
    params.set("size", String(rows));
    if (ownerFilter.trim() !== "") params.set("owner", ownerFilter.trim());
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
        setMessage({ kind: "fehler", text: result.error ?? translate(locale, "list.changeFailed") });
        return false;
      }
      const done = result.created ?? result.updated ?? result.deleted ?? 0;
      const verb = method === "POST" ? translate(locale, "list.created") : method === "PATCH" ? translate(locale, "list.updated") : translate(locale, "list.deleted");
      setMessage({
        kind: "ok",
        text: `${done} ${done === 1 ? translate(locale, "list.entry") : translate(locale, "list.entries")} ${verb}.`,
      });
      setSelected(new Set());
      router.refresh();
      return true;
    } catch {
      setMessage({ kind: "fehler", text: translate(locale, "list.serverError") });
      return false;
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="werkzeuge">
        <p className="tafel__zahl">
          {total} {total === 1 ? translate(locale, "list.entry") : translate(locale, "list.entries")}
          {search.trim() !== "" ? ` ${translate(locale, "list.for")} „${search.trim()}“` : ""}
          {selected.size > 0 ? ` · ${selected.size} ${translate(locale, "list.selected")}` : ""}
        </p>
        <div className="werkzeuge__knoepfe">
          {canFilterOwner ? (
            <div className="filter" ref={filterBox}>
              <button
                type="button"
                className={`filter__knopf${activeOwner ? " filter__knopf--aktiv" : ""}`}
                onClick={() => setFilterOpen((value) => !value)}
                aria-expanded={filterOpen}
                aria-haspopup="menu"
                title={translate(locale, "list.filterOwner")}
              >
                <span className="filter__zeichen" aria-hidden="true" />
                <span className="filter__text">
                  {activeOwner ? activeOwner.display_name : translate(locale, "list.filterOwner")}
                </span>
              </button>
              {filterOpen ? (
                <div className="filter__menue" role="menu">
                  <p className="filter__ueberschrift">{translate(locale, "list.filterOwner")}</p>
                  <ul className="filter__liste">
                    <li>
                      <button
                        type="button"
                        role="menuitemradio"
                        aria-checked={owner === ""}
                        className={`filter__eintrag${owner === "" ? " filter__eintrag--aktiv" : ""}`}
                        onClick={() => {
                          go({ owner: "" });
                          setFilterOpen(false);
                        }}
                      >
                        {translate(locale, "list.filterAll")}
                      </button>
                    </li>
                    {owners.map((entry) => (
                      <li key={entry.owner_key}>
                        <button
                          type="button"
                          role="menuitemradio"
                          aria-checked={owner === entry.owner_key}
                          className={`filter__eintrag${owner === entry.owner_key ? " filter__eintrag--aktiv" : ""}`}
                          onClick={() => {
                            go({ owner: entry.owner_key });
                            setFilterOpen(false);
                          }}
                        >
                          {entry.display_name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
          <label className="suche">
            <span className="suche__beschriftung">{translate(locale, "list.searchLabel")}</span>
            <input
              type="search"
              className="suche__feld"
              placeholder={translate(locale, "list.searchPlaceholder")}
              value={term}
              onChange={(event) => setTerm(event.target.value)}
            />
          </label>
          {entity.readOnly ? null : (
            <button
              type="button"
              className="knopf knopf--klein"
              onClick={() => setDialog("create")}
              disabled={busy}
            >
              {translate(locale, "list.new")}
            </button>
          )}
          {entity.readOnly ? null : (
            <>
              <button
                type="button"
                className="knopf knopf--klein knopf--intern"
                onClick={() => setDialog("edit")}
                disabled={busy || selected.size === 0}
              >
                {translate(locale, "list.edit")}
              </button>
              <button
                type="button"
                className="knopf knopf--klein knopf--gefahr"
                onClick={() => setConfirming(true)}
                disabled={busy || selected.size === 0}
              >
                {translate(locale, "list.delete")}
              </button>
            </>
          )}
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
              {entity.readOnly ? null : (
                <th className="tabelle__wahl">
                  <input
                    ref={allBox}
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleAll}
                    disabled={ids.length === 0}
                    aria-label={translate(locale, "list.chooseAll")}
                  />
                </th>
              )}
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
                        title={translate(locale, "list.sortBy", { label: column.label })}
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
              const id = String(row[entity.key]);
              const picked = selected.has(id);
              return (
                <tr key={id} className={picked ? "tabelle__zeile--gewaehlt" : undefined}>
                  {entity.readOnly ? null : (
                    <td className="tabelle__wahl">
                      <input
                        type="checkbox"
                        checked={picked}
                        onChange={() => toggle(id)}
                        aria-label={`${id} auswählen`}
                      />
                    </td>
                  )}
                  {columns.map((column) => (
                    <td key={column.key} className={cellClass(column.kind)}>
                      {linkRows && column.key === entity.key ? (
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
        locale={locale}
      />

      {!entity.readOnly && dialog === "create" ? (
        <RecordDialog
            title={translate(locale, "list.newTitle", { entity: entity.singular })}
          intro={translate(locale, "list.required")}
          fields={entity.create}
          submitLabel={translate(locale, "list.create")}
          mode="create"
          busy={busy}
          error={message?.kind === "fehler" ? message.text : null}
          onClose={() => setDialog(null)}
          onSubmit={async (values) => {
            if (await send("POST", { values })) setDialog(null);
          }}
        />
      ) : null}

      {!entity.readOnly && dialog === "edit" ? (
        <RecordDialog
          title={translate(locale, "list.editTitle", { count: selected.size, entry: selected.size === 1 ? translate(locale, "list.entry") : translate(locale, "list.entries") })}
          intro={translate(locale, "list.onlyFilled")}
          fields={entity.edit}
          submitLabel={translate(locale, "list.apply")}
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

      {!entity.readOnly && confirming ? (
        <div className="dialog" role="dialog" aria-modal="true" aria-label={translate(locale, "list.deleteConfirm")}>
          <div className="dialog__karte">
            <h2>
              {translate(locale, "list.deleteQuestion", { count: selected.size, entry: selected.size === 1 ? translate(locale, "list.entry") : translate(locale, "list.entries") })}
            </h2>
            <p className="dialog__text">
              {translate(locale, "list.deleteWarning")}
            </p>
            <ul className="dialog__liste">
              {[...selected].slice(0, 8).map((id) => (
                <li key={id}>{id}</li>
              ))}
                {selected.size > 8 ? <li>{translate(locale, "list.more", { count: selected.size - 8 })}</li> : null}
            </ul>
            <div className="dialog__knoepfe">
              <button
                type="button"
                className="knopf knopf--klein knopf--intern"
                onClick={() => setConfirming(false)}
                disabled={busy}
              >
                {translate(locale, "common.cancel")}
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
                {translate(locale, "list.delete")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
