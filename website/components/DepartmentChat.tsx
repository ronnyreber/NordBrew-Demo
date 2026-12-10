"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import type { DepartmentChannel, DepartmentChannelKey } from "@/lib/department-chat";
import { translate, type Locale } from "@/lib/i18n";

type Message = {
  message_id: string;
  channel_key: DepartmentChannelKey;
  sender_kind: "user" | "system";
  sender_fixture: string | null;
  sender_display_name: string;
  title: string;
  body: string;
  source_kind: "user" | "notification" | "system";
  created_at: string;
};

type Props = {
  accountName: string;
  channels: DepartmentChannel[];
  locale: Locale;
};

function formatTime(value: string, locale: Locale) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "de-DE", { dateStyle: "short", timeStyle: "short" }).format(date);
}

export function DepartmentChat({ accountName, channels, locale }: Props) {
  const [channel, setChannel] = useState<DepartmentChannelKey>(channels[0]?.key ?? "sales");
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const currentChannel = useMemo(() => channels.find((entry) => entry.key === channel) ?? channels[0], [channel, channels]);

  async function loadMessages(silent = false) {
    if (!currentChannel) return;
    if (!silent) setBusy(true);
    try {
      const response = await fetch(`/api/department-chat?channel=${encodeURIComponent(currentChannel.key)}`, { cache: "no-store" });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : translate(locale, "chat.unreachableShort"));
      setMessages(Array.isArray(body.messages) ? body.messages : []);
      setNotice(null);
    } catch (reason) {
      if (!silent) setNotice(reason instanceof Error ? reason.message : translate(locale, "chat.unreachableShort"));
    } finally {
      if (!silent) setBusy(false);
    }
  }

  useEffect(() => {
    void loadMessages();
    const timer = window.setInterval(() => void loadMessages(true), 5000);
    return () => window.clearInterval(timer);
  }, [channel]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || busy || !currentChannel) return;
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch("/api/department-chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ channel: currentChannel.key, body: text }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : translate(locale, "teamchat.saving"));
      setDraft("");
      await loadMessages(true);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : translate(locale, "teamchat.saving"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="teamchat" aria-label={translate(locale, "teamchat.aria")}>
      <header className="teamchat__kopf">
        <div>
          <p className="hero__auge">{translate(locale, "teamchat.eyebrow")}</p>
          <h1>{translate(locale, "teamchat.title")}</h1>
          <p>{accountName} · {translate(locale, "teamchat.roleNote")}</p>
        </div>
        <span className="teamchat__status">{translate(locale, "teamchat.shared")}</span>
      </header>

      <div className="teamchat__tabs" role="tablist" aria-label={translate(locale, "teamchat.channels")}>
        {channels.map((entry) => (
          <button
            key={entry.key}
            type="button"
            role="tab"
            aria-selected={entry.key === channel}
            className={entry.key === channel ? "teamchat__tab teamchat__tab--aktiv" : "teamchat__tab"}
            onClick={() => setChannel(entry.key)}
          >
            #{entry.label.toLowerCase()}
          </button>
        ))}
      </div>

      {currentChannel ? <p className="teamchat__beschreibung">{currentChannel.description}</p> : null}
      <div className="teamchat__nachrichten" aria-live="polite">
        {messages.length === 0 ? <p className="tafel__leer">{translate(locale, "teamchat.empty")}</p> : null}
        {messages.map((message) => (
          <article className={`teamchat__nachricht teamchat__nachricht--${message.sender_kind}`} key={message.message_id}>
            <div className="teamchat__meta">
              <strong>{message.sender_display_name}</strong>
              <span>{message.sender_kind === "system" ? translate(locale, "teamchat.governance") : translate(locale, "teamchat.team")} · {formatTime(message.created_at, locale)}</span>
            </div>
            <h2>{message.title}</h2>
            <p>{message.body}</p>
            {message.source_kind === "notification" ? <small>{translate(locale, "teamchat.workflow")}</small> : null}
          </article>
        ))}
      </div>

      {notice ? <p className="meldung meldung--fehler" role="alert">{notice}</p> : null}
      <form className="teamchat__formular" onSubmit={submit}>
        <label htmlFor="teamchat-message">{translate(locale, "teamchat.channel")} #{currentChannel?.label.toLowerCase() ?? translate(locale, "teamchat.channel")}</label>
        <textarea id="teamchat-message" value={draft} onChange={(event) => setDraft(event.target.value)} rows={3} maxLength={4000} disabled={busy || !currentChannel} />
        <button className="knopf" type="submit" disabled={busy || !draft.trim() || !currentChannel}>{busy ? translate(locale, "teamchat.saving") : translate(locale, "teamchat.save")}</button>
      </form>
    </section>
  );
}
