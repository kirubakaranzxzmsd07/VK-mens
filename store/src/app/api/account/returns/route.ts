import { NextResponse, type NextRequest } from "next/server";
import { getAuthContext } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { returnRequestSchema } from "@/lib/validation/schemas";
import {
  getAllPreviewOrders,
  savePreviewContactMessage,
  savePreviewReturn,
} from "@/lib/orders/preview-store";
import { hasSupabaseAdminEnv, isPreviewAllowed } from "@/lib/utils";
import { isWithinReturnWindow } from "@/lib/orders/order-rules";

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
      if (!isPreviewAllowed()) {
        return NextResponse.json({ error: "Returns are unavailable right now." }, { status: 503 });
      }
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

    if (parsed.data.type !== "issue_report") {
      // Returns and exchanges: delivered orders only, inside the return window
      if (order.order_status !== "delivered") {
        return NextResponse.json(
          { error: "Returns or exchanges can be requested once your order is delivered." },
          { status: 400 }
        );
      }

      const windowDays = Number(process.env.RETURN_WINDOW_DAYS || 7);
      if (!isWithinReturnWindow(order.delivered_at ?? order.updated_at, new Date(), windowDays)) {
        return NextResponse.json(
          { error: `The ${windowDays}-day return window for this order has ended.` },
          { status: 400 }
        );
      }

      // Only items (and quantities) that are really in this order
      const orderItems = (order.items ?? []) as Array<{ sku: string; quantity: number }>;
      const wrongItem = parsed.data.items.find((reqItem) => {
        const match = orderItems.find((o) => o.sku === reqItem.sku);
        return !match || reqItem.quantity > match.quantity;
      });
      if (wrongItem) {
        return NextResponse.json(
          { error: "The selected items don't match this order." },
          { status: 400 }
        );
      }

      // One open request per order at a time
      const { data: openRequests } = await admin
        .from("returns")
        .select("id")
        .eq("order_id", order.id)
        .in("status", ["requested", "approved", "pickup_scheduled", "received"])
        .limit(1);
      if ((openRequests ?? []).length > 0) {
        return NextResponse.json(
          { error: "A return request for this order is already open." },
          { status: 409 }
        );
      }
    }

    // The courier pickup is booked by an admin after approving the request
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
