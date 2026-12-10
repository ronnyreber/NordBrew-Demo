import { notFound } from "next/navigation";
import { ContractActions } from "@/components/ContractActions";
import { RecordView } from "@/components/RecordView";
import { contractRecord } from "@/lib/record";
import { currentAccount } from "@/lib/session";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function ContractDetailPage({ params }: Props) {
  const { id } = await params;
  const account = await currentAccount();
  const record = await contractRecord(decodeURIComponent(id), account);
  if (!record || !account) notFound();

  return (
    <RecordView
      record={record}
      backHref="/contracts"
      backLabel="Verträge"
      actions={
        <ContractActions
          contractId={record.id}
          revision={Number(record.values.revision)}
          status={String(record.values.status ?? "")}
          roleKey={account.role_key}
        />
      }
    />
  );
}
