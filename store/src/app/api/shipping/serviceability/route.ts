import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { indianPincodeSchema } from "@/lib/validation/schemas";
import { checkServiceability } from "@/lib/shiprocket";
import { getClientIp } from "@/lib/security/rate-limit";
import { checkSharedRateLimit } from "@/lib/security/shared-rate-limit";

const requestSchema = z.object({
  pincode: indianPincodeSchema,
  weightGrams: z.number().int().min(100).max(50000).default(700),
  subtotalAfterDiscount: z.number().min(0).default(0),
  cod: z.boolean().default(false),
});

export async function POST(request: NextRequest) {
  const rl = await checkSharedRateLimit(`ship-quote:${getClientIp(request)}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Enter a valid 6-digit Indian PIN code." },
        { status: 400 }
      );
    }

    const quote = await checkServiceability({
      deliveryPincode: parsed.data.pincode,
      weightGrams: parsed.data.weightGrams,
      subtotalAfterDiscount: parsed.data.subtotalAfterDiscount,
      cod: parsed.data.cod,
    });

    return NextResponse.json(quote);
  } catch {
    return NextResponse.json(
      { error: "Could not evaluate shipping serviceability." },
      { status: 500 }
    );
  }
}
