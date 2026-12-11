"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { canActOnSalesDoc, canDecideApproval, canReviseOffer } from "@/lib/permissions";

type Props = {
  offerId: string;
  revision: number;
  approvalStatus: string | null;
  status: string | null;
  roleKey: string;
  /** The role this offer's approval is waiting on, for the rank check. */
  approvalRole?: string | null;
};

type Operation = "approve" | "reject" | "revise" | "send" | "resend";

export function OfferActions({ offerId, revision, approvalStatus, status, roleKey, approvalRole }: Props) {
  const router = useRouter();
  const [operation, setOperation] = useState<Operation | null>(null);
  const [reason, setReason] = useState("");
  const [discount, setDiscount] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const normalizedApproval = String(approvalStatus || "").toLowerCase();
  const pending = normalizedApproval === "ausstehend";
  const approvalNotRequired = normalizedApproval.includes("nicht erforderlich");
  const sent = String(status || "").toLowerCase().includes("versendet");
  const released = String(status || "").toLowerCase().includes("freigegeben");

  // "Disable, don't hide": each button renders for the matching offer state;
  // whether it is clickable comes from the role, with a reason when locked.
  const decide = canDecideApproval(roleKey, pending ? approvalRole : undefined);
  const dispatch = canActOnSalesDoc(roleKey);
  const revise = canReviseOffer(roleKey, pending ? approvalRole : undefined);

  async function submit() {
    if (!operation) return;
    if ((operation === "reject" || operation === "revise") && reason.trim().length < 3) {
      setMessage({ ok: false, text: "Bitte eine kurze Begründung angeben." });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/offers/action", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          operation,
          offer_id: offerId,
          revision,
          reason: reason.trim() || undefined,
          discount: discount.trim() === "" ? undefined : Number(discount.replace(",", ".")),
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.status === "denied" || result.status === "blocked") {
        setMessage({ ok: false, text: result.reason ?? result.error ?? "Die Aktion wurde abgelehnt." });
        return;
      }
      setMessage({ ok: true, text: result.status === "revised" ? `Revision ${result.revision} erstellt.` : "Aktion gespeichert." });
      setOperation(null);
      setReason("");
      setDiscount("");
      router.refresh();
    } catch {
      setMessage({ ok: false, text: "Der lokale Angebotsdienst ist nicht erreichbar." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="satzaktionen satzaktionen--angebot">
      <div className="satzaktionen__zeile">
        {pending ? (
          <button type="button" className={`knopf knopf--klein${decide.allowed ? "" : " knopf--gesperrt"}`} title={decide.allowed ? undefined : decide.reason} onClick={() => setOperation("approve")} disabled={busy || !decide.allowed}>
            Freigeben
          </button>
        ) : null}
        {pending ? (
          <button type="button" className={`knopf knopf--klein knopf--gefahr${decide.allowed ? "" : " knopf--gesperrt"}`} title={decide.allowed ? undefined : decide.reason} onClick={() => setOperation("reject")} disabled={busy || !decide.allowed}>
            Ablehnen
          </button>
        ) : null}
        {!pending && !approvalNotRequired ? (
          <button type="button" className={`knopf knopf--klein${dispatch.allowed ? "" : " knopf--gesperrt"}`} title={dispatch.allowed ? undefined : dispatch.reason} onClick={() => setOperation("approve")} disabled={busy || !dispatch.allowed}>
            Versand freigeben
          </button>
        ) : null}
        {!pending && (approvalNotRequired || released || sent) ? (
          <button type="button" className={`knopf knopf--klein${dispatch.allowed ? "" : " knopf--gesperrt"}`} title={dispatch.allowed ? undefined : dispatch.reason} onClick={() => setOperation(sent ? "resend" : "send")} disabled={busy || !dispatch.allowed}>
            {sent ? "E-Mail erneut vorbereiten" : "E-Mail vorbereiten"}
          </button>
        ) : null}
        <button type="button" className={`knopf knopf--klein knopf--intern${revise.allowed ? "" : " knopf--gesperrt"}`} title={revise.allowed ? undefined : revise.reason} onClick={() => setOperation("revise")} disabled={busy || !revise.allowed}>
          Revision anfordern
        </button>
      </div>

      {approvalNotRequired ? <p className="satzaktionen__hinweis">Dieses Angebot braucht keine Freigabe — der Status kann direkt auf versendet gesetzt werden.</p> : null}
      {message ? <p className={message.ok ? "meldung meldung--ok" : "meldung meldung--fehler"}>{message.text}</p> : null}

      {operation ? (
        <div className="satzaktionen__formular">
          <strong>{operation === "approve" ? "Freigabe bestätigen" : operation === "reject" ? "Angebot ablehnen" : operation === "revise" ? "Neue Revision anfordern" : operation === "resend" ? "E-Mail erneut vorbereiten" : "E-Mail vorbereiten"}</strong>
          {operation === "revise" ? (
            <label>
              Neuer Rabatt in Prozent (optional)
              <input value={discount} onChange={(event) => setDiscount(event.target.value)} inputMode="decimal" />
            </label>
          ) : null}
          {operation !== "approve" && operation !== "send" && operation !== "resend" ? (
            <label>
              Begründung / Feedback
              <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={3} />
            </label>
          ) : null}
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
