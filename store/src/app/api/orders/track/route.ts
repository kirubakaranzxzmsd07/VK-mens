import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getClientIp } from "@/lib/security/rate-limit";
import { checkSharedRateLimit } from "@/lib/security/shared-rate-limit";
import { hasSupabaseAdminEnv, isPreviewAllowed } from "@/lib/utils";
import { findPreviewOrder } from "@/lib/orders/preview-store";
import { buildOrderTimeline } from "@/lib/orders/timeline";
import type { OrderStatus } from "@/types/database";

const trackSchema = z.object({
  orderNumber: z.string().trim().min(3).max(40),
  contact: z.string().trim().min(3).max(120),
});

export async function POST(request: NextRequest) {
  const rl = await checkSharedRateLimit(`track:${getClientIp(request)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many tracking lookups. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = trackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Provide a valid Order Number and Email or Phone." },
        { status: 400 }
      );
    }

    const orderNum = parsed.data.orderNumber.toUpperCase();
    const contactLower = parsed.data.contact.toLowerCase().trim();
    const contactDigits = parsed.data.contact.replace(/\D/g, "").slice(-10);

    if (!hasSupabaseAdminEnv()) {
      if (!isPreviewAllowed()) {
        return NextResponse.json(
          { error: "Order tracking is unavailable right now." },
          { status: 503 }
        );
      }
      const found = findPreviewOrder(orderNum, parsed.data.contact);
      if (found) {
        const { record, timeline } = found;
        return NextResponse.json({
          order: {
            order_number: record.order_number,
            status: record.order_status,
            payment_method: record.payment_method,
            payment_status: record.payment_status,
            total_amount: record.total_amount,
            created_at: record.created_at,
            city: record.shipping_address_snapshot.city || null,
            state: record.shipping_address_snapshot.state || null,
            courier_name: record.courier_name,
            awb_code: record.awb_code,
            tracking_url: record.tracking_url,
            items: record.items,
            timeline,
          },
          mode: "demo",
        });
      }

      return NextResponse.json(
        {
          error:
            "Order not found in preview mode. Try VK-DEMO-2026 or check the email/phone used at checkout.",
        },
        { status: 404 }
      );
    }

    const admin = createSupabaseAdminClient();
    const { data: order } = await admin
      .from("orders")
      .select(
        "id, order_number, email, phone, order_status, payment_method, payment_status, total_amount, created_at, shipping_address, items:order_items(id, product_name, variant_label, quantity, line_total), shipments(courier_name, awb_code, tracking_url, status)"
      )
      .eq("order_number", orderNum)
      .maybeSingle();

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const emailMatches = order.email?.toLowerCase().trim() === contactLower;
    const phoneDigits = String(order.phone || "").replace(/\D/g, "").slice(-10);
    const phoneMatches = Boolean(contactDigits) && phoneDigits === contactDigits;

    if (!emailMatches && !phoneMatches) {
      return NextResponse.json(
        { error: "Order details do not match our records." },
        { status: 403 }
      );
    }

    const snap = (order.shipping_address || {}) as {
      city?: string;
      state?: string;
    };
    const shipmentObj = Array.isArray(order.shipments)
      ? order.shipments[0]
      : order.shipments;

    return NextResponse.json({
      order: {
        order_number: order.order_number,
        status: order.order_status,
        payment_method: order.payment_method,
        payment_status: order.payment_status,
        total_amount: order.total_amount,
        created_at: order.created_at,
        city: snap.city || null,
        state: snap.state || null,
        courier_name: shipmentObj?.courier_name || null,
        awb_code: shipmentObj?.awb_code || null,
        tracking_url: shipmentObj?.tracking_url || null,
        items: order.items || [],
        timeline: buildOrderTimeline(
          order.order_status as OrderStatus,
          shipmentObj?.status
        ),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to look up tracking status." },
      { status: 500 }
    );
  }
}
