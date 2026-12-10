"use client";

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
  { href: "/teamchat", key: "nav.teamchat" },
  { href: "/mail", key: "nav.drafts" },
];

export function CrmNav({ roleKey, locale }: { roleKey?: string; locale: Locale }) {
  const path = usePathname();
  const canReadMail = roleKey === "sales" || roleKey === "teamlead_sales" || roleKey === "ceo" || roleKey === "admin_ai_ops";
  const visibleEntries = [
    ...(canReadMail ? entries : entries.filter((entry) => entry.href !== "/mail")),
    ...(roleKey === "admin_ai_ops" ? [{ href: "/admin", key: "nav.admin" as const }] : []),
  ];
  const allowed = new Set(["sales", "teamlead_sales", "ceo", "admin_ai_ops"]);
  const filteredEntries = allowed.has(roleKey ?? "") ? visibleEntries : visibleEntries.filter((entry) => entry.href !== "/templates");
  return (
    <nav className="intern__navigation">
      {filteredEntries.map((entry) => {
        const active = path === entry.href || path.startsWith(`${entry.href}/`);
        return (
          <a
            key={entry.href}
            href={entry.href}
            className={active ? "intern__link intern__link--aktiv" : "intern__link"}
          >
            {translate(locale, entry.key as Parameters<typeof translate>[1])}
          </a>
        );
      })}
    </nav>
  );
}
