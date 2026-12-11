"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { canDecideApproval } from "@/lib/access";
import { OfferPreviewDrawer } from "./OfferPreviewDrawer";
import type { Record_ } from "@/lib/record";

type Props = {
  offerId: string;
  revision: number;
  approvalStatus: string | null;
  status: string | null;
  roleKey: string;
  approvalRole?: string | null;
  record?: Record_;
};

type Operation = "approve" | "reject" | "revise" | "send" | "resend";

export function OfferActions({ offerId, revision, approvalStatus, status, roleKey, approvalRole, record }: Props) {
  const router = useRouter();
  const [operation, setOperation] = useState<Operation | null>(null);
  const [reason, setReason] = useState("");
  const [discount, setDiscount] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const pending = String(approvalStatus || "").toLowerCase() === "ausstehend";
  const canDecide = canDecideApproval(roleKey, approvalRole);
  const canDispatch = roleKey === "sales" || canDecide;
  const sent = String(status || "").toLowerCase().includes("versendet");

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
        <OfferPreviewDrawer offerId={offerId} revision={revision} pdfLink={record?.values.pdf_link} record={record} />
        {pending && canDecide ? (
          <button type="button" className="knopf knopf--klein" onClick={() => setOperation("approve")} disabled={busy}>
            Freigeben
          </button>
        ) : null}
        {pending && canDecide ? (
          <button type="button" className="knopf knopf--klein knopf--gefahr" onClick={() => setOperation("reject")} disabled={busy}>
            Ablehnen
          </button>
        ) : null}
        {!pending && canDispatch ? (
          <button type="button" className="knopf knopf--klein" onClick={() => setOperation("approve")} disabled={busy}>
            Versand freigeben
          </button>
        ) : null}
        {!pending && canDispatch && (String(status || "").toLowerCase().includes("freigegeben") || sent) ? (
          <button type="button" className="knopf knopf--klein" onClick={() => setOperation(sent ? "resend" : "send")} disabled={busy}>
            {sent ? "Erneut als Draft vorbereiten" : "Als Draft vorbereiten"}
          </button>
        ) : null}
        <button type="button" className="knopf knopf--klein knopf--intern" onClick={() => setOperation("revise")} disabled={busy}>
          Revision anfordern
        </button>
      </div>

      {message ? <p className={message.ok ? "meldung meldung--ok" : "meldung meldung--fehler"}>{message.text}</p> : null}

      {operation ? (
        <div className="satzaktionen__formular">
          <strong>{operation === "approve" ? "Freigabe bestätigen" : operation === "reject" ? "Angebot ablehnen" : operation === "revise" ? "Neue Revision anfordern" : operation === "resend" ? "Angebot erneut als Draft vorbereiten" : "Angebot als Draft vorbereiten"}</strong>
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
