import { notFound } from "next/navigation";
import { RecordView } from "@/components/RecordView";
import { opportunityRecord } from "@/lib/record";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function OpportunityDetailPage({ params }: Props) {
  const { id } = await params;
  const record = await opportunityRecord(decodeURIComponent(id));
  if (!record) notFound();

  return <RecordView record={record} backHref="/pipeline" backLabel="Pipeline" />;
}
