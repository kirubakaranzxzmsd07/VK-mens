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
import { formatINR, hasSupabaseAdminEnv, hasSupabaseEnv, isPreviewAllowed } from "@/lib/utils";
import { cancelShiprocketOrder } from "@/lib/shiprocket";
import { refundRazorpayPayment } from "@/lib/payments/refunds";
import { logServerError } from "@/lib/monitoring/logger";
import { NOT_YET_SHIPPED_STATUSES } from "@/lib/orders/order-rules";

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
      if (!isPreviewAllowed()) {
        return NextResponse.json({ error: "Cancellation is unavailable right now." }, { status: 503 });
      }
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
      .select(
        "id, order_number, user_id, email, order_status, payment_status, total_amount, shipments(shiprocket_order_id), payments(id, razorpay_payment_id)"
      )
      .eq("id", parsed.data.orderId)
      .maybeSingle();

    if (!order || order.user_id !== user.id) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (!NOT_YET_SHIPPED_STATUSES.includes(order.order_status)) {
      return NextResponse.json(
        {
          error:
            "Orders already shipped or delivered cannot be cancelled directly. Please submit a Return request.",
        },
        { status: 409 }
      );
    }

    // 1. Stop the courier first. If Shiprocket refuses (parcel already picked up),
    //    keep the order as it is and ask for a return after delivery instead.
    const shipment = Array.isArray(order.shipments) ? order.shipments[0] : order.shipments;
    if (shipment?.shiprocket_order_id) {
      try {
        await cancelShiprocketOrder(shipment.shiprocket_order_id);
      } catch {
        return NextResponse.json(
          {
            error:
              "Your order is already with the courier, so it can't be cancelled now. You can request a return after delivery.",
          },
          { status: 409 }
        );
      }
    }

    // 2. Cancel the order and put the stock back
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

    // 3. Paid orders get their money back automatically
    let refunded = false;
    let note = `Your order has been cancelled as requested (${parsed.data.reason}).`;
    const payment = Array.isArray(order.payments) ? order.payments[0] : order.payments;

    if (order.payment_status === "Captured" && payment?.razorpay_payment_id) {
      const amount = Number(order.total_amount);
      try {
        const refundId = await refundRazorpayPayment({
          razorpayPaymentId: payment.razorpay_payment_id,
          amountRupees: amount,
          orderNumber: order.order_number,
          reason: "Cancelled by customer",
        });

        await admin.from("refunds").insert({
          order_id: order.id,
          payment_id: payment.id,
          razorpay_refund_id: refundId,
          amount,
          reason: `Customer cancelled: ${parsed.data.reason}`,
          status: "processed",
        });
        await admin.from("payments").update({ status: "Refunded" }).eq("id", payment.id);
        await admin.from("orders").update({ payment_status: "Refunded" }).eq("id", order.id);

        refunded = true;
        note += ` Your payment of ${formatINR(amount)} has been refunded and should reach your account in 5–7 business days.`;
      } catch (err) {
        await logServerError("account.cancel.refund", err, { orderId: order.id });
        note += " Our team will process your refund shortly.";
      }
    }

    if (order.email) {
      await sendCancellationOrRefundEmail({
        to: order.email,
        orderNumber: order.order_number,
        type: refunded ? "refunded" : "cancelled",
        note,
      });
    }

    return NextResponse.json({ cancelled: true, refunded, orderId: order.id });
  } catch {
    return NextResponse.json(
      { error: "Unable to cancel order." },
      { status: 500 }
    );
  }
}
