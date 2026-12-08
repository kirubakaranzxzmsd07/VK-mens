import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseAdminEnv } from "@/lib/utils";

const schema = z.object({
  variantId: z.string().uuid(),
  quantity: z.number().int().min(0).max(100000),
  price: z.number().nonnegative().optional(),
});

export async function PATCH(request: NextRequest) {
  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json({ error: "Supabase service key missing" }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid inventory update" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const { variantId, quantity, price } = parsed.data;

  // Old values, for the stock history log
  const { data: before } = await admin
    .from("inventory")
    .select("quantity")
    .eq("variant_id", variantId)
    .maybeSingle();
  const { data: variant } = await admin
    .from("product_variants")
    .select("sku, product_id")
    .eq("id", variantId)
    .maybeSingle();

  const { error: invErr } = await admin
    .from("inventory")
    .update({ quantity })
    .eq("variant_id", variantId);

  if (invErr) {
    return NextResponse.json({ error: invErr.message }, { status: 400 });
  }

  const variantUpdate: { is_available: boolean; price?: number } = {
    is_available: quantity > 0,
  };
  if (typeof price === "number") {
    variantUpdate.price = price;
  }

  await admin.from("product_variants").update(variantUpdate).eq("id", variantId);

  const previousQuantity = Number(before?.quantity ?? 0);
  await admin.from("inventory_logs").insert({
    variant_id: variantId,
    sku: variant?.sku ?? "unknown",
    previous_quantity: previousQuantity,
    new_quantity: quantity,
    delta: quantity - previousQuantity,
    reason: "manual_adjustment",
    actor_email: auth.ctx.email,
  });

  // A size price change also updates the price shown on product cards (lowest price)
  if (typeof price === "number" && variant?.product_id) {
    const { data: sizes } = await admin
      .from("product_variants")
      .select("price")
      .eq("product_id", variant.product_id);
    const prices = (sizes ?? []).map((s) => Number(s.price)).filter((p) => p > 0);
    if (prices.length > 0) {
      await admin
        .from("products")
        .update({ base_price: Math.min(...prices) })
        .eq("id", variant.product_id);
    }
  }

  return NextResponse.json({ ok: true });
}
