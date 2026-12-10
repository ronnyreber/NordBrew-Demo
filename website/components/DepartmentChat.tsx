"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import type { DepartmentChannel, DepartmentChannelKey } from "@/lib/department-chat";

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
};

function formatTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("de-DE", { dateStyle: "short", timeStyle: "short" }).format(date);
}

export function DepartmentChat({ accountName, channels }: Props) {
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
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Chat konnte nicht geladen werden.");
      setMessages(Array.isArray(body.messages) ? body.messages : []);
      setNotice(null);
    } catch (reason) {
      if (!silent) setNotice(reason instanceof Error ? reason.message : "Chat konnte nicht geladen werden.");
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
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Nachricht konnte nicht gespeichert werden.");
      setDraft("");
      await loadMessages(true);
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "Nachricht konnte nicht gespeichert werden.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="teamchat" aria-label="Department-Teamchat">
      <header className="teamchat__kopf">
        <div>
          <p className="hero__auge">Gemeinsamer Informationshub</p>
          <h1>Department-Chat</h1>
          <p>{accountName} · Nur freigegebene Kanäle und serverseitig geprüfte Rollen.</p>
        </div>
        <span className="teamchat__status">lokal · geteilt</span>
      </header>

      <div className="teamchat__tabs" role="tablist" aria-label="Department-Kanäle">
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
        {messages.length === 0 ? <p className="tafel__leer">Noch keine Nachrichten in diesem Kanal.</p> : null}
        {messages.map((message) => (
          <article className={`teamchat__nachricht teamchat__nachricht--${message.sender_kind}`} key={message.message_id}>
            <div className="teamchat__meta">
              <strong>{message.sender_display_name}</strong>
              <span>{message.sender_kind === "system" ? "Governance" : "Team"} · {formatTime(message.created_at)}</span>
            </div>
            <h2>{message.title}</h2>
            <p>{message.body}</p>
            {message.source_kind === "notification" ? <small>Workflow-Notification</small> : null}
          </article>
        ))}
      </div>

      {notice ? <p className="meldung meldung--fehler" role="alert">{notice}</p> : null}
      <form className="teamchat__formular" onSubmit={submit}>
        <label htmlFor="teamchat-message">Nachricht im #{currentChannel?.label.toLowerCase() ?? "kanal"}</label>
        <textarea id="teamchat-message" value={draft} onChange={(event) => setDraft(event.target.value)} rows={3} maxLength={4000} disabled={busy || !currentChannel} />
        <button className="knopf" type="submit" disabled={busy || !draft.trim() || !currentChannel}>{busy ? "Wird gespeichert …" : "Nachricht posten"}</button>
      </form>
    </section>
  );
}
