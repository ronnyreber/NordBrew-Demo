import { notFound } from "next/navigation";
import { RecordView } from "@/components/RecordView";
import { accountRecord } from "@/lib/record";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function AccountDetailPage({ params }: Props) {
  const { id } = await params;
  const record = await accountRecord(decodeURIComponent(id));
  if (!record) notFound();

  return <RecordView record={record} backHref="/accounts" backLabel="Accounts" />;
}
