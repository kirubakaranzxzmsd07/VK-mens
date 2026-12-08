import fs from "node:fs";
import path from "node:path";
import { buildOrderTimeline } from "@/lib/orders/timeline";
import type { OrderStatus } from "@/types/database";

export interface PreviewOrderItem {
  id: string;
  product_name: string;
  variant_label: string;
  sku: string;
  quantity: number;
  line_total: number;
}

export interface PreviewOrderRecord {
  id: string;
  order_number: string;
  email: string;
  phone: string;
  total_amount: number;
  subtotal: number;
  discount_amount: number;
  shipping_fee: number;
  payment_method: "cod" | "razorpay";
  payment_status: string;
  order_status: OrderStatus;
  created_at: string;
  notes?: string | null;
  shipping_address_snapshot: {
    full_name: string;
    line1: string;
    line2?: string | null;
    city: string;
    state: string;
    postal_code: string;
  };
  courier_name: string | null;
  awb_code: string | null;
  tracking_url: string | null;
  shipment_status: string;
  items: PreviewOrderItem[];
}

export interface PreviewReturnRecord {
  id: string;
  order_number: string;
  type: "return" | "exchange" | "issue_report";
  reason: string;
  details?: string | null;
  email?: string | null;
  status: string;
  created_at: string;
  order?: { order_number: string } | null;
}

export interface PreviewMessageRecord {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  report_type?: string | null;
  order_number?: string | null;
  message: string;
  status: "new" | "in_review" | "resolved";
  created_at: string;
}

export interface PreviewSubscriberRecord {
  id: string;
  email: string;
  status: string;
  source: string;
  created_at: string;
}

export interface PreviewCustomerRecord {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  is_blocked?: boolean;
  created_at: string;
}

interface PreviewDbState {
  orders: PreviewOrderRecord[];
  returns: PreviewReturnRecord[];
  messages: PreviewMessageRecord[];
  subscribers: PreviewSubscriberRecord[];
  customers: PreviewCustomerRecord[];
}

const DEFAULT_DEMO_ORDERS: PreviewOrderRecord[] = [
  {
    id: "preview-order-demo-2026",
    order_number: "VK-DEMO-2026",
    email: "client@vkformen.in",
    phone: "9876543210",
    total_amount: 899,
    subtotal: 899,
    discount_amount: 0,
    shipping_fee: 0,
    payment_method: "razorpay",
    payment_status: "Captured",
    order_status: "shipped",
    created_at: "2026-12-05T10:30:00Z",
    shipping_address_snapshot: {
      full_name: "Arjun Malhotra",
      line1: "42 Linking Road, Bandra West",
      city: "Mumbai",
      state: "Maharashtra",
      postal_code: "400050",
    },
    courier_name: "Blue Dart Air Express",
    awb_code: "SR-IND-78451209",
    tracking_url: "https://shiprocket.co/tracking/SR-IND-78451209",
    shipment_status: "in_transit",
    items: [
      {
        id: "demo-item-1",
        product_name: "Crisp White French-Cuff Shirt",
        variant_label: "M / Optic White",
        sku: "VK-SHIRT-WHITE-M",
        quantity: 1,
        line_total: 899,
      },
    ],
  },
  {
    id: "preview-order-cod-102",
    order_number: "VK-202612-0102",
    email: "rohan.deshmukh@vkformen.in",
    phone: "9820112233",
    total_amount: 848,
    subtotal: 799,
    discount_amount: 0,
    shipping_fee: 49,
    payment_method: "cod",
    payment_status: "Pending",
    order_status: "confirmed",
    created_at: "2026-12-03T14:20:00Z",
    shipping_address_snapshot: {
      full_name: "Rohan Deshmukh",
      line1: "18 Koregaon Park, Lane 4",
      city: "Pune",
      state: "Maharashtra",
      postal_code: "411001",
    },
    courier_name: "Delhivery Surface",
    awb_code: null,
    tracking_url: null,
    shipment_status: "manifested",
    items: [
      {
        id: "item-102",
        product_name: "Alabaster Heavyweight Fleece Hoodie",
        variant_label: "L / Alabaster Stone",
        sku: "VK-HOODIE-ALAB-L",
        quantity: 1,
        line_total: 799,
      },
    ],
  },
];

