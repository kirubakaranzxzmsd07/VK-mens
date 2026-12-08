import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { ExternalLink, Shield } from "lucide-react";
import "./globals.css";
import { GoogleAnalytics4 } from "@/components/analytics/ga4";

const displaySerif = Cormorant_Garamond({
  variable: "--font-display-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const sansBody = Plus_Jakarta_Sans({
  variable: "--font-sans-body",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

// Only used for small things like order numbers, so it isn't preloaded on every page
const monoCode = JetBrains_Mono({
  variable: "--font-mono-code",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  preload: false,
});

const STORE_URL =
  process.env.NEXT_PUBLIC_STORE_URL ||
  (process.env.NEXT_PUBLIC_SERVICES_UNIFIED ? "/" : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_ADMIN_URL ||
      (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:3001")
  ),
  title: {
    default: "Atelier Admin — VK FOR MEN",
    template: "%s | VK FOR MEN Admin",
  },
  description:
    "Operations & catalog management console for VK FOR MEN menswear.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminRootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${displaySerif.variable} ${sansBody.variable} ${monoCode.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-[#EAE1D5] text-[#0D0A0C]">
        <GoogleAnalytics4 />
        <header className="sticky top-0 z-40 border-b border-white/15 bg-[#0D0A0C] text-[#EAE1D5]">
          <div className="flex h-14 w-full items-center justify-between px-4 sm:px-6 lg:px-10">
            <div className="flex items-center gap-3 min-w-0">
              <Shield className="h-4 w-4 text-[#D44725] shrink-0" />
              <span className="font-serif text-base sm:text-lg tracking-[0.26em] uppercase whitespace-nowrap">
                VK FOR MEN
              </span>
              <span className="hidden sm:inline-block border border-[#CE936D]/50 px-2 py-0.5 text-[9px] uppercase tracking-[0.22em] text-[#CE936D] whitespace-nowrap">
                Atelier Admin
              </span>
            </div>
            <a
              href={STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#EAE1D5]/85 hover:text-[#CE936D] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Open Storefront</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-white/15 bg-[#0D0A0C] text-[#EAE1D5]/70">
          <div className="flex w-full flex-col sm:flex-row items-center justify-between gap-2 px-4 sm:px-6 lg:px-10 py-4 text-[11px] uppercase tracking-[0.18em]">
            <span>VK FOR MEN &middot; Internal Admin Portal</span>
            <a
              href={STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#D44725] transition-colors"
            >
              Customer Storefront &rarr;
            </a>
          </div>
        </footer>
      </body>
    </html>
  );
}
