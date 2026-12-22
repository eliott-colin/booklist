import type { Metadata, Viewport } from "next";
import { Literata, Sofia_Sans, Sofia_Sans_Extra_Condensed } from "next/font/google";
import "./globals.css";

const serif = Literata({ subsets: ["latin", "latin-ext"], variable: "--font-serif", style: ["normal", "italic"] });
const sans = Sofia_Sans({ subsets: ["latin", "latin-ext"], variable: "--font-sans" });
const narrow = Sofia_Sans_Extra_Condensed({ subsets: ["latin", "latin-ext"], variable: "--font-narrow" });

export const metadata: Metadata = {
  title: "Ma pile de livres",
  description: "Suivi de lecture personnel",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Ma pile", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#1a100a", viewportFit: "cover" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${serif.variable} ${sans.variable} ${narrow.variable}`}>
      <body>{children}</body>
    </html>
  );
}
