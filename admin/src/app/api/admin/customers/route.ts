import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { assertAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseAdminEnv } from "@/lib/utils";

const customerPatchSchema = z.object({
  userId: z.string().uuid(),
  isBlocked: z.boolean(),
});

export async function PATCH(request: NextRequest) {
  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json(
      { error: "Supabase service key missing" },
      { status: 503 }
    );
  }

  try {
    const body = await request.json();
    const parsed = customerPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid customer status payload" },
        { status: 400 }
      );
    }

    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from("profiles")
      .update({ is_blocked: parsed.data.isBlocked })
      .eq("id", parsed.data.userId)
      .select("id, email, is_blocked")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await admin.from("admin_activity_logs").insert({
      actor_email: auth.ctx.email,
      action: parsed.data.isBlocked ? "customer_blocked" : "customer_unblocked",
      entity_type: "profile",
      entity_id: parsed.data.userId,
      details: { email: data?.email },
    });

    return NextResponse.json({ ok: true, customer: data });
  } catch {
    return NextResponse.json(
      { error: "Unable to update customer access." },
      { status: 500 }
    );
  }
}
