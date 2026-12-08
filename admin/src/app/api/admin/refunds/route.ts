import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getRazorpayClient, hasRazorpayConfig } from "@/lib/razorpay";
import { sendCancellationOrRefundEmail } from "@/lib/email/resend";
import { hasSupabaseAdminEnv } from "@/lib/utils";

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
      .select("*, payments(*)")
      .eq("id", parsed.data.orderId)
      .single();

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (parsed.data.amount > Number(order.total_amount)) {
      return NextResponse.json(
        { error: "Refund amount cannot exceed order total." },
        { status: 400 }
      );
    }

    const payment = Array.isArray(order.payments)
      ? order.payments[0]
      : order.payments;

    let razorpayRefundId: string | null = null;
    if (payment?.razorpay_payment_id && hasRazorpayConfig()) {
      const rzp = getRazorpayClient();
      const refund = await rzp.payments.refund(payment.razorpay_payment_id, {
        amount: Math.round(parsed.data.amount * 100),
        notes: {
          order_number: order.order_number,
          reason: parsed.data.reason,
        },
      });
      razorpayRefundId = refund.id ?? null;
    }

    await admin
      .from("refunds")
      .insert({
        order_id: order.id,
        payment_id: payment?.id ?? null,
        razorpay_refund_id: razorpayRefundId,
        amount: parsed.data.amount,
        reason: parsed.data.reason,
        status: "processed",
      })
      .select("id")
      .maybeSingle();

    if (parsed.data.amount >= Number(order.total_amount)) {
      await admin.rpc("restore_order_inventory", {
        p_order_id: order.id,
        p_order_status: "refunded",
        p_payment_status: "Refunded",
      });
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
        note: `A refund of INR ${parsed.data.amount} has been processed (${parsed.data.reason}). Reference: ${razorpayRefundId || "Atelier Manual"}.`,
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
