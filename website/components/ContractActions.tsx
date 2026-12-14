"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { canActOnSalesDoc } from "@/lib/permissions";

type Props = {
  contractId: string;
  revision: number;
  status: string | null;
  roleKey: string;
};

type Operation = "send" | "resend" | "sign";

export function ContractActions({ contractId, revision, status, roleKey }: Props) {
  const router = useRouter();
  const [operation, setOperation] = useState<Operation | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const permission = canActOnSalesDoc(roleKey);
  const locked = !permission.allowed;
  const lockClass = locked ? " knopf--gesperrt" : "";
  const normalizedStatus = String(status || "").toLowerCase();
  const sent = normalizedStatus.includes("versendet") || normalizedStatus.includes("versand vorbereitet");
  const signed = normalizedStatus.includes("unterzeichnet") || normalizedStatus.includes("geschlossen");

  async function submit() {
    if (!operation) return;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/contracts/action", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ operation, contract_id: contractId, revision }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.status === "denied" || result.status === "blocked") {
        setMessage({ ok: false, text: result.reason ?? result.error ?? "Die Aktion wurde abgelehnt." });
        return;
      }
      setMessage({ ok: true, text: operation === "sign" ? "Vertrag als unterzeichnet markiert." : "E-Mail-Draft in Mailpit vorbereitet." });
      setOperation(null);
      router.refresh();
    } catch {
      setMessage({ ok: false, text: "Der lokale Vertragsdienst ist nicht erreichbar." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="satzaktionen satzaktionen--vertrag">
      <div className="satzaktionen__zeile">
        {!signed ? (
          <button type="button" className={`knopf knopf--klein${lockClass}`} title={locked ? permission.reason : undefined} onClick={() => setOperation(sent ? "resend" : "send")} disabled={busy || locked}>
            {sent ? "E-Mail erneut vorbereiten" : "E-Mail vorbereiten"}
          </button>
        ) : null}
        {sent && !signed ? (
          <button type="button" className={`knopf knopf--klein${lockClass}`} title={locked ? permission.reason : undefined} onClick={() => setOperation("sign")} disabled={busy || locked}>
            Als unterzeichnet markieren
          </button>
        ) : null}
      </div>
      {locked ? <p className="satzaktionen__hinweis">🔒 {permission.reason}</p> : null}
      {message ? <p className={message.ok ? "meldung meldung--ok" : "meldung meldung--fehler"}>{message.text}</p> : null}
      {operation ? (
        <div className="satzaktionen__formular">
          <strong>{operation === "sign" ? "Unterzeichnung bestätigen" : operation === "resend" ? "E-Mail erneut vorbereiten" : "E-Mail vorbereiten"}</strong>
          <div className="satzaktionen__zeile">
            <button type="button" className="knopf knopf--klein" onClick={() => void submit()} disabled={busy}>
              {busy ? "Wird gespeichert …" : "Bestätigen"}
            </button>
            <button type="button" className="knopf knopf--klein knopf--intern" onClick={() => setOperation(null)} disabled={busy}>
              Abbrechen
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
