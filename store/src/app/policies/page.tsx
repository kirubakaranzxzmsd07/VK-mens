import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FileText, RefreshCw, ShieldCheck, Truck } from "lucide-react";

export const metadata: Metadata = {
  title: "Policies & Client Care",
  description:
    "Shipping, 7-day returns and size exchanges, privacy stewardship, and terms of sale for VK FOR MEN.",
};

const POLICY_CARDS = [
  {
    href: "/policies/shipping",
    icon: Truck,
    eyebrow: "Logistics & Dispatch",
    title: "Shipping & Tracking Policy",
    summary:
      "24–48 hour atelier dispatch timelines across India, complimentary express delivery above ₹1,499, and Shiprocket AWB tracking.",
  },
  {
    href: "/policies/returns",
    icon: RefreshCw,
    eyebrow: "Client Assurance",
    title: "Returns & Exchanges Policy",
    summary:
      "7-day return or size exchange window on unworn garments with reverse pickup and 5–7 day Razorpay refunds.",
  },
  {
    href: "/policies/privacy",
    icon: ShieldCheck,
    eyebrow: "Data Stewardship",
    title: "Privacy Policy",
    summary:
      "How VK FOR MEN handles contact details, delivery addresses, and PCI-compliant Razorpay payments.",
  },
  {
    href: "/policies/terms",
    icon: FileText,
    eyebrow: "House Conditions",
    title: "Terms of Sale",
    summary:
      "All-inclusive INR pricing, server-side order verification, and atomic inventory reservations.",
  },
];

export default function PoliciesIndexPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-8 py-14 lg:py-20 space-y-12 text-[#0D0A0C]">
      <div className="space-y-2 border-b border-[#CE936D]/50 pb-6">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
          House Standards
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-normal">
          Policies &amp; Terms
        </h1>
        <p className="text-sm text-[#39303C]">
          Transparent service commitments across shipping, exchanges, privacy,
          and checkout.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {POLICY_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="group border border-[#CE936D]/60 bg-[#E7CBB4]/35 p-6 space-y-4 transition-colors hover:border-[#D44725] hover:bg-white"
            >
              <Icon className="h-5 w-5 text-[#D44725]" />
              <div className="space-y-1.5">
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#6B94B6] font-medium">
                  {card.eyebrow}
                </p>
                <h2 className="font-serif text-2xl group-hover:text-[#D44725] transition-colors">
                  {card.title}
                </h2>
                <p className="text-xs text-[#39303C] leading-relaxed">
                  {card.summary}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#D44725] font-medium">
                <span>Read Policy</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-4 border-t border-[#CE936D]/50 pt-6 text-xs uppercase tracking-[0.18em]">
        <Link href="/faq" className="text-[#0D0A0C] hover:text-[#D44725] underline underline-offset-4">
          Read FAQ
        </Link>
        <Link href="/size-guide" className="text-[#0D0A0C] hover:text-[#D44725] underline underline-offset-4">
          Size &amp; Fit Guide
        </Link>
        <Link href="/contact" className="text-[#0D0A0C] hover:text-[#D44725] underline underline-offset-4">
          Contact Concierge
        </Link>
      </div>
    </div>
  );
}
