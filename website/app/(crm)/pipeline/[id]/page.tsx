import { notFound } from "next/navigation";
import { OpportunityActions } from "@/components/OpportunityActions";
import { RecordView } from "@/components/RecordView";
import { activeOpportunityProducts, opportunityRecord } from "@/lib/record";
import { currentAccount } from "@/lib/session";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function OpportunityDetailPage({ params }: Props) {
  const { id } = await params;
  const account = await currentAccount();
  const record = await opportunityRecord(decodeURIComponent(id), account);
  if (!record) notFound();
  if (!account) return null;
  const canAct = account.role_key === "sales" || account.role_key === "teamlead_sales" || account.role_key === "ceo";
  const products = canAct ? await activeOpportunityProducts() : [];

  const positions = record.related.find((block) => block.title === "Positionen")?.rows ?? [];

  return <RecordView
    record={record}
    backHref="/pipeline"
    backLabel="Pipeline"
    actions={canAct ? <OpportunityActions opportunityId={record.id} products={products} positions={positions} /> : null}
  />;
}
