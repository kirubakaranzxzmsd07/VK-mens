import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

const POLICIES: Record<
  string,
  { title: string; eyebrow: string; sections: Array<{ heading: string; body: string }> }
> = {
  shipping: {
    title: "Shipping & Tracking Policy",
    eyebrow: "Logistics & Dispatch",
    sections: [
      {
        heading: "Dispatch Timelines",
        body: "Confirmed orders are inspected, steamed, and dispatched from our atelier within 24–48 business hours via Shiprocket courier partners.",
      },
      {
        heading: "Shipping Rates",
        body: "Prepaid orders above INR 1,499 qualify for complimentary express shipping across India. Orders below INR 1,499 incur a standard shipping fee calculated at checkout based on PIN code serviceability.",
      },
      {
        heading: "Live Tracking",
        body: "Once your AWB is generated, your tracking code and courier link are emailed via Resend and accessible inside your Client Account order timeline.",
      },
    ],
  },
  returns: {
    title: "Returns & Exchanges Policy",
    eyebrow: "Client Assurance",
    sections: [
      {
        heading: "7-Day Return & Size Exchange Window",
        body: "Unworn garments with original tags, hangers, and garment bags intact are eligible for size exchange or return within 7 days of delivery.",
      },
      {
        heading: "Initiating a Request",
        body: "Sign in to your Client Account, select the delivered order, and submit a Return or Exchange request. Reverse pickup is scheduled directly via Shiprocket.",
      },
      {
        heading: "Refund Processing",
        body: "Once inspected at our atelier, Razorpay refunds are initiated to the original payment method and reflect within 5–7 business days.",
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    eyebrow: "Data Stewardship",
    sections: [
      {
        heading: "Information Collected",
        body: "We collect contact details, delivery addresses, and order records strictly to fulfill purchases, provide shipment tracking, and manage account requests.",
      },
      {
        heading: "Payment Security",
        body: "Card, UPI, and NetBanking credentials are processed directly by Razorpay and are never stored on VK FOR MEN servers.",
      },
    ],
  },
  terms: {
    title: "Terms of Sale",
    eyebrow: "House Conditions",
    sections: [
      {
        heading: "Pricing & Taxes",
        body: "All garment prices are listed in Indian Rupees (INR) inclusive of applicable taxes. Orders are confirmed only upon successful server-side payment verification or COD authorization.",
      },
      {
        heading: "Inventory Integrity",
        body: "Inventory is reserved and deducted atomically upon order confirmation to prevent overselling.",
      },
    ],
  },
};

const POLICY_ALIASES: Record<string, string> = {
  refund: "returns",
  refunds: "returns",
  return: "returns",
  exchange: "returns",
  exchanges: "returns",
  cancellation: "returns",
  cancellations: "returns",
  "shipping-policy": "shipping",
  delivery: "shipping",
  "privacy-policy": "privacy",
  "terms-of-sale": "terms",
  "terms-of-service": "terms",
  tos: "terms",
};

function resolvePolicySlug(raw: string): string {
  const clean = raw.toLowerCase().trim();
  return POLICY_ALIASES[clean] ?? clean;
}

export function generateStaticParams() {
  return Object.keys(POLICIES).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = POLICIES[resolvePolicySlug(slug)];
  return { title: p ? p.title : "Policy" };
}

async function PolicyContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const policy = POLICIES[resolvePolicySlug(slug)];
  if (!policy) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-8 py-14 lg:py-20 space-y-10 text-[#0D0A0C]">
      <div className="space-y-2 border-b border-[#CE936D]/50 pb-6">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
          {policy.eyebrow}
        </p>
        <h1 className="font-serif text-4xl font-normal">{policy.title}</h1>
      </div>
      <div className="space-y-8">
        {policy.sections.map((s) => (
          <section key={s.heading} className="space-y-2">
            <h2 className="font-serif text-2xl">{s.heading}</h2>
            <p className="text-sm text-[#39303C] leading-relaxed">{s.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}

export default function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-xs uppercase tracking-[0.25em] text-[#5E5850]">
          Loading Policy...
        </div>
      }
    >
      <PolicyContent params={params} />
    </Suspense>
  );
}
