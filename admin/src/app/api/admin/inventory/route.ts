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

  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid inventory update" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const { variantId, quantity, price } = parsed.data;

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

  return NextResponse.json({ ok: true });
}
