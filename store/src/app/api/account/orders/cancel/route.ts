import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendCancellationOrRefundEmail } from "@/lib/email/resend";
import {
  getAllPreviewOrders,
  savePreviewContactMessage,
  updatePreviewOrderRecord,
} from "@/lib/orders/preview-store";
import { hasSupabaseAdminEnv, hasSupabaseEnv } from "@/lib/utils";

const cancelSchema = z.object({
  orderId: z.string().trim().min(2).max(120),
  orderNumber: z.string().trim().max(40).optional().nullable(),
  reason: z.string().trim().min(3).max(400),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = cancelSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid cancellation request" },
        { status: 400 }
      );
    }

    if (!hasSupabaseEnv() || !hasSupabaseAdminEnv()) {
      const targetKey = parsed.data.orderNumber || parsed.data.orderId;
      const existing = getAllPreviewOrders().find(
        (o) =>
          o.id === parsed.data.orderId ||
          o.order_number.toUpperCase() === targetKey.toUpperCase()
      );
      const updated = updatePreviewOrderRecord(targetKey, {
        order_status: "cancelled",
        notes: `Customer cancelled: ${parsed.data.reason}`,
      });
      savePreviewContactMessage({
        name:
          existing?.shipping_address_snapshot?.full_name || "Store Client",
        email: existing?.email || "client@vkformen.in",
        phone: existing?.phone || null,
        subject: `Order Cancellation (${updated?.order_number || targetKey})`,
        report_type: "cancellation",
        order_number: updated?.order_number || targetKey,
        message: `Reason: ${parsed.data.reason}`,
      });
      return NextResponse.json({
        cancelled: true,
        orderId: parsed.data.orderId,
      });
    }

    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    }

    const admin = createSupabaseAdminClient();
    const { data: order } = await admin
      .from("orders")
      .select("id, order_number, user_id, email, order_status, payment_status")
      .eq("id", parsed.data.orderId)
      .maybeSingle();

    if (!order || order.user_id !== user.id) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (!["pending_payment", "confirmed", "processing"].includes(order.order_status)) {
      return NextResponse.json(
        {
          error:
            "Orders already shipped or delivered cannot be cancelled directly. Please submit a Return request.",
        },
        { status: 409 }
      );
    }

    await admin.rpc("restore_order_inventory", {
      p_order_id: order.id,
      p_order_status: "cancelled",
      p_payment_status: null,
    });

    await admin
      .from("orders")
      .update({
        cancelled_at: new Date().toISOString(),
        notes: `Customer cancelled: ${parsed.data.reason}`,
      })
      .eq("id", order.id);

    if (order.email) {
      await sendCancellationOrRefundEmail({
        to: order.email,
        orderNumber: order.order_number,
        type: "cancelled",
        note: `Your order has been cancelled as requested (${parsed.data.reason}). Any prepaid amount will be reviewed for refund automatically.`,
      });
    }

    return NextResponse.json({ cancelled: true, orderId: order.id });
  } catch {
    return NextResponse.json(
      { error: "Unable to cancel order." },
      { status: 500 }
    );
  }
}
