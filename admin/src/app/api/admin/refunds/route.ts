import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasRazorpayConfig } from "@/lib/razorpay";
import { sendCancellationOrRefundEmail } from "@/lib/email/resend";
import { cancelShiprocketOrder } from "@/lib/shiprocket";
import { refundRazorpayPayment } from "@/lib/payments/refunds";
import { NOT_YET_SHIPPED_STATUSES } from "@/lib/orders/order-rules";
import { logServerError } from "@/lib/monitoring/logger";
import { formatINR, hasSupabaseAdminEnv } from "@/lib/utils";

const refundSchema = z.object({
  orderId: z.string().uuid(),
  amount: z.number().positive(),
  reason: z.string().trim().min(3).max(300),
});

export async function POST(request: NextRequest) {
  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json(
      { error: "Supabase service key missing" },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = refundSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid refund payload" },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient();
    const { data: order } = await admin
      .from("orders")
      .select("*, payments(*), shipments(shiprocket_order_id)")
      .eq("id", parsed.data.orderId)
      .single();

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Never refund more than what is left to refund (earlier refunds included)
    const { data: pastRefunds } = await admin
      .from("refunds")
      .select("amount")
      .eq("order_id", order.id)
      .eq("status", "processed");
    const alreadyRefunded = (pastRefunds ?? []).reduce(
      (sum, r) => sum + Number(r.amount),
      0
    );
    const orderTotal = Number(order.total_amount);
    const refundable = Math.max(0, orderTotal - alreadyRefunded);

    if (parsed.data.amount > refundable) {
      return NextResponse.json(
        {
          error: `Refund can't be more than ${formatINR(refundable)} (the amount not yet refunded).`,
        },
        { status: 400 }
      );
    }

    const payment = Array.isArray(order.payments)
      ? order.payments[0]
      : order.payments;

    // Online payments go back through Razorpay. Anything else (for example a
    // COD order) is saved as a manual refund that you pay to the customer yourself.
    let razorpayRefundId: string | null = null;
    if (payment?.razorpay_payment_id && hasRazorpayConfig()) {
      razorpayRefundId = await refundRazorpayPayment({
        razorpayPaymentId: payment.razorpay_payment_id,
        amountRupees: parsed.data.amount,
        orderNumber: order.order_number,
        reason: parsed.data.reason,
      });
    }

    const { error: refundRowError } = await admin.from("refunds").insert({
      order_id: order.id,
      payment_id: payment?.id ?? null,
      razorpay_refund_id: razorpayRefundId,
      amount: parsed.data.amount,
      reason: parsed.data.reason,
      status: "processed",
      processed_by: auth.ctx.userId,
    });
    if (refundRowError) {
      await logServerError("admin.refunds.record", refundRowError, {
        orderId: order.id,
        razorpayRefundId,
      });
    }

    // Everything refunded: close the order. A partial refund leaves it as it is.
    if (alreadyRefunded + parsed.data.amount >= orderTotal) {
      if (NOT_YET_SHIPPED_STATUSES.includes(order.order_status)) {
        // Never left the warehouse: stop the courier and put the stock back
        const shipment = Array.isArray(order.shipments)
          ? order.shipments[0]
          : order.shipments;
        if (shipment?.shiprocket_order_id) {
          await cancelShiprocketOrder(shipment.shiprocket_order_id).catch(() => null);
        }
        await admin.rpc("restore_order_inventory", {
          p_order_id: order.id,
          p_order_status: "refunded",
          p_payment_status: "Refunded",
        });
      } else {
        // Already shipped: stock comes back only when the return is received
        await admin
          .from("orders")
          .update({ order_status: "refunded", payment_status: "Refunded" })
          .eq("id", order.id);
      }
    }

    await admin
      .from("admin_activity_logs")
      .insert({
        actor_email: auth.ctx.email,
        action: "refund_issued",
        entity_type: "order",
        entity_id: order.id,
        details: {
          order_number: order.order_number,
          amount: parsed.data.amount,
          reason: parsed.data.reason,
          razorpay_refund_id: razorpayRefundId,
        },
      });

    if (order.email) {
      await sendCancellationOrRefundEmail({
        to: order.email,
        orderNumber: order.order_number,
        type: "refunded",
        note: `A refund of ${formatINR(parsed.data.amount)} has been processed (${parsed.data.reason}). Reference: ${razorpayRefundId || "Atelier Manual"}.`,
      });
    }

    return NextResponse.json({
      ok: true,
      razorpayRefundId,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to process refund",
      },
      { status: 500 }
    );
  }
}
