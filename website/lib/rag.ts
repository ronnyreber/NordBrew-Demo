import "server-only";
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { Account } from "./session";

const key = process.env.NORDBREW_RAG_KEY ?? "";
export const ragEnabled = key.length >= 32;
export const ragCookie = "nordbrew_rag_session";

function sign(value: string) {
  return createHmac("sha256", key).update(value).digest("hex");
}

function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function startRagSession(account: Account) {
  const expiry = Math.floor(Date.now() / 1000) + 43200;
  const nonce = randomUUID() + "." + expiry;
  return nonce + "." + sign(JSON.stringify([nonce, account.fixture_key, account.role_key]));
}

export async function delegation(user: Account, purpose: "ask" | "source", value: string) {
  const session = (await cookies()).get(ragCookie)?.value;
  if (!ragEnabled || !session) return null;
  const [id, expiry, signature, extra] = session.split(".");
  if (extra !== undefined || !/^\d+$/.test(expiry) || +expiry * 1000 < Date.now() ||
      !/^[a-f0-9]{64}$/.test(signature ?? "")) return null;
  const mac = sign(JSON.stringify([id + "." + expiry, user.fixture_key, user.role_key]));
  if (!timingSafeEqual(Buffer.from(mac), Buffer.from(signature))) return null;
  const requestId = randomUUID();
  const raw = Buffer.from(JSON.stringify({
    id: requestId, aud: "nordbrew-rag", ts: Math.floor(Date.now() / 1000),
    purpose, user: user.fixture_key, role: user.role_key, session: hash(session), hash: hash(value),
  })).toString("base64url");
  return { token: raw + "." + sign(raw), requestId };
}

export function knowledgeQuestion(text: string) {
  if (/\b(?:AU-|EM-|aufgabe|tasks?\b|to-?dos?\b|frist(?:en)?\b|überfällig|overdue|fällig|posteingang|postfach|inbox|triage|eingangsmail|e-?mails?\b|mails?\b|antwortentwurf)/iu.test(text)) return true;
  if (/\b(?:VT-|vertrag|verträg|vertraeg|contracts?\b|nachfass|nachhak|wiedervorlage|kontaktpräferenz|kontaktpraeferenz|kontaktsperre|follow[ -]?up|contact preference)/iu.test(text)) return true;
  return /\b(?:AN-(?:TEST-)?\d+|rabatt\w*|nachlass|freigabe\w*|richtlinie\w*|wartung\w*|quellen?\w*|workflow\w*|störung\w*|discount\w*|approval\w*|polic(?:y|ies)|sources?|maintenance|evidence)\b|\d\s*%/iu.test(text);
}
