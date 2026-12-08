import "server-only";
import { calculateTieredShippingFee } from "@/lib/pricing";
import { getBoxSize, getChargeableWeightKg } from "@/lib/orders/order-rules";

const SHIPROCKET_BASE = "https://apiv2.shiprocket.in/v1/external";

let cachedToken: { token: string; expiresAt: number } | null = null;

export function hasShiprocketConfig(): boolean {
  return Boolean(
    process.env.SHIPROCKET_EMAIL &&
      process.env.SHIPROCKET_PASSWORD &&
      !process.env.SHIPROCKET_PASSWORD.includes("your_shiprocket")
  );
}

async function getShiprocketToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.token;
  }

  const email = process.env.SHIPROCKET_EMAIL;
  const password = process.env.SHIPROCKET_PASSWORD;
  if (!email || !password) {
    throw new Error("Shiprocket credentials are not configured.");
  }

  const res = await fetch(`${SHIPROCKET_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Shiprocket auth failed: ${res.status} ${body}`);
  }

  const data = (await res.json()) as { token: string };
  cachedToken = {
    token: data.token,
    // Shiprocket tokens remain valid for 10 days; refresh every 8 days
    expiresAt: Date.now() + 8 * 24 * 60 * 60 * 1000,
  };
  return data.token;
}

async function shiprocketRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getShiprocketToken();
  const res = await fetch(`${SHIPROCKET_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers ?? {}),
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Shiprocket API error (${path}): ${res.status} ${text}`);
  }

  return (await res.json()) as T;
}

export interface ServiceabilityQuote {
  serviceable: boolean;
  courierName: string;
  courierCompanyId: number | null;
  shippingFee: number;
  estimatedDays: string;
  codAvailable: boolean;
  source: "shiprocket" | "fallback";
}

export async function checkServiceability(params: {
  deliveryPincode: string;
  weightGrams: number;
  subtotalAfterDiscount: number;
  cod: boolean;
}): Promise<ServiceabilityQuote> {
  const pickupPincode = process.env.SHIPROCKET_PICKUP_PINCODE || "400001";
  // Quote the same weight the courier will bill (real or volumetric, whichever is higher)
  const weightKg = getChargeableWeightKg(params.weightGrams);

  if (!hasShiprocketConfig()) {
    return {
      serviceable: /^[1-9][0-9]{5}$/.test(params.deliveryPincode),
      courierName: "VK Priority Courier (Configured on Connect)",
      courierCompanyId: null,
      shippingFee: calculateTieredShippingFee(
        params.subtotalAfterDiscount,
        params.cod
      ),
      estimatedDays: "3–5 business days",
      codAvailable: process.env.ENABLE_COD !== "false",
      source: "fallback",
    };
  }

  try {
    const query = new URLSearchParams({
      pickup_postcode: pickupPincode,
      delivery_postcode: params.deliveryPincode,
      weight: String(weightKg),
      cod: params.cod ? "1" : "0",
    });

    const data = await shiprocketRequest<{
      status: number;
      data?: {
        available_courier_companies?: Array<{
          courier_company_id: number;
          courier_name: string;
          rate: number;
          etd: string;
          estimated_delivery_days: string;
          cod: number;
        }>;
      };
    }>(`/courier/serviceability/?${query.toString()}`, { method: "GET" });

    const couriers = data.data?.available_courier_companies ?? [];
    if (couriers.length === 0) {
      return {
        serviceable: false,
        courierName: "Unavailable",
        courierCompanyId: null,
        shippingFee: 0,
        estimatedDays: "N/A",
        codAvailable: false,
        source: "shiprocket",
      };
    }

    const best = [...couriers].sort((a, b) => a.rate - b.rate)[0];
    const freeThreshold = Number(process.env.FREE_SHIPPING_THRESHOLD ?? 1499);
    const fee =
      params.subtotalAfterDiscount >= freeThreshold && !params.cod
        ? 0
        : Math.round(best.rate);

    return {
      serviceable: true,
      courierName: best.courier_name,
      courierCompanyId: best.courier_company_id,
      shippingFee: fee,
      estimatedDays: best.etd || `${best.estimated_delivery_days} days`,
      codAvailable: best.cod === 1,
      source: "shiprocket",
    };
  } catch {
    return {
      serviceable: /^[1-9][0-9]{5}$/.test(params.deliveryPincode),
      courierName: "Standard Express",
      courierCompanyId: null,
      shippingFee: calculateTieredShippingFee(
        params.subtotalAfterDiscount,
        params.cod
      ),
      estimatedDays: "3–6 business days",
      codAvailable: process.env.ENABLE_COD !== "false",
      source: "fallback",
    };
  }
}

