import { NextResponse, type NextRequest } from "next/server";
import { verifyPaymentSchema } from "@/lib/validation/schemas";
import { getClientIp } from "@/lib/security/rate-limit";
import { checkSharedRateLimit } from "@/lib/security/shared-rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  getRazorpayClient,
  hasRazorpayConfig,
  verifyRazorpayPaymentSignature,
} from "@/lib/razorpay";
import { createShiprocketShipment } from "@/lib/shiprocket";
import {
  sendOrderConfirmationEmail,
  sendPaymentConfirmationEmail,
} from "@/lib/email/resend";
import { logServerError } from "@/lib/monitoring/logger";
import { formatINR, hasSupabaseAdminEnv, isPreviewAllowed } from "@/lib/utils";
import { updatePreviewOrderRecord } from "@/lib/orders/preview-store";
import { friendlyConfirmError, refundUnconfirmedPayment } from "@/lib/payments/refunds";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = await checkSharedRateLimit(`verify-payment:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded." },
      { status: 429 }
    );
  }

  if (!hasRazorpayConfig()) {
    return NextResponse.json(
      { error: "Razorpay gateway credentials are not configured." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = verifyPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payment verification payload." },
        { status: 400 }
      );
    }

    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      parsed.data;

    // Razorpay Test Mode verification without Supabase DB when rzp_test_ is configured
    const supabaseReady = hasSupabaseAdminEnv();
    const isTestModeOrder =
      !supabaseReady &&
      isPreviewAllowed() &&
      orderId.startsWith("test_") &&
      Boolean(process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_"));

    if (isTestModeOrder) {
      const signatureValid = verifyRazorpayPaymentSignature({
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
      });

      if (!signatureValid) {
        return NextResponse.json(
          { error: "Payment signature verification failed." },
          { status: 400 }
        );
      }

      const razorpay = getRazorpayClient();
      const rzpPayment = await razorpay.payments.fetch(razorpay_payment_id);

      if (
        rzpPayment.order_id !== razorpay_order_id ||
        !["authorized", "captured"].includes(rzpPayment.status)
      ) {
        return NextResponse.json(
          { error: "Razorpay payment validation failed." },
          { status: 400 }
        );
      }

      updatePreviewOrderRecord(orderId, {
        order_status: "confirmed",
        payment_status: "Captured",
        shipment_status: "manifested",
      });

      return NextResponse.json({
        ok: true,
        orderNumber: orderId.replace(/^test_/, ""),
        alreadyProcessed: false,
        testMode: true,
      });
    }

    if (!supabaseReady) {
      return NextResponse.json(
        { error: "Database credentials are not configured." },
        { status: 503 }
      );
    }

    const admin = createSupabaseAdminClient();

    // Verify order & payment linkage exist in database
    const { data: paymentRow } = await admin
      .from("payments")
      .select("id, order_id, amount, currency, razorpay_order_id")
      .eq("order_id", orderId)
      .eq("razorpay_order_id", razorpay_order_id)
      .maybeSingle();

    if (!paymentRow) {
      return NextResponse.json(
        { error: "Matching payment record not found." },
        { status: 404 }
      );
    }

    // Step 1: Cryptographic HMAC-SHA256 verification
    const signatureValid = verifyRazorpayPaymentSignature({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
    });

    if (!signatureValid) {
      await admin
        .from("payments")
        .update({
          status: "Failed",
          failure_reason: "Signature mismatch",
          razorpay_payment_id,
        })
        .eq("id", paymentRow.id);

      await admin
        .from("orders")
        .update({ payment_status: "Failed" })
        .eq("id", orderId)
        .eq("payment_status", "Pending");

      return NextResponse.json(
        { error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    // Step 2: Cross-verify payment details directly with Razorpay server API
    const razorpay = getRazorpayClient();
    let rzpPayment = await razorpay.payments.fetch(razorpay_payment_id);

    if (
      rzpPayment.order_id !== razorpay_order_id ||
      Number(rzpPayment.amount) !== Math.round(Number(paymentRow.amount) * 100) ||
      !["authorized", "captured"].includes(rzpPayment.status)
    ) {
      await admin
        .from("payments")
        .update({
          status: "Failed",
          failure_reason: `Gateway mismatch (${rzpPayment.status})`,
          raw_payload: rzpPayment as unknown as Record<string, unknown>,
        })
        .eq("id", paymentRow.id);

      return NextResponse.json(
        { error: "Razorpay payment validation failed." },
        { status: 400 }
      );
    }

    // Step 2b: If Razorpay only "authorized" the payment, capture it now.
    // Uncaptured payments are released back to the customer after a few days.
    if (rzpPayment.status === "authorized") {
      try {
        await razorpay.payments.capture(
          razorpay_payment_id,
          Number(rzpPayment.amount),
          "INR"
        );
      } catch {
        // The webhook may have captured it a moment earlier; we check again below
      }
      rzpPayment = await razorpay.payments.fetch(razorpay_payment_id);
      if (rzpPayment.status !== "captured") {
        return NextResponse.json(
          { error: "Payment could not be completed. You have not been charged." },
          { status: 400 }
        );
      }
    }

    // Step 3: Atomically confirm order and deduct inventory
    const { data: rpcResult, error: rpcError } = await admin.rpc(
      "confirm_order_and_deduct_inventory",
      {
        p_order_id: orderId,
        p_razorpay_order_id: razorpay_order_id,
        p_razorpay_payment_id: razorpay_payment_id,
        p_razorpay_signature: razorpay_signature,
        p_payment_method: rzpPayment.method || "razorpay",
        p_raw_payload: rzpPayment as unknown as Record<string, unknown>,
      }
    );

    if (rpcError) {
      // Database problem: the Razorpay webhook will try again
      await logServerError("verify.confirm-rpc", rpcError, { orderId });
      return NextResponse.json(
        {
          error:
            "Your payment was received but we could not confirm the order yet. We will email you shortly.",
        },
        { status: 500 }
      );
    }

    if (!rpcResult?.ok) {
      // Paid, but the order can't be confirmed (e.g. sold out): refund straight away
      const reason = friendlyConfirmError(rpcResult?.error);
      const { refunded } = await refundUnconfirmedPayment(admin, {
        orderId,
        razorpayPaymentId: razorpay_payment_id,
        reason,
      });
      await logServerError("verify.not-confirmed", rpcResult?.error, { orderId, refunded });
      return NextResponse.json(
        {
          error: refunded
            ? `Sorry, ${reason}. Your payment has been refunded in full.`
            : `Sorry, ${reason}. Our team will contact you about your payment.`,
        },
        { status: 409 }
      );
    }

    // Step 4: Only trigger shipment creation and confirmation emails once
    if (!rpcResult.already_processed) {
      const { data: order } = await admin
        .from("orders")
        .select("*, items:order_items(*)")
        .eq("id", orderId)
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
          await logServerError("verify.shiprocket", err, {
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
            paymentId: razorpay_payment_id,
            amountFormatted: formatINR(Number(order.total_amount)),
          }),
        ]);
      }
    }

    return NextResponse.json({
      ok: true,
      orderNumber: rpcResult.order_number,
      alreadyProcessed: Boolean(rpcResult.already_processed),
    });
  } catch (error) {
    await logServerError("api.payments.verify", error);
    return NextResponse.json(
      { error: "Payment verification encountered an error." },
      { status: 500 }
    );
  }
}
