import { notFound } from "next/navigation";
import { RecordView } from "@/components/RecordView";
import { contractPositionRecord } from "@/lib/record";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string; positionId: string }> };

export default async function ContractPositionPage({ params }: Props) {
  const { id, positionId } = await params;
  const contractId = decodeURIComponent(id);
  const record = await contractPositionRecord(contractId, decodeURIComponent(positionId));
  if (!record) notFound();

  return (
    <RecordView
      record={record}
      backHref={`/contracts/${encodeURIComponent(contractId)}`}
      backLabel="Vertrag"
    />
  );
}
