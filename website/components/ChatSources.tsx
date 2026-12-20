"use client";

import { useEffect, useRef, useState } from "react";

export type Citation = {
  ref: string; id: number; display_name: string; version: string; read_at: string;
};

export function ChatSources({ citations, english, onExpire }: {
  citations: Citation[]; english: boolean; onExpire: () => void;
}) {
  const [detail, setDetail] = useState<{ title: string; text: string } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  async function openSource(item: Citation) {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setDetail({ title: item.display_name, text: english ? "Loading…" : "Wird geladen…" });
    dialog.current?.showModal();
    try {
      const response = await fetch("/api/chat/sources/" + encodeURIComponent(item.ref), {
        cache: "no-store", signal: controller.signal,
      });
      if (!response.ok) throw new Error("unavailable");
      const data = await response.json();
      if (!controller.signal.aborted) setDetail({ title: data.display_name + " · " + data.version, text: data.excerpt });
    } catch {
      if (!controller.signal.aborted) onExpire();
    }
  }

  return <div className="chat-sources">
    <strong>{english ? "Sources" : "Quellen"}</strong>
    {citations.map((item) => <button key={item.ref} type="button" onClick={() => openSource(item)}>
      [{item.id}] {item.display_name}
      <small>{item.version} · {new Date(item.read_at).toLocaleString(english ? "en-GB" : "de-DE")}</small>
    </button>)}
    <dialog ref={dialog} aria-label={detail?.title} onClose={() => {
      pending.current?.abort(); setDetail(null);
    }}>
      <strong>{detail?.title}</strong>
      <p>{detail?.text}</p>
      <button type="button" onClick={() => dialog.current?.close()}>{english ? "Close" : "Schließen"}</button>
    </dialog>
  </div>;
}
