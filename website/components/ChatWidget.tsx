"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type SourceEvidence = {
  source_id?: string | null;
  display_name?: string | null;
  read_at?: string | null;
  current_version?: string | null;
  version?: string | null;
};

type MessageStatus = "answered" | "denied" | "error";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
  status?: MessageStatus;
  source_evidence?: SourceEvidence | null;
};

type ChatResponse = {
  answer?: unknown;
  error?: unknown;
  message?: unknown;
  status?: unknown;
  access_decision?: unknown;
  source_evidence?: SourceEvidence | null;
};

type Notice = {
  tone: "denied" | "error";
  text: string;
};

export type ChatWidgetProps = {
  accountKey: string;
  accountName: string;
  roleLabel: string;
};

const MAX_HISTORY_MESSAGES = 100;
const HISTORY_KEY_PREFIX = "nordbrew.chat.history.v1";

function historyKey(accountKey: string) {
  return `${HISTORY_KEY_PREFIX}:${accountKey}`;
}

function newMessage(message: Omit<ChatMessage, "id" | "created_at">): ChatMessage {
  return {
    ...message,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
}

function isSourceEvidence(value: unknown): value is SourceEvidence {
  return typeof value === "object" && value !== null;
}

function isChatMessage(value: unknown): value is ChatMessage {
  if (typeof value !== "object" || value === null) return false;
  const message = value as Partial<ChatMessage>;
  return (
    typeof message.id === "string" &&
    (message.role === "user" || message.role === "assistant") &&
    typeof message.content === "string" &&
    typeof message.created_at === "string"
  );
}

function readHistory(accountKey: string) {
  try {
    const raw = window.localStorage.getItem(historyKey(accountKey));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isChatMessage).slice(-MAX_HISTORY_MESSAGES) : [];
  } catch {
    return [];
  }
}

