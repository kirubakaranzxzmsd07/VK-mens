import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  sendCancellationOrRefundEmail,
  sendDeliveryEmail,
  sendDispatchEmail,
} from "@/lib/email/resend";
import { cancelShiprocketOrder } from "@/lib/shiprocket";
import { hasSupabaseAdminEnv } from "@/lib/utils";

const schema = z.object({
  orderId: z.string().uuid(),
  orderStatus: z.enum([
    "pending_payment",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
    "refunded",
  ]),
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
    return NextResponse.json({ error: "Invalid status update" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const { orderId, orderStatus } = parsed.data;

  const { data: order } = await admin
    .from("orders")
    .select("*, shipments(*)")
    .eq("id", orderId)
    .single();

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  // Rules that keep money and stock correct
  if (orderStatus === "refunded") {
    return NextResponse.json(
      { error: "Use the Refund button to refund an order. It returns the money and updates the order." },
      { status: 400 }
    );
  }
  if (["cancelled", "refunded"].includes(order.order_status) && orderStatus !== order.order_status) {
    return NextResponse.json(
      { error: "A cancelled or refunded order can't be reopened." },
      { status: 400 }
    );
  }
  if (orderStatus === "cancelled" && order.payment_status === "Captured") {
    return NextResponse.json(
      { error: "This order is paid. Use the Refund button to cancel it and return the money." },
      { status: 400 }
    );
  }

  if (orderStatus === "cancelled") {
    await admin.rpc("restore_order_inventory", {
      p_order_id: orderId,
      p_order_status: "cancelled",
      p_payment_status: null,
    });

    const shipment = Array.isArray(order.shipments)
      ? order.shipments[0]
      : order.shipments;
    if (shipment?.shiprocket_order_id) {
      await cancelShiprocketOrder(shipment.shiprocket_order_id).catch(() => null);
    }

    await sendCancellationOrRefundEmail({
      to: order.email,
      orderNumber: order.order_number,
      type: "cancelled",
    });

    return NextResponse.json({ ok: true });
  }

  const { error } = await admin
    .from("orders")
    .update({
      order_status: orderStatus,
      // Start of the return window
      ...(orderStatus === "delivered" ? { delivered_at: new Date().toISOString() } : {}),
    })
    .eq("id", orderId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const shipment = Array.isArray(order.shipments)
    ? order.shipments[0]
    : order.shipments;

  if (orderStatus === "shipped" && shipment?.awb_code) {
    await sendDispatchEmail({
      to: order.email,
      orderNumber: order.order_number,
      courierName: shipment.courier_name || "Courier Partner",
      awbCode: shipment.awb_code,
      trackingUrl: shipment.tracking_url,
    });
  } else if (orderStatus === "delivered") {
    await sendDeliveryEmail({
      to: order.email,
      orderNumber: order.order_number,
    });
  }

  return NextResponse.json({ ok: true });
}
