"use client";

import { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { translate, type Locale } from "@/lib/i18n";

const entries = [
  { href: "/home", key: "nav.start" },
  { href: "/accounts", key: "nav.accounts" },
  { href: "/pipeline", key: "nav.pipeline" },
  { href: "/offers", key: "nav.offers" },
  { href: "/approvals", key: "nav.approvals" },
  { href: "/contracts", key: "nav.contracts" },
  { href: "/contacts", key: "nav.contacts" },
  { href: "/products", key: "nav.products" },
  { href: "/templates", key: "nav.templates" },
  { href: "/mail", key: "nav.drafts" },
];

export function CrmNav({ roleKey, locale }: { roleKey?: string; locale: Locale }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const path = usePathname();
  const canReadMail = roleKey === "sales" || roleKey === "teamlead_sales" || roleKey === "ceo" || roleKey === "admin_ai_ops";
  const visibleEntries = [
    ...(canReadMail ? entries : entries.filter((entry) => entry.href !== "/mail")),
    ...(roleKey === "admin_ai_ops" ? [{ href: "/admin", key: "nav.admin" as const }] : []),
  ];
  const allowed = new Set(["sales", "teamlead_sales", "ceo", "admin_ai_ops"]);
  const filteredEntries = allowed.has(roleKey ?? "") ? visibleEntries : visibleEntries.filter((entry) => entry.href !== "/templates");
  return (
    <nav className="intern__navigation" onKeyDown={(event) => {
      if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); }
    }} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <button className="intern__toggle" type="button" ref={trigger} aria-expanded={open}
        aria-controls="crm-links" aria-label={locale === "en" ? "Navigation menu" : "Navigationsmenü"}
        onClick={() => setOpen(!open)}>{open ? "×" : "☰"}</button>
      <div id="crm-links" className={open ? "intern__links intern__links--open" : "intern__links"}>
      {filteredEntries.map((entry) => {
        const active = path === entry.href || path.startsWith(`${entry.href}/`);
        return (
          <a
            key={entry.href}
            aria-current={active ? "page" : undefined}
            onClick={() => setOpen(false)}
            href={entry.href}
            className={active ? "intern__link intern__link--aktiv" : "intern__link"}
          >
            {translate(locale, entry.key as Parameters<typeof translate>[1])}
          </a>
        );
      })}
      </div>
    </nav>
  );
}
