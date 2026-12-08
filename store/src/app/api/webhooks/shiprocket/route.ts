import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendDeliveryEmail, sendDispatchEmail } from "@/lib/email/resend";
import { hasSupabaseAdminEnv } from "@/lib/utils";
import { logServerError } from "@/lib/monitoring/logger";

export async function POST(request: NextRequest) {
  const configuredToken = process.env.SHIPROCKET_WEBHOOK_TOKEN;
  if (configuredToken) {
    const headerToken = request.headers.get("x-api-key");
    if (headerToken !== configuredToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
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
    const statusText = (body.current_status || "").toLowerCase();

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

    if (order) {
      if (statusText.includes("delivered") && order.order_status !== "delivered") {
        await admin
          .from("orders")
          .update({ order_status: "delivered" })
          .eq("id", order.id);

        await sendDeliveryEmail({
          to: order.email,
          orderNumber: order.order_number,
        });
      } else if (
        (statusText.includes("shipped") ||
          statusText.includes("transit") ||
          statusText.includes("picked")) &&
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
