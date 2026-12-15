import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { IBM_Plex_Mono, IBM_Plex_Sans, Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import "@/taxhacker/styles/taxhacker.css";
import "@/taxhacker/styles/identity-bridge.css";
import { cn } from "@/lib/utils";

// TaxHacker identity fonts (see globals.css).
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap" });

// Legacy POC fonts, still used by taxhacker.css until every view is migrated.
const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-th-sans",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-th-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "TaxHacker", template: "%s · TaxHacker" },
  description: "Reverse-engineer a company's legally defensible tax architecture. Hackathon POC. Simulated figures.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#070B14",
};

export default function TaxHackerRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={cn(spaceGrotesk.variable, inter.variable, jetbrains.variable, sans.variable, mono.variable)}>
      <body className="th-root">{children}</body>
    </html>
  );
}
