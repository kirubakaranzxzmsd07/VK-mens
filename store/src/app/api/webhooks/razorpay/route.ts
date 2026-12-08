import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay";
import {
  sendCancellationOrRefundEmail,
  sendOrderConfirmationEmail,
  sendPaymentConfirmationEmail,
} from "@/lib/email/resend";
import { createShiprocketShipment } from "@/lib/shiprocket";
import { logServerError } from "@/lib/monitoring/logger";
import { formatINR, hasSupabaseAdminEnv } from "@/lib/utils";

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

    const payload = JSON.parse(rawBody) as {
      event: string;
      payload?: {
        payment?: {
          entity?: {
            id: string;
            order_id: string;
            method?: string;
            amount?: number;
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
        const { data: rpcResult } = await admin.rpc(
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

        if (rpcResult?.ok && !rpcResult.already_processed) {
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
                weightGrams: items.reduce((acc, i) => acc + i.quantity * 450, 0),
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

    if (
      (payload.event === "refund.processed" || payload.event === "refund.created") &&
      payload.payload?.refund?.entity
    ) {
      const refundEntity = payload.payload.refund.entity;
      const { data: payRow } = await admin
        .from("payments")
        .select("id, order_id")
        .eq("razorpay_payment_id", refundEntity.payment_id)
        .maybeSingle();

      if (payRow) {
        await admin
          .from("payments")
          .update({ status: "Refunded" })
          .eq("id", payRow.id);

        await admin.rpc("restore_order_inventory", {
          p_order_id: payRow.order_id,
          p_order_status: "refunded",
          p_payment_status: "Refunded",
        });

        const { data: order } = await admin
          .from("orders")
          .select("email, order_number")
          .eq("id", payRow.order_id)
          .single();

        if (order) {
          await sendCancellationOrRefundEmail({
            to: order.email,
            orderNumber: order.order_number,
            type: "refunded",
          });
        }
      }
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
