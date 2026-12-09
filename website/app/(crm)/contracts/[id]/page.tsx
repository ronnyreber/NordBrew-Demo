import { notFound } from "next/navigation";
import { RecordView } from "@/components/RecordView";
import { contractRecord } from "@/lib/record";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function ContractDetailPage({ params }: Props) {
  const { id } = await params;
  const record = await contractRecord(decodeURIComponent(id));
  if (!record) notFound();

  return <RecordView record={record} backHref="/contracts" backLabel="Verträge" />;
}
