import { NextResponse, type NextRequest } from "next/server";
import { contactMessageSchema } from "@/lib/validation/schemas";
import { getClientIp } from "@/lib/security/rate-limit";
import { checkSharedRateLimit } from "@/lib/security/shared-rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { savePreviewContactMessage } from "@/lib/orders/preview-store";
import { hasSupabaseAdminEnv, isPreviewAllowed } from "@/lib/utils";

export async function POST(request: NextRequest) {
  const rl = await checkSharedRateLimit(`contact:${getClientIp(request)}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many messages. Try again shortly." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = contactMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid contact form input" },
        { status: 400 }
      );
    }

    const reportLabel = parsed.data.reportType?.trim() || "inquiry";
    const orderRef = parsed.data.orderNumber?.trim() || null;

    if (!hasSupabaseAdminEnv()) {
      if (!isPreviewAllowed()) {
        return NextResponse.json({ error: "Messages are unavailable right now." }, { status: 503 });
      }
      const saved = savePreviewContactMessage({
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone || null,
        subject: parsed.data.subject,
        report_type: reportLabel,
        order_number: orderRef,
        message: parsed.data.message,
      });
      return NextResponse.json({
        ok: true,
        id: saved.id,
        savedTo: "preview-store",
      });
    }

    const formattedSubject = orderRef
      ? `[${reportLabel} · ${orderRef}] ${parsed.data.subject}`
      : reportLabel !== "inquiry"
        ? `[${reportLabel}] ${parsed.data.subject}`
        : parsed.data.subject;

    const admin = createSupabaseAdminClient();
    const { error } = await admin.from("contact_messages").insert({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
      subject: formattedSubject.slice(0, 160),
      message: parsed.data.message,
      status: "new",
    });

    if (error) {
      return NextResponse.json({ error: "Failed to save message" }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
