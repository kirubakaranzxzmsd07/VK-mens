import {
  getAllPreviewCustomers,
  getAllPreviewMessages,
  getAllPreviewOrders,
  getAllPreviewReturns,
  getAllPreviewSubscribers,
  type PreviewCustomerRecord,
  type PreviewMessageRecord,
  type PreviewOrderRecord,
  type PreviewReturnRecord,
  type PreviewSubscriberRecord,
} from "@/lib/orders/preview-store";
import { SAMPLE_BANNERS, SAMPLE_LOOKBOOK } from "@/lib/catalog/fallback-data";
import type {
  AdminActivityLog,
  Coupon,
  HomepageBanner,
  LookbookEntry,
} from "@/types/database";

export interface PreviewAdminOrderRow {
  id: string;
  order_number: string;
  email: string;
  phone?: string | null;
  total_amount: number;
  subtotal?: number;
  discount_amount?: number;
  shipping_fee?: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  notes?: string | null;
  shipping_address_snapshot?: {
    full_name?: string;
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    postal_code?: string;
  } | null;
  created_at: string;
  items?: Array<{
    id: string;
    product_name: string;
    variant_label: string;
    sku?: string;
    quantity: number;
    line_total: number;
  }>;
  payments?: Array<{
    razorpay_order_id: string | null;
    razorpay_payment_id: string | null;
    status: string;
    method: string | null;
  }>;
  shipments?: Array<{
    id: string;
    awb_code: string | null;
    courier_name: string | null;
    status: string;
    shiprocket_shipment_id: string | null;
  }>;
}

export interface PreviewAdminBundle {
  orders: PreviewAdminOrderRow[];
  customers: PreviewCustomerRecord[];
  coupons: Coupon[];
  returns: PreviewReturnRecord[];
  banners: HomepageBanner[];
  lookbook: LookbookEntry[];
  subscribers: PreviewSubscriberRecord[];
  messages: PreviewMessageRecord[];
  activityLogs: AdminActivityLog[];
}

export function mapPreviewOrderToAdminRow(
  o: PreviewOrderRecord
): PreviewAdminOrderRow {
  return {
    id: o.id,
    order_number: o.order_number,
    email: o.email,
    phone: o.phone,
    total_amount: o.total_amount,
    subtotal: o.subtotal,
    discount_amount: o.discount_amount,
    shipping_fee: o.shipping_fee,
    payment_method: o.payment_method,
    payment_status: o.payment_status,
    order_status: o.order_status,
    notes: o.notes ?? null,
    shipping_address_snapshot: {
      full_name: o.shipping_address_snapshot.full_name,
      line1: o.shipping_address_snapshot.line1,
      line2: o.shipping_address_snapshot.line2 ?? undefined,
      city: o.shipping_address_snapshot.city,
      state: o.shipping_address_snapshot.state,
      postal_code: o.shipping_address_snapshot.postal_code,
    },
    created_at: o.created_at,
    items: o.items,
    payments: [
      {
        razorpay_order_id:
          o.payment_method === "razorpay" ? `order_${o.order_number}` : null,
        razorpay_payment_id:
          o.payment_method === "razorpay" ? `pay_${o.order_number}` : null,
        status: o.payment_status,
        method: o.payment_method,
      },
    ],
    shipments: [
      {
        id: `ship-${o.id}`,
        awb_code: o.awb_code,
        courier_name: o.courier_name,
        status: o.shipment_status,
        shiprocket_shipment_id: `SR-${o.order_number}`,
      },
    ],
  };
}

/**
 * Construct live preview data for Atelier Admin reading the shared store<->admin persistence file.
 */
export function buildPreviewAdminData(): PreviewAdminBundle {
  const orders = getAllPreviewOrders().map(mapPreviewOrderToAdminRow);

  const coupons: Coupon[] = [
    {
      id: "cp-atelier10",
      code: "ATELIER10",
      description: "Welcome 10% atelier privilege on ₹599+",
      discount_type: "percentage",
      discount_value: 10,
      min_order_amount: 599,
      max_discount_amount: 500,
      usage_limit: 1000,
      used_count: 14,
      starts_at: null,
      expires_at: null,
      is_active: true,
    },
    {
      id: "cp-vk150",
      code: "VK150",
      description: "Flat ₹150 privilege on orders ₹799+",
      discount_type: "fixed",
      discount_value: 150,
      min_order_amount: 799,
      max_discount_amount: 150,
      usage_limit: 500,
      used_count: 8,
      starts_at: null,
      expires_at: null,
      is_active: true,
    },
  ];

  return {
    orders,
    customers: getAllPreviewCustomers(),
    coupons,
    returns: getAllPreviewReturns(),
    banners: SAMPLE_BANNERS,
    lookbook: SAMPLE_LOOKBOOK,
    subscribers: getAllPreviewSubscribers(),
    messages: getAllPreviewMessages(),
    activityLogs: [
      {
        id: "log-1",
        actor_email: "preview-admin@vkformen.in",
        action: "catalogue_sync",
        entity_type: "product",
        entity_id: "22222222-2222-4222-8222-222222222201",
        details: { note: "Initialized 36-SKU editorial menswear catalogue under ₹999" },
        created_at: "2026-12-07T08:00:00Z",
      },
      {
        id: "log-2",
        actor_email: "preview-admin@vkformen.in",
        action: "shipment_dispatch",
        entity_type: "order",
        entity_id: "preview-order-demo-2026",
        details: { awb: "SR-IND-78451209" },
        created_at: "2026-12-07T11:00:00Z",
      },
    ],
  };
}
