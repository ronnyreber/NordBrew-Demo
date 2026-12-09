"use client";

import { FormEvent, useState } from "react";

const roleOptions = [
  ["sales", "Sales"],
  ["teamlead_sales", "Team Lead Sales"],
  ["ceo", "Geschäftsführung"],
] as const;

export default function ChatPage() {
  const [role, setRole] = useState("sales");
  const [question, setQuestion] = useState("Welche Maschine passt für 25 bis 60 Personen?");
  const [answer, setAnswer] = useState<string>();
  const [meta, setMeta] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setAnswer(undefined); setMeta(undefined);
    const response = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question, role_key: role }) });
    const body = await response.json();
    setAnswer(body.answer || body.error || "Keine Antwort.");
    if (body.source_evidence) setMeta(`Quelle: ${body.source_evidence.display_name || body.source_evidence.source_id} · Stand: ${body.source_evidence.read_at || "unbekannt"}`);
    setBusy(false);
  }

  return <main className="chatseite">
    <div className="bahn">
      <a className="zurueck" href="/">← NordBrew Website</a>
      <p className="hero__auge">Self-contained Demo · lokaler Wissensassistent</p>
      <h1 className="chatseite__titel">NordBrew Wissenschat</h1>
      <p className="chatseite__intro">Die Demo-Rolle bestimmt, welche strukturierte Wissensquelle abgefragt werden darf. Antworten zeigen Quelle und Aktualisierungszeit.</p>
      <form className="chatkarte" onSubmit={submit}>
        <label>Demo-Rolle<select value={role} onChange={(event) => setRole(event.target.value)}>{roleOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label>Frage<textarea value={question} onChange={(event) => setQuestion(event.target.value)} rows={4} /></label>
        <button className="knopf" disabled={busy}>{busy ? "Frage wird verarbeitet …" : "Frage stellen"}</button>
      </form>
      {answer && <section className="chatantwort"><h2>Antwort</h2><p>{answer}</p>{meta && <small>{meta}</small>}</section>}
    </div>
  </main>;
}
