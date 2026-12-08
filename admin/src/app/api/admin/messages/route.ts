import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { updatePreviewMessageStatus } from "@/lib/orders/preview-store";
import { hasSupabaseAdminEnv, isPreviewAllowed } from "@/lib/utils";

const messagePatchSchema = z.object({
  messageId: z.string().min(1),
  status: z.enum(["new", "in_review", "resolved"]),
});

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = messagePatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid message status payload" }, { status: 400 });
    }

    if (!hasSupabaseAdminEnv()) {
      if (!isPreviewAllowed()) {
        return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
      }
      const updated = updatePreviewMessageStatus(
        parsed.data.messageId,
        parsed.data.status
      );
      return NextResponse.json({ ok: true, message: updated });
    }

    const auth = await assertAdminApi();
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const admin = createSupabaseAdminClient();
    const { error } = await admin
      .from("contact_messages")
      .update({ status: parsed.data.status })
      .eq("id", parsed.data.messageId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to update message" }, { status: 400 });
  }
}
