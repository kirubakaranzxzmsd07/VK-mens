import type { Coupon } from "@/types/database";

export function calculateCouponDiscount(
  coupon: Pick<
    Coupon,
    | "discount_type"
    | "discount_value"
    | "min_order_amount"
    | "max_discount_amount"
    | "usage_limit"
    | "used_count"
    | "starts_at"
    | "expires_at"
    | "is_active"
  >,
  subtotal: number,
  now = new Date()
): { valid: boolean; discountAmount: number; reason?: string } {
  if (!coupon.is_active) {
    return { valid: false, discountAmount: 0, reason: "Coupon is inactive." };
  }

  if (coupon.starts_at && new Date(coupon.starts_at) > now) {
    return {
      valid: false,
      discountAmount: 0,
      reason: "Coupon is not active yet.",
    };
  }

  if (coupon.expires_at && new Date(coupon.expires_at) < now) {
    return { valid: false, discountAmount: 0, reason: "Coupon has expired." };
  }

  if (
    coupon.usage_limit !== null &&
    coupon.used_count >= coupon.usage_limit
  ) {
    return {
      valid: false,
      discountAmount: 0,
      reason: "Coupon redemption limit reached.",
    };
  }

  if (subtotal < Number(coupon.min_order_amount)) {
    return {
      valid: false,
      discountAmount: 0,
      reason: `Minimum order of INR ${coupon.min_order_amount} required.`,
    };
  }

  let discount = 0;
  if (coupon.discount_type === "percentage") {
    discount = (subtotal * Number(coupon.discount_value)) / 100;
    if (coupon.max_discount_amount !== null) {
      discount = Math.min(discount, Number(coupon.max_discount_amount));
    }
  } else {
    discount = Number(coupon.discount_value);
  }

  discount = Math.max(0, Math.min(Math.round(discount * 100) / 100, subtotal));

  return { valid: true, discountAmount: discount };
}

export function calculateTieredShippingFee(
  subtotalAfterDiscount: number,
  cod: boolean
): number {
  const freeThreshold = Number(process.env.FREE_SHIPPING_THRESHOLD ?? 1499);
  const flatFee = Number(process.env.FLAT_SHIPPING_FEE ?? 79);

  if (subtotalAfterDiscount <= 0) return 0;
  const baseShipping = subtotalAfterDiscount >= freeThreshold ? 0 : flatFee;
  const codHandling = cod ? 49 : 0;
  return baseShipping + codHandling;
}