export async function createShiprocketShipment(params: {
  orderNumber: string;
  orderDateIso: string;
  email: string;
  phone: string;
  shippingAddress: {
    full_name: string;
    line1: string;
    line2?: string | null;
    city: string;
    state: string;
    postal_code: string;
    country?: string;
  };
  items: Array<{
    name: string;
    sku: string;
    quantity: number;
    unitPrice: number;
  }>;
  subtotal: number;
  paymentMethod: "razorpay" | "cod";
  weightGrams: number;
}) {
  if (!hasShiprocketConfig()) {
    return {
      configured: false as const,
      shiprocketOrderId: null,
      shiprocketShipmentId: null,
      awbCode: null,
      courierName: null,
      raw: { note: "Shiprocket credentials not configured; shipment queued locally." },
    };
  }

  const [firstName, ...rest] = params.shippingAddress.full_name.trim().split(" ");
  const lastName = rest.join(" ") || "-";
  const pickupLocation = process.env.SHIPROCKET_PICKUP_LOCATION || "Primary";
  const box = getBoxSize();

  const payload = {
    order_id: params.orderNumber,
    order_date: params.orderDateIso.slice(0, 19).replace("T", " "),
    pickup_location: pickupLocation,
    billing_customer_name: firstName,
    billing_last_name: lastName,
    billing_address: params.shippingAddress.line1,
    billing_address_2: params.shippingAddress.line2 || "",
    billing_city: params.shippingAddress.city,
    billing_pincode: params.shippingAddress.postal_code,
    billing_state: params.shippingAddress.state,
    billing_country: params.shippingAddress.country || "India",
    billing_email: params.email,
    billing_phone: params.phone.replace(/\D/g, "").slice(-10),
    shipping_is_billing: true,
    order_items: params.items.map((item) => ({
      name: item.name,
      sku: item.sku,
      units: item.quantity,
      selling_price: item.unitPrice,
    })),
    payment_method: params.paymentMethod === "cod" ? "COD" : "Prepaid",
    sub_total: params.subtotal,
    length: box.length,
    breadth: box.breadth,
    height: box.height,
    weight: Math.max(0.5, Math.round((params.weightGrams / 1000) * 100) / 100),
  };

  const created = await shiprocketRequest<{
    order_id: number;
    shipment_id: number;
    status: string;
    awb_code?: string;
    courier_name?: string;
  }>("/orders/create/adhoc", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return {
    configured: true as const,
    shiprocketOrderId: String(created.order_id),
    shiprocketShipmentId: String(created.shipment_id),
    awbCode: created.awb_code || null,
    courierName: created.courier_name || null,
    raw: created,
  };
}

export async function generateShiprocketAwb(
  shipmentId: string,
  courierCompanyId?: number
) {
  if (!hasShiprocketConfig()) {
    throw new Error("Shiprocket credentials are not configured.");
  }

  return shiprocketRequest<{
    awb_assign_status: number;
    response?: {
      data?: {
        awb_code: string;
        courier_company_id: number;
        courier_name: string;
      };
    };
  }>("/courier/assign/awb", {
    method: "POST",
    body: JSON.stringify({
      shipment_id: Number(shipmentId),
      ...(courierCompanyId ? { courier_id: courierCompanyId } : {}),
    }),
  });
}

export async function trackShiprocketAwb(awbCode: string) {
  if (!hasShiprocketConfig()) {
    return null;
  }

  return shiprocketRequest<{
    tracking_data?: {
      track_status: number;
      shipment_status: number;
      shipment_track?: Array<{
        current_status: string;
        edd: string;
        courier_name: string;
        track_url: string;
      }>;
      shipment_track_activities?: Array<{
        date: string;
        status: string;
        activity: string;
        location: string;
      }>;
    };
  }>(`/courier/track/awb/${encodeURIComponent(awbCode)}`, { method: "GET" });
}

export async function cancelShiprocketOrder(shiprocketOrderId: string) {
  if (!hasShiprocketConfig()) return null;

  return shiprocketRequest("/orders/cancel", {
    method: "POST",
    body: JSON.stringify({ ids: [Number(shiprocketOrderId)] }),
  });
}

/** Where returned parcels should go. Set SHIPROCKET_RETURN_* in .env.local. */
function getReturnAddress() {
  const address = process.env.SHIPROCKET_RETURN_ADDRESS;
  const city = process.env.SHIPROCKET_RETURN_CITY;
  const state = process.env.SHIPROCKET_RETURN_STATE;
  const phone = process.env.SHIPROCKET_RETURN_PHONE;
  const pincode =
    process.env.SHIPROCKET_RETURN_PINCODE || process.env.SHIPROCKET_PICKUP_PINCODE;

  if (!address || !city || !state || !phone || !pincode) {
    throw new Error(
      "Return address is not set. Add SHIPROCKET_RETURN_ADDRESS, _CITY, _STATE, _PHONE and _PINCODE to your environment."
    );
  }

  return {
    name: process.env.SHIPROCKET_RETURN_NAME || "VK FOR MEN",
    address,
    city,
    state,
    phone,
    pincode,
  };
}

export async function createShiprocketReturn(params: {
  /** Makes the Shiprocket order id unique, e.g. the first part of our return id */
  returnRef: string;
  orderNumber: string;
  orderDateIso: string;
  customerName: string;
  email: string;
  phone: string;
  address: {
    line1: string;
    city: string;
    state: string;
    postal_code: string;
    country?: string;
  };
  items: Array<{ name: string; sku: string; quantity: number; price: number }>;
  subtotal: number;
}) {
  if (!hasShiprocketConfig()) {
    return { configured: false as const, returnId: null };
  }

  const destination = getReturnAddress();
  const box = getBoxSize();

  const res = await shiprocketRequest<{ order_id: number }>(
    "/orders/create/return",
    {
      method: "POST",
      body: JSON.stringify({
        order_id: `RET-${params.orderNumber}-${params.returnRef}`,
        order_date: params.orderDateIso.slice(0, 10),
        pickup_customer_name: params.customerName,
        pickup_address: params.address.line1,
        pickup_city: params.address.city,
        pickup_state: params.address.state,
        pickup_country: params.address.country || "India",
        pickup_pincode: params.address.postal_code,
        pickup_email: params.email,
        pickup_phone: params.phone.replace(/\D/g, "").slice(-10),
        shipping_customer_name: destination.name,
        shipping_address: destination.address,
        shipping_city: destination.city,
        shipping_country: "India",
        shipping_pincode: destination.pincode,
        shipping_state: destination.state,
        shipping_email: process.env.SHIPROCKET_EMAIL,
        shipping_phone: destination.phone,
        order_items: params.items.map((i) => ({
          name: i.name,
          sku: i.sku,
          units: i.quantity,
          selling_price: i.price,
        })),
        payment_method: "Prepaid",
        sub_total: params.subtotal,
        length: box.length,
        breadth: box.breadth,
        height: box.height,
        weight: 0.8,
      }),
    }
  );

  return { configured: true as const, returnId: String(res.order_id) };
}