function formatReadAt(value: string | null | undefined) {
  if (!value) return "unbekannt";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("de-DE", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

function responseText(body: ChatResponse, fallback: string) {
  for (const candidate of [body.answer, body.message, body.error]) {
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
  }
  return fallback;
}

export function ChatWidget({ accountKey, accountName, roleLabel }: ChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const messagesEnd = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages(readHistory(accountKey));
    setNotice(null);
    setLoadedFor(accountKey);
  }, [accountKey]);

  useEffect(() => {
    if (loadedFor !== accountKey) return;
    try {
      window.localStorage.setItem(
        historyKey(accountKey),
        JSON.stringify(messages.slice(-MAX_HISTORY_MESSAGES)),
      );
    } catch {
      setNotice({
        tone: "error",
        text: "Der lokale Verlauf konnte nicht gespeichert werden.",
      });
    }
  }, [accountKey, loadedFor, messages]);

  useEffect(() => {
    if (!open) return;
    messagesEnd.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, open]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (busy) return;
    if (text.length < 2) {
      setNotice({ tone: "error", text: "Bitte stelle eine Frage mit mindestens zwei Zeichen." });
      return;
    }

    setNotice(null);
    setQuestion("");
    setMessages((current) => [...current, newMessage({ role: "user", content: text })]);
    setBusy(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: text, account_key: accountKey }),
      });
      const body = (await response.json().catch(() => ({}))) as ChatResponse;
      const denied =
        body.status === "denied" ||
        body.access_decision === "deny" ||
        response.status === 401 ||
        response.status === 403;
      const answered = response.ok && typeof body.answer === "string" && body.answer.trim().length > 0;
      const status: MessageStatus = denied ? "denied" : answered ? "answered" : "error";
      const content = responseText(
        body,
        status === "denied"
          ? "Diese Anfrage ist für das ausgewählte Demo-Konto nicht freigegeben."
          : "Die Anfrage konnte nicht beantwortet werden.",
      );
      const sourceEvidence = isSourceEvidence(body.source_evidence) ? body.source_evidence : null;

      setMessages((current) => [
        ...current,
        newMessage({ role: "assistant", content, status, source_evidence: sourceEvidence }),
      ]);
      if (status === "denied") {
        setNotice({ tone: "denied", text: "Anfrage abgelehnt: geschützte Daten werden nicht angezeigt." });
      } else if (status === "error") {
        setNotice({ tone: "error", text: "Die Wissensabfrage ist fehlgeschlagen. Du kannst es erneut versuchen." });
      }
    } catch {
      setMessages((current) => [
        ...current,
        newMessage({
          role: "assistant",
          content: "Der lokale Wissensdienst ist nicht erreichbar. Starte n8n und versuche es erneut.",
          status: "error",
        }),
      ]);
      setNotice({ tone: "error", text: "Der lokale Wissensdienst ist nicht erreichbar." });
    } finally {
      setBusy(false);
    }
  }

  function clearHistory() {
    setMessages([]);
    setNotice(null);
  }

  return (
    <aside className={`chat-widget${open ? " chat-widget--open" : ""}`}>
      <button
        type="button"
        className="chat-widget__launcher"
        aria-expanded={open}
        aria-controls="nordbrew-chat-widget-panel"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="chat-widget__launcher-icon" aria-hidden="true">✦</span>
        <span>Wissenschat</span>
      </button>

      {open ? (
        <section
          id="nordbrew-chat-widget-panel"
          className="chat-widget__panel"
          aria-labelledby="nordbrew-chat-widget-title"
          role="dialog"
          aria-modal="false"
        >
          <header className="chat-widget__header">
            <div>
              <p className="chat-widget__eyebrow">Lokaler Demo-Assistent</p>
              <h2 id="nordbrew-chat-widget-title">NordBrew Wissenschat</h2>
              <p className="chat-widget__identity">{accountName} · {roleLabel}</p>
            </div>
            <button
              type="button"
              className="chat-widget__close"
              aria-label="Wissenschat schließen"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </header>

          <div className="chat-widget__messages" aria-live="polite">
            {messages.length === 0 ? (
              <p className="chat-widget__empty">
                Stelle eine Frage zum Produktkatalog oder zu den freigegebenen Demo-Daten.
              </p>
            ) : (
              messages.map((message) => (
                <article
                  className={`chat-widget__message chat-widget__message--${message.role}${message.status ? ` chat-widget__message--${message.status}` : ""}`}
                  key={message.id}
                >
                  {message.status === "denied" ? <strong className="chat-widget__status">Anfrage abgelehnt</strong> : null}
                  {message.status === "error" ? <strong className="chat-widget__status">Fehler</strong> : null}
                  <p>{message.content}</p>
                  {message.role === "assistant" && message.status === "answered" && message.source_evidence ? (
                    <small className="chat-widget__source">
                      Quelle: {message.source_evidence.display_name || message.source_evidence.source_id || "unbekannt"}
                      <br />
                      Stand: {formatReadAt(message.source_evidence.read_at)}
                    </small>
                  ) : null}
                </article>
              ))
            )}
            <div ref={messagesEnd} />
          </div>

          {notice ? (
            <p className={`chat-widget__notice chat-widget__notice--${notice.tone}`} role="alert">
              {notice.text}
            </p>
          ) : null}

          <form className="chat-widget__form" onSubmit={submit}>
            <label htmlFor="nordbrew-chat-question">Deine Frage</label>
            <textarea
              id="nordbrew-chat-question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Welche Maschine passt für 25 bis 60 Personen?"
              rows={3}
              disabled={busy}
            />
            <button type="submit" className="knopf chat-widget__submit" disabled={busy}>
              {busy ? "Wird verarbeitet …" : "Frage stellen"}
            </button>
          </form>

          <footer className="chat-widget__footer">
            <button type="button" className="chat-widget__clear" onClick={clearHistory} disabled={busy || messages.length === 0}>
              Verlauf löschen
            </button>
            <small>Demo-Verlauf wird nur lokal für dieses Konto gespeichert.</small>
          </footer>
        </section>
      ) : null}
    </aside>
  );
}

