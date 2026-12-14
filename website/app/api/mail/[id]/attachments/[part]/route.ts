import { currentAccount } from "@/lib/session";
import { visibleMailPdf } from "@/lib/mailpit";

export async function GET(_request: Request, context: { params: Promise<{ id: string; part: string }> }) {
  const account = await currentAccount().catch(() => null);
  if (!account) return new Response(null, { status: 401 });
  const { id, part } = await context.params;
  try {
    const pdf = await visibleMailPdf(account, id, part);
    if (!pdf) return new Response(null, { status: 404 });
    return new Response(pdf.bytes, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(pdf.name)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
