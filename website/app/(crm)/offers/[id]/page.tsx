import { notFound } from "next/navigation";
import { OfferActions } from "@/components/OfferActions";
import { RecordView } from "@/components/RecordView";
import { currentAccount } from "@/lib/session";
import { offerRecord } from "@/lib/record";
import { approvalRoleKey } from "@/lib/access";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function OfferDetailPage({ params }: Props) {
  const { id } = await params;
  const account = await currentAccount();
  const record = await offerRecord(decodeURIComponent(id), account);
  if (!record || !account) notFound();

  return (
    <RecordView
      record={record}
      backHref="/offers"
      backLabel="Angebote"
      actions={
        <OfferActions
          offerId={record.id}
          revision={Number(record.values.revision)}
          approvalStatus={String(record.values.approval_status ?? "")}
          status={String(record.values.status ?? "")}
          roleKey={account.role_key}
          approvalRole={approvalRoleKey(record.values.approval_role)}
          dispatchCount={Number(record.values.dispatch_count ?? 0)}
          record={record}
        />
      }
    />
  );
}