const DEFAULT_DB_STATE: PreviewDbState = {
  orders: DEFAULT_DEMO_ORDERS,
  returns: [
    {
      id: "ret-demo-1",
      order_number: "VK-DEMO-2026",
      type: "exchange",
      reason: "Need size L instead of M for relaxed shoulder drape",
      details: null,
      email: "client@vkformen.in",
      status: "requested",
      created_at: "2026-12-06T12:00:00Z",
      order: { order_number: "VK-DEMO-2026" },
    },
  ],
  messages: [
    {
      id: "msg-1",
      name: "Siddharth Nair",
      email: "siddharth@example.com",
      phone: "9820445511",
      subject: "Double-Pleated Trouser Sizing",
      report_type: "inquiry",
      order_number: null,
      message: "Checking waist fit for 32 in Midnight Ink Straight Dress Trouser.",
      status: "new",
      created_at: "2026-12-05T15:20:00Z",
    },
  ],
  subscribers: [
    {
      id: "sub-1",
      email: "client@vkformen.in",
      status: "active",
      source: "footer",
      created_at: "2026-11-27T08:45:00Z",
    },
    {
      id: "sub-2",
      email: "rohan.deshmukh@vkformen.in",
      status: "active",
      source: "homepage",
      created_at: "2026-12-03T16:10:00Z",
    },
  ],
  customers: [
    {
      id: "cust-1",
      email: "client@vkformen.in",
      full_name: "Arjun Malhotra",
      phone: "9876543210",
      is_blocked: false,
      created_at: "2026-11-25T10:00:00Z",
    },
    {
      id: "cust-2",
      email: "rohan.deshmukh@vkformen.in",
      full_name: "Rohan Deshmukh",
      phone: "9820112233",
      is_blocked: false,
      created_at: "2026-11-30T11:30:00Z",
    },
    {
      id: "cust-3",
      email: "kabir.verma@vkformen.in",
      full_name: "Kabir Verma",
      phone: "9811445566",
      is_blocked: false,
      created_at: "2026-12-04T09:15:00Z",
    },
  ],
};

function getSharedDbPath(): string {
  const cwd = process.cwd();
  const base = path.basename(cwd);
  const repoRoot =
    base === "store" || base === "admin" ? path.resolve(cwd, "..") : cwd;
  return path.join(repoRoot, ".vk-preview-db.json");
}

const globalStore = globalThis as typeof globalThis & {
  __vkPreviewDbFallback?: PreviewDbState;
};

function cloneDefaults(): PreviewDbState {
  return JSON.parse(JSON.stringify(DEFAULT_DB_STATE)) as PreviewDbState;
}

function readDb(): PreviewDbState {
  const filePath = getSharedDbPath();
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf8");
      const parsed = JSON.parse(raw) as Partial<PreviewDbState>;
      const base = cloneDefaults();
      return {
        orders: Array.isArray(parsed.orders) ? parsed.orders : base.orders,
        returns: Array.isArray(parsed.returns) ? parsed.returns : base.returns,
        messages: Array.isArray(parsed.messages) ? parsed.messages : base.messages,
        subscribers: Array.isArray(parsed.subscribers)
          ? parsed.subscribers
          : base.subscribers,
        customers: Array.isArray(parsed.customers)
          ? parsed.customers
          : base.customers,
      };
    }
  } catch {
    // Fall back to defaults cleanly
  }
  if (!globalStore.__vkPreviewDbFallback) {
    globalStore.__vkPreviewDbFallback = cloneDefaults();
  }
  return globalStore.__vkPreviewDbFallback;
}

