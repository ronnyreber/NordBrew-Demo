"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { OpportunityProduct } from "@/lib/record";
import type { Permission } from "@/lib/permissions";
import { ContractCreateAction } from "./ContractCreateAction";

type Props = {
  opportunityId: string;
  products: OpportunityProduct[];
  positions: Record<string, unknown>[];
  offers: Record<string, unknown>[];
  permission?: Permission;
};
type Operation = "add_position" | "remove_position" | "create_offer";

export function OpportunityActions({ opportunityId, products, positions, offers, permission }: Props) {
  const router = useRouter();
  const locked = permission ? !permission.allowed : false;
  const lockClass = locked ? " knopf--gesperrt" : "";
  const [productId, setProductId] = useState(products[0]?.product_id ?? "");
  const [pricingType, setPricingType] = useState("purchase");
  const [quantity, setQuantity] = useState("1");
  const [rentalMonths, setRentalMonths] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const latestOffer = [...offers].sort((left, right) => Number(right.revision ?? 0) - Number(left.revision ?? 0))[0];
  const latestApproval = String(latestOffer?.approval_status ?? "").toLowerCase();
  const latestStatus = String(latestOffer?.status ?? "").toLowerCase();
  const latestContractReady = latestApproval.includes("freigegeben")
    || latestStatus.includes("freigegeben")
    || latestStatus.includes("versand vorbereitet")
    || latestStatus.includes("versendet");

  async function submit(operation: Operation, extra: Record<string, unknown> = {}) {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/opportunities/action", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ operation, opportunity_id: opportunityId, ...extra }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || ["denied", "blocked", "connector_unavailable"].includes(result.status)) {
        setMessage({ ok: false, text: result.reason ?? result.error ?? "Die Aktion wurde abgelehnt." });
        return;
      }
      setMessage({ ok: true, text: result.status === "offer_created" ? `Angebot ${result.offer_id} erstellt.` : "Gespeichert." });
      router.refresh();
    } catch {
      setMessage({ ok: false, text: "Der lokale Opportunity-Dienst ist nicht erreichbar." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="satzaktionen satzaktionen--opportunity">
      <strong>Opportunity bearbeiten</strong>
      <div className="satzaktionen__formular">
        <label>
          Produkt
          <select value={productId} onChange={(event) => setProductId(event.target.value)} disabled={busy || products.length === 0}>
            {products.map((product) => <option value={product.product_id} key={product.product_id}>{product.product_id} · {product.name}</option>)}
          </select>
        </label>
        <label>
          Preisart
          <select value={pricingType} onChange={(event) => setPricingType(event.target.value)} disabled={busy}>
            <option value="purchase">Kauf</option>
            <option value="rental">Miete</option>
            <option value="service">Service</option>
          </select>
        </label>
        <label>
          Menge
          <input value={quantity} onChange={(event) => setQuantity(event.target.value)} inputMode="decimal" disabled={busy} />
        </label>
        {(pricingType === "rental" || pricingType === "service") ? <label>
          Laufzeit in Monaten (optional)
          <input value={rentalMonths} onChange={(event) => setRentalMonths(event.target.value)} inputMode="numeric" disabled={busy} />
        </label> : null}
        <div className="satzaktionen__zeile">
          <button type="button" className={`knopf knopf--klein${lockClass}`} title={locked ? permission?.reason : undefined} disabled={busy || locked || !productId} onClick={() => void submit("add_position", { product_id: productId, pricing_type: pricingType, quantity, rental_months: rentalMonths || undefined })}>Position hinzufügen</button>
          <button type="button" className={`knopf knopf--klein knopf--intern${lockClass}`} title={locked ? permission?.reason : undefined} disabled={busy || locked} onClick={() => void submit("create_offer")}>Angebot erstellen</button>
        </div>
      </div>
      {positions.length > 0 ? <div className="satzaktionen__positionen">
        {positions.map((position) => <div className="satzaktionen__positionszeile" key={String(position.position_id)}>
          <span>{String(position.source_product_name ?? position.product_id)} · {String(position.quantity)} {String(position.unit ?? "")}</span>
          <button type="button" className={`knopf knopf--klein knopf--gefahr${lockClass}`} title={locked ? permission?.reason : undefined} disabled={busy || locked} onClick={() => void submit("remove_position", { position_id: position.position_id })}>Entfernen</button>
        </div>)}
      </div> : null}
      {locked ? <p className="satzaktionen__hinweis">🔒 {permission?.reason}</p> : null}
      <p className="satzaktionen__hinweis">Der Nettowert wird nach jeder Positionsänderung systemisch aus den Positionen berechnet.</p>
      {latestOffer ? (
        <div className="satzaktionen__zeile">
          <ContractCreateAction
            offerId={String(latestOffer.offer_id)}
            revision={Number(latestOffer.revision)}
            allowed={Boolean(permission?.allowed && latestContractReady)}
            reason={!permission?.allowed ? permission?.reason : latestContractReady ? undefined : "Der Vertragsentwurf wird nach Angebotsfreigabe oder Draft-Vorbereitung verfügbar."}
          />
        </div>
      ) : null}
      {message ? <p className={message.ok ? "meldung meldung--ok" : "meldung meldung--fehler"}>{message.text}</p> : null}
    </div>
  );
}
