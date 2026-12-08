import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getRazorpayClient, hasRazorpayConfig } from "@/lib/razorpay";
import { sendCancellationOrRefundEmail } from "@/lib/email/resend";
import { logServerError } from "@/lib/monitoring/logger";
import { formatINR } from "@/lib/utils";

/**
 * Refund a captured Razorpay payment (amount in rupees).
 * Razorpay never refunds more than was paid, so a repeated call fails safely.
 * Returns the Razorpay refund id.
 */
export async function refundRazorpayPayment(params: {
  razorpayPaymentId: string;
  amountRupees: number;
  orderNumber: string;
  reason: string;
}): Promise<string> {
  const refund = await getRazorpayClient().payments.refund(params.razorpayPaymentId, {
    amount: Math.round(params.amountRupees * 100),
    notes: {
      order_number: params.orderNumber,
      reason: params.reason.slice(0, 250),
    },
  });
  return refund.id;
}

/** Turn the database error into words we can show a customer. */
export function friendlyConfirmError(error: unknown): string {
  const text = String(error ?? "");
  if (text.includes("Insufficient")) return "an item in your order just sold out";
  if (text.includes("cancelled")) return "the order had already been cancelled";
  return "we could not confirm the order";
}

/**
 * The customer paid, but the order could not be confirmed (for example the
 * last piece sold out a moment earlier). Cancel the order and refund in full.
 */
export async function refundUnconfirmedPayment(
  admin: SupabaseClient,
  params: { orderId: string; razorpayPaymentId: string; reason: string }
): Promise<{ refunded: boolean }> {
  const { data: order } = await admin
    .from("orders")
    .select("id, order_number, email, inventory_deducted")
    .eq("id", params.orderId)
    .maybeSingle();

  // Confirmed orders are never refunded automatically here
  if (!order || order.inventory_deducted || !hasRazorpayConfig()) {
    return { refunded: false };
  }

  let refundId: string | null = null;
  let amountRupees = 0;
  try {
    const payment = await getRazorpayClient().payments.fetch(params.razorpayPaymentId);
    amountRupees = Number(payment.amount) / 100;

    // An "authorized" payment that is never captured goes back to the customer by itself
    if (payment.status === "captured" && Number(payment.amount_refunded || 0) === 0) {
      refundId = await refundRazorpayPayment({
        razorpayPaymentId: params.razorpayPaymentId,
        amountRupees,
        orderNumber: order.order_number,
        reason: params.reason,
      });
    }
  } catch (error) {
    await logServerError("refund-unconfirmed-payment", error, { orderId: params.orderId });
  }

  await admin
    .from("orders")
    .update({
      order_status: "cancelled",
      cancelled_at: new Date().toISOString(),
      notes: `Not confirmed: ${params.reason}`,
      ...(refundId ? { payment_status: "Refunded" } : {}),
    })
    .eq("id", order.id)
    .eq("inventory_deducted", false);

  if (!refundId) {
    return { refunded: false };
  }

  const { data: paymentRow } = await admin
    .from("payments")
    .update({ status: "Refunded", razorpay_payment_id: params.razorpayPaymentId })
    .eq("order_id", order.id)
    .select("id")
    .maybeSingle();

  await admin.from("refunds").insert({
    order_id: order.id,
    payment_id: paymentRow?.id ?? null,
    razorpay_refund_id: refundId,
    amount: amountRupees,
    reason: params.reason,
    status: "processed",
  });

  await sendCancellationOrRefundEmail({
    to: order.email,
    orderNumber: order.order_number,
    type: "refunded",
    note: `Sorry, ${params.reason}, so we could not confirm your order. Your full payment of ${formatINR(amountRupees)} has been refunded and should reach your account in 5–7 business days.`,
  });

  return { refunded: true };
}