function writeDb(state: PreviewDbState): void {
  globalStore.__vkPreviewDbFallback = state;
  const filePath = getSharedDbPath();
  try {
    fs.writeFileSync(filePath, JSON.stringify(state, null, 2), "utf8");
  } catch {
    // Fallback remains in memory if filesystem isn't writable
  }
}

function upsertCustomer(
  db: PreviewDbState,
  info: { email: string; full_name?: string | null; phone?: string | null }
): void {
  const emailLower = info.email.trim().toLowerCase();
  if (!emailLower) return;
  const existing = db.customers.find(
    (c) => c.email.trim().toLowerCase() === emailLower
  );
  if (existing) {
    if (!existing.full_name && info.full_name) existing.full_name = info.full_name;
    if (!existing.phone && info.phone) existing.phone = info.phone;
    return;
  }
  db.customers.unshift({
    id: `cust-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    email: emailLower,
    full_name: info.full_name ?? null,
    phone: info.phone ?? null,
    is_blocked: false,
    created_at: new Date().toISOString(),
  });
}

/** Save or update a checkout preview order in the shared store<->admin JSON store. */
export function savePreviewOrder(order: PreviewOrderRecord): void {
  const db = readDb();
  const idx = db.orders.findIndex(
    (entry) =>
      entry.id === order.id ||
      entry.order_number.toUpperCase() === order.order_number.toUpperCase()
  );
  if (idx >= 0) {
    db.orders[idx] = order;
  } else {
    db.orders.unshift(order);
    if (db.orders.length > 150) db.orders.length = 150;
  }
  upsertCustomer(db, {
    email: order.email,
    full_name: order.shipping_address_snapshot?.full_name,
    phone: order.phone,
  });
  writeDb(db);
}

/** Update an existing preview order (e.g. from payment verification, customer cancel, or admin dispatch/refund). */
export function updatePreviewOrderRecord(
  idOrOrderNumber: string,
  updates: Partial<
    Pick<
      PreviewOrderRecord,
      "order_status" | "payment_status" | "awb_code" | "courier_name" | "shipment_status" | "tracking_url" | "notes"
    >
  >
): PreviewOrderRecord | null {
  const db = readDb();
  const target = idOrOrderNumber.trim().toUpperCase();
  const idx = db.orders.findIndex(
    (o) =>
      o.id.toUpperCase() === target || o.order_number.toUpperCase() === target
  );
  if (idx < 0) return null;
  db.orders[idx] = { ...db.orders[idx], ...updates };
  writeDb(db);
  return db.orders[idx];
}

export function getAllPreviewOrders(): PreviewOrderRecord[] {
  return [...readDb().orders];
}

/** Find a preview order by order number and optionally verify contact details. */
export function findPreviewOrder(
  orderNumber: string,
  contact?: string
): {
  record: PreviewOrderRecord;
  timeline: ReturnType<typeof buildOrderTimeline>;
} | null {
  const upper = orderNumber.trim().toUpperCase();
  const orders = readDb().orders;
  const exact = orders.find((o) => o.order_number.toUpperCase() === upper);

  if (exact) {
    if (contact && upper !== "VK-DEMO-2026") {
      const lower = contact.toLowerCase().trim();
      const digits = contact.replace(/\D/g, "").slice(-10);
      const emailOk = exact.email.toLowerCase().trim() === lower;
      const phoneOk =
        Boolean(digits) && exact.phone.replace(/\D/g, "").slice(-10) === digits;
      if (!emailOk && !phoneOk) {
        return null;
      }
    }
    return {
      record: exact,
      timeline: buildOrderTimeline(exact.order_status, exact.shipment_status),
    };
  }

  // Legacy fallback for VK-* test numbers not created during the current store lifetime
  if (upper.startsWith("VK-") || /^VK\d{6}-/.test(upper)) {
    const template = DEFAULT_DEMO_ORDERS[0];
    const synthesized: PreviewOrderRecord = {
      ...template,
      order_number: upper,
    };
    return {
      record: synthesized,
      timeline: buildOrderTimeline(
        synthesized.order_status,
        synthesized.shipment_status
      ),
    };
  }

  return null;
}

export function getAllPreviewReturns(): PreviewReturnRecord[] {
  return [...readDb().returns];
}

export function savePreviewReturn(
  entry: Omit<PreviewReturnRecord, "id" | "created_at" | "status" | "order"> & {
    status?: string;
  }
): PreviewReturnRecord {
  const db = readDb();
  const created: PreviewReturnRecord = {
    id: `ret-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    order_number: entry.order_number,
    type: entry.type,
    reason: entry.reason,
    details: entry.details ?? null,
    email: entry.email ?? null,
    status: entry.status ?? "requested",
    created_at: new Date().toISOString(),
    order: { order_number: entry.order_number },
  };
  db.returns.unshift(created);
  writeDb(db);
  return created;
}

export function updatePreviewReturnStatus(
  returnId: string,
  status: string
): PreviewReturnRecord | null {
  const db = readDb();
  const idx = db.returns.findIndex((r) => r.id === returnId);
  if (idx < 0) return null;
  db.returns[idx] = { ...db.returns[idx], status };
  writeDb(db);
  return db.returns[idx];
}

export function getAllPreviewMessages(): PreviewMessageRecord[] {
  return [...readDb().messages];
}

export function savePreviewContactMessage(
  msg: Omit<PreviewMessageRecord, "id" | "created_at" | "status">
): PreviewMessageRecord {
  const db = readDb();
  const created: PreviewMessageRecord = {
    id: `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: msg.name,
    email: msg.email,
    phone: msg.phone ?? null,
    subject: msg.subject,
    report_type: msg.report_type ?? "inquiry",
    order_number: msg.order_number ?? null,
    message: msg.message,
    status: "new",
    created_at: new Date().toISOString(),
  };
  db.messages.unshift(created);
  upsertCustomer(db, {
    email: msg.email,
    full_name: msg.name,
    phone: msg.phone,
  });
  writeDb(db);
  return created;
}

export function updatePreviewMessageStatus(
  messageId: string,
  status: "new" | "in_review" | "resolved"
): PreviewMessageRecord | null {
  const db = readDb();
  const idx = db.messages.findIndex((m) => m.id === messageId);
  if (idx < 0) return null;
  db.messages[idx] = { ...db.messages[idx], status };
  writeDb(db);
  return db.messages[idx];
}

export function getAllPreviewSubscribers(): PreviewSubscriberRecord[] {
  return [...readDb().subscribers];
}

export function savePreviewSubscriber(
  email: string,
  source = "footer"
): PreviewSubscriberRecord {
  const db = readDb();
  const clean = email.trim().toLowerCase();
  const existing = db.subscribers.find(
    (s) => s.email.trim().toLowerCase() === clean
  );
  if (existing) {
    existing.source = source;
    existing.status = "active";
    writeDb(db);
    return existing;
  }
  const created: PreviewSubscriberRecord = {
    id: `sub-${Date.now()}`,
    email: clean,
    status: "active",
    source,
    created_at: new Date().toISOString(),
  };
  db.subscribers.unshift(created);
  writeDb(db);
  return created;
}

export function getAllPreviewCustomers(): PreviewCustomerRecord[] {
  return [...readDb().customers];
}

export function togglePreviewCustomerBlocked(
  userId: string,
  isBlocked: boolean
): PreviewCustomerRecord | null {
  const db = readDb();
  const idx = db.customers.findIndex((c) => c.id === userId);
  if (idx < 0) return null;
  db.customers[idx] = { ...db.customers[idx], is_blocked: isBlocked };
  writeDb(db);
  return db.customers[idx];
}
