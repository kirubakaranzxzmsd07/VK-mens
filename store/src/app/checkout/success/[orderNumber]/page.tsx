import { Suspense } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";

async function OrderNumberBadge({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  return (
    <div className="space-y-5">
      <div className="border border-[#CE936D]/60 bg-[#E7CBB4]/45 px-6 py-5 inline-block">
        <p className="text-[10px] uppercase tracking-[0.22em] text-[#39303C] mb-1">
          Order Reference
        </p>
        <p className="font-mono text-lg font-medium tracking-wider text-[#0D0A0C]">
          {orderNumber}
        </p>
      </div>
      <div>
        <Link
          href={`/track-order?order=${encodeURIComponent(orderNumber)}`}
          className={buttonStyles({ variant: "bronze", size: "sm" })}
        >
          Track This Order Reference
        </Link>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 sm:py-28 text-center space-y-7 text-[#0D0A0C]">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#D44725] text-[#EAE1D5]">
        <CheckCircle2 className="h-8 w-8 stroke-[1.5]" />
      </div>

      <div className="space-y-2">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
          Order Confirmed
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-normal">
          Thank You for Your Order
        </h1>
        <p className="text-sm text-[#39303C] max-w-md mx-auto pt-2 leading-relaxed">
          Your payment has been verified and your pieces are being prepared at
          our atelier. A confirmation email with invoice and tracking updates
          has been dispatched.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="border border-[#CE936D]/60 bg-[#E7CBB4]/45 px-6 py-5 inline-block text-xs text-[#39303C]">
            Loading reference...
          </div>
        }
      >
        <OrderNumberBadge params={params} />
      </Suspense>

      <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
        <Link href="/account" className={buttonStyles({ size: "lg" })}>
          Track in Account
        </Link>
        <Link href="/shop" className={buttonStyles({ variant: "outline", size: "lg" })}>
          Continue Exploring
        </Link>
      </div>
    </div>
  );
}
