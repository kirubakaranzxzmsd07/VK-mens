import { NextResponse, type NextRequest } from "next/server";
import { getAuthContext } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { returnRequestSchema } from "@/lib/validation/schemas";
import { createShiprocketReturn } from "@/lib/shiprocket";
import {
  getAllPreviewOrders,
  savePreviewContactMessage,
  savePreviewReturn,
} from "@/lib/orders/preview-store";
import { hasSupabaseAdminEnv } from "@/lib/utils";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = returnRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid return request" },
        { status: 400 }
      );
    }

    if (!hasSupabaseAdminEnv()) {
      const matchedOrder = getAllPreviewOrders().find(
        (o) =>
          o.id === parsed.data.orderId ||
          (parsed.data.orderNumber &&
            o.order_number.toUpperCase() === parsed.data.orderNumber.toUpperCase())
      );
      const orderNum =
        matchedOrder?.order_number ||
        parsed.data.orderNumber ||
        parsed.data.orderId.replace(/^test_/, "");
      const email = matchedOrder?.email || parsed.data.email || "client@vkformen.in";
      const customerName =
        matchedOrder?.shipping_address_snapshot?.full_name || "Store Client";

      const created = savePreviewReturn({
        order_number: orderNum,
        type: parsed.data.type,
        reason: parsed.data.reason,
        details: parsed.data.details || null,
        email,
      });

      savePreviewContactMessage({
        name: customerName,
        email,
        phone: matchedOrder?.phone || null,
        subject: `${parsed.data.type === "issue_report" ? "Order Issue Report" : `${parsed.data.type.toUpperCase()} Request`}: ${parsed.data.reason}`,
        report_type: parsed.data.type,
        order_number: orderNum,
        message: parsed.data.details?.trim() || parsed.data.reason,
      });

      return NextResponse.json({ ok: true, returnRequest: created });
    }

    const ctx = await getAuthContext();
    if (!ctx) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const admin = createSupabaseAdminClient();
    const { data: order } = await admin
      .from("orders")
      .select("*, items:order_items(*)")
      .eq("id", parsed.data.orderId)
      .eq("user_id", ctx.userId)
      .maybeSingle();

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (
      parsed.data.type !== "issue_report" &&
      !["delivered", "shipped"].includes(order.order_status)
    ) {
      return NextResponse.json(
        { error: "Returns or exchanges can only be requested for shipped or delivered orders." },
        { status: 400 }
      );
    }

    let shiprocketReturnId: string | null = null;
    try {
      const orderItems = (order.items ?? []) as Array<{
        product_name: string;
        sku: string;
        unit_price: number;
      }>;
      const srItems = parsed.data.items.map((reqItem) => {
        const match = orderItems.find((o) => o.sku === reqItem.sku);
        return {
          name: match?.product_name || reqItem.sku,
          sku: reqItem.sku,
          quantity: reqItem.quantity,
          price: Number(match?.unit_price || 0),
        };
      });

      const srRet = await createShiprocketReturn({
        orderNumber: order.order_number,
        orderDateIso: order.created_at,
        customerName: order.shipping_address?.full_name || "Customer",
        email: order.email,
        phone: order.phone,
        address: order.shipping_address,
        items: srItems,
        subtotal: srItems.reduce((s, i) => s + i.price * i.quantity, 0),
      });
      shiprocketReturnId = srRet.returnId;
    } catch {
      // Non-blocking: admin can schedule pickup later
    }

    const { data: created, error } = await admin
      .from("returns")
      .insert({
        order_id: order.id,
        user_id: ctx.userId,
        type: parsed.data.type,
        reason: parsed.data.reason,
        details: parsed.data.details || null,
        items: parsed.data.items,
        status: "requested",
        shiprocket_return_id: shiprocketReturnId,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: "Failed to submit return request" }, { status: 500 });
    }

    return NextResponse.json({ ok: true, returnRequest: created });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
