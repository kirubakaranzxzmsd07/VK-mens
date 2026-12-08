import { Suspense } from "react";
import type { Metadata } from "next";
import { getAuthContext } from "@/lib/auth/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getProducts } from "@/lib/catalog/queries";
import { hasSupabaseEnv } from "@/lib/utils";
import { AccountClient } from "@/components/account/account-client";
import type { Address } from "@/types/database";

export const metadata: Metadata = {
  title: "Client Account",
};

async function AccountLoader({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; next?: string; error?: string }>;
}) {
  const query = await searchParams;
  const supabaseConfigured = hasSupabaseEnv();
  const [auth, allProducts] = await Promise.all([
    getAuthContext(),
    getProducts(),
  ]);

  let profile: { full_name: string | null; phone: string | null } | null =
    null;
  let addresses: Address[] = [];
  let orders: Array<{
    id: string;
    order_number: string;
    created_at: string;
    total_amount: number;
    payment_method: string;
    payment_status: string;
    order_status: string;
    items: Array<{
      id: string;
      product_name: string;
      variant_label: string;
      sku: string;
      quantity: number;
      line_total: number;
    }>;
    shipments: Array<{
      awb_code: string | null;
      courier_name: string | null;
      status: string;
      tracking_url: string | null;
      estimated_delivery: string | null;
    }>;
  }> = [];

  if (auth && supabaseConfigured) {
    try {
      const supabase = await createSupabaseServerClient();
      const [profRes, addrRes, ordRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("full_name, phone")
          .eq("id", auth.userId)
          .maybeSingle(),
        supabase
          .from("addresses")
          .select("*")
          .eq("user_id", auth.userId)
          .order("created_at", { ascending: false }),
        supabase
          .from("orders")
          .select("*, items:order_items(*), shipments(*)")
          .eq("user_id", auth.userId)
          .order("created_at", { ascending: false }),
      ]);

      profile = profRes.data ?? null;
      addresses = (addrRes.data ?? []) as Address[];
      orders = (ordRes.data ?? []) as typeof orders;
    } catch {
      // Fallback safely
    }
  }

  const validTabs = new Set(["orders", "profile", "addresses", "wishlist"]);
  const normalizedTab = validTabs.has(query.tab ?? "")
    ? (query.tab as "orders" | "profile" | "addresses" | "wishlist")
    : "orders";

  return (
    <AccountClient
      key={`${normalizedTab}-${query.error ?? ""}`}
      supabaseConfigured={supabaseConfigured}
      initialTab={normalizedTab}
      nextPath={query.next ?? null}
      authError={query.error ?? null}
      user={
        auth
          ? { id: auth.userId, email: auth.email, isAdmin: auth.isAdmin }
          : null
      }
      profile={profile}
      initialAddresses={addresses}
      orders={orders}
      allProducts={allProducts}
    />
  );
}

export default function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; next?: string; error?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-xs uppercase tracking-[0.25em] text-[#5E5850]">
          Loading Client Portal...
        </div>
      }
    >
      <AccountLoader searchParams={searchParams} />
    </Suspense>
  );
}
