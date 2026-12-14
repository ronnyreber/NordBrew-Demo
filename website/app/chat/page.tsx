"use client";

import { timestamp } from "@/lib/format";

import { FormEvent, KeyboardEvent, useEffect, useMemo, useState } from "react";
import demoUsers from "@/data/demo-users.json";

type DemoUser = (typeof demoUsers)[number];

const defaultUser = demoUsers[0];

function initials(user: DemoUser) {
  return user.display_name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();
}

export default function ChatPage() {
  const [accountKey, setAccountKey] = useState(defaultUser.fixture_key);
  const [menuOpen, setMenuOpen] = useState(false);
  const [question, setQuestion] = useState("Welche Maschine passt für 25 bis 60 Personen?");
  const [answer, setAnswer] = useState<string>();
  const [meta, setMeta] = useState<string>();
  const [actorMeta, setActorMeta] = useState<string>();
  const [busy, setBusy] = useState(false);
  const selectedUser = useMemo<DemoUser>(() => demoUsers.find((user) => user.fixture_key === accountKey) ?? defaultUser, [accountKey]);

  useEffect(() => {
    const stored = window.localStorage.getItem("nordbrew.demo.account");
    if (stored && demoUsers.some((user) => user.fixture_key === stored)) setAccountKey(stored);
  }, []);

  function selectUser(user: DemoUser) {
    setAccountKey(user.fixture_key);
    window.localStorage.setItem("nordbrew.demo.account", user.fixture_key);
    setMenuOpen(false);
    setAnswer(undefined);
    setMeta(undefined);
    setActorMeta(undefined);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setAnswer(undefined); setMeta(undefined);
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ question, account_key: selectedUser.fixture_key, preview: true }),
    });
    const body = await response.json();
    const mode = body.response_mode === "deterministic_fallback"
      ? "Lokales Modell nicht verfügbar · strukturierte Daten"
      : body.response_mode === "local_llm" ? body.llm_model : "";
    setAnswer([mode, body.answer || body.error || "Keine Antwort."].filter(Boolean).join("\n\n"));
    if (body.actor) setActorMeta(`Angemeldet als: ${body.actor.display_name} · Rolle: ${body.actor.role_label}`);
    if (body.source_evidence) setMeta(`Quelle: ${body.source_evidence.display_name || body.source_evidence.source_id} · Stand: ${timestamp(body.source_evidence.read_at)}`);
    setBusy(false);
  }

  function submitOnShortcut(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return <main className="chatseite">
    <div className="bahn">
      <div className="chatkopf">
        <a className="zurueck" href="/">← NordBrew Website</a>
        <div className="konto-menu">
          <button className="konto-trigger" type="button" aria-label="Testkonto auswählen" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
            <span className="konto-avatar" aria-hidden="true">{initials(selectedUser)}</span>
            <span className="konto-trigger__text"><strong>{selectedUser.display_name}</strong><small>{selectedUser.role_label}</small></span>
            <span className="burger-icon" aria-hidden="true"><i /><i /><i /></span>
          </button>
          {menuOpen && <div className="konto-panel" role="menu" aria-label="Demo-Testkonten">
            <div className="konto-panel__title">Testkonto auswählen</div>
            <div className="konto-panel__hint">Die Website läuft als ausgewählter Fixture-User.</div>
            {demoUsers.map((user) => <button className={`konto-option${user.fixture_key === selectedUser.fixture_key ? " konto-option--aktiv" : ""}`} type="button" role="menuitem" key={user.fixture_key} onClick={() => selectUser(user)}>
              <span className="konto-avatar konto-avatar--klein" aria-hidden="true">{initials(user)}</span>
              <span className="konto-option__text"><strong>{user.display_name}</strong><small>{user.role_label} · {user.email}</small></span>
              {user.fixture_key === selectedUser.fixture_key && <span className="konto-check" aria-label="ausgewählt">✓</span>}
            </button>)}
          </div>}
        </div>
      </div>
      <p className="hero__auge">Self-contained Demo · lokaler Wissensassistent</p>
      <h1 className="chatseite__titel">NordBrew Wissenschat</h1>
      <p className="chatseite__intro">Wähle oben ein Testkonto. Die Anfrage wird backendseitig mit dessen Fixture-Identität und Rolle autorisiert.</p>
      <form className="chatkarte" onSubmit={submit}>
        <div className="aktive-identitaet"><span className="konto-avatar konto-avatar--klein" aria-hidden="true">{initials(selectedUser)}</span><span><strong>{selectedUser.display_name}</strong><small>{selectedUser.role_label} · {selectedUser.department}</small></span></div>
        <label>Frage<textarea value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={submitOnShortcut} rows={4} /></label>
        <small className="chatseite__shortcut">Strg+Enter zum Senden</small>
        <button className="knopf" disabled={busy}>{busy ? "Frage wird verarbeitet …" : "Frage stellen"}</button>
      </form>
      {answer && <section className="chatantwort"><h2>Antwort</h2>{actorMeta && <small className="chatantwort__actor">{actorMeta}</small>}<p>{answer}</p>{meta && <small>{meta}</small>}</section>}
    </div>
  </main>;
}
