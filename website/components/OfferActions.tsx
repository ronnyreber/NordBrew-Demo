"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { canActOnSalesDoc, canDecideApproval, canReviseOffer } from "@/lib/permissions";
import { ContractCreateAction } from "./ContractCreateAction";
import { OfferPreviewDrawer } from "./OfferPreviewDrawer";
import type { Record_ } from "@/lib/record";

type Props = {
  offerId: string;
  revision: number;
  approvalStatus: string | null;
  status: string | null;
  roleKey: string;
  approvalRole?: string | null;
  dispatchCount?: number | null;
  record?: Record_;
};

type Operation = "approve" | "reject" | "revise" | "send" | "resend";

export function OfferActions({ offerId, revision, approvalStatus, status, roleKey, approvalRole, dispatchCount, record }: Props) {
  const router = useRouter();
  const [operation, setOperation] = useState<Operation | null>(null);
  const [reason, setReason] = useState("");
  const [discount, setDiscount] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const normalizedApproval = String(approvalStatus || "").toLowerCase();
  const pending = normalizedApproval === "ausstehend";
  const approvalNotRequired = normalizedApproval.includes("nicht erforderlich");
  const normalizedStatus = String(status || "").toLowerCase();
  const draftPrepared = Number(dispatchCount ?? record?.values.dispatch_count ?? 0) > 0
    || normalizedStatus.includes("versand vorbereitet");
  const sent = normalizedStatus.includes("versendet");
  const released = normalizedStatus.includes("freigegeben");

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
      setMessage({
        ok: true,
        text: result.status === "revised"
          ? `Revision ${result.revision} erstellt.`
          : result.status === "drafted" || result.status === "redrafted"
            ? "Draft vorbereitet — noch nicht versendet."
            : "Aktion gespeichert.",
      });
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
        {!pending && (approvalNotRequired || released || sent || draftPrepared) ? (
          <button type="button" className={`knopf knopf--klein${dispatch.allowed ? "" : " knopf--gesperrt"}`} title={dispatch.allowed ? undefined : dispatch.reason} onClick={() => setOperation(draftPrepared ? "resend" : "send")} disabled={busy || !dispatch.allowed}>
            {draftPrepared ? "Erneut als Draft vorbereiten" : "Als Draft vorbereiten"}
          </button>
        ) : null}
        {!pending ? (
          <ContractCreateAction
            offerId={offerId}
            revision={revision}
            allowed={dispatch.allowed && (released || sent || (approvalNotRequired && draftPrepared))}
            reason={!dispatch.allowed ? dispatch.reason : approvalNotRequired && !draftPrepared ? "Erst den Angebots-Draft vorbereiten." : "Der Vertragsentwurf wird nach der Freigabe verfügbar."}
          />
        ) : null}
        <button type="button" className={`knopf knopf--klein knopf--intern${revise.allowed ? "" : " knopf--gesperrt"}`} title={revise.allowed ? undefined : revise.reason} onClick={() => setOperation("revise")} disabled={busy || !revise.allowed}>
          Revision anfordern
        </button>
      </div>

      {approvalNotRequired ? <p className="satzaktionen__hinweis">Dieses Angebot braucht keine Freigabe — die lokale E-Mail kann direkt als Draft vorbereitet werden. Danach kann der Vertragsentwurf erzeugt werden.</p> : null}
      {message ? <p className={message.ok ? "meldung meldung--ok" : "meldung meldung--fehler"}>{message.text}</p> : null}

      {operation ? (
        <div className="satzaktionen__formular">
          <strong>{operation === "approve" ? "Freigabe bestätigen" : operation === "reject" ? "Angebot ablehnen" : operation === "revise" ? "Neue Revision anfordern" : operation === "resend" ? "Erneut als Draft vorbereiten" : "Als Draft vorbereiten"}</strong>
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
