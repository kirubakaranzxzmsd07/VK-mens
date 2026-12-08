import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseAdminEnv } from "@/lib/utils";
import { createShiprocketReturn, hasShiprocketConfig } from "@/lib/shiprocket";

const schema = z.object({
  returnId: z.string().uuid(),
  status: z.enum([
    "requested",
    "approved",
    "pickup_scheduled",
    "received",
    "refunded",
    "rejected",
  ]),
  adminNotes: z.string().max(1000).optional(),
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
    return NextResponse.json({ error: "Invalid return update" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const { data: ret } = await admin
    .from("returns")
    .select(
      "id, type, items, shiprocket_return_id, order:orders(order_number, created_at, email, phone, shipping_address, items:order_items(product_name, sku, unit_price))"
    )
    .eq("id", parsed.data.returnId)
    .maybeSingle();

  if (!ret) {
    return NextResponse.json({ error: "Return request not found" }, { status: 404 });
  }

  let nextStatus = parsed.data.status;
  let shiprocketReturnId: string | null = ret.shiprocket_return_id;

  // The courier pickup is booked only after an admin approves a return or exchange
  if (
    nextStatus === "approved" &&
    ret.type !== "issue_report" &&
    !shiprocketReturnId &&
    hasShiprocketConfig()
  ) {
    const order = Array.isArray(ret.order) ? ret.order[0] : ret.order;
    if (order) {
      try {
        const orderItems = (order.items ?? []) as Array<{
          product_name: string;
          sku: string;
          unit_price: number;
        }>;
        const requestedItems = (ret.items ?? []) as Array<{ sku: string; quantity: number }>;
        const pickupItems = requestedItems.map((reqItem) => {
          const match = orderItems.find((o) => o.sku === reqItem.sku);
          return {
            name: match?.product_name || reqItem.sku,
            sku: reqItem.sku,
            quantity: reqItem.quantity,
            price: Number(match?.unit_price || 0),
          };
        });

        const pickup = await createShiprocketReturn({
          returnRef: String(ret.id).slice(0, 8),
          orderNumber: order.order_number,
          orderDateIso: order.created_at,
          customerName: order.shipping_address?.full_name || "Customer",
          email: order.email,
          phone: order.phone,
          address: order.shipping_address,
          items: pickupItems,
          subtotal: pickupItems.reduce((sum, i) => sum + i.price * i.quantity, 0),
        });

        if (pickup.returnId) {
          shiprocketReturnId = pickup.returnId;
          nextStatus = "pickup_scheduled";
        }
      } catch (err) {
        return NextResponse.json(
          {
            error: `Couldn't book the return pickup: ${
              err instanceof Error ? err.message : "Shiprocket error"
            }`,
          },
          { status: 400 }
        );
      }
    }
  }

  const { error } = await admin
    .from("returns")
    .update({
      status: nextStatus,
      admin_notes: parsed.data.adminNotes,
      shiprocket_return_id: shiprocketReturnId,
    })
    .eq("id", parsed.data.returnId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, status: nextStatus });
}
