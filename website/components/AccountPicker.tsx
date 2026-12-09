"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Account } from "@/lib/session";
import { initials } from "@/lib/initials";

export function AccountPicker({ accounts }: { accounts: Account[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signIn(fixtureKey: string) {
    setBusy(fixtureKey);
    setError(null);
    try {
      const response = await fetch("/api/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ fixture_key: fixtureKey }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        setError(body.error ?? "Die Anmeldung hat nicht geklappt.");
        setBusy(null);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Der Server ist nicht erreichbar.");
      setBusy(null);
    }
  }

  return (
    <>
      {error ? <p className="anmeldung__hinweis anmeldung__hinweis--fehler">{error}</p> : null}
      <ul className="kontenliste">
        {accounts.map((account) => (
          <li key={account.fixture_key}>
            <button
              type="button"
              className="kontenliste__eintrag"
              onClick={() => signIn(account.fixture_key)}
              disabled={busy !== null}
            >
              <span className="kontenliste__zeichen" aria-hidden="true">
                {initials(account.display_name)}
              </span>
              <span className="kontenliste__text">
                <span className="kontenliste__rolle">{account.role_label}</span>
                <span className="kontenliste__beschreibung">{account.description}</span>
              </span>
              {busy === account.fixture_key ? (
                <span className="kontenliste__status">…</span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
