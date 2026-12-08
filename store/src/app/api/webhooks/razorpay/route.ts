import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getRazorpayClient, verifyRazorpayWebhookSignature } from "@/lib/razorpay";
import {
  sendCancellationOrRefundEmail,
  sendOrderConfirmationEmail,
  sendPaymentConfirmationEmail,
} from "@/lib/email/resend";
import { createShiprocketShipment } from "@/lib/shiprocket";
import { logServerError } from "@/lib/monitoring/logger";
import { formatINR, hasSupabaseAdminEnv } from "@/lib/utils";
import { friendlyConfirmError, refundUnconfirmedPayment } from "@/lib/payments/refunds";
import { isFullyRefunded, NOT_YET_SHIPPED_STATUSES } from "@/lib/orders/order-rules";

type RazorpayWebhookPayload = {
  event: string;
  payload?: {
    payment?: {
      entity?: {
        id: string;
        order_id: string;
        method?: string;
        amount?: number;
        amount_refunded?: number;
        error_description?: string;
      };
    };
    refund?: {
      entity?: {
        id: string;
        payment_id: string;
        amount?: number;
      };
    };
  };
};

export async function POST(request: NextRequest) {
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json(
      { error: "Database not configured." },
      { status: 503 }
    );
  }

  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature");

    if (!verifyRazorpayWebhookSignature({ rawBody, signatureHeader: signature })) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody) as RazorpayWebhookPayload;

    const eventId =
      request.headers.get("x-razorpay-event-id") ||
      crypto.createHash("sha256").update(rawBody).digest("hex");

    const admin = createSupabaseAdminClient();

    // Event deduplication (retry-safe)
    const { error: dedupError } = await admin.from("webhook_events").insert({
      provider: "razorpay",
      event_id: eventId,
      event_type: payload.event,
      payload: payload as unknown as Record<string, unknown>,
    });

    if (dedupError) {
      if (dedupError.code === "23505") {
        return NextResponse.json({ received: true, deduplicated: true });
      }
      throw dedupError;
    }

    try {
      await handleRazorpayEvent(admin, payload, signature);
    } catch (processingError) {
      // Forget this event, so Razorpay's automatic retry is processed again
      await admin
        .from("webhook_events")
        .delete()
        .eq("provider", "razorpay")
        .eq("event_id", eventId);
      throw processingError;
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    await logServerError("api.webhooks.razorpay", error);
    return NextResponse.json(
      { error: "Webhook processing error." },
      { status: 500 }
    );
  }
}

