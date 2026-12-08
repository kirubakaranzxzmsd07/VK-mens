// Small business rules shared by the API routes. No server-only imports here,
// so these can be unit tested directly.

/** Orders that have not left the warehouse yet. */
export const NOT_YET_SHIPPED_STATUSES = ["pending_payment", "confirmed", "processing"];

/** Package size in cm. Set these to your real box in .env.local. */
export function getBoxSize() {
  return {
    length: Number(process.env.SHIPROCKET_BOX_LENGTH_CM || 30),
    breadth: Number(process.env.SHIPROCKET_BOX_BREADTH_CM || 25),
    height: Number(process.env.SHIPROCKET_BOX_HEIGHT_CM || 5),
  };
}

/**
 * Weight the courier will bill for, in kg.
 * Couriers charge the higher of the real weight and the volumetric
 * weight (length x breadth x height / 5000), with a 0.5 kg minimum.
 */
export function getChargeableWeightKg(weightGrams: number): number {
  const box = getBoxSize();
  const realKg = weightGrams / 1000;
  const volumetricKg = (box.length * box.breadth * box.height) / 5000;
  const kg = Math.max(0.5, realKg, volumetricKg);
  return Math.round(kg * 100) / 100;
}

/**
 * Turn a Shiprocket status text into what it means for our order.
 * Exact matches only: "UNDELIVERED" and "RTO DELIVERED" are NOT deliveries.
 */
export function mapShiprocketStatus(
  currentStatus: string | null | undefined
): "delivered" | "shipped" | "returning" | null {
  const status = (currentStatus || "").trim().toUpperCase();
  if (!status) return null;
  if (status.startsWith("RTO")) return "returning";
  if (status === "DELIVERED") return "delivered";

  const onTheWay = [
    "PICKED UP",
    "SHIPPED",
    "IN TRANSIT",
    "OUT FOR DELIVERY",
    "REACHED AT DESTINATION HUB",
    "REACHED DESTINATION HUB",
  ];
  return onTheWay.includes(status) ? "shipped" : null;
}

/** True while a delivered order is still inside the return window. */
export function isWithinReturnWindow(
  deliveredAt: string | null | undefined,
  now: Date = new Date(),
  windowDays: number = Number(process.env.RETURN_WINDOW_DAYS || 7)
): boolean {
  if (!deliveredAt) return false;
  const deliveredTime = new Date(deliveredAt).getTime();
  if (Number.isNaN(deliveredTime)) return false;
  return now.getTime() - deliveredTime <= windowDays * 24 * 60 * 60 * 1000;
}

/** True when everything paid has been refunded. Amounts in the same unit. */
export function isFullyRefunded(amountPaid: number, amountRefunded: number): boolean {
  return amountPaid > 0 && amountRefunded >= amountPaid;
}
