import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  generateShiprocketAwb,
  trackShiprocketAwb,
} from "@/lib/shiprocket";
import { sendDispatchEmail } from "@/lib/email/resend";
import { hasSupabaseAdminEnv } from "@/lib/utils";

const actionSchema = z.object({
  shipmentId: z.string().uuid(),
  action: z.enum(["assign_awb", "refresh_tracking"]),
  courierCompanyId: z.number().int().optional(),
});

export async function POST(request: NextRequest) {
  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json({ error: "Supabase service key missing" }, { status: 503 });
  }

  const body = await request.json();
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid shipment action" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const { data: shipment } = await admin
    .from("shipments")
    .select("*, order:orders(id, order_number, email)")
    .eq("id", parsed.data.shipmentId)
    .single();

  if (!shipment) {
    return NextResponse.json({ error: "Shipment not found" }, { status: 404 });
  }

  if (parsed.data.action === "assign_awb") {
    if (!shipment.shiprocket_shipment_id) {
      return NextResponse.json(
        { error: "Shiprocket shipment ID missing. Configure Shiprocket credentials first." },
        { status: 400 }
      );
    }

    const res = await generateShiprocketAwb(
      shipment.shiprocket_shipment_id,
      parsed.data.courierCompanyId
    );
    const awb = res.response?.data?.awb_code;
    const courierName = res.response?.data?.courier_name;

    if (awb) {
      await admin
        .from("shipments")
        .update({
          awb_code: awb,
          courier_name: courierName ?? shipment.courier_name,
          status: "awb_assigned",
        })
        .eq("id", shipment.id);

      const order = Array.isArray(shipment.order)
        ? shipment.order[0]
        : shipment.order;
      if (order) {
        await admin
          .from("orders")
          .update({ order_status: "shipped" })
          .eq("id", order.id);

        await sendDispatchEmail({
          to: order.email,
          orderNumber: order.order_number,
          courierName: courierName || "Courier Partner",
          awbCode: awb,
          trackingUrl: shipment.tracking_url,
        });
      }
    }

    return NextResponse.json({ ok: true, awb });
  }

  if (parsed.data.action === "refresh_tracking") {
    if (!shipment.awb_code) {
      return NextResponse.json({ error: "AWB code not assigned yet" }, { status: 400 });
    }

    const tracking = await trackShiprocketAwb(shipment.awb_code);
    const current = tracking?.tracking_data?.shipment_track?.[0];
    const activities = tracking?.tracking_data?.shipment_track_activities ?? [];

    await admin
      .from("shipments")
      .update({
        status: current?.current_status || shipment.status,
        estimated_delivery: current?.edd || shipment.estimated_delivery,
        tracking_url: current?.track_url || shipment.tracking_url,
        tracking_history: activities,
      })
      .eq("id", shipment.id);

    return NextResponse.json({ ok: true, tracking });
  }

  return NextResponse.json({ ok: true });
}
