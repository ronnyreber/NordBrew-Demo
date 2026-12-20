"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { translate, type Locale } from "@/lib/i18n";
import { ChatSources, type Citation } from "./ChatSources";

type SourceEvidence = {
  source_id?: string | null;
  display_name?: string | null;
  read_at?: string | null;
  current_version?: string | null;
  version?: string | null;
};

type MessageStatus = "answered" | "denied" | "error";

type ChatMessage = {
  citations?: Citation[];
  draft?: string;
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
  status?: MessageStatus;
  source_evidence?: SourceEvidence | null;
};

type ChatResponse = {
  retrieval_mode?: string;
  citations?: Citation[];
  draft_text?: string;
  response_mode?: string;
  llm_model?: string;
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
  locale: Locale;
  preview?: boolean;
  rag?: boolean;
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

function formatReadAt(value: string | null | undefined, locale: Locale) {
  if (!value) return translate(locale, "chat.unknown");
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "de-DE", {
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

export function ChatWidget({ accountKey, accountName, roleLabel, locale, preview = false, rag = false }: ChatWidgetProps) {
  const [knowledge, setKnowledge] = useState(false);
  const active = useRef<AbortController | null>(null);
  const en = locale === "en";
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const messagesBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages(rag ? [] : readHistory(accountKey));
    setNotice(null);
    setLoadedFor(accountKey);
    return () => active.current?.abort();
  }, [accountKey, rag]);

  useEffect(() => {
    if (!rag) return;
    function flush() {
      active.current?.abort();
      setBusy(false);
      setMessages([]);
      setQuestion("");
      setNotice(null);
    }
    const hide = () => { if (document.hidden) flush(); };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", flush);
    };
  }, [rag]);

  useEffect(() => {
    if (rag || loadedFor !== accountKey) return;
    try {
      window.localStorage.setItem(
        historyKey(accountKey),
        JSON.stringify(messages.slice(-MAX_HISTORY_MESSAGES)),
      );
    } catch {
      setNotice({
        tone: "error",
        text: translate(locale, "chat.historyError"),
      });
    }
  }, [accountKey, loadedFor, messages, rag]);

  useEffect(() => {
    if (!open) return;
    const box = messagesBox.current;
    const last = box?.lastElementChild;
    if (!box || !last) return;
    if (messages.at(-1)?.role === "assistant") {
      box.scrollTop += last.getBoundingClientRect().top - box.getBoundingClientRect().top;
    } else {
      box.scrollTop = box.scrollHeight;
    }
  }, [messages, open]);

  function submitOnShortcut(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (busy) return;
    if (text.length < 2) {
      setNotice({ tone: "error", text: translate(locale, "chat.shortQuestion") });
      return;
    }

    setNotice(null);
    setQuestion("");
    setMessages((current) => [...current, newMessage({ role: "user", content: text })]);
    setBusy(true);
    const controller = new AbortController();
    active.current = controller;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: text, account_key: accountKey, preview, knowledge: rag && knowledge }),
        signal: controller.signal,
      });
      const body = (await response.json().catch(() => ({}))) as ChatResponse;
      if (controller.signal.aborted) return;
      const denied =
        body.status === "denied" ||
        body.access_decision === "deny" ||
        response.status === 401 ||
        response.status === 403;
      const answered = response.ok && typeof body.answer === "string" && body.answer.trim().length > 0;
      const status: MessageStatus = denied ? "denied" : answered ? "answered" : "error";
      const mode = body.response_mode === "deterministic_fallback"
        ? (locale === "en" ? "Local model unavailable · structured data" : "Lokales Modell nicht verfügbar · strukturierte Daten")
        : body.response_mode === "local_llm" ? body.llm_model : "";
      const content = responseText(
        body,
        status === "denied"
          ? translate(locale, "chat.deniedNotice")
          : translate(locale, "chat.failed"),
      );
      const sourceEvidence = isSourceEvidence(body.source_evidence) ? body.source_evidence : null;
      const method = body.retrieval_mode === "hybrid" ? "Hybrid" : body.retrieval_mode === "full_text" ? (en ? "Full text" : "Volltext") : "";
      const label = [method, mode].filter(Boolean).join(" · ");

      setMessages((current) => [
        ...current,
        newMessage({ role: "assistant", content: label ? `${label}\n\n${content}` : content, status,
          source_evidence: sourceEvidence, citations: body.citations, draft: body.draft_text }),
      ]);
      if (status === "denied") {
        setNotice({ tone: "denied", text: translate(locale, "chat.deniedNotice") });
      } else if (status === "error") {
        setNotice({ tone: "error", text: translate(locale, "chat.failed") });
      }
    } catch {
      if (controller.signal.aborted) return;
      setMessages((current) => [
        ...current,
        newMessage({
          role: "assistant",
          content: translate(locale, "chat.unreachable"),
          status: "error",
        }),
      ]);
      setNotice({ tone: "error", text: translate(locale, "chat.unreachableShort") });
    } finally {
      if (active.current === controller) setBusy(false);
    }
  }

  function clearHistory() {
    setMessages([]);
    setNotice(null);
  }

  function closePanel() {
    if (rag) {
      active.current?.abort();
      clearHistory();
      setQuestion("");
      setBusy(false);
    }
    setOpen(false);
  }

  return (
    <aside className={`chat-widget${open ? " chat-widget--open" : ""}`}>
      <button
        type="button"
        className="chat-widget__launcher"
        aria-expanded={open}
        aria-controls="nordbrew-chat-widget-panel"
        onClick={() => open ? closePanel() : setOpen(true)}
      >
        <span className="chat-widget__launcher-icon" aria-hidden="true">✦</span>
        <span>{translate(locale, "chat.launcher")}</span>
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
              <p className="chat-widget__eyebrow">{translate(locale, "chat.eyebrow")}</p>
              <h2 id="nordbrew-chat-widget-title">{translate(locale, "chat.title")}</h2>
              <p className="chat-widget__identity">{accountName} · {roleLabel}</p>
            </div>
            <button
              type="button"
              className="chat-widget__close"
              aria-label={translate(locale, "chat.close")}
              onClick={closePanel}
            >
              ×
            </button>
          </header>

          <div ref={messagesBox} className="chat-widget__messages" aria-live="polite">
            {messages.length === 0 ? (
              <p className="chat-widget__empty">
                {translate(locale, "chat.empty")}
                {rag && <button className="rag-example" type="button" onClick={() => {
                  setKnowledge(true);
                  setQuestion(en ? "Can I offer a 10% discount on two NB Office 50?" : "Darf ich für zwei NB Office 50 einen Rabatt von 10 % anbieten?");
                }}>{en ? "Try a discount question" : "Rabattbeispiel ausprobieren"}</button>}
                {rag && accountKey.startsWith("sales-") && (
                  <button className="rag-example" type="button" onClick={() => {
                    setKnowledge(true);
                    setQuestion(en ? "How long have my contract drafts been open?" : "Wie lange liegen meine offenen Vertragsentwürfe schon vor?");
                  }}>{en ? "Check open contract drafts" : "Offene Vertragsentwürfe prüfen"}</button>
                )}
                {rag && (
                  <button className="rag-example" type="button" onClick={() => {
                    setKnowledge(true);
                    setQuestion(en ? "Which tasks are open for me?" : "Welche Aufgaben sind für mich offen?");
                  }}>{en ? "My open tasks" : "Meine offenen Aufgaben"}</button>
                )}
                {rag && /^(sales-|support-)/.test(accountKey) && (
                  <button className="rag-example" type="button" onClick={() => {
                    setKnowledge(true);
                    setQuestion(en ? "What is in my inbox?" : "Was liegt in meinem Posteingang?");
                  }}>{en ? "Check inbox" : "Posteingang prüfen"}</button>
                )}
              </p>
            ) : (
              messages.map((message) => (
                <article
                  className={`chat-widget__message chat-widget__message--${message.role}${message.status ? ` chat-widget__message--${message.status}` : ""}`}
                  key={message.id}
                >
                  {message.status === "denied" ? <strong className="chat-widget__status">{translate(locale, "chat.denied")}</strong> : null}
                  {message.status === "error" ? <strong className="chat-widget__status">{translate(locale, "chat.error")}</strong> : null}
                  <p>{message.content}</p>
                  {message.draft && <p className="chat-draft"><strong>{en ? "Draft" : "Entwurf"}</strong><br />{message.draft}</p>}
                  {message.status === "answered" && message.citations?.length ? (
                    <ChatSources citations={message.citations} english={en} onExpire={() => {
                      setMessages([]);
                      setNotice({tone: "error", text: en ? "Source unavailable. Please ask again." : "Quelle nicht mehr verfügbar. Bitte erneut fragen."});
                    }} />
                  ) : message.role === "assistant" && message.status === "answered" && message.source_evidence ? (
                    <small className="chat-widget__source">
                      {translate(locale, "chat.source")}: {message.source_evidence.display_name || message.source_evidence.source_id || translate(locale, "chat.unknown")}
                      <br />
                      {translate(locale, "chat.asOf")}: {formatReadAt(message.source_evidence.read_at, locale)}
                    </small>
                  ) : null}
                </article>
              ))
            )}
          </div>

          {notice ? (
            <p className={`chat-widget__notice chat-widget__notice--${notice.tone}`} role="alert">
              {notice.text}
            </p>
          ) : null}

          <form className="chat-widget__form" onSubmit={submit}>
            {rag && <label className="rag-toggle"><input type="checkbox" checked={knowledge}
              onChange={(event) => setKnowledge(event.target.checked)} />
              {en ? "Search internal guides" : "Interne Leitfäden durchsuchen"}</label>}
            <label htmlFor="nordbrew-chat-question">{translate(locale, "chat.question")}</label>
            <textarea
              id="nordbrew-chat-question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={submitOnShortcut}
              placeholder={translate(locale, "chat.placeholder")}
              rows={3}
              disabled={busy}
            />
            <small className="chat-widget__shortcut">{translate(locale, "chat.shortcut")}</small>
            <button type="submit" className="knopf chat-widget__submit" disabled={busy}>
              {busy ? translate(locale, "chat.processing") : translate(locale, "chat.ask")}
            </button>
          </form>

          <footer className="chat-widget__footer">
            <button type="button" className="chat-widget__clear" onClick={clearHistory} disabled={busy || messages.length === 0}>
              {translate(locale, "chat.clear")}
            </button>
            <small>{rag ? (en ? "Only while open" : "Nur im offenen Chat") : translate(locale, "chat.localNote")}</small>
          </footer>
        </section>
      ) : null}
    </aside>
  );
}

