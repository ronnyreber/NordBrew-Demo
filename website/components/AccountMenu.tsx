"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Account } from "@/lib/session";
import { initials } from "@/lib/initials";
import { translate, type Locale } from "@/lib/i18n";

/**
 * Account switcher for the demo: every role is reachable without a password.
 * This exists to make testing easy and would be replaced by a real sign-in.
 */
export function AccountMenu({ account, accounts, locale }: { account: Account; accounts: Account[]; locale: Locale }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (box.current && !box.current.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function switchTo(fixtureKey: string) {
    if (fixtureKey === account.fixture_key) {
      setOpen(false);
      return;
    }
    setBusy(true);
    await fetch("/api/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ fixture_key: fixtureKey }),
    }).catch(() => null);
    setBusy(false);
    setOpen(false);
    router.refresh();
  }

  async function signOut() {
    setBusy(true);
    await fetch("/api/session", { method: "DELETE" }).catch(() => null);
    router.push("/");
    router.refresh();
  }

  return (
    <div className="konto" ref={box}>
      <button
        type="button"
        className="konto__knopf"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span className="konto__zeichen" aria-hidden="true">
          {initials(account.display_name)}
        </span>
        <span className="konto__rolle">{account.role_label}</span>
        <span className="konto__pfeil" aria-hidden="true" />
      </button>

      {open ? (
        <div className="konto__menue" role="menu">
          <p className="konto__ueberschrift">{translate(locale, "account.accounts")}</p>
          <ul className="konto__liste">
            {accounts.map((entry) => {
              const active = entry.fixture_key === account.fixture_key;
              return (
                <li key={entry.fixture_key}>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    className={`konto__eintrag${active ? " konto__eintrag--aktiv" : ""}`}
                    onClick={() => switchTo(entry.fixture_key)}
                    disabled={busy}
                  >
                    <span className="konto__zeichen konto__zeichen--klein" aria-hidden="true">
                      {initials(entry.display_name)}
                    </span>
                    <span className="konto__eintragtext">
                      <span className="konto__eintragname">{entry.display_name}</span>
                      <span className="konto__eintragrolle">{entry.role_label}</span>
                    </span>
                    {active ? <span className="konto__haken" aria-hidden="true" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="konto__fussnote">
            {translate(locale, "account.demoNote")}
          </p>
          <button type="button" className="konto__abmelden" onClick={signOut} disabled={busy}>
            {translate(locale, "account.signOut")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
