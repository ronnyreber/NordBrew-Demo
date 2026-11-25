import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const font = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NordBrew Coffee – Kaffeevollautomaten für Unternehmen in Berlin",
  description:
    "Kaufen oder mieten Sie Kaffeevollautomaten für Ihr Büro: frisch geröstete Bohnen, Wartung und Service aus einer Hand. Demo-Projekt mit synthetischen Daten.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" className={font.variable}>
      <body>{children}</body>
    </html>
  );
}
