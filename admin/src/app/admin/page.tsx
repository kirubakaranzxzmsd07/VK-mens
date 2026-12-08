import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { getAuthContext } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getCategories, getProducts } from "@/lib/catalog/queries";
import { hasSupabaseAdminEnv, hasSupabaseEnv, isPreviewAllowed } from "@/lib/utils";
import { AdminDashboardClient } from "@/components/admin/admin-dashboard-client";
import { AdminAuthGate } from "@/components/admin/admin-auth-gate";
import { buildPreviewAdminData } from "@/lib/catalog/preview-dashboard-data";

export const metadata: Metadata = {
  title: "Atelier Admin",
  robots: { index: false, follow: false },
};

async function AdminLoader() {
  await connection();
  const supabaseReady = hasSupabaseEnv();
  const serviceKeyReady = hasSupabaseAdminEnv();

  // Without Supabase keys: demo dashboard locally, but never on a live site
  // (a missing env variable on Vercel must not open the admin to everyone)
  if ((!supabaseReady || !serviceKeyReady) && !isPreviewAllowed()) {
    return (
      <AdminAuthGate
        supabaseReady={supabaseReady}
        serviceKeyReady={serviceKeyReady}
        signedInEmail={null}
        isAdmin={false}
      />
    );
  }

  if (!supabaseReady || !serviceKeyReady) {
    const [products, categories] = await Promise.all([
      getProducts({
        includeInactive: true,
        includeUnapproved: true,
        allowAllCategories: true,
      }),
      getCategories(),
    ]);
    const preview = buildPreviewAdminData();

    return (
      <AdminDashboardClient
        adminEmail="preview-admin@vkformen.in"
        demoMode
        products={products}
        categories={categories}
        orders={preview.orders}
        customers={preview.customers}
        coupons={preview.coupons}
        returns={preview.returns}
        banners={preview.banners}
        lookbook={preview.lookbook}
        subscribers={preview.subscribers}
        messages={preview.messages}
      />
    );
  }

  const auth = await getAuthContext();
  if (!auth || !auth.isAdmin) {
    return (
      <AdminAuthGate
        supabaseReady={supabaseReady}
        serviceKeyReady={serviceKeyReady}
        signedInEmail={auth?.email ?? null}
        isAdmin={Boolean(auth?.isAdmin)}
      />
    );
  }

  const [products, categories] = await Promise.all([
    getProducts({
      includeInactive: true,
      includeUnapproved: true,
      allowAllCategories: true,
    }),
    getCategories(),
  ]);

  const admin = createSupabaseAdminClient();
  const [
    ordersRes,
    customersRes,
    couponsRes,
    returnsRes,
    bannersRes,
    lookbookRes,
    subsRes,
    msgRes,
  ] = await Promise.all([
    admin
      .from("orders")
      .select("*, items:order_items(*), payments(*), shipments(*)")
      .order("created_at", { ascending: false })
      .limit(100),
    admin
      .from("profiles")
      .select("id, email, full_name, phone, is_blocked, created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    admin.from("coupons").select("*").order("created_at", { ascending: false }),
    admin
      .from("returns")
      .select("*, order:orders(order_number)")
      .order("created_at", { ascending: false })
      .limit(200),
    admin.from("homepage_banners").select("*").order("sort_order"),
    admin.from("lookbook_entries").select("*").order("sort_order"),
    admin
      .from("newsletter_subscribers")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500),
    admin
      .from("contact_messages")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  // The dashboard reads the address as `shipping_address_snapshot`;
  // the database column is `shipping_address`.
  const orders = (ordersRes.data ?? []).map((o) => ({
    ...o,
    shipping_address_snapshot: o.shipping_address,
  }));

  return (
    <AdminDashboardClient
      adminEmail={auth.email}
      products={products}
      categories={categories}
      orders={orders as never}
      customers={(customersRes.data ?? []) as never}
      coupons={(couponsRes.data ?? []) as never}
      returns={(returnsRes.data ?? []) as never}
      banners={(bannersRes.data ?? []) as never}
      lookbook={(lookbookRes.data ?? []) as never}
      subscribers={(subsRes.data ?? []) as never}
      messages={(msgRes.data ?? []) as never}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-xs uppercase tracking-[0.25em] text-[#39303C]">
          Verifying Administrator Session...
        </div>
      }
    >
      <AdminLoader />
    </Suspense>
  );
}
