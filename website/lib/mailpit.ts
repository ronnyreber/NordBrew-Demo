import type { Account } from "./session";

export type MailSummary = {
  ID?: string;
  IDString?: string;
  From?: { Address?: string; Name?: string };
  To?: { Address?: string; Name?: string }[];
  Subject?: string;
  Created?: string;
  Snippet?: string;
  Attachments?: number;
};

type MailpitEnvelope = { messages?: MailSummary[]; total?: number; [key: string]: unknown };
type MailpitMessage = Record<string, unknown>;

function apiUrl(path = "") {
  return `${(process.env.NORDBREW_MAILPIT_API_URL ?? "http://mailpit:8025/api/v1").replace(/\/$/, "")}${path}`;
}

function headerValue(message: MailpitMessage, name: string): string {
  const headers = message.Headers ?? message.headers;
  if (!headers) return "";
  if (Array.isArray(headers)) {
    const row = headers.find((item) => {
      if (!item || typeof item !== "object") return false;
      const record = item as Record<string, unknown>;
      return String(record.Name ?? record.name ?? "").toLowerCase() === name.toLowerCase();
    });
    if (row && typeof row === "object") {
      const record = row as Record<string, unknown>;
      return String(record.Value ?? record.value ?? "").trim();
    }
    return "";
  }
  if (typeof headers !== "object") return "";
  const record = headers as Record<string, unknown>;
  const key = Object.keys(record).find((candidate) => candidate.toLowerCase() === name.toLowerCase());
  if (!key) return "";
  const value = record[key];
  return Array.isArray(value) ? String(value[0] ?? "").trim() : String(value ?? "").trim();
}

export function canReadMail(account: Account, message: MailpitMessage): boolean {
  if (account.role_key === "admin_ai_ops" || account.role_key === "ceo") return true;
  const department = headerValue(message, "X-NordBrew-Department");
  const role = headerValue(message, "X-NordBrew-Role");
  if (account.role_key === "teamlead_sales") {
    return department === "Sales" || role === "sales" || role === "teamlead_sales";
  }
  if (account.role_key === "sales") {
    return headerValue(message, "X-NordBrew-Fixture-User") === account.fixture_key;
  }
  return false;
}

async function fetchMessage(id: string): Promise<MailpitMessage | null> {
  const messageUrl = `${apiUrl()}/message/${encodeURIComponent(id)}`;
  const response = await fetch(messageUrl, {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) return null;
  const body = await response.json().catch(() => null);
  if (!body || typeof body !== "object") return null;
  const headersResponse = await fetch(`${messageUrl}/headers`, {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  const headers = await headersResponse.json().catch(() => ({}));
  return { ...(body as MailpitMessage), Headers: headers };
}

export async function visibleMail(account: Account): Promise<{ messages: MailSummary[]; total: number }> {
  const response = await fetch(`${apiUrl()}/messages?limit=50`, {
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  const body = await response.json().catch(() => ({})) as MailpitEnvelope;
  if (!response.ok) throw new Error("Mailpit konnte die Drafts nicht liefern.");
  const messages = await Promise.all((body.messages ?? []).map(async (summary) => {
    const id = summary.IDString ?? summary.ID;
    return id ? { summary, detail: await fetchMessage(id) } : { summary, detail: null };
  }));
  const allowed = messages
    .filter(({ detail }) => detail && canReadMail(account, detail))
    .map(({ summary }) => summary);
  return { messages: allowed, total: allowed.length };
}

export async function visibleMailMessage(account: Account, id: string): Promise<MailpitMessage | null> {
  const message = await fetchMessage(id);
  return message && canReadMail(account, message) ? message : null;
}

export async function visibleMailPdf(account: Account, id: string, part: string) {
  if (!/^[\w-]{1,200}$/.test(id) || !/^\d+(?:\.\d+)*$/.test(part)) return null;
  const message = await visibleMailMessage(account, id);
  if (!Array.isArray(message?.Attachments)) return null;
  const attachment = message.Attachments.find((entry) =>
    entry?.PartID === part && entry.ContentType === "application/pdf" && /\.pdf$/i.test(entry.FileName));
  if (!attachment) return null;
  const file = await fetch(apiUrl(`/message/${id}/part/${part}`), {
    cache: "no-store", signal: AbortSignal.timeout(5000),
  });
  if (!file.ok) return null;
  const bytes = await file.arrayBuffer();
  if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") return null;
  return { bytes, name: String(attachment.FileName) };
}
