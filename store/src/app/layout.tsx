import { Suspense } from "react";
import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/context/store-context";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { WishlistDrawer } from "@/components/layout/wishlist-drawer";
import { LiveSearchOverlay } from "@/components/layout/live-search-overlay";
import { QuickViewModal } from "@/components/shop/quick-view-modal";
import { GoogleAnalytics4 } from "@/components/analytics/ga4";
import { ScrollProgressBar } from "@/components/layout/scroll-progress";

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

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:3000")
  ),
  title: {
    default: "VK FOR MEN — Contemporary Menswear & Streetwear",
    template: "%s | VK FOR MEN",
  },
  description:
    "Contemporary menswear across tailored shirts, heavyweight T-shirts, trousers, pants, polo T-shirts, hoodies, and gym wear.",
  openGraph: {
    title: "VK FOR MEN — Contemporary Menswear",
    description:
      "Seasonal menswear crafted in breathable cotton poplin, heavyweight jersey, and loopback fleece.",
    type: "website",
    locale: "en_IN",
    siteName: "VK FOR MEN",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${displaySerif.variable} ${sansBody.variable} ${monoCode.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-[#EAE1D5] text-[#0D0A0C]">
        <ScrollProgressBar />
        <GoogleAnalytics4 />
        <StoreProvider>
          <Suspense fallback={<div className="h-[137px] bg-[#0D0A0C]/80 border-b border-white/15" />}>
            <Navbar />
          </Suspense>
          <main className="flex-1 overflow-x-clip">{children}</main>
          <Footer />
          <CartDrawer />
          <WishlistDrawer />
          <LiveSearchOverlay />
          <QuickViewModal />
        </StoreProvider>
      </body>
    </html>
  );
}
