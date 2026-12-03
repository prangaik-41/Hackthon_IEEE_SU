import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { siteUrl } from "@/lib/env";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const sora = Sora({ subsets: ["latin"], variable: "--font-sora", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "IEEE INNOVATE 2K26 | Section-Level Project Exhibition & Innovation Pitch | IEEE SB Sanjivani University",
    template: "%s | IEEE INNOVATE 2K26",
  },
  description:
    "Official platform of IEEE INNOVATE 2K26 — Section-Level Project Exhibition & Innovation Pitch, organized by the IEEE Student Branch, Sanjivani University under IEEE Region 10.",
  openGraph: {
    title: "IEEE INNOVATE 2K26 — Section-Level Project Exhibition & Innovation Pitch",
    description: "Registrations open for everyone · Round 1 Registration 4–18 Dec · Round 2 18–22 Dec · Grand Finale (Offline) 27 Dec 2026 at Sanjivani University.",
    type: "website",
    siteName: "IEEE INNOVATE 2K26",
    locale: "en_IN",
  },
  twitter: { card: "summary_large_image", title: "IEEE INNOVATE 2K26", description: "Section-Level Project Exhibition & Innovation Pitch — Sanjivani University. Registrations open." },
  keywords: ["IEEE INNOVATE 2K26", "IEEE Student Branch Sanjivani University", "project exhibition", "innovation pitch", "IEEE Region 10", "Kopargaon"],
};

// Every page reads live, admin-configurable data and the user session.
export const dynamic = "force-dynamic";

export const viewport: Viewport = { themeColor: "#0a1f44", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${sora.variable}`}>
      <body>
        <noscript>
          <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-ink">
          Skip to content
        </a>
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
