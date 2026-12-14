import { notFound } from "next/navigation";
import { OpportunityActions } from "@/components/OpportunityActions";
import { RecordView } from "@/components/RecordView";
import { activeOpportunityProducts, opportunityRecord } from "@/lib/record";
import { currentAccount } from "@/lib/session";
import { canActOnSalesDoc } from "@/lib/permissions";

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
  // Disable, don't hide: every signed-in role sees the action panel; roles
  // without write rights get it locked with a reason.
  const permission = canActOnSalesDoc(account.role_key);
  const products = await activeOpportunityProducts();

  const positions = record.related.find((block) => block.title === "Positionen")?.rows ?? [];
  const offers = record.related.find((block) => block.title === "Angebote")?.rows ?? [];

  return <RecordView
    record={record}
    backHref="/pipeline"
    backLabel="Pipeline"
    actions={<OpportunityActions opportunityId={record.id} products={products} positions={positions} offers={offers} permission={permission} />}
  />;
}