async function handleRazorpayEvent(
  admin: SupabaseClient,
  payload: RazorpayWebhookPayload,
  signature: string | null
) {
  const paymentEntity = payload.payload?.payment?.entity;

  if (payload.event === "payment.authorized" && paymentEntity) {
    const { data: payRow } = await admin
      .from("payments")
      .select("id, order_id, status")
      .eq("razorpay_order_id", paymentEntity.order_id)
      .maybeSingle();

    if (payRow && payRow.status === "Pending") {
      await admin
        .from("payments")
        .update({
          status: "Authorized",
          razorpay_payment_id: paymentEntity.id,
          method: paymentEntity.method ?? null,
          raw_payload: paymentEntity as unknown as Record<string, unknown>,
        })
        .eq("id", payRow.id);

      await admin
        .from("orders")
        .update({ payment_status: "Authorized" })
        .eq("id", payRow.order_id)
        .eq("payment_status", "Pending");
    }

    // Capture it now, in case the customer closed the page before checkout
    // could verify the payment. Razorpay then sends "payment.captured".
    if (payRow) {
      try {
        const razorpay = getRazorpayClient();
        const latest = await razorpay.payments.fetch(paymentEntity.id);
        if (latest.status === "authorized") {
          await razorpay.payments.capture(paymentEntity.id, Number(latest.amount), "INR");
        }
      } catch (err) {
        await logServerError("webhook.razorpay.capture", err, {
          paymentId: paymentEntity.id,
        });
      }
    }
  }

  if (
    (payload.event === "payment.captured" || payload.event === "order.paid") &&
    paymentEntity
  ) {
    const { data: payRow } = await admin
      .from("payments")
      .select("order_id")
      .eq("razorpay_order_id", paymentEntity.order_id)
      .maybeSingle();

    if (payRow) {
      const { data: rpcResult, error: rpcError } = await admin.rpc(
        "confirm_order_and_deduct_inventory",
        {
          p_order_id: payRow.order_id,
          p_razorpay_order_id: paymentEntity.order_id,
          p_razorpay_payment_id: paymentEntity.id,
          p_razorpay_signature: signature,
          p_payment_method: paymentEntity.method || "razorpay",
          p_raw_payload: paymentEntity as unknown as Record<string, unknown>,
        }
      );

      // Database problem: throw so Razorpay retries this event later
      if (rpcError) throw rpcError;

      // Paid, but the order can't be confirmed (e.g. sold out): refund the customer
      if (!rpcResult?.ok) {
        await refundUnconfirmedPayment(admin, {
          orderId: payRow.order_id,
          razorpayPaymentId: paymentEntity.id,
          reason: friendlyConfirmError(rpcResult?.error),
        });
        return;
      }

      if (!rpcResult.already_processed) {
        const { data: order } = await admin
          .from("orders")
          .select("*, items:order_items(*)")
          .eq("id", payRow.order_id)
          .single();

        if (order) {
          const items = (order.items ?? []) as Array<{
            product_name: string;
            variant_label: string;
            sku: string;
            unit_price: number;
            quantity: number;
            line_total: number;
          }>;

          try {
            const sr = await createShiprocketShipment({
              orderNumber: order.order_number,
              orderDateIso: order.created_at,
              email: order.email,
              phone: order.phone,
              shippingAddress: order.shipping_address,
              items: items.map((i) => ({
                name: i.product_name,
                sku: i.sku,
                quantity: i.quantity,
                unitPrice: Number(i.unit_price),
              })),
              subtotal: Number(order.total_amount),
              paymentMethod: "razorpay",
              weightGrams:
                Number(order.total_weight_grams) ||
                items.reduce((acc, i) => acc + i.quantity * 450, 0),
            });

            await admin.from("shipments").upsert(
              {
                order_id: order.id,
                shiprocket_order_id: sr.shiprocketOrderId,
                shiprocket_shipment_id: sr.shiprocketShipmentId,
                awb_code: sr.awbCode,
                courier_name: sr.courierName,
                status: sr.configured ? "created" : "pending_configuration",
                raw_response: sr.raw,
              },
              { onConflict: "order_id" }
            );
          } catch (err) {
            await logServerError("webhook.razorpay.shiprocket", err, {
              orderNumber: order.order_number,
            });
          }

          await Promise.allSettled([
            sendOrderConfirmationEmail({
              to: order.email,
              orderNumber: order.order_number,
              customerName: order.shipping_address?.full_name || "Valued Client",
              items: items.map((i) => ({
                productName: i.product_name,
                variantLabel: i.variant_label,
                quantity: i.quantity,
                lineTotal: Number(i.line_total),
              })),
              subtotal: Number(order.subtotal),
              discountAmount: Number(order.discount_amount),
              shippingFee: Number(order.shipping_fee),
              totalAmount: Number(order.total_amount),
              paymentMethod: "razorpay",
            }),
            sendPaymentConfirmationEmail({
              to: order.email,
              orderNumber: order.order_number,
              paymentId: paymentEntity.id,
              amountFormatted: formatINR(Number(order.total_amount)),
            }),
          ]);
        }
      }
    }
  }

  if (payload.event === "payment.failed" && paymentEntity) {
    const { data: payRow } = await admin
      .from("payments")
      .select("id, order_id, status")
      .eq("razorpay_order_id", paymentEntity.order_id)
      .maybeSingle();

    if (payRow && payRow.status !== "Captured" && payRow.status !== "Refunded") {
      await admin
        .from("payments")
        .update({
          status: "Failed",
          razorpay_payment_id: paymentEntity.id,
          failure_reason:
            paymentEntity.error_description || "Payment failed at gateway",
          raw_payload: paymentEntity as unknown as Record<string, unknown>,
        })
        .eq("id", payRow.id);

      await admin
        .from("orders")
        .update({ payment_status: "Failed" })
        .eq("id", payRow.order_id)
        .neq("payment_status", "Captured");
    }
  }

  // Only "refund.processed" is handled. "refund.created" is sent for the same
  // refund too, and handling both sent the customer duplicate emails.
  if (payload.event === "refund.processed" && payload.payload?.refund?.entity) {
    const refundEntity = payload.payload.refund.entity;
    const { data: payRow } = await admin
      .from("payments")
      .select("id, order_id")
      .eq("razorpay_payment_id", refundEntity.payment_id)
      .maybeSingle();

    if (!payRow) return;

    const { data: order } = await admin
      .from("orders")
      .select("id, email, order_number, order_status")
      .eq("id", payRow.order_id)
      .single();

    if (!order) return;

    // How much of this payment has been refunded so far (all refunds together)?
    const payment =
      paymentEntity ?? (await getRazorpayClient().payments.fetch(refundEntity.payment_id));
    const fullyRefunded = isFullyRefunded(
      Number(payment.amount ?? 0),
      Number(payment.amount_refunded ?? 0)
    );

    // Refunds made from our admin panel or after a failed confirmation are
    // already saved (and the customer already emailed) before Razorpay sends this.
    const { data: knownRefund } = await admin
      .from("refunds")
      .select("id")
      .eq("razorpay_refund_id", refundEntity.id)
      .maybeSingle();

    if (!knownRefund) {
      // Refund made directly in the Razorpay dashboard: record it and tell the customer
      const refundAmount = Number(refundEntity.amount ?? 0) / 100;
      await admin.from("refunds").insert({
        order_id: order.id,
        payment_id: payRow.id,
        razorpay_refund_id: refundEntity.id,
        amount: refundAmount,
        reason: "Refunded from the Razorpay dashboard",
        status: "processed",
      });

      await sendCancellationOrRefundEmail({
        to: order.email,
        orderNumber: order.order_number,
        type: "refunded",
        note: fullyRefunded
          ? undefined
          : `A partial refund of ${formatINR(refundAmount)} has been processed and should reach your account in 5–7 business days.`,
      });
    }

    // A partial refund leaves the order as it is
    if (!fullyRefunded) return;

    await admin.from("payments").update({ status: "Refunded" }).eq("id", payRow.id);

    if (NOT_YET_SHIPPED_STATUSES.includes(order.order_status)) {
      // Never left the warehouse: put the stock back
      await admin.rpc("restore_order_inventory", {
        p_order_id: order.id,
        p_order_status: "refunded",
        p_payment_status: "Refunded",
      });
    } else {
      // Already shipped: stock only comes back when the return is received
      await admin
        .from("orders")
        .update({ order_status: "refunded", payment_status: "Refunded" })
        .eq("id", order.id);
    }
  }
}
