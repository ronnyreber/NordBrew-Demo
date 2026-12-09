"use client";

import { usePathname } from "next/navigation";

const entries = [
  { href: "/admin", label: "Übersicht" },
  { href: "/admin/accounts", label: "Kunden" },
  { href: "/admin/pipeline", label: "Pipeline" },
  { href: "/admin/contracts", label: "Verträge" },
  { href: "/admin/products", label: "Katalog" },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="intern__navigation">
      {entries.map((entry) => {
        const active = entry.href === "/admin" ? path === "/admin" : path.startsWith(entry.href);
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
