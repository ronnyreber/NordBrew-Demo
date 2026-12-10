"use client";

import { usePathname } from "next/navigation";

const entries = [
  { href: "/home", label: "Start" },
  { href: "/accounts", label: "Accounts" },
  { href: "/pipeline", label: "Pipeline" },
  { href: "/offers", label: "Angebote" },
  { href: "/approvals", label: "Freigaben" },
  { href: "/contracts", label: "Verträge" },
  { href: "/contacts", label: "Kontakte" },
  { href: "/products", label: "Katalog" },
];

export function CrmNav({ roleKey }: { roleKey?: string }) {
  const path = usePathname();
  const visibleEntries = roleKey === "admin_ai_ops"
    ? [...entries, { href: "/admin", label: "Admin" }]
    : entries;
  return (
    <nav className="intern__navigation">
      {visibleEntries.map((entry) => {
        const active = path === entry.href || path.startsWith(`${entry.href}/`);
        return (
          <a
            key={entry.href}
            href={entry.href}
            className={active ? "intern__link intern__link--aktiv" : "intern__link"}
          >
            {entry.label}
          </a>
        );
      })}
    </nav>
  );
}
