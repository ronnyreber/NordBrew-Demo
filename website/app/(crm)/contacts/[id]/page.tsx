import { notFound } from "next/navigation";
import { RecordView } from "@/components/RecordView";
import { contactRecord } from "@/lib/record";
import { currentAccount } from "@/lib/session";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function ContactDetailPage({ params }: Props) {
  const { id } = await params;
  const account = await currentAccount();
  const record = await contactRecord(decodeURIComponent(id), account);
  if (!record) notFound();
  return <RecordView record={record} backHref="/contacts" backLabel="Kontakte" roleKey={account?.role_key} />;
}
