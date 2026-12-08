import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { buildPreviewAdminData } from "@/lib/catalog/preview-dashboard-data";
import {
  togglePreviewCustomerBlocked,
  updatePreviewMessageStatus,
  updatePreviewOrderRecord,
  updatePreviewReturnStatus,
} from "@/lib/orders/preview-store";
import { hasSupabaseAdminEnv, isPreviewAllowed } from "@/lib/utils";
import type { OrderStatus } from "@/types/database";

export async function GET() {
  if (!hasSupabaseAdminEnv()) {
    // Demo data only in local preview, never on a live site
    if (!isPreviewAllowed()) {
      return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
    }
    const preview = buildPreviewAdminData();
    return NextResponse.json({
      mode: "preview",
      orders: preview.orders,
      returns: preview.returns,
      messages: preview.messages,
      subscribers: preview.subscribers,
      customers: preview.customers,
    });
  }

  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const admin = createSupabaseAdminClient();
  const [ordersRes, customersRes, returnsRes, subsRes, msgRes] =
    await Promise.all([
      admin
        .from("orders")
        .select("*, items:order_items(*), payments(*), shipments(*)")
        .order("created_at", { ascending: false })
        .limit(100),
      admin
        .from("profiles")
        .select("id, email, full_name, phone, is_blocked, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
      admin
        .from("returns")
        .select("*, order:orders(order_number)")
        .order("created_at", { ascending: false })
        .limit(200),
      admin
        .from("newsletter_subscribers")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
      admin
        .from("contact_messages")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200),
    ]);

  return NextResponse.json({
    mode: "supabase",
    // The dashboard reads the address as `shipping_address_snapshot`
    orders: (ordersRes.data ?? []).map((o) => ({
      ...o,
      shipping_address_snapshot: o.shipping_address,
    })),
    customers: customersRes.data ?? [],
    returns: returnsRes.data ?? [],
    subscribers: subsRes.data ?? [],
    messages: msgRes.data ?? [],
  });
}

const previewMutationSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("order_status"),
    orderId: z.string().min(1),
    orderStatus: z.enum([
      "pending_payment",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
      "refunded",
    ]),
  }),
  z.object({
    action: z.literal("shipment_awb"),
    orderId: z.string().min(1),
    awbCode: z.string().min(3),
    courierName: z.string().min(2),
    shipmentStatus: z.string().min(2),
  }),
  z.object({
    action: z.literal("refund"),
    orderId: z.string().min(1),
  }),
  z.object({
    action: z.literal("return_status"),
    returnId: z.string().min(1),
    status: z.string().min(2),
  }),
  z.object({
    action: z.literal("message_status"),
    messageId: z.string().min(1),
    status: z.enum(["new", "in_review", "resolved"]),
  }),
  z.object({
    action: z.literal("customer_block"),
    userId: z.string().min(1),
    isBlocked: z.boolean(),
  }),
]);

export async function POST(request: NextRequest) {
  if (hasSupabaseAdminEnv() || !isPreviewAllowed()) {
    return NextResponse.json(
      { error: "Preview sync mutations are disabled when Supabase is active." },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = previewMutationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid preview sync payload" }, { status: 400 });
    }

    const p = parsed.data;
    if (p.action === "order_status") {
      updatePreviewOrderRecord(p.orderId, {
        order_status: p.orderStatus as OrderStatus,
      });
    } else if (p.action === "shipment_awb") {
      updatePreviewOrderRecord(p.orderId, {
        awb_code: p.awbCode,
        courier_name: p.courierName,
        shipment_status: p.shipmentStatus,
        order_status: "shipped",
      });
    } else if (p.action === "refund") {
      updatePreviewOrderRecord(p.orderId, {
        order_status: "refunded",
        payment_status: "Refunded",
      });
    } else if (p.action === "return_status") {
      updatePreviewReturnStatus(p.returnId, p.status);
    } else if (p.action === "message_status") {
      updatePreviewMessageStatus(p.messageId, p.status);
    } else if (p.action === "customer_block") {
      togglePreviewCustomerBlocked(p.userId, p.isBlocked);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
}
