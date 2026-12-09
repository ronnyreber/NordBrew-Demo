import { notFound } from "next/navigation";
import { RecordView } from "@/components/RecordView";
import { productRecord } from "@/lib/record";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function ProductDetailPage({ params }: Props) {
  const { id } = await params;
  const record = await productRecord(decodeURIComponent(id));
  if (!record) notFound();

  return <RecordView record={record} backHref="/products" backLabel="Katalog" />;
}
