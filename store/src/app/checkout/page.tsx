import { Suspense } from "react";
import type { Metadata } from "next";
import { getAuthContext } from "@/lib/auth/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hasRazorpayConfig } from "@/lib/razorpay";
import { hasSupabaseAdminEnv, hasSupabaseEnv } from "@/lib/utils";
import type { Address } from "@/types/database";
import { CheckoutClient } from "@/components/checkout/checkout-client";

export const metadata: Metadata = {
  title: "Checkout",
};

async function CheckoutLoader() {
  const auth = await getAuthContext();
  let savedAddresses: Address[] = [];

  if (auth && hasSupabaseEnv()) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", auth.userId)
        .order("is_default", { ascending: false });
      savedAddresses = (data ?? []) as Address[];
    } catch {
      savedAddresses = [];
    }
  }

  return (
    <CheckoutClient
      initialEmail={auth?.email ?? ""}
      savedAddresses={savedAddresses}
      codEnabled={process.env.ENABLE_COD !== "false"}
      razorpayConfigured={hasRazorpayConfig()}
      supabaseConfigured={hasSupabaseAdminEnv()}
    />
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-xs uppercase tracking-[0.25em] text-[#5E5850]">
          Preparing Encrypted Checkout...
        </div>
      }
    >
      <CheckoutLoader />
    </Suspense>
  );
}
