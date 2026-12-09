import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NordBrew Coffee – Kaffeevollautomaten für Unternehmen in Berlin",
  description:
    "Kaufen oder mieten Sie Kaffeevollautomaten für Ihr Büro: frisch geröstete Bohnen, Wartung und Service aus einer Hand. Demo-Projekt mit synthetischen Daten.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
