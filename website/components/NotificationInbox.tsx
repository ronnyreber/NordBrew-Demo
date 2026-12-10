"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { translate, type Locale } from "@/lib/i18n";

/**
 * Notification inbox of the signed-in fixture user.
 *
 * The server decides whose notifications these are; the browser never sends
 * a user or a role. Everything here is display and marking as read.
 */

type Notification = {
  notification_id: string;
  created_at: string;
  role_key: string;
  role_label: string | null;
  kind: string;
  title: string;
  body: string;
  entity: string;
  entity_id: string;
  read_at: string | null;
  href: string;
};

type Answer =
  | { ok: true; unread_count: number; notifications: Notification[] }
  | { ok: false; error: string };

/**
 * Entities whose detail page exists. A notification about anything else
 * leads to its list instead of into a 404; offers follow with session 04.
 */
const WITH_DETAIL = new Set(["accounts", "pipeline", "contracts", "products"]);

function target(entry: Notification): string {
  return WITH_DETAIL.has(entry.entity) ? entry.href : `/${entry.entity}`;
}

function moment(value: string, locale: Locale): string {
  const stamp = new Date(value);
  if (Number.isNaN(stamp.getTime())) return "";
  return stamp.toLocaleString(locale === "en" ? "en-GB" : "de-DE", { dateStyle: "short", timeStyle: "short" });
}

export function NotificationInbox({ locale }: { locale: Locale }) {
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<Notification[] | null>(null);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      const answer: Answer = await response.json();
      if (!answer.ok) {
        setError(answer.error);
        setEntries([]);
        setUnread(0);
        return;
      }
      setError(null);
      setEntries(answer.notifications);
      setUnread(answer.unread_count);
    } catch {
      setError(translate(locale, "notifications.loadError"));
      setEntries([]);
      setUnread(0);
    } finally {
      setBusy(false);
    }
  }, []);

  // The count has to be right before the panel is ever opened, so the first
  // load happens on mount and not on the first click.
  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (box.current && !box.current.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function markRead(id: string) {
    setBusy(true);
    try {
      const response = await fetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
        method: "POST",
      });
      const answer = await response.json();
      if (!response.ok || !answer.ok) {
        setError(answer.error ?? translate(locale, "notifications.updateError"));
        return;
      }
      setError(null);
      setUnread(answer.unread_count);
      setEntries((list) =>
        list === null
          ? list
          : list.map((entry) =>
              entry.notification_id === id ? { ...entry, read_at: answer.read_at } : entry,
            ),
      );
    } catch {
      setError(translate(locale, "notifications.updateError"));
    } finally {
      setBusy(false);
    }
  }

  async function markAllRead() {
    setBusy(true);
    try {
      const response = await fetch("/api/notifications/read-all", { method: "POST" });
      const answer = await response.json();
      if (!response.ok || !answer.ok) {
        setError(answer.error ?? translate(locale, "notifications.updateAllError"));
        return;
      }
      setError(null);
      setUnread(0);
      setEntries((list) =>
        list === null
          ? list
          : list.map((entry) =>
              entry.read_at === null ? { ...entry, read_at: answer.read_at } : entry,
            ),
      );
    } catch {
      setError(translate(locale, "notifications.updateAllError"));
    } finally {
      setBusy(false);
    }
  }

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) void load();
  }

  return (
    <div className="posteingang" ref={box}>
      <button
        type="button"
        className="posteingang__knopf"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          unread === 0
            ? translate(locale, "notifications.noneUnread")
            : `${translate(locale, "notifications.label")}, ${unread} ${translate(locale, "notifications.unread")}`
        }
      >
        <span className="posteingang__zeichen" aria-hidden="true">
          ✉
        </span>
        {unread > 0 ? (
          <span className="posteingang__punkt" aria-hidden="true">
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="posteingang__tafel" role="dialog" aria-label={translate(locale, "notifications.label")}>
          <p className="posteingang__ueberschrift">
            {translate(locale, "notifications.label")}
            {unread > 0 ? (
              <span className="posteingang__zahl">
                {unread} {translate(locale, "notifications.unread")}
                <button
                  type="button"
                  className="posteingang__alle"
                  onClick={() => void markAllRead()}
                  disabled={busy}
                >
                  {translate(locale, "notifications.markAll")}
                </button>
              </span>
            ) : null}
          </p>

          {error ? <p className="posteingang__fehler">{error}</p> : null}

          {entries === null ? (
            <p className="posteingang__hinweis">{translate(locale, "notifications.loading")}</p>
          ) : entries.length === 0 && !error ? (
            <p className="posteingang__hinweis">{translate(locale, "notifications.empty")}</p>
          ) : (
            <ul className="posteingang__liste">
              {entries.map((entry) => {
                const gelesen = entry.read_at !== null;
                return (
                  <li
                    key={entry.notification_id}
                    className={
                      gelesen ? "posteingang__eintrag" : "posteingang__eintrag posteingang__eintrag--neu"
                    }
                  >
                    <a
                      className="posteingang__ziel"
                      href={target(entry)}
                      onClick={() => {
                        if (!gelesen) void markRead(entry.notification_id);
                      }}
                    >
                      <span className="posteingang__titel">{entry.title}</span>
                      <span className="posteingang__text">{entry.body}</span>
                      <span className="posteingang__fuss">
                        {moment(entry.created_at, locale)}
                        {entry.role_label ? ` · ${entry.role_label}` : ""}
                        {` · ${entry.entity_id}`}
                      </span>
                    </a>
                    {gelesen ? null : (
                      <button
                        type="button"
                        className="posteingang__gelesen"
                        onClick={() => void markRead(entry.notification_id)}
                        disabled={busy}
                      >
                        {translate(locale, "notifications.read")}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
