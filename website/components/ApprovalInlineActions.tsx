"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { approvalRoleKey, canDecideApproval } from "@/lib/access";
import { OfferPreviewDrawer } from "./OfferPreviewDrawer";

type Props = {
  offerId: string;
  revision: number;
  approvalRole: unknown;
  roleKey: string;
  pdfLink?: unknown;
};

export function ApprovalInlineActions({ offerId, revision, approvalRole, roleKey, pdfLink }: Props) {
  const router = useRouter();
  const [operation, setOperation] = useState<"approve" | "reject" | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requiredRole = approvalRoleKey(approvalRole);

  const canDecide = Boolean(requiredRole && canDecideApproval(roleKey, requiredRole));

  async function submit() {
    if (!operation || (operation === "reject" && reason.trim().length < 3)) {
      setError("Für eine Ablehnung ist eine kurze Begründung erforderlich.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/offers/action", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          operation,
          offer_id: offerId,
          revision,
          reason: reason.trim() || undefined,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.status === "denied" || result.status === "blocked") {
        setError(result.reason ?? result.error ?? "Die Freigabe wurde abgelehnt.");
        return;
      }
      setOperation(null);
      setReason("");
      router.refresh();
    } catch {
      setError("Der lokale Angebotsdienst ist nicht erreichbar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="freigabe-inline">
      <div className="freigabe-inline__buttons">
        <OfferPreviewDrawer offerId={offerId} revision={revision} pdfLink={pdfLink} compact />
        {canDecide && !operation ? (
          <>
            <button type="button" className="knopf knopf--klein" onClick={() => setOperation("approve")} disabled={busy}>Freigeben</button>
            <button type="button" className="knopf knopf--klein knopf--gefahr" onClick={() => setOperation("reject")} disabled={busy}>Ablehnen</button>
          </>
        ) : null}
        {!canDecide && !operation ? <span className="tabelle__aktion-leer">Keine Entscheidung</span> : null}
      </div>
      {canDecide && operation ? (
        <div className="freigabe-inline__form">
          {operation === "reject" ? (
            <input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Begründung"
              aria-label="Begründung für die Ablehnung"
              disabled={busy}
            />
          ) : <span>Freigabe bestätigen?</span>}
          <div className="freigabe-inline__buttons">
            <button type="button" className="knopf knopf--klein" onClick={() => void submit()} disabled={busy}>{busy ? "…" : "Bestätigen"}</button>
            <button type="button" className="knopf knopf--klein knopf--intern" onClick={() => { setOperation(null); setError(null); }} disabled={busy}>Abbrechen</button>
          </div>
          {error ? <small className="freigabe-inline__error">{error}</small> : null}
        </div>
      ) : null}
    </div>
  );
}
