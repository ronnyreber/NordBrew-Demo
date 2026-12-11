import { notFound } from "next/navigation";
import { RecordView } from "@/components/RecordView";
import { currentAccount } from "@/lib/session";
import { offerRecord } from "@/lib/record";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string; revision: string }> };

export default async function OfferRevisionPage({ params }: Props) {
  const { id, revision } = await params;
  const revisionNumber = Number(decodeURIComponent(revision));
  if (!Number.isInteger(revisionNumber) || revisionNumber < 1) notFound();

  const account = await currentAccount();
  const offerId = decodeURIComponent(id);
  const record = await offerRecord(offerId, account, revisionNumber);
  if (!record) notFound();

  // A historic revision is shown read-only — no approval or dispatch actions.
  record.heading = `${offerId} · Revision ${revisionNumber}`;
  record.subheading = `Historische Revision · ${record.subheading}`;

  return (
    <RecordView
      record={{ ...record, editable: false }}
      backHref={`/offers/${encodeURIComponent(offerId)}`}
      backLabel="Angebot"
    />
  );
}
