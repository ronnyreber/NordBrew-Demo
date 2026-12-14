"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = {
  offerId: string;
  revision: number;
  allowed: boolean;
  reason?: string;
};

export function ContractCreateAction({ offerId, revision, allowed, reason }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function createContract() {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/contracts/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ offer_id: offerId, revision }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.status === "blocked" || result.status === "denied") {
        setMessage(result.reason ?? result.error ?? "Der Vertragsentwurf konnte nicht erstellt werden.");
        return;
      }
      if (result.contract_id) {
        router.push(`/contracts/${encodeURIComponent(String(result.contract_id))}`);
        return;
      }
      setMessage("Der Vertragsentwurf wurde erstellt.");
    } catch {
      setMessage("Der lokale Vertragsdienst ist nicht erreichbar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={`knopf knopf--klein knopf--intern${allowed ? "" : " knopf--gesperrt"}`}
        title={allowed ? undefined : reason}
        disabled={busy || !allowed}
        onClick={() => void createContract()}
      >
        {busy ? "Wird erstellt …" : "Vertragsentwurf erstellen"}
      </button>
      {!allowed && reason ? <p className="satzaktionen__hinweis">{reason}</p> : null}
      {message ? <p className="meldung meldung--fehler">{message}</p> : null}
    </>
  );
}
