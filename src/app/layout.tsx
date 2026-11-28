import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { siteUrl } from "@/lib/env";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Project Exhibition & Innovation Pitch | IEEE SB Sanjivani University",
    template: "%s | Project Exhibition & Innovation Pitch",
  },
  description:
    "Official platform of the Project Exhibition & Innovation Pitch, organized by the IEEE Student Branch, Sanjivani University under IEEE Region 10.",
  openGraph: {
    title: "Project Exhibition & Innovation Pitch",
    description: "From Ideas to Engineering Impact.",
    type: "website",
  },
};

// Every page reads live, admin-configurable data and the user session.
export const dynamic = "force-dynamic";

export const viewport: Viewport = { themeColor: "#071426", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${spaceGrotesk.variable}`}>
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
