import Link from "next/link";
import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Order Confirmation Lookup",
};

export default function CheckoutSuccessIndexPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 sm:py-28 text-center space-y-6 text-[#0D0A0C]">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E7CBB4] text-[#D44725]">
        <CheckCircle2 className="h-7 w-7 stroke-[1.6]" />
      </div>

      <div className="space-y-2">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
          VK FOR MEN Order Desk
        </p>
        <h1 className="font-serif text-4xl font-normal">
          Look Up Your Confirmation
        </h1>
        <p className="text-sm text-[#39303C] max-w-md mx-auto leading-relaxed">
          Already placed an order? Track its live dispatch status using your order reference number or review it inside your Client Account.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
        <Link href="/track-order" className={buttonStyles({ size: "lg" })}>
          Track Order Status
        </Link>
        <Link
          href="/account"
          className={buttonStyles({ variant: "outline", size: "lg" })}
        >
          Client Account
        </Link>
        <Link href="/shop" className={buttonStyles({ variant: "ghost", size: "lg" })}>
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
