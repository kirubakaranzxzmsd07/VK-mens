import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { calculateCouponDiscount } from "@/lib/pricing";
import { getClientIp } from "@/lib/security/rate-limit";
import { checkSharedRateLimit } from "@/lib/security/shared-rate-limit";
import { hasSupabaseAdminEnv, isPreviewAllowed } from "@/lib/utils";

const schema = z.object({
  code: z.string().trim().min(2).max(40),
  subtotal: z.number().nonnegative(),
});

export async function POST(request: NextRequest) {
  const rl = await checkSharedRateLimit(`coupon:${getClientIp(request)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many attempts" }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid coupon request" }, { status: 400 });
    }

    if (!hasSupabaseAdminEnv()) {
      if (!isPreviewAllowed()) {
        return NextResponse.json({ error: "Coupons are unavailable right now." }, { status: 503 });
      }
      const upperCode = parsed.data.code.toUpperCase();
      if (upperCode === "ATELIER10" || upperCode === "VKATELIER10") {
        if (upperCode === "ATELIER10" && parsed.data.subtotal < 599) {
          return NextResponse.json(
            { error: "Minimum order of INR 599 required for ATELIER10." },
            { status: 400 }
          );
        }
        const discount = Math.min(Math.round(parsed.data.subtotal * 0.1), 500);
        return NextResponse.json({
          valid: true,
          code: upperCode,
          discountAmount: discount,
          description: "Welcome 10% atelier privilege (Test Mode)",
        });
      }
      if (upperCode === "VK150") {
        if (parsed.data.subtotal < 799) {
          return NextResponse.json(
            { error: "Minimum order of INR 799 required for VK150." },
            { status: 400 }
          );
        }
        return NextResponse.json({
          valid: true,
          code: "VK150",
          discountAmount: 150,
          description: "Flat INR 150 off on orders ₹799+ (Test Mode)",
        });
      }
      if (upperCode === "VKCOMBO150") {
        if (parsed.data.subtotal < 1499) {
          return NextResponse.json(
            { error: "Minimum order of INR 1,499 required for VKCOMBO150." },
            { status: 400 }
          );
        }
        return NextResponse.json({
          valid: true,
          code: "VKCOMBO150",
          discountAmount: 150,
          description: "Flat INR 150 off on 2+ pieces above INR 1,499 (Test Mode)",
        });
      }
      return NextResponse.json({ error: "Coupon not found" }, { status: 404 });
    }

    const admin = createSupabaseAdminClient();
    const { data: coupon } = await admin
      .from("coupons")
      .select("*")
      .eq("code", parsed.data.code.trim().toUpperCase()) // exact match, no wildcards
      .maybeSingle();

    if (!coupon) {
      return NextResponse.json({ error: "Invalid coupon code." }, { status: 404 });
    }

    const res = calculateCouponDiscount(coupon, parsed.data.subtotal);
    if (!res.valid) {
      return NextResponse.json({ error: res.reason }, { status: 400 });
    }

    return NextResponse.json({
      valid: true,
      code: coupon.code,
      discountAmount: res.discountAmount,
      description: coupon.description,
    });
  } catch {
    return NextResponse.json({ error: "Coupon check failed" }, { status: 500 });
  }
}
