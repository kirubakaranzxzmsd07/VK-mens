import { NextResponse } from "next/server";
import { assertAdminApi } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasSupabaseAdminEnv } from "@/lib/utils";

export async function GET() {
  const auth = await assertAdminApi();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  if (!hasSupabaseAdminEnv()) {
    return NextResponse.json({ activityLogs: [], inventoryLogs: [] });
  }

  const admin = createSupabaseAdminClient();
  const [actRes, invRes] = await Promise.all([
    admin
      .from("admin_activity_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50),
    admin
      .from("inventory_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  return NextResponse.json({
    activityLogs: actRes.data ?? [],
    inventoryLogs: invRes.data ?? [],
  });
}
