import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendDeliveryEmail, sendDispatchEmail } from "@/lib/email/resend";
import { hasSupabaseAdminEnv } from "@/lib/utils";
import { logServerError } from "@/lib/monitoring/logger";
import { mapShiprocketStatus } from "@/lib/orders/order-rules";

/** Compare two secrets without leaking timing information. */
function tokenMatches(expected: string, received: string | null): boolean {
  if (!received) return false;
  const a = crypto.createHash("sha256").update(expected).digest();
  const b = crypto.createHash("sha256").update(received).digest();
  return crypto.timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  // The token is required: without it anyone could mark orders as delivered
  const configuredToken = process.env.SHIPROCKET_WEBHOOK_TOKEN;
  if (!configuredToken) {
    return NextResponse.json(
      { error: "SHIPROCKET_WEBHOOK_TOKEN is not configured." },
      { status: 503 }
    );
  }
  if (!tokenMatches(configuredToken, request.headers.get("x-api-key"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json({ received: true });
  }

  try {
    const body = (await request.json()) as {
      awb?: string;
      order_id?: string;
      current_status?: string;
      courier_name?: string;
      etd?: string;
      scans?: Array<Record<string, unknown>>;
    };

    const admin = createSupabaseAdminClient();
    const awb = body.awb;
    const shippingStatus = mapShiprocketStatus(body.current_status);

    if (!awb) {
      return NextResponse.json({ received: true });
    }

    const { data: shipment } = await admin
      .from("shipments")
      .select("id, order_id, courier_name, tracking_url, status")
      .eq("awb_code", awb)
      .maybeSingle();

    if (!shipment) {
      return NextResponse.json({ received: true });
    }

    await admin
      .from("shipments")
      .update({
        status: body.current_status || shipment.status,
        courier_name: body.courier_name || shipment.courier_name,
        estimated_delivery: body.etd || undefined,
        tracking_history: body.scans ?? [],
      })
      .eq("id", shipment.id);

    const { data: order } = await admin
      .from("orders")
      .select("id, order_number, email, order_status")
      .eq("id", shipment.order_id)
      .single();

    // Cancelled or refunded orders keep their status; only the shipment row is updated.
    // "Undelivered" and "RTO ..." (parcel coming back to you) never mark an order delivered.
    if (order && !["cancelled", "refunded"].includes(order.order_status)) {
      if (shippingStatus === "delivered" && order.order_status !== "delivered") {
        await admin
          .from("orders")
          .update({ order_status: "delivered", delivered_at: new Date().toISOString() })
          .eq("id", order.id);

        await sendDeliveryEmail({
          to: order.email,
          orderNumber: order.order_number,
        });
      } else if (
        shippingStatus === "shipped" &&
        order.order_status !== "shipped" &&
        order.order_status !== "delivered"
      ) {
        await admin
          .from("orders")
          .update({ order_status: "shipped" })
          .eq("id", order.id);

        await sendDispatchEmail({
          to: order.email,
          orderNumber: order.order_number,
          courierName: body.courier_name || shipment.courier_name || "Courier Partner",
          awbCode: awb,
          trackingUrl: shipment.tracking_url,
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    await logServerError("api.webhooks.shiprocket", error);
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}
