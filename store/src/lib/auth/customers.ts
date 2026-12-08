import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/** True if the admin blocked this customer (checked by account and by email). */
export async function isBlockedCustomer(
  admin: SupabaseClient,
  customer: { userId: string | null; email: string }
): Promise<boolean> {
  const { data: byEmail } = await admin
    .from("profiles")
    .select("id")
    .eq("email", customer.email.trim().toLowerCase())
    .eq("is_blocked", true)
    .limit(1);
  if ((byEmail ?? []).length > 0) return true;

  if (!customer.userId) return false;
  const { data: byId } = await admin
    .from("profiles")
    .select("is_blocked")
    .eq("id", customer.userId)
    .maybeSingle();
  return Boolean(byId?.is_blocked);
}

/** True if this customer already has a placed (not cancelled) order with this coupon. */
export async function hasUsedCoupon(
  admin: SupabaseClient,
  couponCode: string,
  customer: { userId: string | null; email: string; phone: string }
): Promise<boolean> {
  const placedStatuses = ["confirmed", "processing", "shipped", "delivered"];
  const checks: Array<{ column: string; value: string }> = [
    { column: "email", value: customer.email },
    { column: "phone", value: customer.phone },
  ];
  if (customer.userId) {
    checks.push({ column: "user_id", value: customer.userId });
  }

  for (const check of checks) {
    const { count } = await admin
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("coupon_code", couponCode)
      .eq(check.column, check.value)
      .in("order_status", placedStatuses);
    if ((count ?? 0) > 0) return true;
  }
  return false;
}
