import type { Address } from "@/types/database";

export interface ClientPreviewOrder {
  id: string;
  order_number: string;
  created_at: string;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  items: Array<{
    id: string;
    product_name: string;
    variant_label: string;
    sku: string;
    quantity: number;
    line_total: number;
  }>;
  shipments: Array<{
    awb_code: string | null;
    courier_name: string | null;
    status: string;
    tracking_url: string | null;
    estimated_delivery: string | null;
  }>;
}

export interface ClientPreviewProfile {
  email: string;
  full_name: string;
  phone: string;
}

const ORDERS_STORAGE_KEY = "vk_preview_orders_v1";
const SESSION_STORAGE_KEY = "vk_preview_session_v1";
const PROFILE_STORAGE_KEY = "vk_preview_profile_v1";
const ADDRESSES_STORAGE_KEY = "vk_preview_addresses_v1";

export const DEFAULT_PREVIEW_DEMO_ORDER: ClientPreviewOrder = {
  id: "preview-order-demo-2026",
  order_number: "VK-DEMO-2026",
  created_at: "2026-12-05T10:30:00Z",
  total_amount: 899,
  payment_method: "razorpay",
  payment_status: "Captured",
  order_status: "shipped",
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
  shipments: [
    {
      awb_code: "SR-IND-78451209",
      courier_name: "Blue Dart Air Express",
      status: "in_transit",
      tracking_url: "https://shiprocket.co/tracking/SR-IND-78451209",
      estimated_delivery: "2–4 business days",
    },
  ],
};

const DEFAULT_ORDERS: ClientPreviewOrder[] = [DEFAULT_PREVIEW_DEMO_ORDER];
const DEFAULT_PROFILE: ClientPreviewProfile = {
  email: "client@vkformen.in",
  full_name: "Arjun Malhotra",
  phone: "9876543210",
};
const DEFAULT_ADDRESSES: Address[] = [
  {
    id: "preview-addr-1",
    user_id: "preview-user",
    label: "Home",
    full_name: "Arjun Malhotra",
    phone: "9876543210",
    line1: "42 Linking Road, Bandra West",
    line2: "Near Atelier Square",
    city: "Mumbai",
    state: "Maharashtra",
    postal_code: "400050",
    country: "India",
    is_default: true,
  },
];

const listeners = new Set<() => void>();

export function subscribePreviewStore(cb: () => void): () => void {
  listeners.add(cb);
  if (typeof window === "undefined") {
    return () => {
      listeners.delete(cb);
    };
  }
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key.startsWith("vk_preview_")) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function makeCachedStore<T>(key: string, defaultVal: T, normalize?: (raw: T) => T) {
  let lastRaw: string | null | undefined = undefined;
  let lastParsed: T = defaultVal;

  return {
    get: (): T => {
      if (typeof window === "undefined") return defaultVal;
      try {
        const raw = window.localStorage.getItem(key);
        if (raw === lastRaw) return lastParsed;
        lastRaw = raw;
        if (!raw) {
          lastParsed = defaultVal;
          return lastParsed;
        }
        const parsed = JSON.parse(raw) as T;
        lastParsed = normalize ? normalize(parsed) : parsed;
        return lastParsed;
      } catch {
        return defaultVal;
      }
    },
    set: (next: T) => {
      const finalVal = normalize ? normalize(next) : next;
      try {
        const serialized = JSON.stringify(finalVal);
        lastRaw = serialized;
        lastParsed = finalVal;
        if (typeof window !== "undefined") {
          window.localStorage.setItem(key, serialized);
        }
      } catch {
        // Ignore storage restrictions
      }
      listeners.forEach((l) => l());
    },
  };
}

const ordersCache = makeCachedStore<ClientPreviewOrder[]>(
  ORDERS_STORAGE_KEY,
  DEFAULT_ORDERS,
  (list) => {
    if (!Array.isArray(list) || list.length === 0) return DEFAULT_ORDERS;
    const hasDemo = list.some((o) => o.order_number === DEFAULT_PREVIEW_DEMO_ORDER.order_number);
    return hasDemo ? list : [...list, DEFAULT_PREVIEW_DEMO_ORDER];
  }
);
const sessionCache = makeCachedStore<boolean>(SESSION_STORAGE_KEY, false);
const profileCache = makeCachedStore<ClientPreviewProfile>(PROFILE_STORAGE_KEY, DEFAULT_PROFILE);
const addressesCache = makeCachedStore<Address[]>(ADDRESSES_STORAGE_KEY, DEFAULT_ADDRESSES);

export const getPreviewOrdersSnapshot = () => ordersCache.get();
export const getPreviewOrdersServerSnapshot = () => DEFAULT_ORDERS;
export const getPreviewSessionSnapshot = () => sessionCache.get();
export const getPreviewSessionServerSnapshot = () => false;
export const getPreviewProfileSnapshot = () => profileCache.get();
export const getPreviewProfileServerSnapshot = () => DEFAULT_PROFILE;
export const getPreviewAddressesSnapshot = () => addressesCache.get();
export const getPreviewAddressesServerSnapshot = () => DEFAULT_ADDRESSES;

export function loadClientPreviewOrders(): ClientPreviewOrder[] {
  return ordersCache.get();
}

export function saveClientPreviewOrder(order: ClientPreviewOrder): void {
  const current = ordersCache.get();
  const next = [order, ...current.filter((o) => o.order_number !== order.order_number)].slice(0, 25);
  ordersCache.set(next);
}

export function updateClientPreviewOrderStatus(orderId: string, status: string): void {
  const current = ordersCache.get();
  ordersCache.set(current.map((o) => (o.id === orderId ? { ...o, order_status: status } : o)));
}

export function loadPreviewSessionFlag(): boolean {
  return sessionCache.get();
}

export function savePreviewSessionFlag(active: boolean): void {
  sessionCache.set(active);
}

export function loadClientPreviewProfile(): ClientPreviewProfile {
  return profileCache.get();
}

export function saveClientPreviewProfile(profile: ClientPreviewProfile): void {
  profileCache.set(profile);
}

export function loadClientPreviewAddresses(): Address[] {
  return addressesCache.get();
}

export function saveClientPreviewAddresses(addresses: Address[]): void {
  addressesCache.set(addresses);
}
