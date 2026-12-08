import { NextResponse, type NextRequest } from "next/server";
import { newsletterSchema } from "@/lib/validation/schemas";
import { getClientIp } from "@/lib/security/rate-limit";
import { checkSharedRateLimit } from "@/lib/security/shared-rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { savePreviewSubscriber } from "@/lib/orders/preview-store";
import { hasSupabaseAdminEnv, isPreviewAllowed } from "@/lib/utils";

export async function POST(request: NextRequest) {
  const rl = await checkSharedRateLimit(`newsletter:${getClientIp(request)}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = newsletterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email" },
        { status: 400 }
      );
    }

    if (!hasSupabaseAdminEnv()) {
      if (!isPreviewAllowed()) {
        return NextResponse.json({ error: "Sign-up is unavailable right now." }, { status: 503 });
      }
      savePreviewSubscriber(parsed.data.email, parsed.data.source);
      return NextResponse.json({
        subscribed: true,
        email: parsed.data.email,
      });
    }

    const admin = createSupabaseAdminClient();
    const { error } = await admin.from("newsletter_subscribers").upsert(
      {
        email: parsed.data.email.toLowerCase(),
        status: "subscribed",
        source: parsed.data.source,
      },
      { onConflict: "email" }
    );

    if (error) {
      return NextResponse.json({ error: "Failed to subscribe" }, { status: 500 });
    }

    return NextResponse.json({ subscribed: true, email: parsed.data.email });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
